import uuid
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select,func
from .welcome_notification import deal_timezone
from Service.favorite_list import verify_user
from fastapi import APIRouter,status,Depends,HTTPException
from typing import Annotated
from Database.database import get_session,get_application
from .welcome_notification import deal_timezone
from Database.model_application import NotificationUser, NotificationMessage
from Database.model_account import UserSignIn, GoogleSignIn, FacebookSignIn, GithubSignIn
from pydantic import BaseModel
router = APIRouter()

class Notification_Update(BaseModel):
        notification_id: str
        title:str
        message:str
        type:str
        color:str
        sended_at:str
        time_live:int
        account_type: str
        gmail: str
        
class Welcome_Response(BaseModel):
    detail: str
    notifcation_info: Notification_Update
    
async def return_username(db_user:AsyncSession,user_id:int,email:str,account_type:str):
        acc_type = account_type.lower()
        
        if acc_type == "regular":
            stmt = select(UserSignIn).where((UserSignIn.id == user_id) & (UserSignIn.gmail == email) & (func.lower(UserSignIn.account_type) == acc_type))
        elif acc_type == "google":
            stmt = select(GoogleSignIn).where((GoogleSignIn.id == user_id) & (GoogleSignIn.gmail == email)  & (func.lower(GoogleSignIn.account_type) == acc_type))
        elif acc_type == "facebook":
            stmt = select(FacebookSignIn).where((FacebookSignIn.id == user_id) & (FacebookSignIn.gmail == email)  & (func.lower(FacebookSignIn.account_type) == acc_type))
        elif acc_type == "github":
            stmt = select(GithubSignIn).where((GithubSignIn.id == user_id) & (GithubSignIn.gmail == email)  & (func.lower(GithubSignIn.account_type) == acc_type))
        else:
            raise HTTPException(detail="Invalid account type!", status_code=status.HTTP_400_BAD_REQUEST)

        result = await db_user.scalars(stmt)
        user = result.first()
        if not user:
            raise HTTPException(detail=f"This {account_type} account isn't found!", status_code=status.HTTP_404_NOT_FOUND)
        return user

    
@router.get("/weather_notification_update",status_code=status.HTTP_200_OK,response_model = Welcome_Response)
async def send_Update_notification(
    db:Annotated[AsyncSession,Depends(get_application)],
    db_user: Annotated[AsyncSession, Depends(get_session)],
    user_id:int,
    gmail: str,
    account_type: str,
    ttl:int
    ):
    """
    Creates and saves a update notification to the database for a newly authenticated user.
    """
    await verify_user(db_user,user_id,gmail,account_type)
    user = await return_username(db_user,user_id,gmail,account_type)
    notification_id = str(uuid.uuid4())

    # 2. Get current full date and local time format (e.g., "Friday 30 October 2026, 04:51 PM")
    current_time_utc = await deal_timezone()

    # 3. Build the notification payload matching your JSON requirements
    title = "The New System update!"
    message = (
        f"Hello {user.username}👋🏻! We're adding more feature, fixing bugs, upgrading security, and we also optimize the speed here. "
        "So keep enjoying your city search and have more fun of music and feature !."
    )
    notification_type = "update"
    color = "green"
    query_update_title = await db.scalars(select(NotificationMessage).where((func.lower(NotificationMessage.gmail) == gmail.lower()) & (func.lower((NotificationUser.account_type) == account_type.lower())))).first()
    if not query_update_title:
        new_notification = NotificationUser(
                gmail=gmail,
                title=title,
                is_read=False,
                notification_id=notification_id,
                time_live=ttl,
                account_type=account_type,
                sended_at=await deal_timezone(db_user,gmail,account_type),
                type_msg=notification_type,
                color=color,  
            )

        db.add(new_notification)
        await db.flush() 
    else:
        query_update_title.time_live = ttl
        query_update_title.sended_at = await deal_timezone(db_user,gmail,account_type)
        db.add(query_update_title)    
    query_update = await db.scalars(select(NotificationMessage).where((func.lower(NotificationMessage.gmail) == gmail.lower()) & (func.lower((NotificationUser.account_type) == account_type.lower()))))
    final_query_update = query_update.first()
    if not final_query_update:   
        new_message = NotificationMessage(notification_id=notification_id, message=message,gmail=new_notification.gmail,account_type =new_notification.account_type)
        db.add(new_message)     
        await db.commit()
    result_response = Notification_Update(
            notification_id= notification_id,
            title= title,
            message= message,
            type= notification_type,
            color= color,
            gmail= gmail,
            sended_at= await deal_timezone(db_user,gmail,account_type),
            time_live= ttl,
            account_type= account_type,
    )
    return Welcome_Response(
        detail = "Sending Update's notification was success! ✅",
        notifcation_info=result_response,
    )
    