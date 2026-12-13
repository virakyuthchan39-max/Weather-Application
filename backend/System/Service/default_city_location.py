from fastapi import APIRouter, Request, status, Depends, HTTPException
from pydantic import BaseModel
from typing import Annotated
from Database.database import get_session
import httpx
import ipaddress
from datetime import datetime, timezone, timedelta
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


def is_private_ip(ip: str) -> bool:
    try:
        return ipaddress.ip_address(ip).is_private
    except ValueError:
        return True


def extract_real_ip(request: Request) -> str | None:
    """
    យក IP ពិតរបស់អ្នកប្រើប្រាស់តាមលំដាប់អាទិភាព:
    1. CF-Connecting-IP (Cloudflare — ត្រឹមត្រូវបំផុត)
    2. X-Forwarded-For (ធាតុទីមួយ)
    3. X-Real-IP
    4. request.client.host (fallback)
    """
    cf_ip = request.headers.get("cf-connecting-ip")
    if cf_ip:
        ip = cf_ip.strip()
        if not is_private_ip(ip):
            return ip

    xff = request.headers.get("x-forwarded-for")
    if xff:
        # យកធាតុទីមួយដែលមិនមែន private IP
        for part in xff.split(","):
            ip = part.strip()
            if ip and not is_private_ip(ip):
                return ip

    x_real_ip = request.headers.get("x-real-ip")
    if x_real_ip and not is_private_ip(x_real_ip.strip()):
        return x_real_ip.strip()

    if request.client:
        ip = request.client.host
        if not is_private_ip(ip):
            return ip
    return None


async def lookup_ipwhois(ip: str) -> dict | None:
    """ហៅ ipwho.is ជាមួយ timeout និង log ត្រឹមត្រូវ"""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            res = await client.get(f"https://ipwho.is/{ip}")
            if res.status_code != status.HTTP_200_OK:
                print(f"[ipwho.is] HTTP {res.status_code} for {ip}")
                return None
            data = res.json()
            if not data.get("success"):
                print(f"[ipwho.is] success=false for {ip}: {data.get('message', 'unknown')}")
                return None
            return data
    except Exception as e:
        print(f"[ipwho.is] error for {ip}: {type(e).__name__}: {e}")
        return None


async def lookup_ipapi(ip: str) -> dict | None:
    """Fallback ទីពីរ — ipapi.co"""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            res = await client.get(f"https://ipapi.co/{ip}/json/")
            if res.status_code != status.HTTP_200_OK:
                print(f"[ipapi.co] HTTP {res.status_code} for {ip}")
                return None
            data = res.json()
            if data.get("error"):
                print(f"[ipapi.co] error for {ip}: {data.get('reason', 'unknown')}")
                return None
            # បម្លែងទៅទម្រង់ដូច ipwho.is ដើម្បីប្រើរួមគ្នា
            return {
                "success": True,
                "latitude": data.get("latitude", 0),
                "longitude": data.get("longitude", 0),
                "city": data.get("city", ""),
                "country": data.get("country_name", ""),
                "country_code": data.get("country_code", ""),
                "timezone": {
                    "offset": data.get("utc_offset", 0),
                    "utc": data.get("timezone", ""),
                },
            }
    except Exception as e:
        print(f"[ipapi.co] error for {ip}: {type(e).__name__}: {e}")
        return None


@router.get("/default_location", response_model=DefaultLocationResponse)
async def get_default_location(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_session)],
    gmail: str,
    account_type: str,
):
    # Defaults (ប្រើតែពេលរកមិនឃើញទីតាំងពិត)
    city = "New York"
    country = "United States"
    lat = 40.7128
    lon = -74.0060
    country_user = ""
    city_user = ""
    country_code_user = ""
    offset_user = 0
    utc_user = ""

    user_ip = extract_real_ip(request)
    print(f"[default_location] resolved user_ip: {user_ip}")

    if user_ip:
        # សាកល្បង ipwho.is មុន
        data = await lookup_ipwhois(user_ip)

        # បើបរាជ័យ សាកល្បង ipapi.co
        if not data:
            print(f"[default_location] ipwho.is failed, trying ipapi.co")
            data = await lookup_ipapi(user_ip)

        if data:
            lat = data.get("latitude", lat) or lat
            lon = data.get("longitude", lon) or lon
            city = data.get("city") or city
            country = data.get("country") or country
            city_user = data.get("city", "")
            country_user = data.get("country", "")
            country_code_user = data.get("country_code", "")
            tz_data = data.get("timezone", {})
            offset_user = tz_data.get("offset", 0) if isinstance(tz_data, dict) else 0
            utc_user = tz_data.get("utc", "") if isinstance(tz_data, dict) else ""
            print(
                f"[default_location] resolved: city={city} country={country} "
                f"country_code={country_code_user} offset={offset_user}"
            )
        else:
            print(f"[default_location] all providers failed for {user_ip}")
    else:
        print("[default_location] no valid user IP found")

    # រក្សាទុកទៅ PersonalInfo
    query_Personal = await db.scalars(
        select(PersonalInfo).where(
            (PersonalInfo.gmail == gmail) & (PersonalInfo.account_type == account_type)
        )
    )
    final_query_Personal = query_Personal.first()

    if final_query_Personal:
        final_query_Personal.country_code = country_code_user
        final_query_Personal.offset = offset_user
        final_query_Personal.utc = utc_user
        tz = timezone(timedelta(seconds=final_query_Personal.offset))
        now = datetime.now(tz).strftime("%d %b %Y (%I:%M %p)")
        final_query_Personal.local_time = now
        region_str = city_user or ""
        if country_user:
            region_str = f"{region_str}, {country_user}"
        final_query_Personal.region = region_str
        db.add(final_query_Personal)
        await db.commit()
        await db.refresh(final_query_Personal)

    return DefaultLocationResponse(
        location=LocationSchema(
            city=city,
            lat=lat,
            lon=lon,
            country=country,
            region=final_query_Personal.region if final_query_Personal else "",
        )
    )