from fastapi import APIRouter, Depends, status, HTTPException,Response,Request
from pydantic import BaseModel, EmailStr, Field
from typing import Annotated
from datetime import datetime, timezone
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select, func
import os
from Database.model_account import UserSignIn
from Database.model_application import ChatAddedUser, PersonalInfo, PersonalSong
from Database.database import get_session
from Security.Encryption.hash import hash_password
from Security.Encryption.token import create_access_token
from Security.Encryption.refresh_token import create_refresh_token
from .otc_service import generate_otp, otp_expiry, send_otp_email
SECURE_COOKIE = os.getenv("SECURE_COOKIE", "false").lower() == "true"
router = APIRouter()

class VerifyOtpRequest(BaseModel):
    gmail: EmailStr
    otp: str = Field(min_length=6, max_length=6)

class ResendOtpRequest(BaseModel):
    gmail: EmailStr
    purpose: str = "verify"  # "verify" or "reset"

class ForgotPasswordRequest(BaseModel):
    gmail: EmailStr

class ResetPasswordRequest(BaseModel):
    gmail: EmailStr
    otp: str = Field(min_length=6, max_length=6)
    new_password: Annotated[str, Field(min_length=8, max_length=72)]

class BasicResponse(BaseModel):
    detail: str

class TokenResponse(BaseModel):
    detail: str
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user_info: dict

# ---------- ១. VERIFY OTP (Sign Up) ----------
@router.post("/verify-otp", response_model=TokenResponse)
async def verify_otp(
    response: Response,
    body: VerifyOtpRequest,
    db: Annotated[AsyncSession, Depends(get_session)],
):
    user = (await db.scalars(
        select(UserSignIn).where(func.lower(UserSignIn.gmail) == body.gmail.lower())
    )).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.is_verified:
        raise HTTPException(status_code=400, detail="Email already verified")
    if not user.otp_code or not user.otp_expires_at:
        raise HTTPException(status_code=400, detail="No OTP found. Please request a new one.")
    if user.otp_expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new one.")
    if user.otp_code != body.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")

    # Mark as verified & clear OTP
    user.is_verified = True
    user.otp_code = None
    user.otp_expires_at = None
    db.add(user)
    await db.commit()
    await db.refresh(user)

    # Create personal data now
    existing_personal = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == user.gmail.lower()) &
            (func.lower(PersonalInfo.account_type) == user.account_type.lower())
        )
    )).first()
    if not existing_personal:
        db.add(PersonalInfo(
            full_name=user.username,
            gmail=user.gmail.lower(),
            account_type="Regular",
            bio="",
            profile="",
            change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
        ))

    existing_song = (await db.scalars(
        select(PersonalSong).where(
            (PersonalSong.gmail == user.gmail.lower()) &
            (func.lower(PersonalSong.account_type) == user.account_type.lower())
        )
    )).first()
    if not existing_song:
        db.add(PersonalSong(
            gmail=user.gmail.lower(),
            account_type=user.account_type,
            change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
            song="/Audio/Music/weather/Stay_justin_bieber.mp3",
        ))

    existing_chat = (await db.scalars(
        select(ChatAddedUser).where(
            (ChatAddedUser.gmail== user.gmail) &
            (func.lower(ChatAddedUser.account_type) == user.account_type.lower())
        )
    )).first()
    if not existing_chat:
        db.add(ChatAddedUser(
            is_active=user.is_active,
            user_id=str(user.id),
            user_name=user.username,
            gmail=user.gmail.lower(),
            account_type="Regular",
        ))
    else:
         existing_chat.user_id = str(user.id)
         db.add(existing_personal)
    await db.commit()

    dicts = {"sub": str(user.id), "gmail": user.gmail.lower(), "role": user.role}
    token = create_access_token(dicts)
    refresh = create_refresh_token(dicts)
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
            value=refresh,
            httponly=True,
            secure=SECURE_COOKIE,
            samesite="strict",
            max_age=7 * 24 * 3600,  
            path="/",
        )
    return TokenResponse(
        detail="Email verified successfully ✅",
        access_token=token,
        refresh_token=refresh,
        user_info={
            "id": user.id,
            "full_name": user.username,
            "gmail": user.gmail.lower(),
            "account_type": user.account_type,
            "role": user.role,
            "is_active": user.is_active,
            "profile": user.profile,
            "create_at": user.create_at,
        },
    )

# ---------- ២. RESEND OTP ----------
@router.post("/resend-otp", response_model=BasicResponse)
async def resend_otp(
    body: ResendOtpRequest,
    db: Annotated[AsyncSession, Depends(get_session)],
):
    user = (await db.scalars(
        select(UserSignIn).where(func.lower(UserSignIn.gmail) == body.gmail.lower())
    )).first()

    # Do not reveal if email exists
    if not user or user.is_verified:
        return BasicResponse(detail="If the email exists, an OTP has been sent.")

    otp = generate_otp()
    user.otp_code = otp
    user.otp_expires_at = otp_expiry()
    db.add(user)
    await db.commit()

    try:
        await send_otp_email(body.gmail.lower(), otp, purpose=body.purpose)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to send OTP: {e}")

    return BasicResponse(detail="If the email exists, an OTP has been sent.")

# ---------- ៣. FORGOT PASSWORD ----------
@router.post("/forgot-password", response_model=BasicResponse)
async def forgot_password(
    body: ForgotPasswordRequest,
    db: Annotated[AsyncSession, Depends(get_session)],
):
    user = (await db.scalars(
        select(UserSignIn).where(func.lower(UserSignIn.gmail) == body.gmail.lower())
    )).first()

    # Always return same message
    if not user or not user.is_verified:
        return BasicResponse(detail="If the email exists and is verified, an OTP has been sent.")

    otp = generate_otp()
    user.otp_code = otp
    user.otp_expires_at = otp_expiry()
    db.add(user)
    await db.commit()

    try:
        await send_otp_email(user.gmail.lower(), otp, purpose="reset")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to send OTP: {e}")

    return BasicResponse(detail="If the email exists and is verified, an OTP has been sent.")

# ---------- ៤. RESET PASSWORD ----------
@router.post("/reset-password", response_model=BasicResponse)
async def reset_password(
    body: ResetPasswordRequest,
    db: Annotated[AsyncSession, Depends(get_session)],
):
    user = (await db.scalars(
        select(UserSignIn).where(func.lower(UserSignIn.gmail) == body.gmail.lower())
    )).first()

    if not user or not user.is_verified:
        raise HTTPException(status_code=400, detail="Invalid request")
    if not user.otp_code or not user.otp_expires_at:
        raise HTTPException(status_code=400, detail="No OTP found. Please request a new one.")
    if user.otp_expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="OTP expired")
    if user.otp_code != body.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")

    user.password = hash_password(body.new_password)
    user.otp_code = None
    user.otp_expires_at = None
    db.add(user)
    await db.commit()

    return BasicResponse(detail="Password reset successfully ✅")