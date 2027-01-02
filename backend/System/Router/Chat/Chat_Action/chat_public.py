from fastapi import APIRouter, Depends,Request
from sqlmodel import select, update
from sqlmodel.ext.asyncio.session import AsyncSession
from Database.database import get_session
from Database.model_application import PublicMessageRead,ChatMessage,ChatUserPublic
from pydantic import BaseModel

from sqlalchemy import func,select, desc
from datetime import datetime,timezone,timedelta
from .chat_private import (
    verify_token,_resolve_offset_user,_resolve_user_name,
    _resolve_utc,_resolve_user_profile,_norm_acc_type
)
router = APIRouter()

class PublicMuteRequest(BaseModel):
    user_id: str
    mute: bool
    account_type: str


@router.get("/public_history")
async def public_history(
    request:Request,
    reader_id: str,
    reader_account_type: str,
    limit: int = 30,       
    offset: int = 0, 
    db: AsyncSession = Depends(get_session),
):
    await verify_token(request)
   
    limit = max(1, min(limit, 100))
    offset = max(0, offset)

    latest_rows = (
        await db.scalars(
            select(ChatMessage)
            .where(ChatMessage.message_type == "public")
            .order_by(desc(ChatMessage.id))
            .limit(limit)
            .offset(offset)
        )
    ).all()
    rows = list(reversed(latest_rows))   # oldest → newest

    if not rows:
        return []

    ids = [r.id for r in rows]

    # ✅ រកសារដែល reader អានរួច
    existing = (await db.scalars(
        select(PublicMessageRead).where(
            PublicMessageRead.reader_id == reader_id,
            func.lower(PublicMessageRead.reader_account_type) == reader_account_type.lower(),
            PublicMessageRead.message_id.in_(ids),
        )
    )).all()
    already_read = {e.message_id for e in existing}

    # ✅ បង្កើត row សម្រាប់សារដែល reader មិនទាន់អាន (មិនរាប់សារខ្លួនឯង)
    new_rows: list[PublicMessageRead] = []
    for r in rows:
        if str(r.sender_id) == str(reader_id):
            continue
        if r.id in already_read:
            continue
        new_rows.append(PublicMessageRead(
            message_id=r.id,
            reader_id=reader_id,
            reader_account_type=reader_account_type,
        ))

    if new_rows:
        db.add_all(new_rows)
        await db.commit()

        # ✅ re-read after inserts
        existing = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.reader_id == reader_id,
                func.lower(PublicMessageRead.reader_account_type) == reader_account_type.lower(),
                PublicMessageRead.message_id.in_(ids),
            )
        )).all()
        already_read = {e.message_id for e in existing}

    # ✅ រកសារខ្លួនឯងដែលមានអ្នកផ្សេងអាន (bulk query)
    own_ids = [r.id for r in rows if str(r.sender_id) == str(reader_id)]
    if own_ids:
        other_reads = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.message_id.in_(own_ids),
                PublicMessageRead.reader_id != str(reader_id),
                func.lower(PublicMessageRead.reader_account_type) != reader_account_type.lower(),
            )
        )).all()
        read_by_others = {o.message_id for o in other_reads}

    # ✅ build result — គណនា offset/utc/local_time ក្នុង loop
    result = []
    for r in rows:
        offset_user = await _resolve_offset_user(db, r.sender_id, r.sender_account_type)
        utc_user = await _resolve_utc(db, r.sender_id, r.sender_account_type)

        try:
            sent_utc = datetime.fromisoformat(r.created_at_iso) if r.created_at_iso else None
            if sent_utc is None:
                local_time_str = r.created_at or ""
            else:
                if sent_utc.tzinfo is None:
                    sent_utc = sent_utc.replace(tzinfo=timezone.utc)
                tz = timezone(timedelta(seconds=int(offset_user or 0)))
                local_time_str = sent_utc.astimezone(tz).strftime("%d %b %Y (%I:%M %p)")
        except Exception:
            local_time_str = r.created_at or ""

        sender_name = await _resolve_user_name(db, r.sender_id, r.sender_account_type)
        sender_profile = await _resolve_user_profile(db, r.sender_id, r.sender_account_type)

        # ✅ is_read ត្រឹមត្រូវ
        if str(r.sender_id) == str(reader_id):
            is_read_flag = r.id in read_by_others
        else:
            is_read_flag = r.id in already_read

        result.append({
            "id": r.id,
            "sender_id": r.sender_id,
            "sender_name": sender_name if sender_name else r.sender_name,
            "content": r.content,
            "created_at": r.created_at,
            "created_at_iso": r.created_at_iso,
            "sender_profile": sender_profile if sender_profile else r.sender_profile,
            "sender_account_type": r.sender_account_type,
            "sender_gmail": r.sender_gmail,
            "local_time": local_time_str,
            "utc": utc_user or "",
            "offset": int(offset_user or 0),
            "is_read": is_read_flag,
            "message_type": r.message_type,
        })

    return result

# user public muted
@router.get("/public_mute")
async def get_public_mute(user_id: str,account_type:str, db: AsyncSession = Depends(get_session)):
    row = (await db.scalars(
        select(ChatUserPublic).where((ChatUserPublic.owner_id == user_id) & (func.lower(ChatUserPublic.owner_account_type) == account_type.lower()))
    )).first()
    if not row:
        return {"public_muted": False}
    return {"public_muted": row.public_muted}

@router.patch("/public_mute")
async def set_public_mute(data: PublicMuteRequest, db: AsyncSession = Depends(get_session)):
    row = (await db.scalars(
        select(ChatUserPublic).where((ChatUserPublic.owner_id == data.user_id) & (func.lower(ChatUserPublic.owner_account_type) == data.account_type.lower()))
    )).first()

    if not row:
        row = ChatUserPublic(owner_id=data.user_id, public_muted=data.mute,owner_account_type=data.account_type.lower())
        db.add(row)
    else:
        row.public_muted = data.mute
        row.updated_at = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        db.add(row)
    await db.commit()
    return {"ok": True, "public_muted": row.public_muted}




@router.get("/last_public")
async def last_public(
    user_id: str,
    account_type: str,
    db: AsyncSession = Depends(get_session),
):
    acc_norm = _norm_acc_type(account_type)

    last = (
        await db.scalars(
            select(ChatMessage)
            .where(
                ChatMessage.message_type == "public",
                ChatMessage.is_deleted.is_(False),
            )
            .order_by(ChatMessage.id.desc())
        )
    ).first()

    if not last:
        return {
            "last_message": "",
            "last_message_at": "",
            "last_sender_id": "",
            "last_sender_account_type": "",
            "last_sender_name": "",
            "is_read": True,
            "offset": 0
        }
 
    is_mine = (last.sender_id == user_id and _norm_acc_type(last.sender_account_type) == acc_norm)

    if is_mine:
        read = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.message_id == last.id,
                PublicMessageRead.reader_id != last.sender_id,   # ✅ អ្នកផ្សេង
                func.lower(PublicMessageRead.reader_account_type) != account_type.lower()
            ).limit(1)
        )).first()
        is_read = read is not None
    else:
        read = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.message_id == last.id,
                PublicMessageRead.reader_id == user_id,
                func.lower(PublicMessageRead.reader_account_type) == account_type.lower()
            )
        )).first()
        is_read = read is not None

    resolved_name = await _resolve_user_name(
        db, last.sender_id, last.sender_account_type
    )
    sender_offset = await _resolve_offset_user(db, last.sender_id, last.sender_account_type)
    return {
        "last_message": last.content,
        "last_message_at": last.created_at_iso,
        "last_sender_id": last.sender_id,
        "last_sender_account_type": last.sender_account_type,
        "last_sender_name": resolved_name if resolved_name else last.sender_name,
        "is_read": is_read,
        "offset":sender_offset
    }

@router.get("/public_unread")
async def public_unread(
    reader_id: str,
    reader_account_type: str,
    db: AsyncSession = Depends(get_session),
):
    reader_id_str = str(reader_id)
    acc_norm = (reader_account_type or "").strip().lower()

    # សារ public ទាំងអស់ (មិនរាប់សារខ្លួនឯង)
    public_msgs = (await db.scalars(
        select(ChatMessage.id).where(
            ChatMessage.message_type == "public",
            ChatMessage.sender_id != reader_id_str,
        )
    )).all()

    if not public_msgs:
        return {"count": 0}

    read_rows = (await db.scalars(
        select(PublicMessageRead.message_id).where(
            PublicMessageRead.reader_id == reader_id_str,
            func.lower(PublicMessageRead.reader_account_type) == acc_norm,
            PublicMessageRead.message_id.in_(public_msgs),
        )
    )).all()

    read_set = set(read_rows)
    unread_count = sum(1 for mid in public_msgs if mid not in read_set)

    return {"count": unread_count}
