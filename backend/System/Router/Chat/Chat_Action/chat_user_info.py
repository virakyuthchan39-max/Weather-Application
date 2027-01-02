from fastapi import APIRouter, Depends,Request
from sqlmodel import select,func,desc
from sqlmodel.ext.asyncio.session import AsyncSession
from Database.database import get_session
from Database.model_application import ChatAddedUser,ChatOnlineUser,PersonalInfo,ChatMessage,ChatUserFriends
from .chat_private import verify_token
router = APIRouter(prefix="/chat")

@router.get("/users")
async def get_chat_users(
    request: Request,
    
    user_id: str,
    account_type: str | None = None,
    db: AsyncSession = Depends(get_session),
):
    await verify_token(request)
    conditions = [ChatUserFriends.owner_id == user_id]
    if account_type and account_type.strip():
        conditions.append(
            func.lower(ChatUserFriends.owner_account_type) == account_type.strip().lower()
        )
    friends = (await db.scalars(
        select(ChatUserFriends).where(*conditions)
    )).all()

    # bulk-load PersonalInfo
    gmails = list({(f.friend_gmail or "").lower() for f in friends if f.friend_gmail})
    acc_types = list({(f.friend_account_type or "").lower() for f in friends if f.friend_account_type})
    personal_map = {}
    if gmails:
        p_conditions = [func.lower(PersonalInfo.gmail).in_(gmails)]
        if acc_types:
            p_conditions.append(func.lower(PersonalInfo.account_type).in_(acc_types))
        personals = (await db.scalars(
            select(PersonalInfo).where(*p_conditions)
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
      
        # check does user block that user
        reverse_block = (await db.scalars(
                select(ChatUserFriends).where(
                    (ChatUserFriends.owner_id == f.friend_id) &
                    (func.lower(ChatUserFriends.owner_account_type) == f.friend_account_type.lower()) &
                    (ChatUserFriends.friend_id == user_id) &
                    (func.lower(ChatUserFriends.friend_account_type) == account_type.lower()) &
                    (ChatUserFriends.is_block == True)
                )
            )).first()
        # ✅ update stale row in DB
        if personal and personal.full_name and f.friend_name != personal.full_name:
            f.friend_name = personal.full_name
            db.add(f)
            dirty = True
        rows = (await db.scalars(
            select(ChatOnlineUser).where((ChatOnlineUser.gmail == f.friend_gmail) & (func.lower(ChatOnlineUser.account_type) == f.friend_account_type.lower()))
        )).all()
        result.append({
            "user_id": f.friend_id,
            "user_name": current_name,
            "profile": personal.profile if personal and personal.profile else "",
            "gmail": f.friend_gmail,
            "is_online": (r.is_online if (r.is_online == True) else False 
                          for r in rows),
            "account_type": f.friend_account_type,
            "offset": int(personal.offset or 0) if personal else 0,   # ✅
            "utc": personal.utc if personal else "",
            "is_block": f.is_block if f.is_block else False,
            "is_blocked_by": reverse_block is not None,   
        
        })

    if dirty:
        await db.commit()
    return result


@router.get("/user_info")
async def get_user_info(
    request: Request,
    user_id: str,
    sender_id: str,
    user_account_type: str,
    gmail: str,
    account_type: str,
    db: AsyncSession = Depends(get_session),
):
    await verify_token(request)

    acc_norm = (account_type or "").strip().lower()
    user_acc_norm = (user_account_type or "").strip().lower()
    gmail_norm = (gmail or "").strip().lower()
    user_id_str = str(user_id)
    sender_id_str = str(sender_id or "")

    added = (await db.scalars(
        select(ChatAddedUser).where(
            (func.lower(ChatAddedUser.gmail) == gmail_norm) &
            (func.lower(ChatAddedUser.account_type) == acc_norm)
        )
    )).first()

    personal = None
    if added and added.gmail:
        personal = (await db.scalars(
            select(PersonalInfo).where(
                (func.lower(PersonalInfo.gmail) == func.lower(added.gmail)) &
                (func.lower(PersonalInfo.account_type) == func.lower(added.account_type))
            )
        )).first()


    if not personal:
        rows_sender = (await db.scalars(
            select(ChatMessage)
            .where(
                (ChatMessage.sender_id == sender_id_str) &
                (func.lower(ChatMessage.sender_account_type) == acc_norm)
            )
            .order_by(desc(ChatMessage.id))
            .limit(1)
        )).all()

        if rows_sender:
            r = rows_sender[0]
            result = {
                "user_id":sender_id_str,
                "user_name": r.sender_name or "Unknown",
                "gmail": r.sender_gmail or "",
                "account_type": r.sender_account_type or acc_norm,
                "profile": r.sender_profile or "",
                "bio": "",
                "region": "",
                "country_code": "",
                "create_at": "",
                "utc": "",
                "offset": 0,
                "is_add": False,
                "is_active": False,
            }
            return result

        return {
                "user_id": user_id_str,
                "user_name": "Unknown",
                "gmail": gmail_norm,
                "account_type": acc_norm,
                "profile": "",
                "bio": "",
                "region": "",
                "country_code": "",
                "create_at": "",
                "utc": "",
                "offset": 0,
                "is_add": False,
                "is_active": False,
            }

    # ✅ ៣. គណនីនៅរស់ → ប្រើ PersonalInfo
    is_user_add = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == user_id_str) &
            (func.lower(ChatUserFriends.owner_account_type) == user_acc_norm) &
            (ChatUserFriends.friend_id == (added.user_id if added else "")) &
            (func.lower(ChatUserFriends.friend_account_type) == (added.account_type.lower() if added else ""))
        )
    )).first()

    result = {
        "user_id": added.user_id if added else user_id_str,
        "user_name": personal.full_name if personal and personal.full_name else "Unknown",
        "gmail": added.gmail if added else gmail_norm,
        "account_type": added.account_type if added else acc_norm,
        "profile": personal.profile if personal else "",
        "bio": personal.bio if personal else "",
        "region": personal.region if personal else "",
        "country_code": personal.country_code if personal and personal.country_code else "",
        "create_at": personal.change_at if personal else "",
        "utc": personal.utc if personal and personal.utc else "",
        "offset": personal.offset if personal else 0,
        "is_add": is_user_add.is_add if is_user_add else False,
        "is_active": bool(added.is_active if added else False),
    }
    return result














    

    



