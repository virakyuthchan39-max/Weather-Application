import uuid
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select,or_,func
from Service.favorite_list import verify_user
from fastapi import APIRouter, status, Depends, HTTPException,Request,Response
from typing import Annotated
from Database.database import get_session, get_application
from Database.model_application import NotificationUser,NotificationMessage
from Database.model_account import UserSignIn, GoogleSignIn, FacebookSignIn, GithubSignIn
from pydantic import BaseModel
from Router.Account.logout_ThirdParty import Check_Valid_Token
from Security.Encryption.refresh_token import get_current_user_from_cookie
from fastapi_csrf_protect import CsrfProtect
router = APIRouter()

class DeleteResponse(BaseModel):
    detail: str

async def return_username(db_user: AsyncSession, user_id: int, email: str, account_type: str):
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

@router.delete("/delete/{notification_id}", status_code=status.HTTP_200_OK, response_model=DeleteResponse)
async def delete_notification_by_id(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_application)],
    db_user: Annotated[AsyncSession, Depends(get_session)],
    notification_id: str,
    user_id: int,
    gmail: str,
    account_type: str,
    csrf_protect: CsrfProtect = Depends(),
):
    """
    Deletes a specific notification by its ID after verifying the user's authentication token.
    """
    await csrf_protect.validate_csrf(request)
    await get_current_user_from_cookie(request)
    
    await verify_user(db_user, user_id, gmail, account_type)
    await return_username(db_user, user_id, gmail, account_type)

    # Find the notification belonging to this user and ID
    stmt_msg = (await db.scalars(select(NotificationMessage).where((NotificationMessage.notification_id == notification_id) & (NotificationMessage.gmail == gmail) & (func.lower(NotificationMessage.account_type) == account_type.lower())))).first()
    if stmt_msg:
            stmt_msg.notification_id=None
            await db.delete(stmt_msg)
    stmt = select(NotificationUser).where(
        (NotificationUser.notification_id == notification_id) & (NotificationUser.gmail == gmail) &  (func.lower(NotificationUser.account_type) == account_type.lower())
    )
    result = await db.scalars(stmt)
    notification = result.first()
 
    if not notification:
        raise HTTPException(
            detail="Notification not found or unauthorized to delete.",
            status_code=status.HTTP_404_NOT_FOUND
        )
    if notification.time_live == 0:
        await db.delete(notification)
    else:
        await db.delete(notification)
        
    await db.commit()

    return DeleteResponse(detail=f"Notification with ID {notification_id} deleted successfully✅ ! ")


@router.delete("/delete_all", status_code=status.HTTP_200_OK, response_model=DeleteResponse)
async def delete_all_notifications(
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_application)],
    db_user: Annotated[AsyncSession, Depends(get_session)],
    user_id: int,
    gmail: str,
    account_type: str
):
    """
    Deletes all notifications belonging to the authenticated user.
    """
    
    await Check_Valid_Token(request)
    
    
    
    await verify_user(db_user, user_id, gmail, account_type)
    await return_username(db_user, user_id, gmail, account_type)

    user_notifs = (
        await db.scalars(
            select(NotificationUser).where((NotificationUser.gmail == gmail) &  (func.lower(NotificationUser.account_type) == account_type.lower()))
        )
    ).all()
    notif_ids = [n.notification_id for n in user_notifs]

    # 2. Delete matching child NotificationMessage rows first
    if notif_ids:
        child_msgs = (
            await db.scalars(
                select(NotificationMessage).where(
                    or_(
                        NotificationMessage.notification_id.in_(notif_ids),
                        NotificationMessage.gmail == gmail,
                        func.lower(NotificationMessage.account_type) == account_type.lower()
                    )
                )
            )
        ).all()
        for msg in child_msgs:
            await db.delete(msg)
        await db.flush()

    # 3. Delete parent NotificationUser rows
    for notif in user_notifs:
        await db.delete(notif)

    await db.commit()

    return DeleteResponse(detail=f"All notifications for {gmail} have been deleted successfully✅ !")