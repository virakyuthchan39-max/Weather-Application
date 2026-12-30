import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated
from fastapi_csrf_protect import CsrfProtect
import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, status,Request,Response
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select,func

from Database.database import get_session
from Database.model_account import FacebookSignIn
from Database.model_application import ChatAddedUser, PersonalInfo, PersonalSong
from Security.Encryption.refresh_token import create_refresh_token
from Security.Encryption.token import create_access_token
from slowapi import Limiter
from slowapi.util import get_remote_address
limiter = Limiter(key_func=get_remote_address)

root_dir = Path(__file__).resolve().parents[3]
env_path = root_dir / "DevOp" / ".env.api"
load_dotenv(dotenv_path=env_path)

router = APIRouter(prefix="/auth/Facebook", tags=["Facebook Authentication"])

FACEBOOK_CLIENT_ID = os.getenv("FACEBOOK_CLIENT_ID", "")
FACEBOOK_CLIENT_SECRET = os.getenv("FACEBOOK_CLIENT_SECRET", "")
SECURE_COOKIE = os.getenv("SECURE_COOKIE", "false").lower() == "true"


class FacebookTokenRequest(BaseModel):
    token: str


class FacebookSchema(BaseModel):
    id: int
    full_name: str
    password: str = "FacebookPassword"
    gmail: str
    role: str
    profile: str
    is_active: bool
    account_type: str
    create_at: str


class FacebookSchemaResponse(BaseModel):
    detail: str = "Facebook user sign in successfully! ✅"
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    user_info: FacebookSchema


@router.post("/Facebook_signin", response_model=FacebookSchemaResponse)
@limiter.limit("5/hour")
async def Facebook_auth(
    request: Request,
    response: Response,
    payload: FacebookTokenRequest,
    db: Annotated[AsyncSession, Depends(get_session)],
    csrf_protect: CsrfProtect = Depends(),
):
    try:
        await csrf_protect.validate_csrf(request)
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
            name = fb_data.get("name","Facebook_User")
            profile = fb_data["picture"]["data"].get("url","")


        if not email:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        "Facebook did not return an email address. "
                        "Please grant email permission and confirm an email on your Facebook account."
                    ),
            )

        existing_user = (
            await db.scalars(select(FacebookSignIn).where(FacebookSignIn.gmail == email))
        ).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This Facebook email has already been registered.",
            )

        current_time = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")

        user = FacebookSignIn(
            username=name.title(),
            gmail=email,
            is_active=True,
            role="user",
            profile=profile,
            create_at=current_time,
            password="FacebookPassword",
        )
        db.add(user)
        await db.flush()  # ទទួលបាន user.id មុន commit

        existing_personal = (
            await db.scalars(
                select(PersonalInfo).where(
                    (PersonalInfo.gmail == user.gmail)
                    & (func.lower(PersonalInfo.account_type) == user.account_type.lower())
                )
            )
        ).first()
        if not existing_personal:
            db.add(
                PersonalInfo(
                    full_name=user.username,
                    gmail=user.gmail,
                    account_type=user.account_type or "Facebook",
                    bio="",
                    profile=user.profile,
                    change_at=current_time,
                )
            )

        existing_song = (
            await db.scalars(
                select(PersonalSong).where(
                    (PersonalSong.gmail == user.gmail)
                    & (func.lower(PersonalSong.account_type) == user.account_type.lower())
                )
            )
        ).first()
        if not existing_song:
            db.add(
                PersonalSong(
                    gmail=user.gmail,
                    account_type=user.account_type or "Facebook",
                    change_at=current_time,
                    song="/Audio/Music/weather/Stay_justin_bieber.mp3",
                )
            )

        existing_chat_user = (
            await db.scalars(
                select(ChatAddedUser).where(
                    (ChatAddedUser.user_id == str(user.id))
                    & (func.lower(ChatAddedUser.account_type) == (user.account_type or "Facebook").lower())
                )
            )
        ).first()
        if not existing_chat_user:
            db.add(
                ChatAddedUser(
                    is_active=user.is_active,
                    user_id=str(user.id),
                    user_name=user.username,
                    gmail=user.gmail,
                    account_type=user.account_type or "Facebook",
                )
            )
        else:
                existing_chat_user.user_id = str(user.id)
                db.add(existing_personal)
                await db.commit()
        await db.commit()
        await db.refresh(user)

        result_response = FacebookSchema(
            id=user.id,
            full_name=user.username,
            gmail=user.gmail,
            profile=user.profile or "",
            role=user.role,
            is_active=user.is_active,
            account_type=user.account_type or "Facebook",
            create_at=user.create_at,
        )
        token_payload = {
            "sub": str(user.id),
            "gmail": user.gmail,
            "role": user.role,
        }
        access_token = create_access_token(token_payload)
        refresh_token = create_refresh_token(token_payload)
        response.set_cookie(
                key="access_token",
                value=access_token,
                httponly=True,
                secure=SECURE_COOKIE,         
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
            detail="Facebook user sign in successfully! ✅",
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="Bearer",
            user_info=result_response,
        )

    except HTTPException:
        await db.rollback()
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Facebook authentication failed: {str(e)}",
        )