
from datetime import datetime, timezone
from typing import Optional, List
from sqlmodel import SQLModel,MetaData, Field, Relationship
from typing import Annotated


class FavoriteCity(SQLModel, table=True):
    __tablename__ = "favorite_city"
    
    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    fav_id: Annotated[str, Field(default=None, index=True)]
    
    user_id: Annotated[int, Field(default=None, index=True)]
    account_type: Annotated[str, Field(default=None,index=True)]
    gmail: Annotated[str, Field(default=None, index=True)]
    city: Annotated[str, Field(default=None, index=True)]
    country: Annotated[str, Field(default=None, index=True)]
    country_code: Annotated[str, Field(default="")]
    
    lon: Annotated[float, Field(default=0)]
    lat: Annotated[float, Field(default=0)]
    daytime: Annotated[str, Field(default=None)]
    climate: Annotated[str, Field(default=None)]
    wind_speed: Annotated[float, Field(default=0)]
    offset: Annotated[int, Field(default=0)]
    time: Annotated[str, Field(default=None)]
    full_date: Annotated[str, Field(default=None)]
    
    temp_kelvin: Annotated[float, Field(default=0)]
    temp_celsius: Annotated[float, Field(default=0)]
    temp_fahrenheit: Annotated[float, Field(default=0)]
    feel_like_celsius: Annotated[float, Field(default=0)]
    feel_like_level: Annotated[str, Field(default=None)]
    feel_like_fahreheit: Annotated[float, Field(default=0)]
    feel_like_kelvin: Annotated[float, Field(default=0)]
    pressure: Annotated[float, Field(default=0)]
    visibility: Annotated[float, Field(default=0)]
    humidity: Annotated[float, Field(default=0)]

   
class DonationByUser(SQLModel, table=True, ):
    __tablename__ = "donation"
    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    gmail: Annotated[str, Field(default=None,index=True)]
    account_type: Annotated[str, Field(default=None,index=True)]
    donated_at:  Annotated[str, Field(default_factory=lambda: str(datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")))]
    description: Annotated[str,Field(default=None)]
    amount: Annotated[str,Field(default=0)]
    pay_by: Annotated[str,Field(default=None)]
    succeed: Annotated[bool,Field(default=None)]

class PersonalInfo(SQLModel, table=True, ):
    __tablename__ = "personal_info"
    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    full_name: Annotated[str, Field(default=None,index=True)]
    gmail: Annotated[str, Field(default=None,index=True)]
    account_type: Annotated[str, Field(default=None,index=True)]
    change_at:  Annotated[str, Field(default_factory=lambda: str(datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")))]
    profile: Annotated[str,Field(default =None)]
    bio: Annotated[str,Field(default=None)]
    region: Annotated[str,Field(default="")]
    country_code: Annotated[str,Field(default="")]
    local_time: Annotated[str,Field(default="")]
    utc: Annotated[str,Field(default="")]
    offset: Annotated[int,Field(default=0)]
    effect_on: Annotated[bool,Field(default=False)]
    darkmode: Annotated[bool,Field(default=True)]
    
class PersonalSong(SQLModel,table=True):
    __tablename__ = "personal_song"
    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    gmail: Annotated[str, Field(default=None,index=True)]
    account_type: Annotated[str, Field(default=None,index=True)]
    change_at:  Annotated[str, Field(default_factory=lambda: str(datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")))]
    song: Annotated[str,Field(default="")]

class FeedBackByUser(SQLModel, table=True, ):
    __tablename__ = "feedback"
    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    gmail: Annotated[str, Field(default=None,index=True)]
    account_type: Annotated[str, Field(default=None,index=True)]
    sended_at:  Annotated[str, Field(default_factory=lambda: str(datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")))]
    message: Annotated[str,Field(default=None,max_length=(255))]
    image: Annotated[Optional[str],Field(default="")]
    
class NotificationUser(SQLModel, table=True):
    __tablename__ = "notification"
    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    is_read: Annotated[bool, Field(default=False, index=True)]
    title: Optional[str] = Field(default=None)             
    notification_id: Optional[str] = Field(default=None,unique=True,index=True)    
    time_live: Optional[int] = Field(default=None)        
    gmail: Optional[str] = Field(default=None)              
    color: Optional[str] = Field(default=None,index=True)          
    account_type: Optional[str] = Field(default=None, index=True)
    read_at: Optional[str] = Field(default=None)
    sended_at: Annotated[str, Field(default_factory=lambda: str(datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")))]
    type_msg: Optional[str] = Field(default=None)       
    
class NotificationMessage(SQLModel, table=True):
    __tablename__ = "notification_message"
    
    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    notification_id: str = Field(default=None,foreign_key="notification.notification_id", index=True, unique=True)
    gmail: Annotated[str, Field(default=None,index=True)]
    account_type: Annotated[str, Field(default=None,index=True)]
    message: str = Field(default="")
    
class ChatMessage(SQLModel, table=True):
    """
    Stores every chat message — both public (receiver_id = None)
    and private (receiver_id = <other user>).
    """
    __tablename__ = "chat_message"

    id: Optional[int] = Field(default=None, primary_key=True, index=True)

    sender_id: Annotated[str, Field(index=True)]               # user.id as string
    sender_name: Annotated[str, Field(default="",index=True)]       
    sender_account_type: Annotated[str,Field(default="",index=True)]
    sender_gmail: Annotated[str,Field(default="",index=True)]
    sender_profile: Annotated[str,Field(default="")] 
    receiver_account_type: Annotated[str,Field(default=None,index=True)]
    receiver_id: Annotated[Optional[str], Field(default=None, index=True)]  
    receiver_name: Annotated[Optional[str], Field(default=None)]
    is_read: Annotated[bool,Field(default=False, index=True)]
    content: Annotated[str, Field(max_length=2000)]
    message_type: Annotated[str, Field(default="public", index=True)]  
    created_at: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    created_at_iso: Annotated[str,Field(default_factory=lambda:datetime.now(timezone.utc).isoformat())]

    is_deleted: Annotated[bool, Field(default=False, index=True)]


class ChatOnlineUser(SQLModel, table=True):
    """
    Tracks which users currently have an open WebSocket.
    Cleaned up automatically on disconnect.
    """
    __tablename__ = "chat_online_user"

    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    user_id: Annotated[str, Field(index=True)]
    user_name: Annotated[str, Field(default="")]
    gmail: Annotated[str,Field(default="",index=True)]
    account_type: Annotated[str, Field(default="",index=True)]
    created_at_iso: Annotated[str,Field(default_factory=lambda:datetime.now(timezone.utc).isoformat())]
    connected_at: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    last_seen: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    is_online: Annotated[bool,Field(default=False,index=True)]
class ChatPrivateThread(SQLModel, table=True):
    """
    Creates a unique conversation between two users.
    `pair_key` is a sorted composite so (A,B) == (B,A).
    """
    __tablename__ = "chat_private_thread"

    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    # e.g. "12_45" — smallest id first
    pair_key: Annotated[str, Field(index=True)]

    user_a_id: Annotated[str, Field(index=True)]
    user_a_name: Annotated[str, Field(default="")]
    user_a_account_type: Annotated[str,Field(default="",index=True)]
    user_b_id: Annotated[str, Field(index=True)]
    user_b_account_type: Annotated[str,Field(default="",index=True)]
    user_b_name: Annotated[str, Field(default="")]

    last_message: Annotated[Optional[str], Field(default=None)]
    last_message_at: Annotated[Optional[str], Field(default=None)]
    created_at: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    created_at_iso: Annotated[str,Field(default_factory=lambda:datetime.now(timezone.utc).isoformat())]
    is_archived: Annotated[bool, Field(default=False)]

class ChatDeletedUser(SQLModel, table=True):
    """
    When a user is deleted from the account system, we keep a copy here
    so that their chat history remains readable / auditable.
    """
    __tablename__ = "chat_deleted_user"

    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    user_id: Annotated[str, Field(index=True)]
    user_name: Annotated[str, Field(default="")]
    gmail: Annotated[str, Field(default="")]
    profile: Annotated[str,Field(default="")]
    account_type: Annotated[str, Field(default="")]
    deleted_at: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    deleted_by: Annotated[str, Field(default="self")]
  
class ChatUserFriends(SQLModel, table=True):
    __tablename__ = "chat_user_friends"

    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    owner_id: Annotated[str, Field(index=True)]
    owner_account_type: Annotated[str,Field(default="",index=True)]
    friend_id: Annotated[str, Field(index=True)]
    friend_name: Annotated[str, Field(default="")]
    friend_gmail: Annotated[str, Field(default="",index=True)]
    friend_account_type: Annotated[str, Field(default="",index=True)]
    added_at: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    is_mute: Annotated[bool, Field(default=False)]
    is_add: Annotated[bool, Field(default=True)]
    is_block: Annotated[bool,Field(default=False)]
    last_clear_at: Annotated[str, Field(default="")]
    
class ChatAddedUser(SQLModel, table=True):
    """
    Records the first time a user connects to the chat system.
    Useful for the "List_User_add" view.
    """
    __tablename__ = "chat_added_user"

    id: Optional[int] = Field(default=None, primary_key=True, index=True)

    user_id: Annotated[str, Field(index=True)]
    user_name: Annotated[str, Field(default="")]
    gmail: Annotated[str, Field(default="",index=True)]
    account_type: Annotated[str, Field(default="",index=True)]
    is_active: Annotated[bool,Field(default=None,index=True)]
    added_at: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
   
    
# unmute public chat
class ChatUserPublic(SQLModel, table=True):
    __tablename__ = "chat_user_public"

    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    owner_id: Annotated[str, Field(index=True)]
    owner_account_type: Annotated[str,Field(default="",index=True)]
    public_muted: Annotated[bool, Field(default=False)]
    updated_at: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]
    
class PublicMessageRead(SQLModel, table=True):
    __tablename__ = "public_message_read"

    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    message_id: Annotated[int, Field(index=True)]
    reader_id: Annotated[str, Field(index=True)]
    reader_account_type: Annotated[str,Field(default="",index=True)]
    read_at: Annotated[str, Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"))]