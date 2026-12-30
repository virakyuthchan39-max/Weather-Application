 
import os
 
from fastapi import APIRouter, Depends, HTTPException, status,Request,Response
from datetime import datetime, timezone
from pydantic import BaseModel
from sqlmodel import select,func
from sqlalchemy.ext.asyncio import AsyncSession
import httpx
from typing import Annotated
from Database.database import get_session
from Database.model_account import FacebookSignIn,UserFacebookLogin
from Database.model_application import PersonalInfo,PersonalSong,ChatAddedUser
import httpx,os
from typing import Annotated
from Database.database import get_session
from Database.model_account import FacebookSignIn,UserFacebookLogin
from Security.Encryption.token import create_access_token
from Security.Encryption.refresh_token import create_refresh_token
from fastapi_csrf_protect import CsrfProtect
from dotenv import load_dotenv
from pathlib import Path
from slowapi import Limiter
from slowapi.util import get_remote_address
limiter = Limiter(key_func=get_remote_address)

root_dir = Path(__file__).resolve().parents[3]
env_path = root_dir / "DevOp" / ".env.api"

# Load តាមរយៈ Path ដែលបានកំណត់ច្បាស់លាស់
load_dotenv(dotenv_path=env_path)
router = APIRouter(prefix="/auth/Facebook", tags=["Facebook Authentication"])
SECURE_COOKIE = os.getenv("SECURE_COOKIE", "false").lower() == "true"
FACEBOOK_CLIENT_ID = os.getenv("FACEBOOK_CLIENT_ID", "")
FACEBOOK_CLIENT_SECRET = os.getenv("FACEBOOK_CLIENT_SECRET", "")

class FacebookTokenRequest(BaseModel):
    token: str  

class FacebookSchema(BaseModel):
    id: int
    full_name: str
    password: str = "FacebookPassword"
    gmail: str  
    profile: str  
    role: str
    is_active: bool
    account_type: str
    login_at: str

class FacebookSchemaResponse(BaseModel):
    detail: str = "Facebook's user sign in successfully! ✅"
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"

    user_info: FacebookSchema

@router.post("/Facebook_login", response_model=FacebookSchemaResponse)
@limiter.limit("5/hour")
async def Facebook_auth(response:Response,request:Request,payload: FacebookTokenRequest, db: Annotated[AsyncSession, Depends(get_session)],csrf_protect: CsrfProtect = Depends()):
    try: 
        await csrf_protect.validate_csrf(request)
        # 1. ប្រើប្រាស់ Access Token ដើម្បីហៅយក Profile ពី Facebook Graph API
        async with httpx.AsyncClient() as client:
            graph_url = f"https://graph.facebook.com/v26.0/me?fields=id,name,email,picture&access_token={payload.token}"
            responses = await client.get(graph_url)
            
            if responses.status_code != status.HTTP_200_OK:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid or expired Facebook access token."
                )
            
            fb_data = responses.json()
            email = fb_data.get("id")
            profile = fb_data["picture"]["data"].get("url","")

        if not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not retrieve email from Facebook account. Ensure email permission is granted."
            )

        # 2. ពិនិត្យមើលว่า User ធ្លាប់មានក្នុង Database ហើយឬยัง
        statement = select(FacebookSignIn).where(FacebookSignIn.gmail == email)
        result = await db.scalars(statement)
        user = result.first()

        if not user:
          raise HTTPException(detail="Your Facebook's account didn't sign in yet!",status_code = status.HTTP_400_BAD_REQUEST)
        
        query = await db.scalars(select(UserFacebookLogin).where(UserFacebookLogin.gmail == email ))
        final_query = query.first()
        if final_query:
            final_query.login_at = str(datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))
            db.add(final_query)
            await db.commit()
        else:    
            add_facebook_user = UserFacebookLogin(facebook_id=user.id, profile=profile,login_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)") ,username=user.username.title(),password="FacebookPassword",gmail=email,is_active=user.is_active,role=user.role)
            db.add(add_facebook_user)
            await db.commit()
   
         # save personal info
        existing_personal = (await db.scalars(
            select(PersonalInfo).where(
                (PersonalInfo.gmail == user.gmail) &
                (func.lower(PersonalInfo.account_type) == user.account_type.lower() )
                )
            )).first()
        if not existing_personal:
            db.add(PersonalInfo(
                full_name=user.username,
                gmail=user.gmail,
                account_type="Facebook",
                bio="",
                profile= user.profile,
                change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
            ))
            await db.commit()
         #  auto save personal song   
        query_Personal = await db.scalars(select(PersonalSong).where((PersonalSong.gmail == user.gmail) & (func.lower(PersonalSong.account_type) == user.account_type.lower())))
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
            select(ChatAddedUser).where((ChatAddedUser.gmail == user.gmail)  & (func.lower(ChatAddedUser.account_type) == user.account_type.lower()))
        )).first()
        if not existing_chat_user:
            db.add(ChatAddedUser(
                is_active=user.is_active,
                user_id=str(user.id),
                user_name=user.username,
                gmail=user.gmail,
                account_type="Facebook",
            ))
            await db.commit() 
        else:
                existing_chat_user.user_id = str(user.id)
                db.add(existing_personal)
                await db.commit()                      
        result_response = FacebookSchema(
            id = user.id,
            full_name=user.username,
            gmail=user.gmail,
            role=user.role,
            profile=profile,
            is_active=user.is_active,
            account_type= user.account_type,
            login_at = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        )
 
 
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
        
        return FacebookSchemaResponse(
            detail="Facebook's user login successfully! ✅",
            access_token= token,
            refresh_token=refresh_token,
            token_type="Bearer",

            user_info=result_response
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Facebook authentication failed: {str(e)}"
        )