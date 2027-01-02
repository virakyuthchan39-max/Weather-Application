import os,uuid
from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from fastapi import  HTTPException, status,Response,Request,Depends,APIRouter
from dotenv import load_dotenv
from pathlib import Path
from fastapi_csrf_protect import CsrfProtect
from Security.Encryption.token import create_access_token
from Memory.blacklist_token import blacklist_token, is_blacklisted
router = APIRouter()

root_dir = Path(__file__).resolve().parents[2]
env_path = root_dir / "DevOp" / ".env.secret"
load_dotenv(dotenv_path=env_path)

SECRET_KEY = os.getenv("SECRET_KEY", "")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_EXPIRE_MIN = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES"))
REFRESH_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS"))
SECURE_COOKIE = os.getenv("SECURE_COOKIE", "false").lower() == "true"



def create_refresh_token(data: dict) -> str:
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    to_encode.update({
        "iat": now,
        "exp": now + timedelta(days=REFRESH_EXPIRE_DAYS),      
        "jti": str(uuid.uuid4()),
        "iss": "weather-app-backend",
        "aud": "weather-app-frontend",
        "token_type": "refresh",
    })
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


async def decode_token(token: str, expected_type: str = "access") -> dict:
    # ១. ពិនិត្យ blacklist (Redis) មុន
    if await is_blacklisted(token):
        raise HTTPException(
            detail="Token has been revoked. Please login again!",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    try:
        payload = jwt.decode(token, SECRET_KEY,audience="weather-app-frontend",issuer="weather-app-backend", algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(
            detail="Invalid or expired token. Please login again!",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    if payload.get("token_type") != expected_type:
        raise HTTPException(
            detail=f"Invalid token type. Expected {expected_type}.",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    return payload




async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated. No access token in cookie.",
        )
    return await decode_token(token)


async def refresh_access_token(old_refresh: str, response: Response) -> dict:
    payload = await decode_token(old_refresh, expected_type="refresh")
    await blacklist_token(old_refresh)

    data = {
        "sub": payload.get("sub"),
        "gmail": payload.get("gmail"),
        "role": payload.get("role"),
    }
    new_access = create_access_token(data)
    new_refresh = create_refresh_token(data)

    response.set_cookie(
        key="access_token", value=new_access,
        httponly=True, secure=SECURE_COOKIE, samesite="strict", max_age=15*60, path="/"
    )
    response.set_cookie(
        key="refresh_token", value=new_refresh,
        httponly=True, secure=SECURE_COOKIE, samesite="strict", max_age=7*24*3600, path="/"
    )
    return {"detail": "Token refreshed", "token_type": "bearer"}

async def get_token_from_cookie(request: Request) -> str:
    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated. No access token in cookie.",
        )
    return token

async def get_current_user_from_cookie(request: Request) -> dict:
    token = await get_token_from_cookie(request)
    return await decode_token(token, expected_type="access")

@router.post("/refreshToken")
async def refresh_token(request: Request, response: Response,  csrf_protect: CsrfProtect = Depends()):
    await csrf_protect.validate_csrf(request)
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=401, detail="No refresh token")

    user = await refresh_access_token(refresh_token,response)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    new_access_token = create_access_token(user)

    response.set_cookie(
        key="access_token",
        value=new_access_token,
        httponly=True,
        secure=True,
        samesite="strict",
        max_age=3600,
    )

    return {"access_token": new_access_token}