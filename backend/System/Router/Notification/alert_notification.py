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
from Service.weather_condition import generate_weather_alert_content
from ..OpenWeather.open_weather import WeatherResponse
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
    notification_id = str(uuid.uuid4())
    current_time_utc = await deal_timezone(db,gmail,account_type)
    formatted_date_time = current_time_utc.strftime("%a %d %b %Y, %I:%M %p")
  
    alert_info = generate_weather_alert_content(weather_payload)
    
    title = alert_info["title"]
    message = alert_info["message"]
    notification_type = alert_info["type"]
    color = alert_info["color"]
    query_alert_notif = (
        await db.scalars(
            select(NotificationUser).where(
                (NotificationUser.gmail == gmail)
                & (NotificationUser.account_type == account_type)
                & (NotificationUser.type_msg.notin_(["update", "welcome_signin", "welcome_login"]))
            )
        )
    ).first()

    if query_alert_notif:
        query_alert_msg = (
            await db.scalars(
                select(NotificationMessage).where(
                    NotificationMessage.notification_id == query_alert_notif.notification_id
                )
            )
        ).first()

        query_alert_notif.title = title
        query_alert_notif.sended_at = formatted_date_time
        query_alert_notif.color = color
        query_alert_notif.time_live = ttl
        query_alert_notif.is_read = False
        query_alert_notif.type_msg = notification_type
        db.add(query_alert_notif)

        if query_alert_msg:
            query_alert_msg.message = message
            db.add(query_alert_msg)

        active_notif_id = query_alert_notif.notification_id
    else:
        new_notification = NotificationUser(
            gmail=gmail,
            title=title,
            is_read=False,
            time_live=ttl,
            notification_id=notification_id,
            account_type=account_type,
            sended_at=formatted_date_time,
            type_msg=notification_type,
            color=color,
        )
        db.add(new_notification)
        await db.flush()

        new_message = NotificationMessage(
            notification_id=notification_id,
            message=message,
            gmail=gmail,
            account_type=account_type,
        )
        db.add(new_message)
        active_notif_id = notification_id

    await db.commit()

    result_response = Notification_Alert(
        notification_id=active_notif_id,
        title=title,
        type=notification_type,
        color=color,
        message=message,
        sended_at=formatted_date_time,
        time_live=ttl,
        account_type=account_type,
        gmail=gmail,
    )
    return Welcome_Response(
        detail="Weather notification successfully generated and sent! ✅",
        notifcation_info=result_response,
    )