from fastapi import APIRouter,status,HTTPException,Request
from Security.Encryption.refresh_token import (
    decode_token,  
)


router = APIRouter()

@router.get("/ws-token")
async def get_ws_token(request: Request):
    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No access token in cookie",
        )
    try:
        await decode_token(token, expected_type="access")
    except HTTPException:
        raise
    return {"access_token": token}