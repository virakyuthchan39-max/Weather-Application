import os
from fastapi import APIRouter, Depends, HTTPException, status,Request,Response
from datetime import datetime, timezone
from pydantic import BaseModel
from sqlmodel import select
from sqlalchemy.ext.asyncio import AsyncSession
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from typing import Annotated, Optional
from Database.database import get_session
from Database.model_account import GoogleSignIn, UserGoogleLogin
from Database.model_application import PersonalInfo,PersonalSong,ChatAddedUser

from Security.Encryption.refresh_token import create_refresh_token
from Security.Encryption.token import create_access_token
from fastapi_csrf_protect import CsrfProtect
from pathlib import Path
from dotenv import load_dotenv
from slowapi import Limiter
from slowapi.util import get_remote_address
limiter = Limiter(key_func=get_remote_address)

router = APIRouter()

root_dir = Path(__file__).resolve().parents[3]
env_path = root_dir / "DevOp" / ".env.api"

load_dotenv(dotenv_path=env_path)

SECURE_COOKIE = os.getenv("SECURE_COOKIE", "false").lower() == "true"
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID","")

class GoogleTokenRequest(BaseModel):
    token: str

class GoogleSchema(BaseModel):
    id: int
    full_name: str
    password: str = "GooglePassword"
    gmail: str    
    role: str
    is_active: bool 
    account_type: str
    profile: str
    login_at: str

class GoogleSchemaResponse(BaseModel):
    detail: str = "Google'user login successfully!✅"
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"

    user_info: GoogleSchema

@router.post("/google_login", response_model=GoogleSchemaResponse)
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
        profile=idinfo.get("picture","")
        if not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="This email not found in our application! Please go to signing up here !."
            )
  
        # Check if user exists in database
        statement = select(GoogleSignIn).where(GoogleSignIn.gmail == email)
        result = await db.scalars(statement)
        user = result.first()
 
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="This Google's account didn't sign in yet !"
            )
        current_time_local = datetime.now(timezone.utc)
        current_time = current_time_local.strftime("%d %b %Y (%I:%M %p)")
        query = await db.scalars(select(UserGoogleLogin).where(UserGoogleLogin.gmail == email))
        final_query = query.first()
 
        if final_query:
            final_query.login_at = current_time
            db.add(final_query)
        else:
            add_google_user = UserGoogleLogin(
                google_id=user.id,
                login_at=current_time,
                username=user.username.title(),
                gmail=user.gmail,
                profile=profile,
                role=user.role,
                is_active=user.is_active,
            )
            db.add(add_google_user) 
        await db.commit()   
        #  save personal info
        existing_personal = (await db.scalars(
        select(PersonalInfo).where(
            (PersonalInfo.gmail == user.gmail) &
            (PersonalInfo.account_type == "Google")
            )
        )).first()
        if not existing_personal:
            db.add(PersonalInfo(
                full_name=final_query.username,
                gmail=final_query.gmail,
                account_type="Google",
                bio="",
                profile=user.profile,
                change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
            ))
            await db.commit()
       #  auto save personal song   
        query_Personal = await db.scalars(select(PersonalSong).where((PersonalSong.gmail == user.gmail) & (PersonalSong.account_type == user.account_type)))
        final_query_Personal = query_Personal.first()    
        if not final_query_Personal:
                add_user_Personal = PersonalSong(
                        gmail=user.gmail,
                        account_type=user.account_type,
                        change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
                        song = "/Audio/Music/weather/Stay_justin_bieber.mp3"
                    )    
                db.add(add_user_Personal)
                await db.commit()     
        # ✅ Auto-register in ChatAddedUser
        existing_chat_user = (await db.scalars(
            select(ChatAddedUser).where((ChatAddedUser.gmail == user.gmail) & (ChatAddedUser.account_type == user.account_type))
        )).first()
        if not existing_chat_user:
            db.add(ChatAddedUser(
                is_active=user.is_active,
                user_id=str(user.id),
                user_name=user.username,
                gmail=user.gmail,
                account_type="Google",
            ))
            await db.commit()         
        else:
                 existing_chat_user.user_id = str(user.id)
                 db.add(existing_personal)
                 await db.commit()                    
        dicts = {
                   "sub": str(user.id),
                   "gmail": user.gmail,
                   "role": user.role,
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
            id=user.id,
            full_name=user.username.title(),
            gmail=user.gmail,
            role=user.role,        
            profile=profile,
            is_active=user.is_active, 
            account_type= user.account_type,
            login_at=current_time
        )
        
        return GoogleSchemaResponse(
            detail="Google'user login successfully!✅",
            access_token = token,
            refresh_token=refresh_token,
            token_type="Bearer",
            user_info=result_response
        )
            
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Token verification failed: {str(e)}"
        )