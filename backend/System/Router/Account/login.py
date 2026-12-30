from fastapi import (APIRouter, Depends, status, HTTPException,Request,Response)
from pydantic import BaseModel, Field
from typing import Annotated
from datetime import datetime, timezone
from fastapi_csrf_protect import CsrfProtect
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select,func
from Database.model_account import UserLogin, UserSignIn
from Database.model_application import ChatAddedUser, PersonalInfo,PersonalSong
from Database.database import get_session
import os

from Security.Encryption.hash import verify_password
from Security.Encryption.token import create_access_token
from Security.Encryption.refresh_token import (
    create_refresh_token,

)
from slowapi import Limiter
from slowapi.util import get_remote_address
limiter = Limiter(key_func=get_remote_address)

SECURE_COOKIE = os.getenv("SECURE_COOKIE", "false").lower() == "true"
router = APIRouter()


class RefreshRequest(BaseModel):
    refresh_token: str

class LoginUserRequest(BaseModel):
    gmail: str
    password: Annotated[str, Field(default=None, min_length=8, max_length=400)]

class LoginSchema(BaseModel):
    id: int
    full_name: Annotated[str, Field(default=None, max_length=40, min_length=5)]
    gmail: str
    login_at: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    is_active: Annotated[bool, Field(default=True)]
    account_type: Annotated[str,Field(default="Regular")]
    role: Annotated[str, Field(default="user")]
    profile: Annotated[str,Field(default="")]

class LoginSchemaResponse(BaseModel):
    detail: Annotated[str, Field(default="This user login account successfully! ✅")]
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user_info: LoginSchema



@router.post("/loginAccount", status_code=status.HTTP_200_OK, response_model=LoginSchemaResponse)
@limiter.limit("5/hour")
async def login_User(request: Request,response: Response, userAccount: LoginUserRequest,db: Annotated[AsyncSession, Depends(get_session)],csrf_protect:CsrfProtect = Depends(),):
    """
    ***Login Account user Operation!***
    Here! in this operation, they require most of gmail and password for access the application here
    ***Gmail*** would be string
    ***Password*** would be Str and at least 8 character range.
    """
    await csrf_protect.validate_csrf(request)
    # ១. ស្វែងរក User ក្នុង UserSignIn
    query = await db.scalars(select(UserSignIn).where(func.lower(UserSignIn.gmail) == userAccount.gmail.lower()))
    final_query = query.first()
    if not final_query:
        raise HTTPException(detail="Cannot find this account in our data! Please try again!", status_code=status.HTTP_400_BAD_REQUEST)
    
    if not final_query.is_verified:
        raise HTTPException(
        status_code=403,
        detail="Email not verified. Please verify your email first."
    )
    if not verify_password(userAccount.password, final_query.password):
        raise HTTPException(detail="Invalid password or email. Please try again!", status_code=status.HTTP_400_BAD_REQUEST)
    
    final_query.is_active = True
    db.add(final_query)
    target_user = final_query
    current_time = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")

    query_login = await db.scalars(select(UserLogin).where(func.lower(UserLogin.gmail) == userAccount.gmail.lower()))
    final_query_login = query_login.first()
    
    if final_query_login:
        final_query_login.login_at = current_time
        final_query_login.is_active = True
        final_query_login.role = final_query.role
        db.add(final_query_login)
        target_user = final_query_login
    else:
     
        add_user_db = UserLogin(
            username=final_query.username.title(),
            register_id=final_query.id,
            gmail=final_query.gmail.lower(),
            login_at=current_time,
            is_active=True,
            role=final_query.role
        )
        db.add(add_user_db)
        target_user = add_user_db

    await db.commit() 
    await db.refresh(target_user)
    # save the personal info
    existing_personal = (await db.scalars(
    select(PersonalInfo).where(
        (func.lower(PersonalInfo.gmail) == final_query.gmail.lower()) &
        (func.lower(PersonalInfo.account_type) == final_query.account_type.lower())
        )
    )).first()
    if not existing_personal:
        db.add(PersonalInfo(
            full_name=final_query.username,
            gmail=final_query.gmail.lower(),
            account_type="Regular",
            bio="",
            
            profile="",
            change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
        ))
        await db.commit()
    #  auto save personal song   
    query_Personal = await db.scalars(select(PersonalSong).where((func.lower(PersonalSong.gmail) == final_query.gmail.lower()) & (func.lower(PersonalSong.account_type) == final_query.account_type.lower())))
    final_query_Personal = query_Personal.first()    
    if not final_query_Personal:
       add_user_Personal = PersonalSong(
                gmail=add_user_db.gmail.lower(),
                account_type=add_user_db.account_type,
                change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
                song = "/Audio/Music/weather/Stay_justin_bieber.mp3"
            )    
       db.add(add_user_Personal)
       await db.commit()        
    existing_chat_user = (await db.scalars(
        select(ChatAddedUser).where((ChatAddedUser.user_id == str(final_query.id)) & (func.lower(ChatAddedUser.account_type) == final_query.account_type.lower()))
    )).first()
    if not existing_chat_user:
        db.add(ChatAddedUser(
            is_active=final_query.is_active,
            user_id=str(final_query.id),
            user_name=final_query.username,
            gmail=final_query.gmail.lower(),
            account_type="Regular",
        ))
        await db.commit()   
    else:
        existing_chat_user.user_id = str(target_user.id)
        db.add(existing_personal)
        await db.commit()        
    # ៤. បង្កើត Token
    token_data = {
    "sub": str(target_user.id),
    "gmail": target_user.gmail.lower(),
    "role": target_user.role,
}

    access = create_access_token(token_data)
    refresh = create_refresh_token(token_data)
    
    response.set_cookie(
        key="access_token",
        value=access,
        httponly=True,
        secure=SECURE_COOKIE,          # ត្រូវការ HTTPS
        samesite="strict",    # ការពារ CSRF
        max_age=15 * 60,      # ១៥ នាទី
        path="/",
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh,
        httponly=True,
        secure=SECURE_COOKIE,
        samesite="strict",
        max_age=7 * 24 * 3600,  
        path="/",
    )
    
    result_response = LoginSchema(
        id=final_query.id, 
        full_name=final_query.username, 
        gmail=final_query.gmail.lower(), 
        login_at=target_user.login_at, 
        is_active=target_user.is_active, 
        account_type= target_user.account_type,
        role=target_user.role,
        profile=target_user.profile
    )
    
    return LoginSchemaResponse(
        detail="This user login account successfully! ✅", 
        access_token=access, 
        refresh_token=refresh,
        user_info=result_response
    )


