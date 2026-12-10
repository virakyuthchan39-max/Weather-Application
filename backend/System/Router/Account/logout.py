from fastapi import (APIRouter, Depends, status, HTTPException)
from pydantic import BaseModel, Field, EmailStr
from typing import Annotated
from datetime import datetime, timezone

from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select
from Database.model_account import (UserLogout, UserSignIn,UserLogin)
from Database.model_application import ChatAddedUser
from Database.database import get_session

# from Security.Encryption.hash import verify_password
from fastapi.security import HTTPAuthorizationCredentials
from Security.Encryption.refresh_token import (
    get_current_user,
    decode_token,
    blacklist_token,
    bearer_scheme,
)
router = APIRouter()

class LogoutUserRequest(BaseModel):
    gmail: EmailStr
    
class LogoutSchema(BaseModel):
    id: int
    full_name: Annotated[str, Field(default=None, max_length=40, min_length=5)]
    gmail: EmailStr
    logout_at: Annotated[datetime, Field(default_factory=lambda: datetime.now(timezone.utc))]
    is_active: Annotated[bool, Field(default=True)]
    role: Annotated[str, Field(default="user")]

class LogoutSchemaResponse(BaseModel):
    detail: Annotated[str, Field(default="This user Logout account successfully! ✅")]
    user_info: LogoutSchema


@router.post("/logoutAccount", status_code=status.HTTP_200_OK, response_model=LogoutSchemaResponse)
async def Logout_User(
    userAccount: LogoutUserRequest,
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
    db: Annotated[AsyncSession, Depends(get_session)],
):
    # ១. ទាញ token ពី header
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

    # ៣. ដាក់ token ចូល Redis blacklist
    await blacklist_token(token)

    # ៤. DB update (ដូចដើម)
    query = await db.scalars(select(UserSignIn).where(UserSignIn.gmail == userAccount.gmail))
    final_query = query.first()
    if not final_query:
        raise HTTPException(
            detail="Cannot find this account in our data! Please try again!",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
        
    final_query.is_active = False
    db.add(final_query)
    target_user = final_query

    # ២. Update UserLogin (បើមាន)
    query_Login = await db.scalars(select(UserLogin).where(UserLogin.gmail == userAccount.gmail))
    final_query_Login = query_Login.first()
    
    if final_query_Login:
        final_query_Login.is_active = False
        db.add(final_query_Login)
        target_user = final_query_Login # យក Login ជា Target ចម្បង

    # ៣. Update ឬ បង្កើត UserLogout ថ្មី
    query_logout = await db.scalars(select(UserLogout).where(UserLogout.gmail == userAccount.gmail))
    final_query_logout = query_logout.first()
    
    if final_query_logout:
        # ✅ កែត្រង់នេះ៖ ត្រូវ Update ម៉ោង និងកំណត់ is_active=False
        final_query_logout.logout_at = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        final_query_logout.is_active = False 
        db.add(final_query_logout)
    else:
        # ✅ កែត្រង់នេះ៖ ប្តូរពី elif មក else ធម្មតា ហើយប្រើ final_query (UserSignIn)
        add_user_logout = UserLogout(
            username=final_query.username,
            login_id=final_query_Login.id if final_query_Login else None, # បើគ្មាន Login ទេ ទុក None
            signin_id=final_query.id, # ✅ បន្ថែម signin_id
            gmail=final_query.gmail,
            logout_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
            is_active=False,
            account_type = final_query.account_type,
            role=final_query.role,
        )
        db.add(add_user_logout)
  
    await db.commit()
    await db.refresh(target_user)
    remove_is_active = (await db.scalars(select(ChatAddedUser).where((ChatAddedUser.gmail == target_user.gmail) & (ChatAddedUser.account_type == target_user.account_type.title())))).first()
    if remove_is_active:
        remove_is_active.is_active = False
        db.add(remove_is_active)
        await db.commit()
    result_response = LogoutSchema(
        id=final_query.id,
        full_name=final_query.username.title(),
        gmail=final_query.gmail,
        logout_at=datetime.now(timezone.utc),
        is_active=target_user.is_active,
        role=target_user.role,
    )
    return LogoutSchemaResponse(
        detail="This user Logout account successfully! ✅",
        user_info=result_response,
    )

