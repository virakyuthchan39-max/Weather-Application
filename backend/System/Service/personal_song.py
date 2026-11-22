from fastapi import (APIRouter, Depends, status, HTTPException)
from pydantic import BaseModel, Field, EmailStr
from typing import Annotated
from datetime import datetime, timezone

from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select
from Database.model_application import (PersonalSong)
from Database.database import get_session


from .favorite_list import verify_user
router = APIRouter()

class PersonalRequest(BaseModel):
    id: int
    gmail: EmailStr
    account_type:str
    song: str
class PersonalSchema(BaseModel):
    id: int
    gmail: EmailStr
    account_type:str
    change_at: Annotated[str, Field(default_factory=lambda:datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    song: str

class PersonalSchemaResponse(BaseModel):
    detail: Annotated[str, Field(default="This user Personal account successfully! ✅")]
    user_info: PersonalSchema


@router.post("/personal_song_change", status_code=status.HTTP_200_OK, response_model=PersonalSchemaResponse)
async def Personal_User(
    userAccount: PersonalRequest,
    db: Annotated[AsyncSession, Depends(get_session)],
):


    final_query = await verify_user(db,userAccount.id,userAccount.gmail,userAccount.account_type)

    query_Personal = await db.scalars(select(PersonalSong).where(PersonalSong.gmail == userAccount.gmail))
    final_query_Personal = query_Personal.first()
    
    if final_query_Personal:
        final_query_Personal.change_at = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        final_query_Personal.song = userAccount.song
        db.add(final_query_Personal)
    else:
        add_user_Personal = PersonalSong(
            gmail=final_query.gmail,
            account_type=final_query.account_type,
            change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
            song = userAccount.song
        )
        db.add(add_user_Personal)

    await db.commit()

    result_response = PersonalSchema(
        id=final_query.id,
        song = userAccount.song,
        gmail=final_query.gmail,
        account_type=final_query.account_type,
        change_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
    
        
  
    )
    return PersonalSchemaResponse(
        detail="This user Personal account successfully! ✅",
        user_info=result_response,
    )


@router.get("/PersonalSong", status_code=status.HTTP_200_OK, response_model=PersonalSchemaResponse)
async def Get_Personal_User(
    gmail: EmailStr,
    account_type: str,
    user_id: int,
    db: Annotated[AsyncSession, Depends(get_session)],
):
   

    final_query = await verify_user(db, user_id, gmail, account_type)

    query_Personal = await db.scalars(
        select(PersonalSong).where(
            (PersonalSong.gmail == gmail) &
            (PersonalSong.account_type == final_query.account_type)
        )
    )
    final_query_Personal = query_Personal.first()

    if not final_query_Personal:
        raise HTTPException(
            detail="No personal info yet.",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    result_response = PersonalSchema(
        id=final_query.id,
        song= final_query_Personal.song,
        gmail=final_query_Personal.gmail,
        account_type=final_query_Personal.account_type,
        change_at=final_query_Personal.change_at,
    )
    return PersonalSchemaResponse(
        detail="Personal info fetched! ✅",
        user_info=result_response,
    )