from fastapi import APIRouter, Depends, HTTPException,status,Request
from sqlmodel.ext.asyncio.session import AsyncSession
from Database.database import get_session
from Database.model_application import ChatAddedUser,ChatPrivateThread, PersonalInfo,ChatMessage,ChatUserFriends
from pydantic import BaseModel
from typing import Annotated
from fastapi_csrf_protect import CsrfProtect
from sqlalchemy import func,and_, or_, select, delete,update,desc
from datetime import datetime,timezone,timedelta
from Security.Encryption.refresh_token import (
    get_token_from_cookie,
    decode_token,
)
router = APIRouter()

class DeleteFriendRequest(BaseModel):
    user_id: str
    target_id: str
    account_type_a:str
    account_type_b:str
    
#verify the token
async def verify_token(request:str):
    token = await get_token_from_cookie(request)
    await decode_token(token,expected_type="access")       
    
def _norm_acc_type(val: str) -> str:
      return (val or "").strip().lower()
  
async def _resolve_user_name(db, sender_id: str,account_type:str) -> str:
    added = (await db.scalars(
            select(ChatAddedUser).where((ChatAddedUser.user_id == str(sender_id)) & (func.lower(ChatAddedUser.account_type) == account_type.lower()))
        )).first()
    if not added or not added.gmail:
        return ""
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == added.gmail.lower()) &
            (func.lower(PersonalInfo.account_type) == (added.account_type or "Regular").lower())
        )
    )).first()
    return personal.full_name if personal and personal.full_name else ""

async def _resolve_utc(db: AsyncSession, sender_id: str, account_type: str) -> str:
        added = (await db.scalars(
                select(ChatAddedUser).where((ChatAddedUser.user_id == sender_id) & (func.lower(ChatAddedUser.account_type) == account_type.lower()))
            )).first()
        if not added or not added.gmail:
            return ""
        personal = (await db.scalars(
            select(PersonalInfo).where(
                (func.lower(PersonalInfo.gmail) == added.gmail.lower()) &
                (func.lower(PersonalInfo.account_type) == (added.account_type or "Regular").lower())
            )
        )).first()
        return personal.utc if personal and personal.utc else ""

async def _resolve_offset_user(db, sender_id: str,account_type:str) -> str:
    added = (await db.scalars(
            select(ChatAddedUser).where((ChatAddedUser.user_id == sender_id) & (func.lower(ChatAddedUser.account_type) == account_type.lower()))
        )).first()
    if not added or not added.gmail:
        return ""
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == added.gmail.lower()) &
            (func.lower(PersonalInfo.account_type) == (added.account_type or "Regular").lower())
        )
    )).first()
    return personal.offset if personal and personal.offset else 0

async def _resolve_user_profile(db, sender_id: str,account_type:str) -> str:
    added = (await db.scalars(
            select(ChatAddedUser).where((ChatAddedUser.user_id == sender_id) & (func.lower(ChatAddedUser.account_type) == account_type.lower()))
        )).first()
    if not added or not added.gmail:
        return ""
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == added.gmail.lower()) &
            (func.lower(PersonalInfo.account_type) == (added.account_type or "Regular").lower())
        )
    )).first()
    return personal.profile if personal and personal.profile else ""

@router.delete("/delete_private")
async def delete_user(
    request:Request,
    data: DeleteFriendRequest,
    db: AsyncSession = Depends(get_session),
    csrf_protect:CsrfProtect = Depends()
):
    await csrf_protect.validate_csrf(request)
    await verify_token(request)
    
    # ✅ validate
    acc_a = _norm_acc_type(data.account_type_a or "")
    acc_b = _norm_acc_type(data.account_type_b or "")

    if not acc_a or not acc_b:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="account_type_a and account_type_b are required",
        )

    # 1. Delete forward friend link
    await db.execute(
        delete(ChatUserFriends).where(
            ChatUserFriends.owner_id == data.user_id,
            ChatUserFriends.friend_id == data.target_id,
            func.lower(ChatUserFriends.owner_account_type) == acc_a,
            func.lower(ChatUserFriends.friend_account_type) == acc_b,
        )
    )

    # 2. Delete reverse friend link
    await db.execute(
        delete(ChatUserFriends).where(
            ChatUserFriends.owner_id == data.target_id,
            ChatUserFriends.friend_id == data.user_id,
            func.lower(ChatUserFriends.owner_account_type) == acc_b,
            func.lower(ChatUserFriends.friend_account_type) == acc_a,
        )
    )

    # 3. Delete private messages
    await db.execute(
        delete(ChatMessage).where(
            ChatMessage.message_type == "private",
            or_(
                and_(
                    ChatMessage.sender_id == data.user_id,
                    func.lower(ChatMessage.sender_account_type) == acc_a,
                    ChatMessage.receiver_id == data.target_id,
                    func.lower(ChatMessage.receiver_account_type) == acc_b,
                ),
                and_(
                    ChatMessage.sender_id == data.target_id,
                    func.lower(ChatMessage.sender_account_type) == acc_b,
                    ChatMessage.receiver_id == data.user_id,
                    func.lower(ChatMessage.receiver_account_type) == acc_a,
                ),
            ),
        )
    )

    # 4. Delete thread
    await db.execute(
        delete(ChatPrivateThread).where(
            or_(
                and_(
                    ChatPrivateThread.user_a_id == data.user_id,
                    func.lower(ChatPrivateThread.user_a_account_type) == acc_a,
                    ChatPrivateThread.user_b_id == data.target_id,
                    func.lower(ChatPrivateThread.user_b_account_type) == acc_b,
                ),
                and_(
                    ChatPrivateThread.user_a_id == data.target_id,
                    func.lower(ChatPrivateThread.user_a_account_type) == acc_b,
                    ChatPrivateThread.user_b_id == data.user_id,
                    func.lower(ChatPrivateThread.user_b_account_type) == acc_a,
                ),
            )
        )
    )
    await db.commit()
    return {"ok": True}

@router.get("/history")
async def private_history(
    request: Request,
    user_a: str,
    user_b: str,
    gmail_b: str,
    gmail_a: str,
    account_type_a: str,
    account_type_b: str,
    reader_id: str,
    reader_account_type: str | None = None,
    limit: int = 30,        # ✅ new
    offset: int = 0,        # ✅ new
    db: AsyncSession = Depends(get_session),
):
    await verify_token(request)
    acc_a = _norm_acc_type(account_type_a)
    acc_b = _norm_acc_type(account_type_b)

    # កំណត់អ្នកផ្ញើដែល reader កំពុងអានសារពីគេ
    if reader_id == user_a:
        sender_id = user_b
        sender_acc = acc_b
        resolved_reader_acc = _norm_acc_type(reader_account_type) or acc_a
    else:
        sender_id = user_a
        sender_acc = acc_a
        resolved_reader_acc = _norm_acc_type(reader_account_type) or acc_b

    pair_filter = or_(
        and_(
            ChatMessage.sender_id == user_a,
            func.lower(ChatMessage.sender_account_type) == acc_a,
            ChatMessage.receiver_id == user_b,
            func.lower(ChatMessage.receiver_account_type) == acc_b,
        ),
        and_(
            ChatMessage.sender_id == user_b,
            func.lower(ChatMessage.sender_account_type) == acc_b,
            ChatMessage.receiver_id == user_a,
            func.lower(ChatMessage.receiver_account_type) == acc_a,
        ),
    )

    limit = max(1, min(limit, 100))
    offset = max(0, offset)

    latest_rows = (
        await db.scalars(
            select(ChatMessage)
            .where(ChatMessage.message_type == "private", pair_filter)
            .order_by(desc(ChatMessage.id))
            .limit(limit)
            .offset(offset)
        )
    ).all()
    rows = list(reversed(latest_rows))

    # ទាញ Profile សម្រាប់គណនីទាំងពីរ (id + account_type)
    profiles = (
        await db.scalars(
            select(PersonalInfo).where(
                or_(
                    and_(
                        PersonalInfo.gmail == gmail_a,
                        func.lower(PersonalInfo.account_type) == acc_a,
                    ),
                    and_(
                        PersonalInfo.gmail == gmail_b,
                        func.lower(PersonalInfo.account_type) == acc_b,
                    ),
                )
            )
        )
    ).all()

    profile_map: dict[tuple[str, str], str] = {
        (str(p.gmail), _norm_acc_type(p.account_type)): (p.profile or "")
        for p in profiles
    }

    returned_ids = [r.id for r in rows]

    if returned_ids:
        await db.execute(
            update(ChatMessage)
            .where(
                ChatMessage.id.in_(returned_ids),
                ChatMessage.message_type == "private",
                ChatMessage.sender_id == sender_id,
                func.lower(ChatMessage.sender_account_type) == sender_acc,
                ChatMessage.receiver_id == reader_id,
                func.lower(ChatMessage.receiver_account_type) == resolved_reader_acc,
                ChatMessage.is_read.is_(False),
            )
            .values(is_read=True)
        )
        await db.commit()

    result = []
    for r in rows:
        offset_user = await _resolve_offset_user(db, r.sender_id, r.sender_account_type)
        try:
            # ✅ parse ISO time (UTC) ពី DB
            sent_utc = datetime.fromisoformat(r.created_at_iso)
            if sent_utc.tzinfo is None:
                sent_utc = sent_utc.replace(tzinfo=timezone.utc)
            # ✅ convert ទៅ sender's timezone
            tz = timezone(timedelta(seconds=int(offset_user or 0)))
            sent_local = sent_utc.astimezone(tz)
            local_time_str = sent_local.strftime("%d %b %Y (%I:%M %p)")
        except Exception:
            local_time_str = r.created_at or ""
        utc_user = await _resolve_utc(db, r.sender_id, r.sender_account_type)
        resolved_name = await _resolve_user_name(db, r.sender_id, r.sender_account_type)
        sender_acc_norm = _norm_acc_type(r.sender_account_type)
        result.append(
            {
                "id": r.id,
                "sender_id": r.sender_id,
                "sender_name": resolved_name or r.sender_name,
                "receiver_id": r.receiver_id,
                "receiver_account_type": r.receiver_account_type,
                "content": r.content,
                "sender_gmail": r.sender_gmail,
                "created_at": r.created_at,
                "created_at_iso": r.created_at_iso,
                "local_time": local_time_str,
                "offset": int(offset_user or 0),
                "message_type": r.message_type,
                "utc": utc_user,
                "sender_profile": profile_map.get(
                    (str(r.sender_gmail or r.sender_id), sender_acc_norm), ""
                ),
                "sender_account_type": sender_acc_norm if sender_acc_norm else r.sender_account_type,
                "is_read": True
                if (
                    r.sender_id == sender_id
                    and _norm_acc_type(r.sender_account_type) == sender_acc
                    and r.receiver_id == reader_id
                )
                else r.is_read,
            }
        )
    return result


@router.get("/private_unread")
async def private_unread(
    reader_id: str,
    reader_account_type: str,
    db: AsyncSession = Depends(get_session),
):
    reader_id_str = str(reader_id)
    acc_norm = (reader_account_type or "").strip().lower()

    rows = (await db.scalars(
        select(ChatMessage).where(
            ChatMessage.message_type == "private",
            ChatMessage.receiver_id == reader_id_str,
            func.lower(ChatMessage.receiver_account_type) == acc_norm,
            ChatMessage.is_read.is_(False),
        )
    )).all()

    # Group by sender
    counts: dict[str, int] = {}
    for r in rows:
        key = f"{r.sender_id}_{(r.sender_account_type or '').lower()}"
        counts[key] = counts.get(key, 0) + 1

    return {"counts": counts}

@router.get("/last_message")
async def last_chat(
    user_a: str,
    user_b: str,
    account_type_a: str,
    account_type_b: str,
    db: AsyncSession = Depends(get_session),
):
    acc_a = _norm_acc_type(account_type_a)
    acc_b = _norm_acc_type(account_type_b)
    last = (
        await db.scalars(
            select(ChatMessage)
            .where(
                ChatMessage.message_type == "private",
                or_(
                    and_(
                        ChatMessage.sender_id == user_a,
                        func.lower(ChatMessage.sender_account_type) == acc_a,
                        ChatMessage.receiver_id == user_b,
                        func.lower(ChatMessage.receiver_account_type) == acc_b,
                    ),
                    and_(
                        ChatMessage.sender_id == user_b,
                         func.lower(ChatMessage.sender_account_type) == acc_b,
                        ChatMessage.receiver_id == user_a,
                        func.lower(ChatMessage.receiver_account_type) == acc_a,
                    ),
                ),
            )
            .order_by(desc(ChatMessage.id))
        )
    ).first()
   
    if not last:
        return {
            "last_message": "",
            "last_message_at": "",
            "offset": 0,
            "last_sender_id": "",
            "last_sender_account_type": "",
            "is_read": False,
            "offset":0,
            "utc":""
        }
    sender_utc = await _resolve_utc(db, last.sender_id, last.sender_account_type) 
    sender_offset = await _resolve_offset_user(db, last.sender_id, last.sender_account_type)
    return {
        "last_message": last.content,
        "last_message_at": last.created_at_iso or "",
        "last_sender_id": last.sender_id,
        "last_sender_account_type": last.sender_account_type or "",
        "is_read": bool(last.is_read),
        "offset":sender_offset,
        "utc":sender_utc
    }