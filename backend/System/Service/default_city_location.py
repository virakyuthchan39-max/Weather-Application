from fastapi import APIRouter, Request, status
from pydantic import BaseModel
import httpx

router = APIRouter()

class LocationSchema(BaseModel):
    city: str
    lat: float
    lon: float
    country: str

class DefaultLocationResponse(BaseModel):
    location: LocationSchema

@router.get("/default_location", response_model=DefaultLocationResponse)
async def get_default_location(request: Request):
    # ១. Default គឺ New York (ប្រើពេល Localhost ឬ API បរាជ័យ)
    city = "New York"
    country = "United States"
    lat = 40.7128
    lon = -74.0060

    # ២. ទាញយក IP ពិតរបស់ User
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        user_ip = forwarded_for.split(",")[0].strip()
    else:
        user_ip = request.client.host if request.client else None

    # ៣. ពិនិត្យថាតើ IP ជា Localhost ឬ Private IP ឬអត់
    #    បើជា Localhost → មិនចាំបាច់ហៅ API ទេ ព្រោះវានឹង Error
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
                    # ✅ ពិនិត្យ success មុននឹងយកតម្លៃ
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
                    # ✅ ពិនិត្យ success មុននឹងយកតម្លៃ
                    if data.get("success"):
                        lat = data.get("latitude", lat)
                        lon = data.get("longitude", lon)
                        city = data.get("city") or city
                        country = data.get("country") or country
        except Exception as e:
            print(f"Error fetching location: {e}")

    return DefaultLocationResponse(
        location=LocationSchema(city=city, lat=lat, lon=lon, country=country)
    )