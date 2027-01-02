from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from Database.database import get_session
from Database.model_application import ChatAddedUser,ChatOnlineUser

from sqlalchemy import func, select
from datetime import datetime,timezone

router = APIRouter()


@router.get("/online_user")
async def online_users(
    gmail: str,
    account_type: str,
    db: AsyncSession = Depends(get_session),
):
    acc_norm  = (account_type or "").strip().lower()
    gmail_norm = (gmail or "").strip().lower()

    all_rows = (await db.scalars(
        select(ChatOnlineUser)
    )).all()

    online_rows = [r for r in all_rows if r.is_online]

    each_user = (await db.scalars(
        select(ChatOnlineUser).where(
            (func.lower(ChatOnlineUser.gmail) == gmail_norm) &
            (func.lower(ChatOnlineUser.account_type) == acc_norm)
        )
    )).first()

    return {
        "online_counted": len(online_rows),
        "each_user_online": [{
            "user_id": each_user.user_id,
            "gmail": each_user.gmail,
            "account_type": each_user.account_type,
            "is_online": bool(each_user.is_online),
            "last_seen": each_user.last_seen,           
        }] if each_user else [],
        "online_users": [
            {
                "user_id": r.user_id,
                "gmail": r.gmail,
                "account_type": r.account_type,
                "is_online": bool(r.is_online),
                "last_seen": r.last_seen,               
                "create_at_iso": r.created_at_iso,
            }
            for r in all_rows
        ],
    }
    
# online user
@router.get("/online_status")
async def online_status(gmail: str, account_type: str,
                        db: AsyncSession = Depends(get_session)):
    added = (await db.scalars(
        select(ChatAddedUser).where(
            (ChatAddedUser.gmail == gmail) &
            (func.lower(ChatAddedUser.account_type) == account_type.lower())
        )
    )).first()

    if not added:
        raise HTTPException(404, "User not found")

    return {
        "user_id": added.user_id,
        "gmail":added.gmail,
        "is_active": bool(added.is_active),
    }


@router.patch("/toggle_online")
async def toggle_online(
    gmail: str,
    account_type: str,
    is_online: bool,
    user_id: str,
    db: AsyncSession = Depends(get_session),
):
    gmail_norm = (gmail or "").strip().lower()
    acc_norm = (account_type or "").strip().lower()

    existing = (await db.scalars(
        select(ChatOnlineUser).where(
            (func.lower(ChatOnlineUser.gmail) == gmail_norm) &
            (func.lower(ChatOnlineUser.account_type) == acc_norm)
        )
    )).first()

    if existing:
        existing.is_online = is_online
        existing.last_seen = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        db.add(existing)
    else:
        db.add(ChatOnlineUser(
            gmail=gmail,
            account_type=account_type,
            user_id=user_id,  
            is_online=is_online,
            last_seen=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
        ))

    await db.commit()
    return {"ok": True, "is_online": is_online}