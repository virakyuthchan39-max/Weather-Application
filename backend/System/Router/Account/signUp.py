from fastapi import APIRouter, Depends, status, HTTPException
from pydantic import BaseModel, Field, EmailStr
from typing import Annotated
from datetime import datetime, timezone
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select, func
from Database.model_account import UserSignIn
from Database.database import get_session
from Security.Encryption.hash import hash_password
from Security.ThirdParty.recaptcha.recaptcha import verify_recaptcha
from Security.Authication.otc_service import generate_otp, otp_expiry, send_otp_email
from Security.Encryption.refresh_token import refresh_access_token
router = APIRouter()

class RefreshRequest (BaseModel):
    refresh_token: str

class CreateUserRequest(BaseModel):
    first_name: Annotated[str, Field(max_length=25, min_length=3)]
    last_name: Annotated[str, Field(max_length=25, min_length=3)]
    gmail: EmailStr
    password: Annotated[str, Field(min_length=8, max_length=72)]
    recaptcha_token: str

class CreateSchemaResponse(BaseModel):
    detail: str = "Account created. Please verify your email with the OTP sent. ✅"
    email: EmailStr

def full_name(first: str, last: str):
    return f"{first} {last}"

@router.post("/createAccount", status_code=status.HTTP_201_CREATED, response_model=CreateSchemaResponse)
async def Create_User(
    userAccount: CreateUserRequest,
    db: Annotated[AsyncSession, Depends(get_session)],
):
    # 1. reCAPTCHA verification
    recaptcha_response = verify_recaptcha(userAccount.recaptcha_token)
    if not recaptcha_response.get("success") or recaptcha_response.get("score", 0.0) < 0.5:
        raise HTTPException(status_code=400, detail="reCAPTCHA verification failed.")
    if recaptcha_response.get("action") != "signin_action":
        raise HTTPException(status_code=400, detail="Invalid reCAPTCHA action")

    # 2. Name validation
    if userAccount.first_name.lower().strip() == userAccount.last_name.lower().strip():
        raise HTTPException(status_code=400, detail="First name and last name must be different")

    # 3. Check existing email
    query = await db.scalars(select(UserSignIn).where(func.lower(UserSignIn.gmail) == userAccount.gmail.lower()))
    if query.first():
        raise HTTPException(status_code=400, detail="This email is already used!")

    # 4. Create user as unverified
    hashed_pwd = hash_password(userAccount.password)
    username = full_name(userAccount.first_name, userAccount.last_name)
    otp = generate_otp()

    add_user_db = UserSignIn(
        username=username.title(),
        password=hashed_pwd,
        gmail=userAccount.gmail.lower(),
        is_verified=False,
        otp_code=otp,
        otp_expires_at=otp_expiry(),
        is_active=True,
        role="user",
    )
    db.add(add_user_db)
    await db.commit()
    await db.refresh(add_user_db)

    # 5. Send OTP email
    try:
        await send_otp_email(userAccount.gmail.lower(), otp, purpose="verify")
    except Exception as e:
        # If email fails, delete the user so they can retry
        await db.delete(add_user_db)
        await db.commit()
        raise HTTPException(status_code=500, detail=f"Failed to send OTP email: {e}")

    return CreateSchemaResponse(email=userAccount.gmail.lower())
@router.post("/refreshToken")
async def refresh(payload: RefreshRequest):
    return await refresh_access_token(payload.refresh_token)