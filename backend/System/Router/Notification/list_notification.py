
from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select,func
from typing import Annotated
from Database.database import get_application
from Database.model_application import NotificationUser, NotificationMessage
from pydantic import BaseModel

router = APIRouter()

class NotificationItem(BaseModel):
    notification_id: str
    title: str
    message: str
    type: str
    color: str
    sended_at: str
    is_read: bool
    time_live: int
    account_type: str
    gmail: str

class ListNotificationResponse(BaseModel):
    detail: str
    notifications: list[NotificationItem]

@router.get("/list_notifications", response_model=ListNotificationResponse)
async def list_notifications(
    gmail: str,
    account_type: str,
    db: Annotated[AsyncSession, Depends(get_application)]
):
    # ១. ទាញយក NotificationUser ទាំងអស់របស់អ្នកប្រើ
    query = select(NotificationUser).where(
        (NotificationUser.gmail == gmail) & 
        (func.lower(NotificationUser.account_type) == account_type.lower())
    ).order_by(NotificationUser.id.desc())
    
    result = await db.scalars(query)
    notifs = result.all()

    # ២. ទាញយក Message សម្រាប់ Notification នីមួយៗ
    final_list = []
    for n in notifs:
        msg_query = await db.scalars( select(NotificationMessage)
                .where(NotificationMessage.notification_id == n.notification_id)
                .where((func.lower(NotificationMessage.gmail) == n.gmail.lower()) & (func.lower(NotificationMessage.account_type) == n.account_type.lower())))
        
        
        msg_obj = msg_query.first()
        print(msg_obj)
        msg_text = msg_obj.message if msg_obj else ""

        final_list.append(NotificationItem(
            notification_id=n.notification_id,
            title=n.title,
            message=msg_text,
            type=n.type_msg,
            color=n.color,
            sended_at=n.sended_at,
            is_read=n.is_read,
            time_live=n.time_live,
            account_type=n.account_type,
            gmail=n.gmail,
        ))

    return ListNotificationResponse(
        detail="Notifications fetched successfully! ✅",
        notifications=final_list
    )