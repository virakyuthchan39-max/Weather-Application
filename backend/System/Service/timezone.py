from datetime import datetime, timezone, timedelta
from pydantic import BaseModel


class DateTimeSchema(BaseModel):
    current_time: str
    local_time: str
    full_date: str
    sunrise: str
    sunset: str
    sunset_dt: int
    sunrise_dt: int
    offset: int
    hour: int
    dt: int

def format_datetime(offset_seconds: int,offset:int,dt:int,sunrise:int,sunset:int) -> DateTimeSchema:
    tz = timezone(timedelta(seconds=offset_seconds))
    now = datetime.now(tz)
    dt_sunrise = datetime.fromtimestamp(sunrise, tz)
    dt_sunset = datetime.fromtimestamp(sunset, tz)
    return DateTimeSchema(
        current_time=now.strftime("%I:%M %p"),
        local_time = now.strftime("%H:%M"),
        full_date=now.strftime("%A, %d %B %Y"),
        offset=offset,
        dt=dt,
        sunset_dt=sunset,
        sunrise_dt=sunrise,
        sunset=dt_sunset.strftime("%I:%M %p") ,
        sunrise=dt_sunrise.strftime("%I:%M %p") ,
        hour = now.hour
    )
