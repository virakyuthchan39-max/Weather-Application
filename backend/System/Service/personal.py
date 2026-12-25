from fastapi import (APIRouter, Depends, status, HTTPException)
from pydantic import BaseModel, Field
from typing import Annotated
from datetime import datetime, timezone,timedelta
import httpx
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select,func
from Database.model_account import ( UserSignIn,UserLogin)
from Database.model_application import (PersonalInfo)
from Database.database import get_session

from fastapi.security import HTTPAuthorizationCredentials
from Security.Encryption.token import create_access_token
from Security.Encryption.refresh_token import (
    get_current_user,
    blacklist_token,
    decode_token,
    bearer_scheme,
)
from .favorite_list import verify_user
router = APIRouter()

class PersonalRequest(BaseModel):
    id: int
    full_name: Annotated[str, Field(default=None, max_length=50, min_length=3)]
    gmail: str
    account_type:str
    bio: Annotated[str, Field(default="",max_length=255)]
    profile: Annotated[str, Field(default="")]
    effect_on: bool
    darkmode: bool
class PersonalSchema(BaseModel):
    id: int
    full_name: Annotated[str, Field(default=None, max_length=50, min_length=3)]
    gmail: str
    account_type:str
    change_at: Annotated[str, Field(default_factory=lambda:datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    bio: Annotated[str, Field(default="",max_length=255)]
    profile: Annotated[str, Field(default="")]
    region: Annotated[str,Field(default="")]
    country_code: Annotated[str,Field(default="")]
    utc: Annotated[str,Field(default="")]
    offset: Annotated[int,Field(default=0)]
    local_time: Annotated[str,Field(default="")]
    created_at: Annotated[str,Field(default="")]
    profile_ok: Annotated[bool,Field(default=False)]
    effect_on: bool
    darkmode: bool

class PersonalSchemaResponse(BaseModel):
    detail: Annotated[str, Field(default="This user Personal account successfully! ✅")]
    user_info: PersonalSchema


@router.post("/PersonalAccount", status_code=status.HTTP_200_OK, response_model=PersonalSchemaResponse)
async def Personal_User(
    userAccount: PersonalRequest,
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
    db: Annotated[AsyncSession, Depends(get_session)],
):
    # ១. ទាញ token ពី header
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            detail="Not authenticated.",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    token = credentials.credentials           
    try:
        await decode_token(token, expected_type="access")
    except HTTPException:
        raise
    profile_url = (userAccount.profile or "").strip()
    profile_ok = False

    if profile_url.startswith("data:image/"):
        # រូបភាពជា Base64 data URL មានស្រាប់ មិនបាច់ HTTP GET
        profile_ok = ";base64," in profile_url
    elif profile_url.startswith(("http://", "https://")):
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(profile_url)
                profile_ok = resp.status_code == status.HTTP_200_OK
        except httpx.HTTPError:
            profile_ok = False
    else:
        profile_ok = False
        
    final_query = await verify_user(db, userAccount.id, userAccount.gmail, userAccount.account_type)
    query_Personal = await db.scalars(select(PersonalInfo).where((PersonalInfo.gmail == userAccount.gmail) & (func.lower(PersonalInfo.account_type) == userAccount.account_type.lower())))
    final_query_Personal = query_Personal.first()
    
    tz = timezone(timedelta(seconds=final_query_Personal.offset))
    now = datetime.now(tz).strftime("%d %b %Y (%I:%M %p)")
    final_query = await verify_user(db,userAccount.id,userAccount.gmail,userAccount.account_type)

    if final_query_Personal:
        final_query_Personal.change_at = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        final_query_Personal.bio = userAccount.bio
        final_query_Personal.profile = userAccount.profile
        final_query_Personal.full_name = userAccount.full_name
        final_query_Personal.effect_on = userAccount.effect_on
        final_query_Personal.darkmode = userAccount.darkmode
        db.add(final_query_Personal)
    else:
        add_user_Personal = PersonalInfo(
            full_name=userAccount.full_name.title(),
            gmail=final_query.gmail,
            bio=userAccount.bio,
            account_type=final_query.account_type,
            change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
            profile=userAccount.profile,
            region=final_query_Personal.region,
            country_code=final_query_Personal.country_code,
            effect_on=userAccount.effect_on,
            darkmode=userAccount.darkmode,
        )
        db.add(add_user_Personal)

    await db.commit()

    result_response = PersonalSchema(
        id=final_query.id,
        full_name=userAccount.full_name,
        gmail=final_query_Personal.gmail,
        account_type=final_query_Personal.account_type,
        bio=userAccount.bio,
        change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
        profile=userAccount.profile,
        region= final_query_Personal.region,
        country_code=final_query_Personal.country_code,
        utc=final_query_Personal.utc,
        offset=final_query_Personal.offset,
        local_time=now,
        created_at= final_query.create_at,
        profile_ok=profile_ok,
        effect_on=final_query_Personal.effect_on,
        darkmode= final_query_Personal.darkmode
    )
    return PersonalSchemaResponse(
        detail="This user Personal account successfully! ✅",
        user_info=result_response,
    )


@router.get("/PersonalInfo", status_code=status.HTTP_200_OK, response_model=PersonalSchemaResponse)
async def Get_Personal_User(
    gmail: str,
    account_type: str,
    user_id: int,
    credentials: Annotated[HTTPAuthorizationCredentials,Depends(bearer_scheme)],
    db: Annotated[AsyncSession, Depends(get_session)],
):
    if credentials is None or not credentials.credentials:
                raise HTTPException(
                    detail="Not authenticated.",
                    status_code=status.HTTP_401_UNAUTHORIZED,
                )
    token = credentials.credentials  
    try:
        await decode_token(token, expected_type="access")
    except HTTPException:
        raise

    # ៣. ដាក់ token ចូល Redis blacklist
    await blacklist_token(token)    
    
    final_query = await verify_user(db, user_id, gmail, account_type)
    
    query_Personal = await db.scalars(
        select(PersonalInfo).where(
            (PersonalInfo.gmail == gmail) &
            (func.lower(PersonalInfo.account_type) == final_query.account_type.lower())
        )
    )
    final_query_Personal = query_Personal.first()

    if not final_query_Personal:
        raise HTTPException(
            detail="No personal info yet.",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    tz = timezone(timedelta(seconds=final_query_Personal.offset))
    now = datetime.now(tz).strftime("%d %b %Y (%I:%M %p)")
    profile_url = (final_query_Personal.profile or "").strip()
    profile_ok = False

    if profile_url.startswith("data:image/"):
        profile_ok = ";base64," in profile_url
    elif profile_url.startswith(("http://", "https://")):
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(profile_url)
                profile_ok = resp.status_code == status.HTTP_200_OK
        except httpx.HTTPError:
            profile_ok = False
    else:
        profile_ok = False
        
    result_response = PersonalSchema(
        id=final_query.id,
        full_name=final_query_Personal.full_name,
        gmail=final_query_Personal.gmail,
        account_type=final_query_Personal.account_type,
        bio=final_query_Personal.bio,
        change_at=final_query_Personal.change_at,
        created_at= final_query.create_at,
        profile=final_query_Personal.profile,
        region= final_query_Personal.region,
        country_code = final_query_Personal.country_code,
        utc= final_query_Personal.utc,
        offset= final_query_Personal.offset,
        local_time=now,
        effect_on=final_query_Personal.effect_on,
        profile_ok=profile_ok,
        darkmode=final_query_Personal.darkmode,
    
    )
    
    return PersonalSchemaResponse(
        detail="Personal info fetched! ✅",
        user_info=result_response,
    )