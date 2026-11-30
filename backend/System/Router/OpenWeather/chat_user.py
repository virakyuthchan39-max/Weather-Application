from fastapi import APIRouter, Depends, HTTPException,status
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from Database.database import get_session
from Database.model_account import (UserSignIn,GoogleSignIn,GithubSignIn,FacebookSignIn)
from Database.model_application import ChatAddedUser,ChatOnlineUser, ChatPrivateThread, PersonalInfo,ChatMessage,ChatUserFriends,ChatUserPublic
from pydantic import BaseModel
from sqlalchemy import cast, String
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

    result = []
    for f in friends:
        personal = None
        if f.friend_gmail:
            personal = (await db.scalars(
                select(PersonalInfo).where(PersonalInfo.gmail == f.friend_gmail)
            )).first()

        result.append({
            "user_id": f.friend_id,
            "user_name": f.friend_name,
            "profile": personal.profile if personal else "",
            "gmail": f.friend_gmail,
            "account_type": f.friend_account_type,
        })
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
    gmail: str,
    account_type: str,
    db: AsyncSession = Depends(get_session)
):
    q = query.strip()
    if not q:
        return []

    # ១. ស្វែងរកក្នុង Table ទាំង ៤ (កំណត់ limit 15 ដើម្បីកុំឲ្យធ្ងន់ Database)
    models = [
        (UserSignIn, "Regular"),
        (GoogleSignIn, "Google"),
        (GithubSignIn, "Github"),
        (FacebookSignIn, "Facebook"),
    ]

    matched_users = []
    for Model, acc_type in models:
        rows = (await db.scalars(
            select(Model)
            .where(
                (cast(Model.id, String).ilike(f"%{q}%")) |  # បំប្លែង ID ទៅជា String មុនពេល ilike
                (Model.username.ilike(f"%{q}%"))
            )
            .limit(15)
        )).all()

        for r in rows:
            r_acc_type = getattr(r, "account_type", acc_type)
            # រំលងខ្លួនឯងចេញពីលទ្ធផល Search
            if r.gmail == gmail and r_acc_type.lower() == account_type.lower():
                continue
            matched_users.append((r, r_acc_type))

    if not matched_users:
        return []

    gmails = list({r.gmail for r, _ in matched_users if r.gmail})
    personal_map = {}
    if gmails:
        personals = (await db.scalars(
            select(PersonalInfo).where(PersonalInfo.gmail.in_(gmails))
        )).all()
        personal_map = {p.gmail: p for p in personals}
    is_user_add = (await db.scalars(
             select(ChatUserFriends))).all()

    result = []
    for r, r_acc_type in matched_users[:20]:
        personal = personal_map.get(r.gmail)
        result.append({
            "user_id": r.id,
            "user_name": r.username,
            "account_type": r_acc_type,
            "profile": personal.profile if (personal and personal.profile) else "",
            "gmail": r.gmail,
            "region": personal.region if (personal and personal.region) else "",
            "is_add": (item.is_add for item in is_user_add),   
        })

    return result

@router.get("/search_friend")
async def search_friend(
    query: str,
    user_id: str,
    db: AsyncSession = Depends(get_session)
):
    q = query.lower().strip()
    if not q:
        return []

    rows = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == user_id) &
            (
                (ChatUserFriends.friend_id.ilike(f"%{q}%")) |
                (ChatUserFriends.friend_name.ilike(f"%{q}%"))
            )
        )
    )).all()

    if not rows:
        return []

    gmails = list({r.friend_gmail for r in rows if r.friend_gmail})
    personal_map = {}
    if gmails:
        personals = (await db.scalars(
            select(PersonalInfo).where(PersonalInfo.gmail.in_(gmails))
        )).all()
        personal_map = {p.gmail: p for p in personals}
    is_user_add = (await db.scalars(
            select(ChatUserFriends))).all()
    result = []
    for r in rows:
        personal = personal_map.get(r.friend_gmail)
        result.append({
            "user_id": r.friend_id,
            "user_name": r.friend_name,
            "profile": personal.profile if (personal and personal.profile) else "",
            "gmail": r.friend_gmail,
            "account_type": r.friend_account_type,
            "region": personal.region if (personal and getattr(personal, "region", None)) else "",
            "is_add": (item.is_add for item in is_user_add),      
            
        })
    return result

@router.post("/add")
async def add_user(data: AddUserRequest, db: AsyncSession = Depends(get_session)):
    if data.user_id == data.target_id:
        raise HTTPException(400, "Cannot add yourself")

    # 1. already a friend?
    already = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == data.user_id) &
            (ChatUserFriends.friend_id == data.target_id)
        )
    )).first()
    if already:
        return {"ok": True}

    # 2. is the target already in the chat directory?
    target = (await db.scalars(
        select(ChatAddedUser).where(ChatAddedUser.user_id == data.target_id)
    )).first()

    # 3. if not, look up in the 4 auth tables and auto-register
    if not target:
        auth_models = [
            (UserSignIn, "Regular"),
            (GoogleSignIn, "Google"),
            (GithubSignIn, "Github"),
            (FacebookSignIn, "Facebook"),
        ]

        found = None
        found_type = ""
        for Model, acc_type in auth_models:
            row = (await db.scalars(
                select(Model).where(cast(Model.id, String) == str(data.target_id))
            )).first()
            if row:
                found = row
                found_type = getattr(row, "account_type", acc_type)
                break

        if not found:
            raise HTTPException(404, "Target user not found")

        # auto-create the ChatAddedUser row
        target = ChatAddedUser(
            user_id=str(found.id),
            user_name=found.username or "",
            gmail=found.gmail or "",
            account_type=found_type,
        )
        db.add(target)
        await db.commit()
        await db.refresh(target)

    # 4. create the friendship row
    db.add(ChatUserFriends(
        owner_id=data.user_id,
        friend_id=target.user_id,
        friend_name=target.user_name,
        friend_gmail=target.gmail,
        friend_account_type=target.account_type,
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

    friend = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == data.user_id) &
            (ChatUserFriends.friend_id == data.target_id)
        )
    )).first()
    rows = (await db.scalars(
        select(ChatMessage).where(
            ChatMessage.message_type == "private",
            (
                ((ChatMessage.sender_id == data.user_id) & (ChatMessage.receiver_id == data.target_id)) |
                ((ChatMessage.sender_id == data.target_id) & (ChatMessage.receiver_id == data.user_id))
            )
        )
    )).all()
    if friend:
        await db.delete(friend)
        for r in rows: await db.delete(r)
        await db.commit()

    return {"ok": True}


# 5. Private history
@router.get("/history")
async def private_history(user_a: str, user_b: str, db: AsyncSession = Depends(get_session)):
    rows = (await db.scalars(
        select(ChatMessage).where(
            ChatMessage.message_type == "private",
            (
                ((ChatMessage.sender_id == user_a) & (ChatMessage.receiver_id == user_b)) |
                ((ChatMessage.sender_id == user_b) & (ChatMessage.receiver_id == user_a))
            )
        ).order_by(ChatMessage.created_at)
    )).all()
    return [
        {
            "id": r.id,
            "sender_id": r.sender_id,
            "sender_name": r.sender_name,
            "receiver_id": r.receiver_id,
            "content": r.content,
            "created_at": r.created_at,
            "sender_profile": r.sender_profile,             
            "sender_account_type": r.sender_account_type,  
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
        select(PersonalInfo).where(PersonalInfo.gmail == added.gmail)
    )).first()
    return personal.profile if personal else ""


@router.get("/public_history")
async def public_history(db: AsyncSession = Depends(get_session)):
    rows = (await db.scalars(
        select(ChatMessage)
        .where(ChatMessage.message_type == "public")
        .order_by(ChatMessage.created_at)
    )).all()
  
    result = []
    for r in rows:
        profile = await _resolve_profile(db, r.sender_id)
        result.append({
            "id": r.id,
            "sender_id": r.sender_id,
            "sender_name": r.sender_name,
            "content": r.content,
            "created_at": r.created_at,
            "sender_profile": profile,              
            "sender_account_type": r.sender_account_type,    
                 
        })
    return result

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
                (PersonalInfo.account_type == added.account_type.title())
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
        "user_name": added.user_name,
        "gmail": added.gmail,
        "account_type": added.account_type,
        "profile": personal.profile if personal else "",
        "bio": personal.bio if personal else "",
        "region": personal.region if personal else "",
        "create_at": personal.change_at if personal else "",
        "is_add": is_user_add.is_add if is_user_add else False
    }