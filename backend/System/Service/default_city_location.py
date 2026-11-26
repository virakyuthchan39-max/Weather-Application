from fastapi import APIRouter, Request, status, Depends
from pydantic import BaseModel
from typing import Annotated
from Database.database import get_session
import httpx
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select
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

@router.get("/default_location", response_model=DefaultLocationResponse)
async def get_default_location(request: Request,db: Annotated[AsyncSession,Depends(get_session)],gmail:str,account_type:str):
   
    city = "New York"
    country = "United States"
    lat = 40.7128
    lon = -74.0060

    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        user_ip = forwarded_for.split(",")[0].strip()
    else:
        user_ip = request.client.host if request.client else None
    is_local = (
        not user_ip
        or user_ip.startswith("127.")
        or user_ip == "::1"
        or user_ip.startswith("192.168.")
        or user_ip.startswith("10.")
        or user_ip.startswith("172.")
    )
    if is_local:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"https://ipwho.is/")
                
                if res.status_code == status.HTTP_200_OK:
                    data = res.json()
                    if data.get("success"):
                        lat = data.get("latitude", lat)
                        lon = data.get("longitude", lon)
                        city = data.get("city") or city
                        country = data.get("country") or country
        except Exception as e:
            print(f"Error fetching location: {e}")
    else:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"https://ipwho.is/{user_ip}")
                
                if res.status_code == status.HTTP_200_OK:
                    data = res.json()
                    if data.get("success"):
                        lat = data.get("latitude", lat)
                        lon = data.get("longitude", lon)
                        city = data.get("city") or city
                        country = data.get("country") or country
        except Exception as e:
            print(f"Error fetching location: {e}")
    query_Personal = await db.scalars(select(PersonalInfo).where((PersonalInfo.gmail == gmail) & (PersonalInfo.account_type == account_type)))
    final_query_Personal = query_Personal.first()
    
    if final_query_Personal:
            final_query_Personal.region = f"{city}{f", {country}" if (country != "" and country is not None) else ""}"
            db.add(final_query_Personal)
            await db.commit()
            await db.refresh(final_query_Personal)
    return DefaultLocationResponse(
        location=LocationSchema(city=city, lat=lat, lon=lon, country=country,region=final_query_Personal.region if final_query_Personal else "")
    )