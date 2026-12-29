from fastapi import (APIRouter, Depends, status,Request)
from pydantic import BaseModel, Field
from typing import Annotated
from datetime import datetime, timezone

from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select,func
from Database.model_application import (FeedBackByUser)
from Database.database import get_session
from slowapi import Limiter
from slowapi.util import get_remote_address
limiter = Limiter(key_func=get_remote_address)

from .favorite_list import verify_user
router = APIRouter()

class FeedBackRequest(BaseModel):
    id: int
    gmail: str
    account_type:str
    message: Annotated[str,Field(default=None,max_length=255)]
    image: Annotated[str|None,Field(default="")] 
class FeedBackSchema(BaseModel):
    id: int
    gmail: str
    account_type:str
    message: Annotated[str,Field(default=None,max_length=255)]
    sended_at: Annotated[str, Field(default_factory=lambda:datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    image: Annotated[str|None,Field(default="")] 

class FeedBackSchemaResponse(BaseModel):
    detail: Annotated[str, Field(default="This user FeedBack account successfully! ✅")]
    user_info: FeedBackSchema


@router.post("/FeedBack", status_code=status.HTTP_200_OK, response_model=FeedBackSchemaResponse)
@limiter.limit("3/5 hour")
async def FeedBack_User(
    request: Request,
    userAccount: FeedBackRequest,
    db: Annotated[AsyncSession, Depends(get_session)],
):
    final_query = await verify_user(db,userAccount.id,userAccount.gmail,userAccount.account_type)
    query_FeedBack = await db.scalars(select(FeedBackByUser).where((func.lower(FeedBackByUser.gmail) == userAccount.gmail.lower()) & (func.lower(FeedBackByUser.account_type) == userAccount.account_type.lower())))
    final_query_FeedBack = query_FeedBack.first()
    
    if final_query_FeedBack:
        final_query_FeedBack.sended_at = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        db.add(final_query_FeedBack)
    else:
        add_user_FeedBack = FeedBackByUser(
            gmail=final_query.gmail,
            message=userAccount.message,
            account_type=final_query.account_type,
            sended_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
            image= userAccount.image,
        )
        db.add(add_user_FeedBack)

    await db.commit()

    result_response = FeedBackSchema(
        id=final_query.id,
        gmail=final_query.gmail,
        message=userAccount.message,
        account_type=final_query.account_type,
        sended_at=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
        image= userAccount.image,
        
  
    )
    return FeedBackSchemaResponse(
        detail="This user FeedBack account successfully! ✅",
        user_info=result_response,
    )

