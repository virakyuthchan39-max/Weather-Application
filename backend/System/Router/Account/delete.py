from fastapi import (APIRouter, Depends, status, HTTPException)
from pydantic import BaseModel, Field, EmailStr
from typing import Annotated
from datetime import datetime, timezone
from sqlalchemy import delete, or_, and_ ,select, func   

from sqlmodel.ext.asyncio.session import AsyncSession
from Database.model_account import (UserDelete, UserSignIn, UserLogin,UserLogout)
from Database.model_application import (
    NotificationUser, NotificationMessage, ChatAddedUser, FavoriteCity,
    ChatUserFriends, PersonalInfo, PersonalSong, ChatOnlineUser,
    ChatMessage, ChatPrivateThread, PublicMessageRead,ChatUserPublic
)

from Database.database import get_session

from fastapi.security import HTTPAuthorizationCredentials
from Security.Encryption.refresh_token import (
    decode_token,
    blacklist_token,
    bearer_scheme,
)

router = APIRouter()

class DeleteUserRequest(BaseModel):
    gmail: EmailStr
    account_type: str

class DeleteSchema(BaseModel):
    id: int
    full_name: Annotated[str, Field(default=None, max_length=40, min_length=5)]
    gmail: EmailStr
    account_type: str = "Regular"
    # Fixed: Changed type to str to match the formatted date string, or keep as datetime and format when returning
    delete_at: str
    is_active: Annotated[bool, Field(default=True)]
    role: Annotated[str, Field(default="user")]

class DeleteSchemaResponse(BaseModel):
    detail: Annotated[str, Field(default="This user Delete account successfully! ✅")]
    user_info: DeleteSchema


@router.delete("/deleteAccount", status_code=status.HTTP_200_OK, response_model=DeleteSchemaResponse)
async def Delete_User(
    userAccount: DeleteUserRequest,
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
    db: Annotated[AsyncSession, Depends(get_session)],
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

    acc_norm = (userAccount.account_type or "").strip().lower()

    # 1. Fetch UserSignIn
    final_query = (await db.scalars(
        select(UserSignIn).where(
            (UserSignIn.gmail == userAccount.gmail) &
            (func.lower(UserSignIn.account_type) == acc_norm)
        )
    )).first()
    if not final_query:
        raise HTTPException(
            detail="Cannot find this account in our data! Please try again!",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    user_id    = final_query.id
    user_name  = final_query.username
    user_gmail = final_query.gmail
    user_type  = final_query.account_type
    user_role  = final_query.role
    now = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")

    # 2. Fetch related records
    final_query_added = (await db.scalars(
        select(ChatAddedUser).where(
            (ChatAddedUser.gmail == userAccount.gmail) &
            (func.lower(ChatAddedUser.account_type) == acc_norm)
        )
    )).first()

    final_query_song = (await db.scalars(
        select(PersonalSong).where(
            (PersonalSong.gmail == userAccount.gmail) &
            (func.lower(PersonalSong.account_type) == acc_norm)
        )
    )).first()
    final_query_public = (await db.scalars(
            select(ChatUserPublic).where(
                (ChatUserPublic.owner_id ==  user_id) &
                (func.lower(ChatUserPublic.owner_account_type) == acc_norm)
            )
        )).first()
    final_query_logout = (await db.scalars(
            select(UserLogout).where(
                (UserLogout.gmail == user_gmail) &
                (func.lower(UserLogout.account_type) == acc_norm)
            )
        )).first()  
    if final_query_logout:
        final_query_logout.signin_id = None
        final_query_logout.login_id = None
        await db.add(final_query_logout)
        await db.commit()
    final_query_online = (await db.scalars(
        select(ChatOnlineUser).where(
            (ChatOnlineUser.gmail == userAccount.gmail) &
            (func.lower(ChatOnlineUser.account_type) == acc_norm)
        )
    )).first()

    final_query_personal = (await db.scalars(
        select(PersonalInfo).where(
            (PersonalInfo.gmail == userAccount.gmail) &
            (func.lower(PersonalInfo.account_type) == acc_norm)
        )
    )).first()

    final_query_fav = (await db.scalars(
        select(FavoriteCity).where(
            (FavoriteCity.gmail == userAccount.gmail) &
            (func.lower(FavoriteCity.account_type) == acc_norm)
        )
    )).all()

    final_query_notif = (await db.scalars(
        select(NotificationUser).where(
            (NotificationUser.gmail == userAccount.gmail) &
            (func.lower(NotificationUser.account_type) == acc_norm)
        )
    )).all()

    final_query_notif_mgs = (await db.scalars(
        select(NotificationMessage).where(
            (NotificationMessage.gmail == userAccount.gmail) &
            (func.lower(NotificationMessage.account_type) == acc_norm)
        )
    )).all()

    final_query_Login = (await db.scalars(
        select(UserLogin).where(
            (UserLogin.gmail == userAccount.gmail) &
            (func.lower(UserLogin.account_type) == acc_norm)
        )
    )).first()

    # ✅ 3. លុប Private Messages ទាំងអស់ (ទាំងផ្ញើ និងទទួល)
    user_id_str = str(user_id)
    await db.execute(
        delete(ChatMessage).where(
            ChatMessage.message_type == "private",
            or_(
                and_(
                    ChatMessage.sender_id == user_id_str,
                    func.lower(ChatMessage.sender_account_type) == acc_norm,
                ),
                and_(
                    ChatMessage.receiver_id == user_id_str,
                    func.lower(ChatMessage.receiver_account_type) == acc_norm,
                ),
            ),
        )
    )

    # ✅ 4. លុប PublicMessageRead របស់ user (public read tracking)
    await db.execute(
        delete(PublicMessageRead).where(
            PublicMessageRead.reader_id == user_id_str,
            func.lower(PublicMessageRead.reader_account_type) ==  user_gmail.lower()
        )
    )
    # ✅ 5. លុប ChatUserFriends ទាំងអស់ (owner + friend)
    await db.execute(
        delete(ChatUserFriends).where(
            or_(
                and_(
                    ChatUserFriends.owner_id == user_id_str,
                    func.lower(ChatUserFriends.owner_account_type) == acc_norm,
                ),
                and_(
                    ChatUserFriends.friend_id == user_id_str,
                    func.lower(ChatUserFriends.friend_account_type) == acc_norm,
                ),
            )
        )
    )

    # ✅ 6. លុប ChatPrivateThread ដែលពាក់ព័ន្ធ
    await db.execute(
        delete(ChatPrivateThread).where(
            or_(
                and_(
                    ChatPrivateThread.user_a_id == user_id_str,
                    func.lower(ChatPrivateThread.user_a_account_type) == acc_norm,
                ),
                and_(
                    ChatPrivateThread.user_b_id == user_id_str,
                    func.lower(ChatPrivateThread.user_b_account_type) == acc_norm,
                ),
            )
        )
    )

    # ✅ 7. លុប ChatOnlineUser
    if final_query_online:
        await db.delete(final_query_online)
    if final_query_public: await db.delete(final_query_public)
    # ✅ 8. លុប PersonalSong
    if final_query_song:
        await db.delete(final_query_song)

    # ✅ 9. លុប PersonalInfo
    if final_query_personal:
        await db.delete(final_query_personal)
    if final_query_logout: await db.delete(final_query_logout)
    # ✅ 10. លុប NotificationMessage, NotificationUser, FavoriteCity
    for item in final_query_notif_mgs:
        await db.delete(item)
    for item in final_query_notif:
        await db.delete(item)
    for item in final_query_fav:
        await db.delete(item)

    # ✅ 11. លុប ChatAddedUser
    if final_query_added:
        await db.delete(final_query_added)

    # ✅ 12. លុប UserLogin
    if final_query_Login:
        await db.delete(final_query_Login)

    # ✅ 13. បង្កើត UserDelete record (archive)
    existing_delete = (await db.scalars(
        select(UserDelete).where(
            (UserDelete.gmail == userAccount.gmail) &
            (func.lower(UserDelete.account_type) == acc_norm)
        )
    )).first()

    if existing_delete:
        existing_delete.delete_at = now
        existing_delete.is_active = False
        existing_delete.signin_id = None
        existing_delete.login_id = None
        db.add(existing_delete)
    else:
        db.add(UserDelete(
            username=user_name,
            signin_id=None,
            login_id=None,
            gmail=user_gmail,
            account_type=user_type,
            delete_at=now,
            is_active=False,
            role=user_role,
        ))

    # ✅ 14. លុប UserSignIn ចុងក្រោយ
    await db.delete(final_query)

    await db.commit()

    return DeleteSchemaResponse(
        detail="This user Delete account successfully! ✅",
        user_info=DeleteSchema(
            id=user_id, full_name=user_name, gmail=user_gmail,
            account_type=user_type, delete_at=now,
            is_active=False, role=user_role,
        ),
    )