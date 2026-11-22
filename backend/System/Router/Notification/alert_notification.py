import uuid
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from Service.favorite_list import verify_user
from fastapi import APIRouter,status,Depends,HTTPException,Body
from typing import Annotated
from Database.database import get_session,get_application
from Router.OpenWeather.open_weather import WeatherResponse
from Database.model_application import NotificationUser,NotificationMessage
from Database.model_account import UserSignIn, GoogleSignIn, FacebookSignIn, GithubSignIn
from pydantic import BaseModel
from .welcome_notification import deal_timezone
from ..OpenWeather.open_weather import clean_country_name,clean_territory_name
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
    climate = weather.climate.lower() if weather.climate else ""
    wind = weather.wind
    wind_speed = wind.speed if wind and wind.speed else 0
    wind_gust = wind.gust if wind and wind.gust else 0
    temp_cel_felt= weather_data.temperature.feel_like_celsius
    humidity = weather_data.temperature.humidity
    temp_cel= weather_data.temperature.celsius
    location_str = f"{city} {f'({country.upper()})' if (country != 'N/A') else ""}"

    # 1. Heavy Rain / Thunderstorm & Flood Warning
    if ("heavy rain" in climate) or ("thunderstorm" in climate) or ("moderate rain" in climate):
        return {
            "title": "Heavy Rain & Flood Warning! 🌧️",
            "message": f"It might become the heavy rain and potential thunderstorms and they will active. This may cause uncomfortable travel conditions and localized flooding in {location_str}. Stay safe!",
            "type": "alert",
            "color": "yellow"
        }
    if "heavy intensity rain" in climate: 
         return {
                    "title": "Heavy instenity rain 🌧️",
                    "message": f"It's extremely heavy rain and potential thunderstorms and they will come here in {location_str}. Stay safe!",
                    "type": "alert",
                    "color": "red"
                }   
    if temp_cel_felt <= 10:
            return {
            "title": f"It feel like extremely cold today ({temp_cel_felt} °C) ❄️",
            "message": f"The weather's temperature become extremely cold today here in {location_str} due of humidity ({humidity}%) and it can give you a caught of cold 🤒 or might getting the heart attack due freeze your body. be careful about yourself from low temperature here if better stay at your comfort zone.",
            "type": "alert",
            "color": "red"
        }
    if temp_cel_felt <= 10:
            return {
            "title": f"It feel like cold today ({temp_cel_felt} °C) ❄️",             
            "message": f"The weather's temperature might be look normally in {temp_cel} °C. in addition it can touch you the cold vibe here in {location_str} due of humidity ({humidity}%) and however it doesn't hurt you anyway. it would give you a comfortable. Enjoy your weather today!",
            "type": "alert",
            "color": "yellow"
        }
            
    if  30 < temp_cel_felt <= 35:
        return {
            "title": f"It feel like hot today ({temp_cel_felt} °C) 🔥",
            "message": f"The weather's temperature might be look normally in {temp_cel} °C. in addition it feel like extremely hot here in {location_str} due of humidity ({humidity}%) and however it sometime burn your skin. So please use the sunscreen to protect your skin/face from high UV attack. Enjoy your weather today!",
            "type": "alert",
            "color": "yellow"
        }
                
    if temp_cel_felt > 35:
            return {
                "title": f"It feel like extremely hot today ({temp_cel_felt} °C) 🔥",
                "message": f"The weather's temperature is extremely hot now in {location_str} due of humidity ({humidity}%) and it fully can  burn your skin. so please use the sunscreen to protect your skin/face from high UV attack. Enjoy your weather today!",
                "type": "alert",
                "color": "red"
            }    
  
    # 2. Blizzard / Heavy Snow Alert
    if "snow" in climate and (wind_speed > 8 or wind_gust > 10):
        return {
            "title": "Blizzard Warning! ❄️",
            "message": f"Extreme snow conditions and low visibility detected. A blizzard is forming in {location_str}. Stay indoors if possible and keep warm!",
            "type": "alert",
            "color": "red"
        }
    if "mist" in climate:
        return {
            "title": "Mist Warning! ☁️",
            "message": f"The mist conditions and low visibility detected. it's coming in {location_str}. Be careful on the road of your driving or riding",
            "type": "alert",
            "color": "yellow"
        }
    if "fog" in climate:
            return {
                "title": "Foggy Warning! ☁️",
                "message": f"The Extreme mist conditions and low visibility detected. it's coming in {location_str}. Be careful on the road of your driving or riding",
                "type": "alert",
                "color": "red"
            }    
    # 3. Insane Wind / Severe Gusts Alert
    if (wind_gust > 15 or wind_speed > 12):
        return {
            "title": "Wind Alert! 💨",
            "message": f"Danger! High-speed winds and gusts (Speed: {wind_speed} m/s, Gust: {wind_gust} m/s) detected in {location_str}. Please secure outdoor property and drive carefully on the road.",
            "type": "alert",
            "color": "yellow"
        }
    # 4. Default
    else:
        return {
            "title": "Weather Status is Stable ⛅",
            "message": f"Weather conditions in {location_str} is currently normal and stable. Enjoy your day and check back for live updates!",
            "type": "info",
            "color": "green"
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