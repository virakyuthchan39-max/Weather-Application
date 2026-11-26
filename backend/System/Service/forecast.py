from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime,timezone, timedelta

class HourlyItemSchema(BaseModel):
    time: str       
    celsius: float     
    fahrenheit: float
    weather_main: str  
    weather_icon: str  
    wind_speed: float 
    wind_deg: int
    humidity: int
    local_time: str
    time: str
    wind_gust:float
    clouds_cover: int
    clouds_level: str
    dew_point_celsius: float
    dew_point_farhrenheit: float
    dew_point_kelvin: float
    dew_level: str
    snow_hour: Optional[float] = None
    rain_hour: Optional[float] = None
    snow_level: Optional[str] = None
    rain_level: Optional[str] = None
    main: str
    description: str = ""
    visibility: float
    feel_like: float
    pressure: float
    wind_level: str
    pressure_level: str
# 2. Schema សម្រាប់ព្យាករណ៍ប្រចាំថ្ងៃ (Daily Forecast Item - 5 Days)
class DailyItemSchema(BaseModel):
    date: str         
    temp_day: float
    temp_min: float
    temp_max: float
    celsius: float     
    fahrenheit: float
    weather_main: str
    weather_icon: str
    wind_deg: int
    wind_speed: float
    humidity: float
    wind_gust: float
    clouds_cover: int
    dew_point_celsius: float
    dew_point_farhrenheit: float
    dew_point_kelvin: float
    dew_level: str
    snow_hour: Optional[float] = None
    moon_phase: int
    moonrise: str
    moonset: str
    moonset_dt: int
    moonrise_dt: int
    rain_hour: Optional[float] = None
    snow_level: Optional[str] = None
    rain_level: Optional[str] = None
    mp_level: str
    clouds_level: str
    wind_level: str
    pressure_level: str
# 3. Schema មេសម្រាប់ផ្ញើទិន្នន័យសរុបទៅ Frontend
class ForecastResponseSchema(BaseModel):
    lat: float
    lon: float
    timezone: str
    hourly: List[HourlyItemSchema]
    daily: List[DailyItemSchema]



def kelvin_to_celsius(k: float) -> float:
    return round(k, 2) 
def kelvin_to_fahrenheit(k: float) -> float:
    return round(k * 9 / 5 + 32, 2)  

def dew_to_fahrenheit(k: float) -> float:
    return round(k * 9 / 5 + 32, 2) 
def dew_to_kelvin(k: float) -> float:
    return round(k + 273.15, 2) 

def classify_dew_level(celsius: float) -> str:
    if celsius < 10:
        return "Dry"
    elif celsius < 0:
        return "Very Dry"
    elif 15 <= celsius <= 18:
        return "Comfortable"
    elif 22 <= celsius <= 24:
        return "Oppressive"
    elif 19 <= celsius <= 21: 
        return "Muggy"
    else:
         return "Danger"
def rain_level_modify(mm:float) -> str:
    if mm < 2.5:
        return "Light"
    if 7.6 >= mm >= 2.5:
      return "Morderate"
    elif 50.0 >= mm >= 10.0:
        return "Heavy"
    return "Torrential"

def snow_level_modify(mm:float) -> str:
    if mm < 1.0:
        return "Light"
    if 4.0 >= mm >= 1.0:
      return "Morderate"
    elif 8.0 >= mm > 4.0:
        return "Heavy"
    return "Blizzard"
def moon_phase_level(phase:int):
  if (phase == 0 or phase == 100): return "New Moon"
  if (phase < 25): return "Waxing Crescent"
  if (phase == 25): return "First Quarter"
  if (phase < 50): return "Waxing Gibbous"
  if (phase >= 50 and phase <= 52): return "Full Moon"
  if (phase < 75): return "Waning Gibbous"
  if (phase == 75): return "Last Quarter"
 
  return "Waning Crescent";

def clouds_level_modify(cl:int =0):
    if  cl <= 10: return "Clear"
    elif 10 < cl <= 25 : return "Few"
    elif 25 < cl <= 50: return "Scattered"
    elif 50 < cl <= 84: return "Broken"
    return "Overcast"
def windySpeed_level_modify(wd:float =0.0):
    if  wd <= 3.3: return "Light"
    elif 3.3 < wd <= 10.7 : return "Moderate"
    elif 10.7 < wd <= 17.1: return "Strong"
    elif 17.1 < wd <= 24.4: return "Gale"
    elif 24.4 < wd <= 32.6: return "Storm"
    return "Hurricane"


def pressure_level_modify(pr:int):
    if  pr < 1000: return "Low"
    elif 1000 < pr <= 1020 : return "Normal"
    elif 1020 < pr <= 1040: return "High"
    return "Extreme High"

async def parse_weather_forecast(raw_data: dict) -> ForecastResponseSchema:
    tz_offset_seconds = raw_data.get("timezone_offset", 0) 
    custom_tz = timezone(timedelta(seconds=tz_offset_seconds))

    first_daily = raw_data.get("daily", [])
    current = raw_data.get("current", [])
    is_polar_night = False
    if first_daily:
        sunrise_val = first_daily[0].get("sunrise", 1)
        sunset_val = first_daily[0].get("sunset", 1)
        if sunrise_val == 0 and sunset_val == 0:
            is_polar_night = True

    parsed_hourly = []
    for hour in raw_data.get("hourly", [])[:8]: 
        dt_local = hour.get("dt")
        
        time_str_local = datetime.fromtimestamp(dt_local, tz=custom_tz).strftime("%I:%M %p")    
        time_str = datetime.fromtimestamp(dt_local, tz=custom_tz).strftime("%H:%M")    
        
        # យក Icon ដើមពី OpenWeather
        icon = hour["weather"][0]["icon"]
        
        if is_polar_night and "d" in icon:
            icon = icon.replace("d", "n")
            
        rain_val = hour.get("rain", 0.0)
        if isinstance(rain_val, dict):
            rain_hour = rain_val.get("1h", 0.0)
        else:
            rain_hour = float(rain_val) if rain_val else 0.0

        snow_val = hour.get("snow", 0.0)
        if isinstance(snow_val, dict):
            snow_hour = snow_val.get("1h", 0.0)
        else:
            snow_hour = float(snow_val) if snow_val else 0.0

        day_dew = hour.get("dew_point", 0.0)
        if isinstance(day_dew, dict):
            day_dew = day_dew.get("day", 0.0)
        parsed_hourly.append(
            HourlyItemSchema(
                time=time_str,
                local_time=time_str_local,
                celsius=kelvin_to_celsius(hour.get("temp", 0.0)),
                fahrenheit=kelvin_to_fahrenheit(hour.get("temp", 0.0)),
                weather_main=hour["weather"][0]["main"],
                weather_icon=icon,
                wind_speed=hour.get("wind_speed", 0),
                wind_deg=hour.get("wind_deg", 0),
                wind_gust= hour.get("wind_gust",0.0),
                dew_point_celsius=hour.get("dew_point",0.0),
                dew_point_farhrenheit=dew_to_fahrenheit(hour.get("dew_point",0.0)),
                dew_point_kelvin=dew_to_kelvin(hour.get("dew_point",0.0)),
                clouds_cover = int(round(hour.get("clouds",0))),
                dew_level = classify_dew_level(day_dew),
                rain_hour= rain_hour,
                snow_hour= snow_hour,
                rain_level= rain_level_modify(rain_hour),
                snow_level= snow_level_modify(snow_hour),
                main = hour.get("weather",{})[0].get("main",""),
                description= hour.get("weather",{})[0].get("description",""),
                visibility= current.get("visibility",0),
                feel_like = current.get("feels_like",0.0),
                pressure= current.get("pressure",0),
                humidity= current.get("humidity",0),
                wind_level = windySpeed_level_modify(hour.get("wind_speed",0.0)),
                clouds_level= clouds_level_modify(int(round(hour.get("clouds",0)))),
                pressure_level = pressure_level_modify(hour.get("pressure",0))
            )
        )

    parsed_daily = []
    for day in raw_data.get("daily", [])[:5]:
        dt_local = day.get("dt")
        date_str = datetime.fromtimestamp(dt_local, tz=custom_tz).strftime("%A, %d %b")
        
        day_temp = day["temp"]["day"]
        day_icon = day["weather"][0]["icon"]
        if is_polar_night and "d" in day_icon:
            day_icon = day_icon.replace("d", "n")
        rain_val = day.get("rain", 0.0)
        if isinstance(rain_val, dict):
            rain_hour = rain_val.get("1h", 0.0)
        else:
            rain_hour = float(rain_val) if rain_val else 0.0

        snow_val = day.get("snow", 0.0)
        if isinstance(snow_val, dict):
            snow_hour = snow_val.get("1h", 0.0)
        else:
            snow_hour = float(snow_val) if snow_val else 0.0
        day_dew = day.get("dew_point", 0.0)
        if isinstance(day_dew, dict):
             day_dew = day_dew.get("day", 0.0)
             
        moonrise= day.get("moonrise",0)
        moon_phase= round(day.get("moon_phase") * 100)
        moonset= day.get("moonset",0)
        date_moonrise = datetime.fromtimestamp(moonrise, tz=custom_tz).strftime("%I:%m %p")
        date_moonset = datetime.fromtimestamp(moonset, tz=custom_tz).strftime("%I:%m %p")
        parsed_daily.append(
        DailyItemSchema(
                date=date_str,
                temp_day=kelvin_to_celsius(day_temp),
                temp_min=kelvin_to_celsius(day["temp"]["min"]),
                temp_max=kelvin_to_celsius(day["temp"]["max"]),
                humidity=int(round(day.get("humidity",0))),
                wind_speed=day.get("wind_speed",0),
                celsius=kelvin_to_celsius(day_temp),
                fahrenheit=kelvin_to_fahrenheit(day_temp),
                weather_main=day["weather"][0]["main"],
                wind_deg=day.get("wind_deg",0),
                weather_icon=day_icon,
                wind_gust= day.get("wind_gust",0.0),
                dew_point_celsius=day.get("dew_point",0.0),
                dew_point_farhrenheit=dew_to_fahrenheit(day.get("dew_point",0.0)),
                dew_point_kelvin=dew_to_kelvin(day.get("dew_point",0.0)),
                clouds_cover = int(round(day.get("clouds",0))),
                dew_level = classify_dew_level(day_dew),
                rain_hour= rain_hour,
                snow_hour= snow_hour,
                moonrise= date_moonrise,
                moon_phase= moon_phase,
                moonset= date_moonset,
                moonset_dt= day.get("moonset",0),
                moonrise_dt= day.get("moonrise",0),
                rain_level= rain_level_modify(rain_hour),
                snow_level= snow_level_modify(snow_hour),
                mp_level=moon_phase_level(moon_phase),
                wind_level = windySpeed_level_modify(day.get("wind_speed",0.0)),
                clouds_level=clouds_level_modify(int(round(day.get("clouds",0)))),
                pressure_level = pressure_level_modify(day.get("pressure",0))
            )
        )

    return ForecastResponseSchema(
        lat=raw_data.get("lat", 0),
        lon=raw_data.get("lon", 0),
        timezone=raw_data.get("timezone", "UTC"),
        hourly=parsed_hourly,
        daily=parsed_daily
    )