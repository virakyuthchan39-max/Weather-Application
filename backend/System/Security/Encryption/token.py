from datetime import datetime, timedelta, timezone
from typing import Annotated
from jose import jwt, JWTError
from fastapi import Depends, HTTPException, status,Request
from fastapi.security import OAuth2PasswordBearer
from dotenv import load_dotenv
import os,uuid
from pathlib import Path

# ទាញយក Path នៃ Folder បច្ចុប្បន្ន
root_dir = Path(__file__).resolve().parents[2]
env_path = root_dir / "DevOp" / ".env.secret"

# Load តាមរយៈ Path ដែលបានកំណត់ច្បាស់លាស់
load_dotenv(dotenv_path=env_path)

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
EXPIRE_MIN = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES"))


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    to_encode.update({
        "iat": now,
        "exp": now + timedelta(minutes=EXPIRE_MIN),  
        "jti": str(uuid.uuid4()),            
        "iss": "weather-app-backend",
        "aud": "weather-app-frontend",
        "token_type": "access",
    })
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM, )


def decode_access_token(token: str) -> dict:
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            audience="weather-app-frontend",
            issuer="weather-app-backend",
            algorithms=[ALGORITHM],
        )
    except JWTError:
        raise HTTPException(
            detail="Invalid or expired token. Please Logout again!",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    if payload.get("token_type") != "access":
        raise HTTPException(
            detail="Invalid token type. Expected access.",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    return payload

def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated. No access token in cookie.",
        )
    return decode_access_token(token)