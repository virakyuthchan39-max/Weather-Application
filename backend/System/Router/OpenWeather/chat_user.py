from fastapi import APIRouter, Depends, HTTPException,status
from sqlmodel import select, update
from sqlmodel.ext.asyncio.session import AsyncSession
from Database.database import get_session
from Database.model_application import ChatAddedUser,ChatOnlineUser,PublicMessageRead,ChatPrivateThread, PersonalInfo,ChatMessage,ChatUserFriends,ChatUserPublic
from pydantic import BaseModel
from sqlalchemy import cast, String,func
from datetime import datetime,timezone
from Security.Encryption.refresh_token import (
    get_current_user,
    decode_token,
    blacklist_token,
    bearer_scheme,
)

from fastapi.security import HTTPAuthorizationCredentials
router = APIRouter(prefix="/chat")

class MuteRequest(BaseModel):
    user_id: str
    target_id: str
    mute: bool

class ClearRequest(BaseModel):
    user_id: str
    target_id: str
    
class AddUserRequest(BaseModel):
    user_id: str
    target_id: str


class PublicMuteRequest(BaseModel):
    user_id: str
    mute: bool
class DeleteFriendRequest(BaseModel):
    user_id: str
    target_id: str
    account_type:str
    
@router.get("/users")
async def get_chat_users(user_id: str, db: AsyncSession = Depends(get_session)):
    friends = (await db.scalars(
        select(ChatUserFriends).where(ChatUserFriends.owner_id == user_id)
    )).all()

    # bulk-load PersonalInfo
    gmails = list({(f.friend_gmail or "").lower() for f in friends if f.friend_gmail})
    personal_map = {}
    if gmails:
        personals = (await db.scalars(
            select(PersonalInfo).where(func.lower(PersonalInfo.gmail).in_(gmails))
        )).all()
        personal_map = {
            ((p.gmail or "").lower(), (p.account_type or "").lower()): p
            for p in personals
        }

    result = []
    dirty = False
    for f in friends:
        personal = personal_map.get(
            ((f.friend_gmail or "").lower(), (f.friend_account_type or "").lower())
        )
        current_name = (personal.full_name if personal and personal.full_name else f.friend_name) or ""

        # ✅ update stale row in DB
        if personal and personal.full_name and f.friend_name != personal.full_name:
            f.friend_name = personal.full_name
            db.add(f)
            dirty = True

        result.append({
            "user_id": f.friend_id,
            "user_name": current_name,
            "profile": personal.profile if personal and personal.profile else "",
            "gmail": f.friend_gmail,
            "account_type": f.friend_account_type,
        })

    if dirty:
        await db.commit()

    return result

@router.get("/online_user")
async def online_users(db: AsyncSession = Depends(get_session)):
    rows = (await db.scalars(select(ChatOnlineUser))).all()
    return {"online_counted": len(rows)}

# mute user
@router.patch("/mute")
async def toggle_mute(data: MuteRequest, db: AsyncSession = Depends(get_session)):
    row = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == data.user_id) &
            (ChatUserFriends.friend_id == data.target_id)
        )
    )).first()
    if not row:
        raise HTTPException(404, "Friend not found")
    row.is_mute = data.mute
    db.add(row)
    await db.commit()
    return {"ok": True, "is_mute": row.is_mute}
# clear history
@router.post("/clear_history")
async def clear_history(data: ClearRequest, db: AsyncSession = Depends(get_session)):
    current = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")

    rows = (await db.scalars(
        select(ChatMessage).where(
            ChatMessage.message_type == "private",
            (
                ((ChatMessage.sender_id == data.user_id) & (ChatMessage.receiver_id == data.target_id)) |
                ((ChatMessage.sender_id == data.target_id) & (ChatMessage.receiver_id == data.user_id))
            )
        )
    )).all()
    for r in rows:
        await db.delete(r)

    row = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == data.user_id) &
            (ChatUserFriends.friend_id == data.target_id)
        )
    )).first()
    if row:
        row.last_clear_at = current
        db.add(row)

    await db.commit()
    return {"ok": True}

@router.get("/search")
async def search_users(
    query: str,
    user_id: str,
    gmail: str,
    account_type: str,
    db: AsyncSession = Depends(get_session)
):
    q = query.strip()
    if not q:
        return []

    q_lower = q.lower()

    # 1. find current names from PersonalInfo
    name_matches = (await db.scalars(
        select(PersonalInfo).where(PersonalInfo.full_name.ilike(f"%{q}%"))
    )).all()

    # 2. candidate rows from ChatAddedUser (by id, stale name, or gmail of new names)
    name_gmails = list({p.gmail for p in name_matches if p.gmail})
    where_parts = [
        cast(ChatAddedUser.user_id, String).ilike(f"%{q}%"),
        ChatAddedUser.user_name.ilike(f"%{q}%"),
    ]
    if name_gmails:
        where_parts.append(ChatAddedUser.gmail.in_(name_gmails))

    from sqlalchemy import or_
    rows = (await db.scalars(
        select(ChatAddedUser).where(or_(*where_parts)).limit(50)
    )).all()

    if not rows:
        return []

    # 3. bulk-load PersonalInfo
    gmails = list({r.gmail for r in rows if r.gmail})
    personal_map = {}
    if gmails:
        personals = (await db.scalars(
            select(PersonalInfo).where(PersonalInfo.gmail.in_(gmails))
        )).all()
        personal_map = {(p.gmail.lower(), (p.account_type or "").lower()): p for p in personals}

    # 4. filter out self + build matched
    matched = []
    for r in rows:
        # ✅ SKIP SELF — by unique chat user_id AND by gmail (covers all account types)
        if str(r.user_id) == str(user_id):
            continue
        if r.gmail and gmail and r.gmail.lower() == gmail.lower():
            continue

        personal = personal_map.get(((r.gmail or "").lower(), (r.account_type or "").lower()))
        current_name = (personal.full_name if personal and personal.full_name else r.user_name) or ""

        # match against user_id, current name, or stale name
        if (
            q_lower in str(r.user_id).lower()
            or q_lower in current_name.lower()
            or q_lower in (r.user_name or "").lower()
        ):
            matched.append((r, personal, current_name))

    # 5. bulk-load friendships (one query instead of N)
    friend_rows = (await db.scalars(
        select(ChatUserFriends).where(ChatUserFriends.owner_id == user_id)
    )).all()
    friend_ids = {str(f.friend_id) for f in friend_rows}

    # 6. build result
    result = []
    for r, personal, current_name in matched[:20]:
        result.append({
            "user_id": r.user_id,
            "user_name": current_name,
            "account_type": r.account_type,
            "profile": personal.profile if personal and personal.profile else "",
            "gmail": r.gmail,
            "region": personal.region if personal and personal.region else "",
            "is_add": str(r.user_id) in friend_ids,
        })

    return result

@router.get("/search_friend")
async def search_friend(
    query: str,
    user_id: str,
    db: AsyncSession = Depends(get_session)
):
    q = query.strip().lower()
    if not q:
        return []

    # 1. រកតែក្នុងមិត្តភក្តិរបស់អ្នកប្រើនេះ
    friends = (await db.scalars(
        select(ChatUserFriends).where(
            ChatUserFriends.owner_id == user_id,
            (
                ChatUserFriends.friend_id.ilike(f"%{q}%") |
                ChatUserFriends.friend_name.ilike(f"%{q}%")
            )
        ).limit(30)
    )).all()

    if not friends:
        return []

    # 2. bulk-load PersonalInfo
    gmails = list({f.friend_gmail for f in friends if f.friend_gmail})
    personal_map = {}
    if gmails:
        personals = (await db.scalars(
            select(PersonalInfo).where(PersonalInfo.gmail.in_(gmails))
        )).all()
        personal_map = {(p.gmail, p.account_type.lower()): p for p in personals}

    # 3. build results — ប្រើឈ្មោះថ្មីពី PersonalInfo
    result = []
    for f in friends:
        personal = personal_map.get((f.friend_gmail, (f.friend_account_type or "").lower()))
        current_name = (personal.full_name if personal and personal.full_name else f.friend_name) or ""

        # បើ search term ត្រូវនឹងឈ្មោះថ្មី → រួមបញ្ចូល
        if q and q not in current_name.lower() and q not in (f.friend_id or "").lower():
            continue

        result.append({
            "user_id": f.friend_id,
            "user_name": current_name,
            "profile": personal.profile if personal and personal.profile else "",
            "gmail": f.friend_gmail,
            "account_type": f.friend_account_type,
            "region": personal.region if personal and personal.region else "",
            "is_add": True,
        })
    return result

@router.post("/add")
async def add_user(data: AddUserRequest, db: AsyncSession = Depends(get_session)):
    if data.user_id == data.target_id:
        raise HTTPException(400, "Cannot add yourself")

    target = (await db.scalars(
        select(ChatAddedUser).where(ChatAddedUser.user_id == data.target_id)
    )).first()
    if not target:
        raise HTTPException(404, "Target user not found")

    me = (await db.scalars(
        select(ChatAddedUser).where(ChatAddedUser.user_id == data.user_id)
    )).first()
    if not me:
        raise HTTPException(400, "Your account is not registered in the chat system")

    # 3. forward row
    forward = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == data.user_id) &
            (ChatUserFriends.friend_id == data.target_id)
        )
    )).first()
    if not forward:
        db.add(ChatUserFriends(
            owner_id=data.user_id,
            friend_id=target.user_id,
            friend_name=target.user_name,
            friend_gmail=target.gmail,
            friend_account_type=target.account_type,
        ))
    else:
        forward.friend_name = target.user_name
        db.add(forward)

    # 4. reverse row
    reverse = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == data.target_id) &
            (ChatUserFriends.friend_id == data.user_id)
        )
    )).first()
    if not reverse:
        db.add(ChatUserFriends(
            owner_id=target.user_id,
            friend_id=me.user_id,
            friend_name=me.user_name,
            friend_gmail=me.gmail,
            friend_account_type=me.account_type,
        ))

    await db.commit()
    return {"ok": True}

@router.delete("/delete_private")
async def delete_user(
    data: DeleteFriendRequest,
    db: AsyncSession = Depends(get_session),
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            detail="Not authenticated.",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    token = credentials.credentials
    try:
        await decode_token(token, expected_type="access")
    except HTTPException:
        raise

    await blacklist_token(token)

    forward = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == data.user_id) &
            (ChatUserFriends.friend_id == data.target_id)
        )
    )).first()
    if forward:
        await db.delete(forward)
    delete_private_messages = (await db.scalars(select(ChatMessage).where(
        ChatMessage.message_type == "private",
        (
            ((ChatMessage.sender_id == data.user_id) & (ChatMessage.receiver_id == data.target_id)) |
            ((ChatMessage.sender_id == data.target_id) & (ChatMessage.receiver_id == data.user_id))
        )
    ))).all()
    if delete_private_messages:
        for message in delete_private_messages: await db.delete(message)
    reverse = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == data.target_id) &
            (ChatUserFriends.friend_id == data.user_id)
        )
    )).first()
    if reverse:
        await db.delete(reverse)

    await db.commit()
    return {"ok": True}


# 5. Private history
@router.get("/history")
async def private_history(user_a: str, user_b: str,account_type:str,gmail:str,reader_id: str, db: AsyncSession = Depends(get_session)):
   
    sender_id = user_b if reader_id == user_a else user_a
    rows = (await db.scalars(
        select(ChatMessage).where(
            ChatMessage.message_type == "private",
            (
                ((ChatMessage.sender_id == user_a) & (ChatMessage.receiver_id == user_b)) |
                ((ChatMessage.sender_id == user_b) & (ChatMessage.receiver_id == user_a))
            )
        ).order_by(ChatMessage.id)
    )).all()
    profile_sender = (await db.scalars(
        select(PersonalInfo).where((PersonalInfo.gmail == gmail) & (PersonalInfo.account_type == account_type.capitalize()))
    )).first()
    await db.execute(
            update(ChatMessage)
            .where(
                ChatMessage.message_type == "private",
                ChatMessage.sender_id == sender_id,
                ChatMessage.receiver_id == reader_id,
                ChatMessage.is_read == False,
            )
            .values(is_read=True)
        )
    await db.commit()
    return [
        {
            "id": r.id,
            "sender_id": r.sender_id,
            "sender_name": await _resolve_user_name(db, r.sender_id) if await _resolve_user_name(db, r.sender_id) else r.sender_name,
            "receiver_id": r.receiver_id,
            "content": r.content,
            "sender_gmail": r.sender_gmail,
            "created_at": r.created_at,
            "created_at_iso":r.created_at_iso,
            "sender_profile": profile_sender.profile if profile_sender and profile_sender.profile else "",             
            "sender_account_type": r.sender_account_type,
            "is_read": r.is_read
        }
        for r in rows
    ]

async def _resolve_profile(db, sender_id: str) -> str:
    added = (await db.scalars(
        select(ChatAddedUser).where(ChatAddedUser.user_id == sender_id)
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


async def _resolve_user_name(db, sender_id: str) -> str:
    added = (await db.scalars(
        select(ChatAddedUser).where(ChatAddedUser.user_id == sender_id)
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

@router.get("/public_history")
async def public_history(reader_id: str, db: AsyncSession = Depends(get_session)):
    rows = (await db.scalars(
        select(ChatMessage)
        .where(ChatMessage.message_type == "public")
        .order_by(ChatMessage.id)
    )).all()

    if rows:
        # fetch existing read rows for this reader
        ids = [r.id for r in rows]
        existing = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.reader_id == reader_id,
                PublicMessageRead.message_id.in_(ids),
            )
        )).all()
        already_read = {e.message_id for e in existing}

        # insert read rows for messages the reader hasn't seen yet
        new_rows = []
        for r in rows:
            if r.sender_id == reader_id:          # ignore own messages
                continue
            if r.id in already_read:
                continue
            new_rows.append(PublicMessageRead(message_id=r.id, reader_id=reader_id))

        if new_rows:
            db.add_all(new_rows)
            await db.commit()

        # re-read the set after inserts
        existing = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.reader_id == reader_id,
                PublicMessageRead.message_id.in_(ids),
            )
        )).all()
        already_read = {e.message_id for e in existing}
    else:
        already_read = set()

    return [
        {
            "id": r.id,
            "sender_id": r.sender_id,
            "sender_name": await _resolve_user_name(db, r.sender_id) if await _resolve_user_name(db, r.sender_id) else r.sender_name,
            "content": r.content,
            "created_at": r.created_at,
            "created_at_iso":r.created_at_iso,
            "sender_profile": r.sender_profile,
            "sender_account_type": r.sender_account_type,
            "sender_gmail": r.sender_gmail,
            "is_read": (r.sender_id == reader_id) or (r.id in already_read),
        }
        for r in rows
    ]

# user public muted
@router.get("/public_mute")
async def get_public_mute(user_id: str, db: AsyncSession = Depends(get_session)):
    row = (await db.scalars(
        select(ChatUserPublic).where(ChatUserPublic.owner_id == user_id)
    )).first()
    if not row:
        return {"public_muted": False}
    return {"public_muted": row.public_muted}

@router.patch("/public_mute")
async def set_public_mute(data: PublicMuteRequest, db: AsyncSession = Depends(get_session)):
    row = (await db.scalars(
        select(ChatUserPublic).where(ChatUserPublic.owner_id == data.user_id)
    )).first()

    if not row:
        row = ChatUserPublic(owner_id=data.user_id, public_muted=data.mute)
        db.add(row)
    else:
        row.public_muted = data.mute
        row.updated_at = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        db.add(row)
    await db.commit()
    return {"ok": True, "public_muted": row.public_muted}


#  get the user info
@router.get("/user_info")
async def get_user_info(user_id: str, db: AsyncSession = Depends(get_session)):
    added = (await db.scalars(
        select(ChatAddedUser).where(ChatAddedUser.user_id == user_id)
    )).first()
    if not added:
        raise HTTPException(404, "User not found")

    personal = None
    if added.gmail:
        personal = (await db.scalars(
            select(PersonalInfo).where(
                (PersonalInfo.gmail == added.gmail) &
                (func.lower(PersonalInfo.account_type) == func.lower(added.account_type))
                )
        )).first()
    is_user_add = (await db.scalars(
            select(ChatUserFriends).where(
                (ChatUserFriends.owner_id == user_id) &
                (ChatUserFriends.friend_id == added.user_id)
            )
        )).first()
    return {
        "user_id": added.user_id,
        "user_name": personal.full_name if personal and personal.full_name else added.user_name,
        "gmail": added.gmail,
        "account_type": added.account_type,
        "profile": personal.profile if personal else "",
        "bio": personal.bio if personal else "",
        "region": personal.region if personal else "",
        "create_at": personal.change_at if personal else "",
        "is_add": is_user_add.is_add if is_user_add else False
    }    
@router.get("/last_message")
async def last_chat(user_a: str, user_b: str, db: AsyncSession = Depends(get_session)):
    pair = f"{min(user_a, user_b)}_{max(user_a, user_b)}"

    last = (await db.scalars(
        select(ChatMessage)
        .where(
            ChatMessage.message_type == "private",
            (
                ((ChatMessage.sender_id == user_a) & (ChatMessage.receiver_id == user_b)) |
                ((ChatMessage.sender_id == user_b) & (ChatMessage.receiver_id == user_a))
            )
        )
        .order_by(ChatMessage.id.desc())
    )).first()

    if not last:
        return {
            "last_message": "",
            "last_message_at": "",
            "last_sender_id": "",
            "is_read":False,
        }

    return {
        "last_message": last.content,
        "last_message_at": last.created_at_iso,
        "last_sender_id": last.sender_id,
        "is_read": last.is_read if last else True
    }
    
@router.get("/last_public")
async def last_public(user_id: str, db: AsyncSession = Depends(get_session)):
    last = (await db.scalars(
        select(ChatMessage)
        .where(ChatMessage.message_type == "public")
        .order_by(ChatMessage.id.desc())
    )).first()

    if not last:
        return {
            "last_message": "",
            "last_message_at": "",
            "last_sender_id": "",
            "last_sender_name":"",
            "is_read": True,
        }

    is_mine = last.sender_id == user_id

    if is_mine:
        # has *anyone* read it?
        read = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.message_id == last.id,
            )
        )).first()
        is_read = read is not None
    else:
        # has *this* user read it?
        read = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.message_id == last.id,
                PublicMessageRead.reader_id == user_id,
            )
        )).first()
        is_read = read is not None

    return {
        "last_message": last.content,
        "last_message_at": last.created_at_iso,
        "last_sender_id": last.sender_id,
        "last_sender_name": await _resolve_user_name(db,last.sender_id) if await _resolve_user_name(db,last.sender_id) else last.sender_name,
        "is_read": is_read,
    }  
    
@router.get("/public_reads")
async def public_reads(user_id: str, db: AsyncSession = Depends(get_session)):
    rows = (await db.scalars(
        select(ChatMessage).where(
            ChatMessage.message_type == "public",
            ChatMessage.sender_id == user_id,
        )
    )).all()
    if not rows:
        return []
    
    ids = [r.id for r in rows]
    reads = (await db.scalars(
        select(PublicMessageRead).where(PublicMessageRead.message_id.in_(ids))
    )).all()

    # count of distinct readers per message
    counts: dict[int, set[str]] = {}
    for r in reads:
        counts.setdefault(r.message_id, set()).add(r.reader_id)

    return [
        {
            "message_id": m.id,
            "read_count": len(counts.get(m.id, set())),
            "is_read_by_anyone": bool(counts.get(m.id)),
        }
        for m in rows
    ]