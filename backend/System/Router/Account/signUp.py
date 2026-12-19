from fastapi import (APIRouter,Depends,status,HTTPException)
from pydantic import BaseModel,Field,EmailStr
from typing import Annotated
from datetime import datetime,timezone

from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select,func
from Database.model_account import UserSignIn
from Database.model_application import ChatAddedUser, PersonalInfo,PersonalSong
from Database.database import get_session

from Security.Encryption.hash import hash_password
# security
from fastapi.security import HTTPAuthorizationCredentials
from Security.Encryption.token import create_access_token
from Security.Encryption.refresh_token import (
    get_current_user,
    create_refresh_token,
    refresh_access_token,
    bearer_scheme,
)
from Security.ThirdParty.recaptcha.recaptcha import verify_recaptcha
import asyncio

router = APIRouter()

class RefreshRequest(BaseModel):
    refresh_token: str

class CreateUserRequest(BaseModel):
    first_name: Annotated[str,Field(max_length=25,min_length=3)]
    last_name: Annotated[str,Field(max_length=25,min_length=3)]
    gmail: EmailStr
    password: Annotated[str,Field(min_length=8,max_length=72)]
    recaptcha_token: str

class CreateSchema(BaseModel):
    id: int
    full_name: Annotated[str,Field(default=None,max_length=40,min_length=5)]
    gmail: EmailStr
    account_type: str = "Regular"
    create_at: Annotated[str,Field(default_factory=lambda:datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    is_active:Annotated[bool,Field(default=True)]
    role: Annotated[str,Field(default="user")]
    profile: Annotated[str,Field(default="")]

class CreateSchemaResponse(BaseModel):
    detail: Annotated[str, Field(default ="This user create account successfully! ✅")]
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user_info: CreateSchema



def full_name(first:str,Last:str):
    return f"{first} {Last}"

@router.post("/createAccount", status_code=status.HTTP_201_CREATED, response_model=CreateSchemaResponse)
async def Create_User(
    userAccount: CreateUserRequest,
    db: Annotated[AsyncSession, Depends(get_session)],
): 
    """
          ***Account Creation user Operation!***
          Here! in this operation, they require most of username , gmail and password for access the application here
          ***Username*** would be combind with first name and last name  and also the string 
          ***Gmail*** would be EmailStr
          ***Password*** would be Str and at least 8 character range.
    """
    # verify the recapcha bot
    recaptcha_response = verify_recaptcha(userAccount.recaptcha_token)
    if not recaptcha_response.get("success") or recaptcha_response.get("score",0.0) < 0.5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="reCAPTCHA verification failed. Potential bot activity detected."
        )
    if recaptcha_response.get("action") != "signin_action":
        raise HTTPException(status_code=400, detail="Invalid reCAPTCHA action")
    if userAccount.first_name.lower().strip() == userAccount.last_name.lower().strip():
        raise HTTPException(
                    detail="First name or last name would be unique",
                    status_code=status.HTTP_400_BAD_REQUEST,
                )
    query = await db.scalars(select(UserSignIn).where(func.lower(UserSignIn.gmail) == userAccount.gmail.lower()))
    if query.first():
        raise HTTPException(
            detail="This email already used!",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    hashed_pwd = hash_password(userAccount.password)
    username = full_name(userAccount.first_name, userAccount.last_name)
    current_time = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
    add_user_db = UserSignIn(
        username=username.title(),
        password=hashed_pwd,
        gmail=userAccount.gmail.lower(),
        create_at=current_time,
        is_active=True,
        role="user",
    )
    db.add(add_user_db)
    await asyncio.sleep(1.5)
    await db.commit()
    await db.refresh(add_user_db)
    # save personal info
    existing_personal = (await db.scalars(
    select(PersonalInfo).where(
        (func.lower(PersonalInfo.gmail) == add_user_db.gmail.lower()) &
        (func.lower(PersonalInfo.account_type) == add_user_db.account_type.lower())
        )
    )).first()
    if not existing_personal:
        db.add(PersonalInfo(
            full_name=add_user_db.username,
            gmail=add_user_db.gmail.lower(),
            account_type="Regular",
            bio="",
            profile="",
            change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
        ))
        await db.commit()
   
    #  auto save personal song   
    query_Personal = await db.scalars(select(PersonalSong).where((PersonalSong.gmail == add_user_db.gmail.lower()) & (func.lower(PersonalSong.account_type) == add_user_db.account_type.lower())))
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
    # ✅ Auto-register in ChatAddedUser
    existing_chat_user = (await db.scalars(
        select(ChatAddedUser).where((ChatAddedUser.user_id == str(add_user_db.id)) & (func.lower(ChatAddedUser.account_type) == add_user_db.account_type.lower()))
    )).first()
    if not existing_chat_user:
        db.add(ChatAddedUser(
            is_active=add_user_db.is_active,
            user_id=str(add_user_db.id),
            user_name=add_user_db.username,
            gmail=add_user_db.gmail.lower(),
            account_type="Regular",
        ))
        await db.commit()   
    else:
         existing_chat_user.user_id = str(add_user_db.id)
         db.add(existing_personal)
         db.commit()
         
    dicts={
           "sub": str(add_user_db.id),
            "gmail": add_user_db.gmail.lower(),
            "role": add_user_db.role,
        }
    token = create_access_token(dicts)
    refresh = create_refresh_token(dicts)
    result_response = CreateSchema(
        id=add_user_db.id,
        full_name=add_user_db.username,
        account_type= add_user_db.account_type,
        gmail=add_user_db.gmail.lower(),
        create_at=add_user_db.create_at,
        is_active=add_user_db.is_active,
        profile=add_user_db.profile,
        role=add_user_db.role,
    )
    return CreateSchemaResponse(
        detail="This user create account successfully! ✅",
        access_token=token,
        refresh_token= refresh,
        user_info=result_response,
    )

@router.post("/refreshToken")
async def refresh(payload: RefreshRequest):
    return await refresh_access_token(payload.refresh_token)