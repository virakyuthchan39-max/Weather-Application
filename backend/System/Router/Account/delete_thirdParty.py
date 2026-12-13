from fastapi import (APIRouter, Depends, status, HTTPException)
from pydantic import BaseModel, Field, EmailStr
from typing import Annotated
from datetime import datetime, timezone

from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select,func,or_,and_,delete
from Database.model_account import (
            UserDelete,
            UserLogout,
            GoogleSignIn,UserGoogleLogin,
            GithubSignIn,UserGithubLogin,
            FacebookSignIn,UserFacebookLogin                   
            )
from Database.model_application import (
    NotificationUser, NotificationMessage, ChatAddedUser, FavoriteCity,
    ChatUserFriends, PersonalInfo, PersonalSong, ChatOnlineUser,
    ChatMessage, ChatPrivateThread, PublicMessageRead,ChatUserPublic
)
from Database.database import get_session
from fastapi.security import HTTPBearer,HTTPAuthorizationCredentials
from Security.Encryption.refresh_token import decode_token
from Memory.blacklist_token import blacklist_token

security = HTTPBearer()
router = APIRouter()

class deleteUserRequest(BaseModel):
    gmail: EmailStr
    account_type: str 

class deleteSchema(BaseModel):
    id: int
    full_name: Annotated[str, Field(default=None, max_length=40, min_length=5)]
    gmail: EmailStr
    delete_at: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    is_active: Annotated[bool, Field(default=True)]
    role: Annotated[str, Field(default="user")]
    account_type: Annotated[str,Field(default="")]

class deleteSchemaResponse(BaseModel):
    detail: Annotated[str, Field(default="This user delete account successfully! ✅")]
    user_info: deleteSchema

# check the token
async def Check_Valid_Token(credentials:str):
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

@router.delete("/delete_google", status_code=status.HTTP_200_OK, response_model=deleteSchemaResponse)
async def delete_Google_User(
    userAccount: deleteUserRequest, 
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)], 
    db: Annotated[AsyncSession, Depends(get_session)]
):
    await Check_Valid_Token(credentials)
    
    acc_norm = (userAccount.account_type or "").strip().lower()
    
    # 1. Fetch UserSignIn
    final_query = (await db.scalars(
        select(GoogleSignIn).where(
            (GoogleSignIn.gmail == userAccount.gmail) &
            (func.lower(GoogleSignIn.account_type) == acc_norm)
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
    final_query_public = (await db.scalars(
            select(ChatUserPublic).where(
                (ChatUserPublic.owner_id ==   str(user_id)) &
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
        final_query_logout.google_signin_id = None
        final_query_logout.google_login_id = None
        db.add(final_query_logout)
        await db.commit()   
    final_query_song = (await db.scalars(
        select(PersonalSong).where(
            (PersonalSong.gmail == userAccount.gmail) &
            (func.lower(PersonalSong.account_type) == acc_norm)
        )
    )).first()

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
        select(UserGoogleLogin).where(
            (UserGoogleLogin.gmail == userAccount.gmail) &
            (func.lower(UserGoogleLogin.account_type) == acc_norm)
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
    await db.execute(
        delete(PublicMessageRead).where(
            PublicMessageRead.reader_id == user_id_str,
            func.lower(PublicMessageRead.reader_account_type) == acc_norm,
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
    if final_query_logout: await db.delete(final_query_logout)
    # ✅ 9. លុប PersonalInfo
    if final_query_personal:
        await db.delete(final_query_personal)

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
        existing_delete.google_signin_id = None
        existing_delete.google_login_id = None
        db.add(existing_delete)
    else:
        db.add(UserDelete(
            username=user_name,
            google_signin_id=None,
            google_login_id=None,
            gmail=user_gmail,
            account_type=user_type,
            delete_at=now,
            is_active=False,
            role=user_role,
        ))

    # ✅ 14. លុប UserSignIn ចុងក្រោយ
    await db.delete(final_query)

    await db.commit()
    return deleteSchemaResponse(
        detail="This Google's user delete account successfully! ✅", 
        user_info=deleteSchema(
            id=user_id, full_name=user_name, gmail=user_gmail,
            account_type=user_type, delete_at=now,
            is_active=False, role=user_role,
        ),
    )


@router.delete("/delete_github", status_code=status.HTTP_200_OK, response_model=deleteSchemaResponse)
async def delete_Github_User(  
    userAccount: deleteUserRequest, db: Annotated[AsyncSession, Depends(get_session)],
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)]
):
    await Check_Valid_Token(credentials)
    acc_norm = (userAccount.account_type or "").strip().lower()
       
       # 1. Fetch UserSignIn
    final_query = (await db.scalars(
        select(GithubSignIn).where(
            (GithubSignIn.gmail == userAccount.gmail) &
            (func.lower(GithubSignIn.account_type) == acc_norm)
        )
    )).first()
    if not final_query:
        raise HTTPException(
            detail="Cannot find this account in our data! Please try again!",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    final_query_logout = (await db.scalars(
            select(UserLogout).where(
                (UserLogout.gmail == user_gmail) &
                (func.lower(UserLogout.account_type) == acc_norm)
            )
        )).first()  
    if final_query_logout:
        final_query_logout.github_signin_id = None
        final_query_logout.github_login_id = None
        db.add(final_query_logout)
        await db.commit()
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
    final_query_public = (await db.scalars(
            select(ChatUserPublic).where(
                (ChatUserPublic.owner_id ==  str(user_id)) &
                (func.lower(ChatUserPublic.owner_account_type) == acc_norm)
            )
        )).first()
    
    final_query_song = (await db.scalars(
        select(PersonalSong).where(
            (PersonalSong.gmail == userAccount.gmail) &
            (func.lower(PersonalSong.account_type) == acc_norm)
        )
    )).first()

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
        select(UserGithubLogin).where(
            (UserGithubLogin.gmail == userAccount.gmail) &
            (func.lower(UserGithubLogin.account_type) == acc_norm)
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
            func.lower(PublicMessageRead.reader_account_type) == acc_norm,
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
    if final_query_logout: await db.delete(final_query_logout)
    # ✅ 9. លុប PersonalInfo
    if final_query_personal:
        await db.delete(final_query_personal)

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
        existing_delete.github_signin_id = None
        existing_delete.github_login_id = None
        db.add(existing_delete)
    else:
        db.add(UserDelete(
            username=user_name,
            github_signin_id=None,
            github_login_id=None,
            gmail=user_gmail,
            account_type=user_type,
            delete_at=now,
            is_active=False,
            role=user_role,
        ))

    await db.delete(final_query)

    await db.commit()
    return deleteSchemaResponse(
        detail="This Github's user delete account successfully! ✅", 
        user_info=deleteSchema(
            id=user_id, full_name=user_name, gmail=user_gmail,
            account_type=user_type, delete_at=now,
            is_active=False, role=user_role,
        ),
    )   


@router.delete("/delete_facebook", status_code=status.HTTP_200_OK, response_model=deleteSchemaResponse)
async def delete_Facebook_User(
    userAccount: deleteUserRequest, db: Annotated[AsyncSession, Depends(get_session)],
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)]
):
        await Check_Valid_Token(credentials)
        acc_norm = (userAccount.account_type or "").strip().lower()
           
           # 1. Fetch UserSignIn
        final_query = (await db.scalars(
            select(FacebookSignIn).where(
                (FacebookSignIn.gmail == userAccount.gmail) &
                (func.lower(FacebookSignIn.account_type) == acc_norm)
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
                (ChatUserPublic.owner_id ==  str(user_id)) &
                (func.lower(ChatUserPublic.owner_account_type) == acc_norm)
            )
        )).first()
        final_query_logout = (await db.scalars(
                    select(UserLogout).where(
                        (UserLogout.gmail == user_gmail) &
                        (func.lower(UserLogout.account_type) == acc_norm)
                    )
                )).first()  
        if final_query_logout is not None:
            final_query_logout.facebook_signin_id = None
            final_query_logout.facebook_login_id = None
            db.add(final_query_logout)
            await db.delete(final_query_logout)   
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
            select(UserFacebookLogin).where(
                (UserFacebookLogin.gmail == userAccount.gmail) &
                (func.lower(UserFacebookLogin.account_type) == acc_norm)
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
            func.lower(PublicMessageRead.reader_account_type) == acc_norm,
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
            existing_delete.facebook_signin_id = None
            existing_delete.facebook_login_id = None
            db.add(existing_delete)
        else:
            db.add(UserDelete(
                username=user_name,
                facebook_signin_id=None,
                facebook_login_id=None,
                gmail=user_gmail,
                account_type=user_type,
                delete_at=now,
                is_active=False,
                role=user_role,
            ))
    
        await db.delete(final_query)
    
        await db.commit()
        return deleteSchemaResponse(
            detail="This Facebook's user delete account successfully! ✅", 
            user_info=deleteSchema(
                id=user_id, full_name=user_name, gmail=user_gmail,
                account_type=user_type, delete_at=now,
                is_active=False, role=user_role,
            ),
        )   
    