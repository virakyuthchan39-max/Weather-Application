import uuid,httpx
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select,func
from Service.favorite_list import verify_user
from fastapi import APIRouter,status,Depends,HTTPException
from typing import Annotated
from Database.database import get_session,get_application
from Database.model_application import NotificationUser ,NotificationMessage,PersonalInfo
from Database.model_account import UserSignIn, GoogleSignIn, FacebookSignIn, GithubSignIn
from pydantic import BaseModel
from datetime import timedelta
router = APIRouter()

class Notification_Welcome(BaseModel):
        notification_id: str
        title:str
        message:str
        type:str
        color:str
        sended_at:str
        time_live:int
        is_read: bool
        account_type: str
        gmail: str
        
class  Welcome_Response(BaseModel):
    detail: str
    notifcation_info: Notification_Welcome

async def deal_timezone(db:AsyncSession,gmail:str,account_type:str):
    offset = 0
    user_offset = (await db.scalars(select(PersonalInfo).where((PersonalInfo.gmail == gmail) & (func.lower(PersonalInfo.account_type) == account_type.lower())))).first()
    if user_offset:
        offset = user_offset.offset
    return datetime.now(timezone.utc) + timedelta(seconds=offset)  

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

@router.post("/welcome_notification_signin",status_code=status.HTTP_200_OK,response_model = Welcome_Response)
async def send_welcome_notification(
    db:Annotated[AsyncSession,Depends(get_application)],
    db_user: Annotated[AsyncSession, Depends(get_session)],
    user_id:int,
    gmail: str,
    account_type: str,
    ttl: int
    ):
    """
    Creates and saves a welcome notification to the database for a newly authenticated user.
    """
    await verify_user(db_user,user_id,gmail,account_type)
    user = await return_username(db_user,user_id,gmail,account_type)
    notification_id = str(uuid.uuid4())
    current_time_utc = await deal_timezone(db_user,gmail,account_type)
    # You can also format this using your existing format_datetime helper if needed
    formatted_date_time = current_time_utc.strftime("%a %d %b %Y, %I:%M %p")

    # 3. Build the notification payload matching your JSON requirements
    title = "Account Acception !"
    message = (
        f"Congratulation {user.username} ! you had been passing the account authication. "
        "in addiction you can enjoy in this application. however we had been developed "
        "it for 3 weeks just for learning. it sometime had the secret bug. that it! "
        "Please contact us if something went wrong! (Click the button)"
    )
    notification_type = "welcome_signin"
    color = "green"
    query_notification_signin = (await db.scalars(select(NotificationUser).where((NotificationUser.gmail == gmail)  & (func.lower(NotificationUser.account_type) == account_type.lower()) & (NotificationUser.type_msg == notification_type)))).first()
    if query_notification_signin:
        query_notification_signin.sended_at = datetime.now(timezone.utc).strftime("%a %d %b %Y, %I:%M %p")
        query_notification_signin.time_live=7
        new_notification = query_notification_signin
        db.add(new_notification)
    else:
        new_notification = NotificationUser(
            gmail=gmail,
            title=title,
            is_read=False,
            notification_id=notification_id,
            time_live=ttl,
            account_type=account_type,
            sended_at= formatted_date_time,
            type_msg=notification_type,
            color=color,  
        )
        db.add(new_notification)
        await db.flush()     
        new_message = NotificationMessage(notification_id=notification_id,gmail=gmail,account_type=account_type, message=message)
        db.add(new_message)
    await db.commit()
    result_response = Notification_Welcome(
            notification_id= new_notification.notification_id,
            title= title,
            gmail=gmail,
            is_read=new_notification.is_read,
            message= message,
            type= notification_type,
            color= color,
            sended_at= datetime.now(timezone.utc).strftime("%a %d %b %Y, %I:%M %p"),
            time_live= ttl,
            account_type= account_type,
    )

    return Welcome_Response(
        detail = "Sending Welcome's notification was success! ✅",
        notifcation_info=result_response,
    )
    
    
@router.post("/welcome_notification_login",status_code=status.HTTP_200_OK,response_model = Welcome_Response)
async def send_welcome_notification(
    db:Annotated[AsyncSession,Depends(get_application)],
    db_user: Annotated[AsyncSession, Depends(get_session)],
    user_id:int,
    gmail: str,
    account_type: str,
    ttl: int
    ):
    """
    Creates and saves a welcome notification to the database for a newly authenticated user.
    """
    await verify_user(db_user,user_id,gmail,account_type)
    user =  await return_username(db_user,user_id,gmail,account_type)
    notification_id = str(uuid.uuid4())
    
    # 2. Get current full date and local time format (e.g., "Friday 30 October 2026, 04:51 PM")
    current_time_utc = await deal_timezone(db_user,gmail,account_type)
    # You can also format this using your existing format_datetime helper if needed
    formatted_date_time = current_time_utc.strftime("%a %d %b %Y, %I:%M %p")

    # 3. Build the notification payload matching your JSON requirements
    title = "Account Recallation !"
    message = (
        f"Welcome back {user.username} !. "
        "in addiction you can enjoy in this application. however we had been developed "
        "it for 3 weeks just for learning. it sometime had the secret bug. that it! "
        "Please contact us if something went wrong! (Click the button)"
    )
    notification_type = "welcome_login"
    color = "green"
    query_notification_login = (await db.scalars(select(NotificationUser).where((NotificationUser.gmail == gmail) & (func.lower(NotificationUser.account_type) == account_type.lower()) & (NotificationUser.type_msg == notification_type)))).first()
    if query_notification_login:
        query_notification_login.sended_at = datetime.now(timezone.utc).strftime("%a %d %b %Y, %I:%M %p")
        query_notification_login.time_live=7
        new_notification = query_notification_login
        db.add(new_notification)
    else:
        new_notification = NotificationUser(
            gmail=gmail,
            title=title,
            is_read=False,
            notification_id=notification_id,
            time_live=ttl,
            account_type=account_type,
            sended_at= formatted_date_time,
            type_msg=notification_type,
            color=color,  
        )
        db.add(new_notification)
        await db.flush() 
        new_message = NotificationMessage(notification_id=notification_id, message=message,gmail= new_notification.gmail,account_type= new_notification.account_type)
        db.add(new_message)       
    await db.commit()
    result_response = Notification_Welcome(
            notification_id= new_notification.notification_id,
            title= title,
            message= message,
            is_read= new_notification.is_read,
            type= notification_type,
            color= color,
            gmail= gmail,
            sended_at= datetime.now(timezone.utc).strftime("%a %d %b %Y, %I:%M %p"),
            time_live= ttl,
            account_type= account_type,
       
    )

    return Welcome_Response(
        detail = "Sending Welcome's notification was success! ✅",
        notifcation_info=result_response,
    )    