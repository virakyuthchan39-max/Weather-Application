import os,httpx
from fastapi import APIRouter, Depends, HTTPException, status,Request,Response
from datetime import datetime,timezone
from pydantic import BaseModel
from sqlmodel import select
from sqlalchemy.ext.asyncio import AsyncSession
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from typing import Annotated
from Database.model_application import PersonalInfo,PersonalSong,ChatAddedUser
from Database.database import get_session
from Database.model_account import GoogleSignIn
from dotenv import load_dotenv
from fastapi_csrf_protect import CsrfProtect
from Security.Encryption.token import create_access_token
from Security.Encryption.refresh_token import create_refresh_token
from pathlib import Path
from slowapi import Limiter
from slowapi.util import get_remote_address
limiter = Limiter(key_func=get_remote_address)

root_dir = Path(__file__).resolve().parents[3]
env_path = root_dir / "DevOp" / ".env.api"

# Load តាមរយៈ Path ដែលបានកំណត់ច្បាស់លាស់
load_dotenv(dotenv_path=env_path)
router = APIRouter()
SECURE_COOKIE = os.getenv("SECURE_COOKIE", "false").lower() == "true"
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID","")

class GoogleTokenRequest(BaseModel):
    token: str

class GoogleSchema(BaseModel):
    id: int
    full_name:str
    password: str = "GooglePassword"
    gmail: str    
    role: str
    is_active:bool
    profile: str
    account_type: str
    create_at: str

class GoogleSchemaResponse(BaseModel):
    detail: str = "Google'user sign in successfully!✅"
 
 
    access_token: str                    
    refresh_token: str       
    token_type: str = "bearer"   

    user_info: GoogleSchema

@router.post("/google_signin",response_model = GoogleSchemaResponse)
@limiter.limit("5/hour")
async def google_auth(response:Response,request: Request,payload: GoogleTokenRequest, db: Annotated[AsyncSession, Depends(get_session)],csrf_protect:CsrfProtect = Depends()):
    try:
        await csrf_protect.validate_csrf(request)
        idinfo = id_token.verify_oauth2_token(
            payload.token, 
            google_requests.Request(), 
            GOOGLE_CLIENT_ID
        )

        email = idinfo.get("email")
        name = idinfo.get("name", "Google User")
        profile = idinfo.get("picture","")
        profile_ok = False
       
        # Check if user exists in database
        statement = select(GoogleSignIn).where(GoogleSignIn.gmail == email)
        result = await db.scalars(statement)
        user = result.first()
        if user:
            raise HTTPException(detail="This Google's gmail had used !",status_code=status.HTTP_400_BAD_REQUEST)
        add_google_user = GoogleSignIn(username=str(name).title(),profile=profile,gmail=email,is_active=True,role="user",create_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),password="GooglePassword")    
        db.add(add_google_user)
        await db.commit()
        await db.refresh(add_google_user)   
          # save the personal info
        existing_personal = (await db.scalars(
        select(PersonalInfo).where(
            (PersonalInfo.gmail == add_google_user.gmail) &
            (PersonalInfo.account_type == "Google")
            )
        )).first()
        if not existing_personal:
            db.add(PersonalInfo(
                full_name=add_google_user.username,
                gmail=add_google_user.gmail,
                account_type="Google",
                bio="",
                profile=add_google_user.profile,
                change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
            ))
            await db.commit()
        #  auto save personal song   
        query_Personal = await db.scalars(select(PersonalSong).where((PersonalSong.gmail == add_google_user.gmail) & (PersonalSong.account_type == add_google_user.account_type)))
        final_query_Personal = query_Personal.first()    
        if not final_query_Personal:
            add_user_Personal = PersonalSong(
                    gmail=add_google_user.gmail,
                    account_type=add_google_user.account_type,
                    change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
                    song = "/Audio/Music/weather/Stay_justin_bieber.mp3"
                )    
            db.add(add_user_Personal)
            await db.commit()
        # ✅ Auto-register in ChatAddedUser
        existing_chat_user = (await db.scalars(
            select(ChatAddedUser).where((ChatAddedUser.gmail == add_google_user.gmail) & (ChatAddedUser.account_type == add_google_user.account_type))
        )).first()
        if not existing_chat_user:
            db.add(ChatAddedUser(
                is_active=add_google_user.is_active,
                user_id=str(add_google_user.id),
                user_name=add_google_user.username,
                gmail=add_google_user.gmail,
                account_type="Google",
            ))
            await db.commit()   
        else:
                 existing_chat_user.user_id = str(add_google_user.id)
                 db.add(existing_personal)
                 await db.commit()                                  
        dicts = {
            "sub": str(add_google_user.id),
            "gmail": add_google_user.gmail,
            "role": add_google_user.role,
        }
        token = create_access_token(dicts)
        refresh_token = create_refresh_token(dicts)
        response.set_cookie(
                        key="access_token",
                        value=token,
                        httponly=True,
                        secure=SECURE_COOKIE,          # ត្រូវការ HTTPS
                        samesite="strict",    # ការពារ CSRF
                        max_age=15 * 60,      # ១៥ នាទី
                        path="/",
                    )
        response.set_cookie(
                        key="refresh_token",
                        value=refresh_token,
                        httponly=True,
                        secure=SECURE_COOKIE,
                        samesite="strict",
                        max_age=7 * 24 * 3600,  
                        path="/",
                    )        
        result_response = GoogleSchema(
            id=add_google_user.id,
            full_name=add_google_user.username,
            gmail=add_google_user.gmail,
            profile=profile,
            role=add_google_user.role,
            is_active=add_google_user.is_active,
            account_type= add_google_user.account_type,
            create_at=add_google_user.create_at,
        )
        return GoogleSchemaResponse(
            detail="Google's user sign in successfully! ✅",
            access_token=token,
            refresh_token= refresh_token,
            token_type="Bearer",
            user_info=result_response,
        )

    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Token verification failed: {str(e)}",

        )