import os
from fastapi import APIRouter, Depends, HTTPException, status,Request,Response
from datetime import datetime, timezone
from pydantic import BaseModel, EmailStr
from sqlmodel import select
from sqlalchemy.ext.asyncio import AsyncSession
import httpx
from typing import Annotated, Optional
from Database.database import get_session
from Database.model_account import GithubSignIn
from Database.model_application import PersonalInfo,PersonalSong,ChatAddedUser
from fastapi_csrf_protect import CsrfProtect
from Security.Encryption.token import create_access_token
from Security.Encryption.refresh_token import create_refresh_token

from dotenv import load_dotenv
from pathlib import Path
from slowapi import Limiter
from slowapi.util import get_remote_address
limiter = Limiter(key_func=get_remote_address)

root_dir = Path(__file__).resolve().parents[3]
env_path = root_dir / "DevOp" / ".env.api"

load_dotenv(dotenv_path=env_path)
router = APIRouter(prefix="/auth/github", tags=["Github Authentication"])
SECURE_COOKIE = os.getenv("SECURE_COOKIE", "false").lower() == "true"
GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID", "")
GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET", "")

class GithubTokenRequest(BaseModel):
    token: str  # ទីនេះគឺ GitHub Access Token ដែលទទួលបានពី Frontend
class GithubSchema(BaseModel):
    id: int
    full_name: str
    password: str = "GithubPassword"
    gmail: EmailStr    
    role: str
    profile: str
    is_active: bool
    account_type: str
    create_at: str

class GithubSchemaResponse(BaseModel):
    detail: str = "Github user sign in successfully! ✅"
 
 
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    user_info: GithubSchema


#sub dependencie
async def exchange_code_for_token(code: str) -> str:
    async with httpx.AsyncClient() as client:
        res = await client.post(
            "https://github.com/login/oauth/access_token",
            headers={"Accept": "application/json"},
            data={
                "client_id": GITHUB_CLIENT_ID,
                "client_secret": GITHUB_CLIENT_SECRET,
                "code": code,
            },
        )
        data = res.json()
        if "access_token" not in data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"GitHub code exchange failed: {data}",
            )
        return data["access_token"]



@router.post("/github_signin", response_model=GithubSchemaResponse)
@limiter.limit("5/hour")
async def Github_auth(response:Response,request: Request,payload: GithubTokenRequest, db: Annotated[AsyncSession, Depends(get_session)],csrf_protect:CsrfProtect = Depends()):
    try:
        await csrf_protect.validate_csrf(request)
        access_token = await exchange_code_for_token(payload.token)
        async with httpx.AsyncClient() as client:
            headers = {
                "Authorization": f"Bearer {access_token}",
                "Accept": "application/vnd.github+json"
            }    
            
            # ទាញយក Profile របស់ User
            user_response = await client.get("https://api.github.com/user", headers=headers)
            if user_response.status_code != status.HTTP_200_OK:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired GitHub access token.")
            
            github_data = user_response.json()
            username = github_data.get("login") # Username របស់ GitHub
            profile = github_data.get("avatar_url","")
            # GitHub អាចលាក់ Email ដូច្នេះត្រូវស្នើសុំ Emails endpoint បន្ថែមប្រសិនបើ email ស្មើនឹង null
            email = github_data.get("email")
            if not email:
                email_response = await client.get("https://api.github.com/user/emails", headers=headers)
                if email_response.status_code == status.HTTP_200_OK:
                    emails_data = email_response.json()
                    # ស្វែងរក Primary & Verified email
                    primary_email = next((item["email"] for item in emails_data if item["primary"] and item["verified"]), None)
                    email = primary_email or (emails_data[0]["email"] if emails_data else None)

        if not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not retrieve email from GitHub account. Ensure your GitHub email is public."
            )


        statement = select(GithubSignIn).where(GithubSignIn.gmail == email)
        result = await db.scalars(statement)
        user = result.first()

        current_time_local = datetime.now(timezone.utc)
        current_time = current_time_local.strftime("%d %b %Y (%I:%M %p)")
        if user:
            raise HTTPException(detail="This Github's email had been used!",status_code=status.HTTP_400_BAD_REQUEST)
        if not user:
         
            user = GithubSignIn(
                username=username.title(),
                gmail=email,
                is_active=True,
                profile=profile,
                role="user",
                create_at=current_time,
                password="GithubPassword"
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)
        # save personal info
        existing_personal = (await db.scalars(
            select(PersonalInfo).where(
                (PersonalInfo.gmail == user.gmail) &
                (PersonalInfo.account_type == "Github")
                )
            )).first()
        if not existing_personal:
            db.add(PersonalInfo(
                full_name=user.username,
                gmail=user.gmail,
                account_type="Github",
                bio="",
                profile=profile,
                change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
            ))
            await db.commit()
        #  auto save personal song   
        query_Personal = await db.scalars(select(PersonalSong).where((PersonalSong.gmail == user.gmail) & (PersonalSong.account_type== user.account_type)))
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
                account_type="Github",
            ))
            await db.commit()    
        else:
            existing_chat_user.user_id = str(user.id)
            db.add(existing_personal)
            await db.commit()                 
        result_response = GithubSchema(
            id=user.id,
            full_name=user.username,
            gmail=user.gmail,
            role=user.role,
            profile= profile,
            is_active=user.is_active,
            account_type=user.account_type,
            create_at=user.create_at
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
        return GithubSchemaResponse(
            detail="Github user sign in successfully! ✅",
            access_token= token,
            refresh_token=refresh_token,
            token_type="Bearer",
            user_info=result_response
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"GitHub authentication failed: {str(e)}"
        )