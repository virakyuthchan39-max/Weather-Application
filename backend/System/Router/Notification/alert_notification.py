import uuid
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from Service.favorite_list import verify_user
from fastapi import APIRouter,status,Depends,HTTPException,Body
from typing import Annotated
from Database.database import get_session,get_application
from Database.model_application import NotificationUser,NotificationMessage
from Database.model_account import UserSignIn, GoogleSignIn, FacebookSignIn, GithubSignIn
from pydantic import BaseModel
from .welcome_notification import deal_timezone
from ..OpenWeather.open_weather import WeatherResponse,clean_country_name,clean_territory_name
router = APIRouter()

# ... (កូដខាងលើដដែល)

class Notification_Alert(BaseModel):
    notification_id: str
    title: str
    message: str
    type: str
    color: str
    sended_at: str
    time_live: int
    account_type: str
    gmail: str
    
class Welcome_Response(BaseModel):
    detail: str
    notifcation_info: Notification_Alert
    
async def return_username(db_user: AsyncSession, user_id: int, gmail: str, account_type: str):
    account_type = account_type.lower()
    if account_type == "regular":
               stmt = select(UserSignIn).where((UserSignIn.id == user_id) & (UserSignIn.gmail == gmail))
    elif account_type == "google":
        stmt = select(GoogleSignIn).where((GoogleSignIn.id == user_id) & (GoogleSignIn.gmail == gmail))
    elif account_type == "facebook":
        stmt = select(FacebookSignIn).where((FacebookSignIn.id == user_id) & (FacebookSignIn.gmail == gmail))
    elif account_type == "github":
        stmt = select(GithubSignIn).where((GithubSignIn.id == user_id) & (GithubSignIn.gmail == gmail))
    else:
        raise HTTPException(detail="Invalid account type!", status_code=status.HTTP_400_BAD_REQUEST)

    result = await db_user.scalars(stmt)
    final_result = result.first()
    if not final_result:
        raise HTTPException(detail=f"This {account_type} account isn't found!", status_code=status.HTTP_404_NOT_FOUND)
    return final_result

def generate_weather_alert_content(weather_data: WeatherResponse):
    weather = weather_data.weather
    city = clean_territory_name(weather_data.location.city)
    country = clean_country_name(weather_data.location.country)
    c = weather.climate.lower() if weather.climate else ""
    wind = weather.wind
    wind_speed = wind.speed if wind and wind.speed else 0
    wind_gust = wind.gust if wind and wind.gust else 0
    temp_cel_felt = weather_data.temperature.feel_like_celsius
    humidity = weather_data.temperature.humidity
    temp_cel = weather_data.temperature.celsius
    location_str = f"{city} {f'({country.upper()})' if (country != 'N/A') else ''}"
    daytime = weather_data.weather.daytime.lower()  # ✅ បន្ថែម daytime
    snow_level = weather_data.forecast.hourly[0].snow_level.lower()
    uv_index = weather_data.weather.extra_info.uv_rate
    chance_of_rain = weather_data.weather.extra_info.chance_of_rain
    alerts = []  # ✅ ប្រមូលលក្ខខណ្ឌទាំងអស់

    # 1. ខ្យល់ខ្លាំង
    if wind_gust > 22 or wind_speed > 18:
        alerts.append({
            "title": "Severe Wind Warning! 💨",
            "message": f"Dangerous winds in {location_str} (Speed: {wind_speed} m/s, Gust: {wind_gust} m/s).",
            "color": "red",
            "type": "alert",
        })

    # 2. ព្រិល + ខ្យល់ (Blizzard)
    if "snow" in c and (wind_speed > 8 or wind_gust > 10):
        alerts.append({
            "title": "Blizzard Warning! ❄️",
            "message": f"Strong winds with snow in {location_str}. Stay indoors.",
            "color": "red",
            "type": "alert",
        })

    # 3. ភ្លៀងធ្ងន់ ឬ ព្យុះ
    if "heavy intensity rain" in c or "thunderstorm" in c:
        alerts.append({
            "title": "Heavy Rain & Storm Alert! ⛈️",
            "message": f"Heavy rain/thunderstorm in {location_str}. Watch for flooding.",
            "color": "red",
            "type": "alert",
        })

    # 4. ត្រជាក់ខ្លាំង
    if temp_cel_felt <= 0:
        alerts.append({
            "title": f"Extreme Cold Warning ({temp_cel_felt}°C) 🥶",
            "message": f"Freezing feels-like ({temp_cel_felt}°C) in {location_str}. Limit outdoor exposure.",
            "color": "red",
            "type": "alert",
        })
    elif temp_cel_felt <= 10:
        alerts.append({
            "title": f"Cold Weather Alert ({temp_cel_felt}°C) ❄️",
            "message": f"Feels like {temp_cel_felt}°C (actual {temp_cel}°C) in {location_str}. Wear warm clothing.",
            "color": "yellow",
            "type": "alert",
        })

    uv_index = weather_data.weather.extra_info.uv_rate
    if temp_cel_felt > 35 and "day" in daytime:
        alerts.append({
            "title": f"Extreme Heat Warning ({temp_cel_felt}°C) 🔥",
            "message": f"Feels like {temp_cel_felt}°C in {location_str}. Stay hydrated and use sunscreen.",
            "color": "red",
            "type": "alert",
        })
    elif 30 < temp_cel_felt <= 35 and "day" in daytime:
        alerts.append({
            "title": f"Hot Weather Advisory ({temp_cel_felt}°C) ☀️",
            "message": f"Feels like {temp_cel_felt}°C in {location_str}. Stay hydrated.",
            "color": "yellow",
            "type": "alert",
        })
    elif uv_index >= 8 and "day" in daytime:  # ✅ បន្ថែម UV Alert
        alerts.append({
            "title": f"High UV Index ({uv_index}) ☀️",
            "message": f"UV index is very high in {location_str}. Wear sunscreen and sunglasses.",
            "color": "yellow",
            "type": "alert",
        })

    # 6. ភ្លៀងមធ្យម ឬ ខ្យល់បក់
    if "moderate rain" in c or "heavy rain" in c:
        alerts.append({
            "title": "Rain & Localized Flood Advisory 🌧️",
            "message": f"Moderate to heavy rain in {location_str}. Travel carefully.",
            "color": "yellow",
            "type": "alert",
        })
    if 15 < wind_gust <= 22 or 12 < wind_speed <= 18:
        alerts.append({
            "title": "Breezy / Gusty Wind Alert 💨",
            "message": f"Gusty winds in {location_str}. Secure loose objects.",
            "color": "yellow",
            "type": "alert",
        })
    if chance_of_rain >= 80:
        alerts.append({
        "title": f"High Chance of Rain ({chance_of_rain}%) 🌧️",
        "message": f"Rain is very likely in {location_str}. Carry an umbrella.",
        "color": "yellow",
        "type": "info",
    })

    # 7. អ័ព្ទ / ស្អែក / ព្រិលស្រាល / ភ្លៀងស្រាល / សំណើមខ្ពស់
    if "fog" in c:
        alerts.append({
            "title": "Dense Fog Warning 🌫️",
            "message": f"Low visibility due to fog in {location_str}. Drive slowly.",
            "color": "red",
            "type": "alert",
        })
    if "mist" in c:
        alerts.append({
            "title": "Mist & Low Visibility ☁️",
            "message": f"Mist in {location_str}. Stay alert while driving.",
            "color": "yellow",
            "type": "alert",
        })
    if "snow" in c and wind_speed <= 8 and wind_gust <= 10:
        alerts.append({
            "title": "Snowfall Notice 🌨️",
            "message": f"Snow in {location_str}. Watch for slick surfaces.",
            "color": "yellow",
            "type": "info",
        })
    if "snow" in c and snow_level in ["heavy", "extreme"]:
        alerts.append({
        "title": "Heavy Snowfall Warning! 🌨️",
        "message": f"Heavy snow in {location_str}. Avoid travel and stay warm.",
        "color": "red",
        "type": "alert",
    })
    elif "snow" in c and snow_level in ["moderate", "light"]:
        alerts.append({
            "title": "Snowfall Notice 🌨️",
            "message": f"Snow in {location_str}. Watch for slick surfaces.",
            "color": "yellow",
            "type": "info",
        })
    if temp_cel_felt <= 0 and "night" in daytime:
        alerts.append({
        "title": f"Extreme Cold & Frost Warning ({temp_cel_felt}°C) 🥶",
        "message": f"Freezing temperatures at night in {location_str}. Watch for ice on roads.",
        "color": "red",
        "type": "alert",
    })     
    if "light rain" in c:
        alerts.append({
            "title": "Light Rain Possible 🌦️",
            "message": f"Light rain in {location_str}. Carry an umbrella.",
            "color": "yellow",
            "type": "info",
        })
    if humidity >= 80 and temp_cel_felt >= 28:
        alerts.append({
            "title": "Humid & Muggy Conditions 💧",
            "message": f"High humidity ({humidity}%) in {location_str}. Drink water.",
            "color": "yellow",
            "type": "info",
        })

    # ✅ ប្រសិនបើគ្មាន Alert សូមបង្ហាញ Stable
    if not alerts:
        return {
            "title": "Weather Status is Stable ⛅",
            "message": f"Weather in {location_str} is normal. Enjoy your day!",
            "type": "info",
            "color": "green",
        }

    if len(alerts) == 1:
            # បើមានតែ 1 លក្ខខណ្ឌ បង្ហាញធម្មតា
        return {
            "title": alerts[0]["title"],
            "message": f"{alerts[0]['message']} (Location: {location_str})",
            "type": alerts[0]["type"],
            "color": alerts[0]["color"],
        }
    else:
        # បើមានច្រើនលក្ខខណ្ឌ យក Title មកតភ្ជាប់ដោយ " & "
        combined_title = " & ".join([a["title"] for a in alerts])
        
        # យក Message មកតភ្ជាប់គ្នា (មិនដាក់ទីក្រុងដដែលៗ)
        combined_messages = " ".join([a["message"] for a in alerts])
        combined_message = f"Currently in {location_str}: {combined_messages}"
        
        # យក Color ដែលធ្ងន់ធ្ងរជាងគេ (red > yellow > green)
        color_priority = {"red": 3, "yellow": 2, "green": 1}
        combined_color = max(alerts, key=lambda a: color_priority.get(a["color"], 0))["color"]
        
        # កាត់ Title បើវែងពេក
        final_title = combined_title if len(combined_title) <= 100 else combined_title[:97] + "..."
        
        return {
            "title": final_title,
            "message": combined_message,
            "type": "alert",
            "color": combined_color,
        }

@router.post("/weather_notification_alert", status_code=status.HTTP_200_OK, response_model=Welcome_Response)
async def send_alert_notification(
    db: Annotated[AsyncSession, Depends(get_application)],
    db_user: Annotated[AsyncSession, Depends(get_session)],
    user_id: int,
    gmail: str,
    account_type: str,
    ttl: int,
    weather_payload: WeatherResponse = Body() 
):
    await verify_user(db_user, user_id, gmail, account_type)
    user = await return_username(db_user, user_id, gmail, account_type)
    
    notification_id = str(uuid.uuid4())
    current_time_utc = await deal_timezone()
    formatted_date_time = current_time_utc.strftime("%A %d %B %Y, %I:%M %p")
  
    alert_info = generate_weather_alert_content(weather_payload)
    
    title = alert_info["title"]
    message = alert_info["message"]
    notification_type = alert_info["type"]
    color = alert_info["color"]
    query_alert_notif = (await db.scalars(select(NotificationUser).where( (NotificationUser.gmail == gmail) & (NotificationUser.account_type == account_type)))).first()
    query_alert_msg = (await db.scalars(select(NotificationMessage).where( (NotificationMessage.gmail == gmail) & (NotificationMessage.account_type == account_type)))).first()
    if  query_alert_notif:
            query_alert_notif.title =  title
            query_alert_notif.sended_at =   formatted_date_time
            query_alert_notif.color = color
            query_alert_notif.time_live = ttl
            query_alert_notif.is_read = False
            query_alert_notif.type_msg = notification_type
            db.add(query_alert_notif)
            query_alert_msg.message=message
    else:
        new_notification = NotificationUser(
                gmail=gmail,
                title=title,
                is_read=False,
                time_live=ttl,
                notification_id=notification_id,
                account_type=account_type,
                sended_at=datetime.now(timezone.utc).strftime("%A %d %B %Y, %I:%M %p"),
                type_msg=notification_type,
                color=color,  
            )
        db.add(new_notification)
        await db.flush()      
        new_message = NotificationMessage(notification_id=notification_id, message=message,gmail=new_notification.gmail,account_type=new_notification.account_type)
        db.add(new_message)
    await db.commit()

    result_response = Notification_Alert(
        notification_id=notification_id,
        title=title,
        type=notification_type,
        color=color,
        message= message,
        sended_at=formatted_date_time,
        time_live=ttl,
        account_type=account_type,
        gmail=gmail
    )

    return Welcome_Response(
        detail="Weather notification successfully generated and sent! ✅",
        notifcation_info=result_response,
    )