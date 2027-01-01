# Security/Encryption/crsf.py
from fastapi import APIRouter, Response, Depends
from fastapi_csrf_protect import CsrfProtect
from pydantic_settings import BaseSettings
import os

SECURE_COOKIE = os.getenv("SECURE_COOKIE", "false").lower() == "true"
# ១. កំណត់ Config សម្រាប់ CSRF
class CsrfSettings(BaseSettings):
    secret_key: str = "CHANGE_THIS_TO_A_LONG_RANDOM_SECRET_KEY_AT_LEAST_32_CHARS"
    cookie_name: str = "csrf_token"
    header_name: str = "X-CSRF-Token"
    cookie_secure: bool = SECURE_COOKIE
    cookie_httponly: bool = False  # ត្រូវជា False ដើម្បីឱ្យ Frontend JS អានបាន

@CsrfProtect.load_config
def get_csrf_config():
    return CsrfSettings()


router = APIRouter(prefix="/csrf", tags=["CSRF Protection"])

@router.get("/token")
async def get_csrf_token(
    response: Response,
    csrf_protect: CsrfProtect = Depends(),
):
    csrf_token, signed_token = csrf_protect.generate_csrf_tokens()
    csrf_protect.set_csrf_cookie(signed_token, response)
    return {
        "csrf_token": csrf_token,
        "signed_token": signed_token
            }