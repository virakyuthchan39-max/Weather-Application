from fastapi import APIRouter, Depends, HTTPException,status
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from Database.database import get_session
from Database.model_application import ChatAddedUser, ChatPrivateThread, PersonalInfo,ChatMessage
from pydantic import BaseModel
from Security.Encryption.refresh_token import (
    get_current_user,
    decode_token,
    blacklist_token,
    bearer_scheme,
)
from fastapi.security import HTTPAuthorizationCredentials
router = APIRouter(prefix="/chat")

class AddUserRequest(BaseModel):
    user_id: str
    target_id: str

# 1. Get chat users list
@router.get("/users")
async def get_chat_users(user_id: str, db: AsyncSession = Depends(get_session)):
    rows = (await db.scalars(
        select(ChatAddedUser).where(ChatAddedUser.user_id != user_id)
    )).all()
    
    result = []
    for r in rows:
        # ទាញយក profile ពី PersonalInfo ដោយប្រើ gmail
        personal = None
        if r.gmail: 
            personal = (await db.scalars(
                select(PersonalInfo).where(PersonalInfo.gmail == r.gmail)
            )).first()
        
        result.append({
            "user_id": r.user_id,
            "user_name": r.user_name,
            "profile": personal.profile if personal else "",  # ✅ បញ្ជូន profile
            "gmail": r.gmail,  # ✅ បញ្ជូន gmail ដើម្បី Debug
        })
    return result

# 2. Search users (by name or ID)
@router.get("/search")
async def search_users(query: str, db: AsyncSession = Depends(get_session)):
    q = query.lower().strip()
    rows = (await db.scalars(
        select(ChatAddedUser).where(
            (ChatAddedUser.user_id.ilike(f"%{q}%")) |
            (ChatAddedUser.user_name.ilike(f"%{q}%"))
        )
    )).all()
    
    result = []
    for r in rows:
        personal = None
        if r.gmail:
            personal = (await db.scalars(
                select(PersonalInfo).where(PersonalInfo.gmail == r.gmail)
            )).first()
        
        result.append({
            "user_id": r.user_id,
            "user_name": r.user_name,
            "profile": personal.profile if personal else "",
            "gmail": r.gmail,
        })
    return result


# 3. Add user to chat list
@router.post("/add")
async def add_user(data: AddUserRequest, db: AsyncSession = Depends(get_session)):
    existing = (await db.scalars(
        select(ChatAddedUser).where(ChatAddedUser.user_id == data.target_id)
    )).first()
    if not existing:
        raise HTTPException(404, "Target user not found")
    return {"ok": True}


# 4. Delete user from chat list
@router.delete("/delete")
async def delete_user(
    data: AddUserRequest,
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
  
      # Add token to Redis blacklist
    await blacklist_token(token)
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
        }
        for r in rows
    ]


# 6. Public history
@router.get("/public_history")
async def public_history(db: AsyncSession = Depends(get_session)):
    rows = (await db.scalars(
        select(ChatMessage).where(ChatMessage.message_type == "public").order_by(ChatMessage.created_at)
    )).all()
    return [
        {
            "id": r.id,
            "sender_id": r.sender_id,
            "sender_name": r.sender_name,
            "content": r.content,
            "created_at": r.created_at,
        }
        for r in rows
    ]