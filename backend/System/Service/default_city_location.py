from fastapi import APIRouter, status, Depends, HTTPException
from pydantic import BaseModel
from typing import Annotated
from datetime import datetime, timezone, timedelta
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select
from Database.database import get_session
from Database.model_application import PersonalInfo

router = APIRouter()


class LocationSchema(BaseModel):
    city: str
    lat: float
    lon: float
    country: str
    region: str


class DefaultLocationResponse(BaseModel):
    location: LocationSchema
class SaveLocationRequest(BaseModel):
    gmail: str
    account_type: str
    city: str
    lat: float
    lon: float
    country: str
    country_code: str
    offset: int
    utc: str


@router.post(
    "/default_location",
    response_model=DefaultLocationResponse,
    status_code=status.HTTP_200_OK,
)
async def save_default_location(
    payload: SaveLocationRequest,
    db: Annotated[AsyncSession, Depends(get_session)],
):
    # 1) Find the user's PersonalInfo row
    query = await db.scalars(
        select(PersonalInfo).where(
            (PersonalInfo.gmail == payload.gmail)
            & (PersonalInfo.account_type == payload.account_type)
        )
    )
    row = query.first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="PersonalInfo row not found for this user.",
        )
    if row:
        # 2) Compute local time in the user's timezone
        tz = timezone(timedelta(seconds=payload.offset))
        local_time = datetime.now(tz).strftime("%d %b %Y (%I:%M %p)")

        # 3) Build region string
        region_str = payload.city or ""
        if payload.country:
            region_str = f"{region_str}, {payload.country}"

        # 4) Persist
        row.country_code = payload.country_code
        row.offset = payload.offset
        row.utc = payload.utc
        row.local_time = local_time
        row.region = region_str
        db.add(row)
    else: 
        row.utc = payload.utc
        row.offset = payload.offset
        row.region =  f"{payload.city or ""}, {payload.country}"
        db.add(row)
    await db.commit()
    await db.refresh(row)

    return DefaultLocationResponse(
        location=LocationSchema(
            city=payload.city,
            lat=payload.lat,
            lon=payload.lon,
            country=payload.country,
            region=row.region,
        )
    )