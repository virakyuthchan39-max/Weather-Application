from fastapi import (HTTPException, status, APIRouter, Query,Request)
from pydantic import BaseModel
from dotenv import load_dotenv
from pathlib import Path
import pycountry,os, httpx

from Service.temperature import TemperatureSchema, convert_temperature, classify_level
from Service.location import LocationSchema, build_location
from Service.timezone import DateTimeSchema, format_datetime
from Memory.localStorage import cache_get, cache_set
from Service.daytime import get_detailed_time_phase
from Service.air_quality_check import check_quality_of_air
from Service.forecast import parse_weather_forecast,ForecastResponseSchema
from Service.uv_check import check_uv_rate
from typing import Annotated,Optional
from slowapi import Limiter
from slowapi.util import get_remote_address
limiter = Limiter(key_func=get_remote_address)

root_dir = Path(__file__).resolve().parents[2]
env_path = root_dir / "DevOp" / ".env.api"
load_dotenv(dotenv_path=env_path)

OPEN_WEATHER_GEO_URL = "https://api.openweathermap.org/geo/1.0/direct"
OPEN_WEATHER_API_KEY = os.getenv("OPEN_WEATHER_API_KEY", "")
OPEN_WEATHER_BASE_URL = os.getenv(
    "OPEN_WEATHER_BASE_URL",
    "https://api.openweathermap.org/data/2.5/weather",
)
WEATHER_CACHE_TTL = int(os.getenv("WEATHER_CACHE_TTL", 288))

class WindySchemes(BaseModel):
    gust: float
    speed: float
    deg: int
    direction: str
class WeatherExtraInfo(BaseModel):
    uv_rate: int
    air_quality: int
    check_air_quality: str
    check_uv_rate: str
    chance_of_rain: int
class WeatherInfo(BaseModel):
    daytime: str
    climate: str
    snow_hour: Optional[float] = 0.0
    rain_hour: Optional[float] = 0.0
    extra_info: WeatherExtraInfo
    wind: WindySchemes

class WeatherResponse(BaseModel):
    weather: WeatherInfo
    temperature: TemperatureSchema
    forecast: ForecastResponseSchema
    level: str
    location: LocationSchema
    datetime: DateTimeSchema

router = APIRouter()

def clean_territory_name(name: str):
    if not name or name == "N/A":
        return "N/A"

    cleaned = name.strip()

    # 1. Comprehensive Prefixes (Lowercased for matching)
    prefixes_to_remove = [
        "special capital region of ",
        "autonomous region of ",
        "national capital region of ",
        "federal district of ",
        "federation of",
        "governorate of ",
        "province of ",
        "republic of ",
        "territory of ",
        "state of ",
        "region of ",
        "municipality of ",
        "prefecture of ",
        "department of ",
        "district of ",
        "county of ",
    ]

    # Loop and strip prefix case-insensitively
    cleaned_lower = cleaned.lower()
    for prefix in prefixes_to_remove:
        if cleaned_lower.startswith(prefix):
            cleaned = cleaned[len(prefix):].strip()
            cleaned_lower = cleaned.lower()
            break

    # 2. Comprehensive Suffixes
    terms_to_remove = [
        " autonomous region",
        " autonomous republic",
        " administrative region",
        " national capital region",
        " federal district",
        " local municipality",
        " metropolitan borough",
        " municipal corporation",
        " autonomous okrug",
        " autonomous oblast",
        " metropolitan city",
        " prefecture",
        " department",
        " territory",
        " republic",
        " province",
        " governorate",
        " district",
        " subdistrict",
        " region",
        " oblast",
        " okrug",
        " county",
        " parish",
        " borough",
        " division",
        " zone",
        " sector",
        " area",
        " municipality",
        " township",
        " commune",
        " canton",
        " ward",
        " town",
        " village",
        " state",
        " kray",
        " krai",
        " raion",
        " rayon",
        " partido",
        " comarca",
        " kreis",
        " landkreis",
        " bezirk",
        " kabupaten",
        " kecamatan",
        " kelurahan",
        " desa",
        " gun",
        " shi",
        " xian",
        " zhen",
        " capital"
    ]

    cleaned_lower = cleaned.lower()
    for term in terms_to_remove:
        if cleaned_lower.endswith(term):
            cleaned = cleaned[: -len(term)].strip()
            cleaned_lower = cleaned.lower()
            break

    return cleaned


def clean_country_name(name: str):
    if not name or name == "N/A":
        return "N/A"
    
    # ១. Mapping ឈ្មោះពិសេសៗដែល pycountry តែងតែចេញមកវែងៗ ឬចង់ប្ដូរតាមចិត្ត
    overrides = {
        "russian federation": "Russia",
        "korea, republic of": "South Korea",
        "korea, democratic people's republic of": "North Korea",
        "venezuela, bolivarian republic of": "Venezuela",
        "iran, islamic republic of": "Iran",
        "syrian arab republic": "Syria",
        "bolivia, plurinational state of": "Bolivia",
        "tanzania, united republic of": "Tanzania",
        "viet nam": "Vietnam",
        "lao people's democratic republic": "Laos",
        "palestine, state of": "Palestine" ,
        "SVALBARD AND JAN MAYEN".lower():"Norway",
        "HOLY SEE (VATICAN CITY STATE)".lower():"Vatican",
        "CONGO, THE DEMOCRATIC REPUBLIC OF THE".lower():"Congo",
        "BRUNEI DARUSSALAM".lower(): "Brunei",
        "BOSNIA AND HERZEGOVINA".lower(): "Bonsia",
    }
    
    name_lower = name.lower().strip()
    if name_lower in overrides:
        return overrides[name_lower]
    prefixes_to_remove = [
        "republic of ",
        "state of ",
        "islamic republic of ",
        "democratic republic of the ",
        "dem. rep. of the ",
        "commonwealth of "
    ]
    
    cleaned = name
    for prefix in prefixes_to_remove:
        if cleaned.lower().startswith(prefix):
            cleaned = cleaned[len(prefix):]
            break
            
    return cleaned.strip()

def convert_country_name(code: str):
    if not code or code == "N/A":
        return "N/A"
    country = pycountry.countries.get(alpha_2=code.upper())
    if country:
        raw_name = getattr(country, "common_name", country.name)
        return clean_country_name(raw_name)
    return code


def calculate_wind_direction(value:int):
    directions = [
    'North', 'North-Northeast', 'Northeast', 'East-Northeast',
    'East', 'East-Southeast', 'Southeast', 'South-Southeast',
    'South', 'South-Southwest', 'Southwest', 'West-Southwest',
    'West', 'West-Northwest', 'Northwest', 'North-Northwest'
    ]
    index = round((value % 360) /22.5)
    result = directions[index % 16]
    return result


async def get_weather_extras(lat: float, lon: float) -> WeatherExtraInfo:
    async with httpx.AsyncClient() as client:
        # ប្រើ lat និង lon ដែលបានផ្ទៀងផ្ទាត់រួច
        aqi_url = f"https://api.openweathermap.org/data/2.5/air_pollution?lat={lat}&lon={lon}&appid={OPEN_WEATHER_API_KEY}"
        aqi_response = await client.get(aqi_url)
        aqi_data = aqi_response.json()
        
        onecall_url = f"https://api.openweathermap.org/data/3.0/onecall?lat={lat}&lon={lon}&exclude=minutely,alerts&appid={OPEN_WEATHER_API_KEY}"
        onecall_response = await client.get(onecall_url)
        weather_data = onecall_response.json()
        
        aqi_index = int(round(aqi_data["list"][0].get("main").get("aqi", 0)))
        uv_index = int(round(weather_data.get("current",{}).get("uvi",0)))
        chance_of_rain = int(round(weather_data["hourly"][0].get("pop", 0.0) * 100))
       
        result = WeatherExtraInfo(
            uv_rate=uv_index,
            air_quality=aqi_index,
            chance_of_rain=chance_of_rain,
            check_uv_rate=check_uv_rate(uv_index),
            check_air_quality=check_quality_of_air(aqi_index)
        )
        return result

async def get_forecast(lat: float, lon: float) -> ForecastResponseSchema:
    async with httpx.AsyncClient() as client:
        forecast_url = f"https://api.openweathermap.org/data/3.0/onecall?lat={lat}&lon={lon}&appid={OPEN_WEATHER_API_KEY}&units=metric"
        forecast_response = await client.get(forecast_url)
        forecast_data = forecast_response.json()
        result = await parse_weather_forecast(forecast_data)
        return result


async def fetch_weather(city: str, country_code: str = "", lat: Optional[float] = None, lon: Optional[float] = None) -> WeatherResponse:
    country_code = country_code.strip()

    if lat is not None and lon is not None and lat != 0 and lon != 0:
        cache_key = f"weather:lat:{lat}:lon:{lon}"
        weather_params = {"lat": lat, "lon": lon, "appid": OPEN_WEATHER_API_KEY}
        geo_url = "https://api.openweathermap.org/geo/1.0/direct"
        geo_params = {"lat": lat, "lon": lon, "limit": 1, "appid": OPEN_WEATHER_API_KEY}
    else:
        query = f"{city},{country_code}" if country_code else city
        cache_key = f"weather:{query.lower()}"
        weather_params = {"q": query, "appid": OPEN_WEATHER_API_KEY}
        geo_url = OPEN_WEATHER_GEO_URL
        geo_params = {"q": query, "limit": 1, "appid": OPEN_WEATHER_API_KEY}
   
    cached = await cache_get(cache_key)
    if cached:
       try: 
          return WeatherResponse(**cached)
       except Exception:
            pass

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            res = await client.get(OPEN_WEATHER_BASE_URL, params=weather_params)
            locat = await client.get(geo_url, params=geo_params) 
    except httpx.RequestError as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Weather service unreachable: {e}",
        )
   
    if res.status_code == status.HTTP_404_NOT_FOUND:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Location not found for '{city}'",
        )
    if res.status_code != status.HTTP_200_OK:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"OpenWeather error ({res.status_code}): {res.text}",
        )
  
    data = res.json()
    
    # ✅ យក lat និង lon ពី data["coord"] ជានិច្ច
    actual_lat = data["coord"].get("lat", 0.0)
    actual_lon = data["coord"].get("lon", 0.0)

    state_name = ""
    try:
        data_locat = locat.json()
        if isinstance(data_locat, list) and len(data_locat) > 0:
            raw_state = data_locat[0].get("state", "")
            state_name = clean_territory_name(raw_state)
    except Exception:
        pass

    # ---------- 2. ទាញយកទិន្នន័យពី One Call API 3.0 សម្រាប់ Current ----------
    current_celsius = 0.0
    current_feel_like = 0.0
    current_humidity = 0.0
    current_pressure = 0.0
    current_visibility = 10000.0
    current_wind_speed = 0.0
    current_wind_gust = 0.0
    current_wind_deg = 0
    current_climate = "N/A"
    landscape_result = 0.0
   
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            onecall_url = f"https://api.openweathermap.org/data/3.0/onecall?lat={actual_lat}&lon={actual_lon}&exclude=minutely,hourly,daily,alerts&appid={OPEN_WEATHER_API_KEY}&units=metric"
            onecall_response = await client.get(onecall_url)
            onecall_data = onecall_response.json()
            
            current_data = onecall_data.get("current", {})
            
            current_celsius = float(current_data.get("temp", 0.0))
            current_feel_like = float(current_data.get("feels_like", 0.0))
            current_humidity = float(current_data.get("humidity", 0.0))
            current_pressure = float(current_data.get("pressure", 0.0))
            current_visibility = float(current_data.get("visibility", 10000.0))
            
            if "wind_speed" in current_data:
                current_wind_speed = float(current_data.get("wind_speed", 0.0))
                current_wind_gust = float(current_data.get("wind_gust", 0.0))
                current_wind_deg = int(current_data.get("wind_deg", 0))
            if "weather" in current_data and len(current_data["weather"]) > 0:
                current_climate = current_data["weather"][0].get("description", "N/A").title()
    except Exception as e:
        # Fallback ប្រសិនបើ One Call API Error
        main = data.get("main", {})
        current_celsius = float(main.get("temp", 0.0)) - 273.15
        current_feel_like = float(main.get("feels_like", 0.0)) - 273.15
        current_humidity = float(main.get("humidity", 0.0))
        current_pressure = float(main.get("pressure", 0.0))
        current_visibility = float(data.get("visibility", 10000.0))
        current_wind_speed = float(data.get("wind", {}).get("speed", 0.0))
        current_wind_gust = float(data.get("wind", {}).get("gust", 0.0))
        current_wind_deg = int(data.get("wind", {}).get("deg", 0))
        if "weather" in data and len(data["weather"]) > 0:
            current_climate = data["weather"][0].get("description", "N/A").title()

    async def get_elevation(lat: float, lon: float) -> float:
    # បង្គត់ត្រឹម ២ ខ្ទង់ក្រោយក្បៀស (ប្រហែល 1.1km) ដើម្បីឲ្យប្រើ Cache រួមគ្នាបានច្រើន
        elev_cache_key = f"elevation:{round(lat, 2)}:{round(lon, 2)}"
        
        cached_elev = await cache_get(elev_cache_key)
        if cached_elev is not None:
            return float(cached_elev)

        # ដាក់ User-Agent ដើម្បីកុំឲ្យ Cloudflare/Open-Meteo ប្លុកថាជា Bot
        headers = {"User-Agent": "WeatherApplication/1.0 (contact@weather-application-backend-5fb0.onrender.com)"}
        url = f"https://api.open-meteo.com/v1/elevation?latitude={lat}&longitude={lon}"

        try:
            async with httpx.AsyncClient(timeout=5.0, headers=headers) as client:
                res = await client.get(url)
                if res.status_code == 200:
                    data = res.json()
                    elev_list = data.get("elevation")
                    if isinstance(elev_list, list) and len(elev_list) > 0 and elev_list[0] is not None:
                        val = float(elev_list[0])
                        # Save ទុកក្នុង Cache រយៈពេល ៣០ ថ្ងៃ (ព្រោះកម្ពស់ដីមិនប្រែប្រួលទេ)
                        await cache_set(elev_cache_key, val, ttl=2592000)
                        return val
        except Exception as e:
            print(f"Open-Meteo failed: {e}")
        return 0.0
    sys_data = data.get("sys", {})
    tz_offset = data.get("timezone", 0)
    dt_time = data.get("dt", 0)
    sunrise = sys_data.get("sunrise", 0)
    sunset = sys_data.get("sunset", 0)
    country_codes = sys_data.get("country", "N/A")
    formatted_country = convert_country_name(country_codes)
    air_uv_rain = await get_weather_extras(lat=actual_lat, lon=actual_lon)

    windy = WindySchemes(
        speed=current_wind_speed, 
        gust=current_wind_gust, 
        deg=current_wind_deg, 
        direction=calculate_wind_direction(current_wind_deg)
    )
    
    temperature = convert_temperature(
        celsius=current_celsius,
        humidity=current_humidity,
        pressure=current_pressure,
        visibility=current_visibility,
        feel_like=current_feel_like
    )
    
    location = build_location(
        country=formatted_country,
        city=data.get("name", "N/A"),
        lon=actual_lon,
        lat=actual_lat,
        country_code=country_codes,
        territory=state_name,
        landscape= await get_elevation(actual_lat,actual_lon)
    )
    
    dt = format_datetime(tz_offset, offset=tz_offset, dt=dt_time, sunset=sunset, sunrise=sunrise)
    daytime = get_detailed_time_phase(dt_timestamp=dt.dt, sunset_timestamp=sunset, sunrise_timestamp=sunrise, offset_seconds=tz_offset)
   
    response = WeatherResponse(
        weather=WeatherInfo(
            daytime=daytime,
            climate=current_climate,
            wind=windy,
            extra_info=air_uv_rain,    
            snow_hour=data.get("snow", {}).get("1h", 0.0),
            rain_hour=data.get("rain", {}).get("1h", 0.0)    
        ),
        forecast=await get_forecast(lat=actual_lat, lon=actual_lon),
        temperature=temperature,
        level=classify_level(temperature.celsius),
        location=location,
        datetime=dt
    )

    await cache_set(cache_key, response.model_dump(), ttl=WEATHER_CACHE_TTL)  
    return response
@router.get("/weather", response_model=WeatherResponse)
@limiter.limit("15/minute")
async def get_weather(
    request: Request,
    city: Annotated[str, Query(min_length=1, description="City name or Province name")],
    country_code: Optional[str] = Query(default="", min_length=0, description="Country code"),
    lat: Optional[float] = Query(default=None, description="Latitude for accurate location"),
    lon: Optional[float] = Query(default=None, description="Longitude for accurate location")
):
    return await fetch_weather(city=city, country_code=country_code,lat=lat,lon=lon)