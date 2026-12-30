from fastapi import APIRouter, Depends, HTTPException,status,Request,Response
from sqlmodel import select, update
from sqlmodel.ext.asyncio.session import AsyncSession
from Database.database import get_session
from Database.model_application import ChatAddedUser,ChatOnlineUser,PublicMessageRead,ChatDeletedUser,ChatPrivateThread, PersonalInfo,ChatMessage,ChatUserFriends,ChatUserPublic
from pydantic import BaseModel
from typing import Annotated
from fastapi_csrf_protect import CsrfProtect
from sqlalchemy import (cast, String,func,and_, asc, or_, select, delete,update,desc)
from datetime import datetime,timezone,timedelta
from Security.Encryption.refresh_token import (
    get_token_from_cookie,
    decode_token,
    blacklist_token,
    
)


router = APIRouter(prefix="/chat")


class MuteRequest(BaseModel):
    user_id: str
    target_id: str
    mute: bool
    account_type_a: str
    account_type_b: str

class ClearRequest(BaseModel):
    user_id: str
    target_id: str
    account_type_a:str
    account_type_b:str
    
class AddUserRequest(BaseModel):
    user_id: str
    target_id: str
    owner_account_type:str
    friend_account_type:str

class PublicMuteRequest(BaseModel):
    user_id: str
    mute: bool
    account_type: str
      
class DeleteFriendRequest(BaseModel):
    user_id: str
    target_id: str
    account_type_a:str
    account_type_b:str
    
#verify the token
async def verify_token(request:str):
    token = await get_token_from_cookie(request)
    await decode_token(token,expected_type="access")   
    
# 5. Private history
def _norm_acc_type(val: str) -> str:
      return (val or "").strip().lower()

@router.get("/users")
async def get_chat_users(
    request: Request,
    
    user_id: str,
    account_type: str | None = None,
    db: AsyncSession = Depends(get_session),
):
    await verify_token(request)
    conditions = [ChatUserFriends.owner_id == user_id]
    if account_type and account_type.strip():
        conditions.append(
            func.lower(ChatUserFriends.owner_account_type) == account_type.strip().lower()
        )
    friends = (await db.scalars(
        select(ChatUserFriends).where(*conditions)
    )).all()

    # bulk-load PersonalInfo
    gmails = list({(f.friend_gmail or "").lower() for f in friends if f.friend_gmail})
    acc_types = list({(f.friend_account_type or "").lower() for f in friends if f.friend_account_type})
    personal_map = {}
    if gmails:
        p_conditions = [func.lower(PersonalInfo.gmail).in_(gmails)]
        if acc_types:
            p_conditions.append(func.lower(PersonalInfo.account_type).in_(acc_types))
        personals = (await db.scalars(
            select(PersonalInfo).where(*p_conditions)
        )).all()
        personal_map = {
            ((p.gmail or "").lower(), (p.account_type or "").lower()): p
            for p in personals
        }
    
    result = []
    dirty = False
    for f in friends:
        personal = personal_map.get(
            ((f.friend_gmail or "").lower(), (f.friend_account_type or "").lower())
        )
        current_name = (personal.full_name if personal and personal.full_name else f.friend_name) or ""
      
        # check does user block that user
        reverse_block = (await db.scalars(
                select(ChatUserFriends).where(
                    (ChatUserFriends.owner_id == f.friend_id) &
                    (func.lower(ChatUserFriends.owner_account_type) == f.friend_account_type.lower()) &
                    (ChatUserFriends.friend_id == user_id) &
                    (func.lower(ChatUserFriends.friend_account_type) == account_type.lower()) &
                    (ChatUserFriends.is_block == True)
                )
            )).first()
        # ✅ update stale row in DB
        if personal and personal.full_name and f.friend_name != personal.full_name:
            f.friend_name = personal.full_name
            db.add(f)
            dirty = True
        rows = (await db.scalars(
            select(ChatOnlineUser).where((ChatOnlineUser.gmail == f.friend_gmail) & (func.lower(ChatOnlineUser.account_type) == f.friend_account_type.lower()))
        )).all()
        result.append({
            "user_id": f.friend_id,
            "user_name": current_name,
            "profile": personal.profile if personal and personal.profile else "",
            "gmail": f.friend_gmail,
            "is_online": (r.is_online if (r.is_online == True) else False 
                          for r in rows),
            "account_type": f.friend_account_type,
            "offset": int(personal.offset or 0) if personal else 0,   # ✅
            "utc": personal.utc if personal else "",
            "is_block": f.is_block if f.is_block else False,
            "is_blocked_by": reverse_block is not None,   
        
        })

    if dirty:
        await db.commit()
    return result



@router.patch("/block_user")
async def block_users(
    request:Request,
    
    user_a: str,
    gmail_a: str,
    target_id: str,
    account_type_a: str,
    account_type_b: str,
    is_block: bool,
    db: AsyncSession = Depends(get_session),
    csrf_protect:CsrfProtect = Depends()
):
    await csrf_protect.validate_csrf(request)
    await verify_token(request)
    
    # ✅ រក row
    row = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == user_a) &
            (func.lower(ChatUserFriends.owner_account_type) == account_type_a.lower()) &
            (ChatUserFriends.friend_id == target_id) &
            (func.lower(ChatUserFriends.friend_account_type) == account_type_b.lower())
        )
    )).first()
    
    if row:
        row.is_block = is_block
        db.add(row)
        await db.commit()
        await db.refresh(row)
    
    # ✅ រកឈ្មោះអ្នកបាន unblock
    user = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == gmail_a.lower()) &
            (func.lower(PersonalInfo.account_type) == account_type_a.lower())
        )
    )).first()
    
    return {
        "is_block": row.is_block if row and row.is_block else False,
        "user_unblock_by": user.full_name if user and user.full_name else "",
        "ok": True,
    }
async def is_blocked_between(
    db: AsyncSession,
    user_a: str, account_type_a: str,
    user_b: str, account_type_b: str,
) -> bool:
    # ពិនិត្យ A block B
    a_blocks_b = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == user_a) &
            (func.lower(ChatUserFriends.owner_account_type) == account_type_a.lower()) &
            (ChatUserFriends.friend_id == user_b) &
            (func.lower(ChatUserFriends.friend_account_type) == account_type_b.lower()) &
            (ChatUserFriends.is_block == True)
        )
    )).first()
    
    if a_blocks_b:
        return True
    
    # ពិនិត្យ B block A
    b_blocks_a = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == user_b) &
            (func.lower(ChatUserFriends.owner_account_type) == account_type_b.lower()) &
            (ChatUserFriends.friend_id == user_a) &
            (func.lower(ChatUserFriends.friend_account_type) == account_type_a.lower()) &
            (ChatUserFriends.is_block == True)
        )
    )).first()
    
    return b_blocks_a is not None



@router.get("/online_user")
async def online_users(
    gmail: str,
    account_type: str,
    db: AsyncSession = Depends(get_session),
):
    acc_norm  = (account_type or "").strip().lower()
    gmail_norm = (gmail or "").strip().lower()

    # ✅ ទាញអ្នកប្រើទាំងអស់ ដែលមាន Record (Online + Offline)
    all_rows = (await db.scalars(
        select(ChatOnlineUser)
    )).all()

    online_rows = [r for r in all_rows if r.is_online]

    each_user = (await db.scalars(
        select(ChatOnlineUser).where(
            (func.lower(ChatOnlineUser.gmail) == gmail_norm) &
            (func.lower(ChatOnlineUser.account_type) == acc_norm)
        )
    )).first()

    return {
        "online_counted": len(online_rows),
        "each_user_online": [{
            "user_id": each_user.user_id,
            "gmail": each_user.gmail,
            "account_type": each_user.account_type,
            "is_online": bool(each_user.is_online),
            "last_seen": each_user.last_seen,           # ✅ បន្ថែម
        }] if each_user else [],
        "online_users": [
            {
                "user_id": r.user_id,
                "gmail": r.gmail,
                "account_type": r.account_type,
                "is_online": bool(r.is_online),
                "last_seen": r.last_seen,               # ✅ មានសម្រាប់ទាំង Online + Offline
                "create_at_iso": r.created_at_iso,
            }
            for r in all_rows
        ],
    }

@router.patch("/mute")
async def toggle_mute(data: MuteRequest, db: AsyncSession = Depends(get_session)):
    row = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == data.user_id) &
            (func.lower(ChatUserFriends.owner_account_type) == data.account_type_a.lower()) &
            (ChatUserFriends.friend_id == data.target_id) &
            (func.lower(ChatUserFriends.friend_account_type) == data.account_type_b.lower())
        )
    )).first()
    if not row:
        raise HTTPException(404, "Friend not found")
    row.is_mute = data.mute
    db.add(row)
    await db.commit()
    return {"ok": True, "is_mute": row.is_mute}


# clear history
@router.post("/clear_history")
async def clear_history(
    request:Request,
    data: ClearRequest,
    db: AsyncSession = Depends(get_session),
    csrf_protect:CsrfProtect = Depends()
    ):
    await csrf_protect.validate_csrf(request)
    await verify_token(request)
    current = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")

    user_acc = _norm_acc_type(data.account_type_a)
    target_acc = _norm_acc_type(data.account_type_b)

    # រក friend row របស់ user_id -> target_id ជាមុន
    friend_conds = [
        ChatUserFriends.owner_id == data.user_id,
        ChatUserFriends.friend_id == data.target_id,
    ]
    if user_acc:
        friend_conds.append(func.lower(ChatUserFriends.owner_account_type) == user_acc)
    if target_acc:
        friend_conds.append(func.lower(ChatUserFriends.friend_account_type) == target_acc)

    friend_row = (
        await db.scalars(select(ChatUserFriends).where(and_(*friend_conds)))
    ).first()

    resolved_user_acc = user_acc or _norm_acc_type(friend_row.owner_account_type)
    resolved_target_acc = target_acc or _norm_acc_type(friend_row.friend_account_type)

    # លក្ខខណ្ឌផ្គូផ្គងសារ (បន្ថែម account_type បើមាន)
    dir_1_conds = [
        ChatMessage.sender_id == data.user_id,
        ChatMessage.receiver_id == data.target_id,
    ]
    dir_2_conds = [
        ChatMessage.sender_id == data.target_id,
        ChatMessage.receiver_id == data.user_id,
    ]
    if resolved_user_acc and resolved_target_acc:
        dir_1_conds.extend([
            func.lower(ChatMessage.sender_account_type) == resolved_user_acc,
            func.lower(ChatMessage.receiver_account_type) == resolved_target_acc,
        ])
        dir_2_conds.extend([
            func.lower(ChatMessage.sender_account_type) == resolved_target_acc,
            func.lower(ChatMessage.receiver_account_type) == resolved_user_acc,
        ])

    rows = (
        await db.scalars(
            select(ChatMessage).where(
                ChatMessage.message_type == "private",
                or_(and_(*dir_1_conds), and_(*dir_2_conds)),
            )
        )
    ).all()

    for r in rows:
        await db.delete(r)

    if friend_row:
        friend_row.last_clear_at = current
        db.add(friend_row)

    await db.commit()
    return {"ok": True}

@router.get("/search")
async def search_users(
    query: str,
    user_id: str,
    gmail: str,
    account_type: str,
    db: AsyncSession = Depends(get_session),
):
    q = query.strip()
    if not q:
        return []

    q_lower = q.lower()
    my_id = str(user_id).strip()
    my_gmail = _norm_acc_type(gmail)
    my_acc = _norm_acc_type(account_type)

    # 1. រកឈ្មោះបច្ចុប្បន្នពី PersonalInfo
    name_matches = (
        await db.scalars(
            select(PersonalInfo).where(PersonalInfo.full_name.ilike(f"%{q}%"))
        )
    ).all()

    name_gmails_lower = list({_norm_acc_type(p.gmail) for p in name_matches if p.gmail})

    where_parts = [
        cast(ChatAddedUser.user_id, String).ilike(f"%{q}%"),
        ChatAddedUser.user_name.ilike(f"%{q}%"),
    ]
    if name_gmails_lower:
        where_parts.append(func.lower(ChatAddedUser.gmail).in_(name_gmails_lower))
        

    rows = (
        await db.scalars(select(ChatAddedUser).where(or_(*where_parts)).limit(50))
    ).all()

    if not rows:
        return []

    # 2. Bulk-load PersonalInfo តាម (gmail, account_type)
    gmails_lower = list({_norm_acc_type(r.gmail) for r in rows if r.gmail})
    acc_types_lower = list({_norm_acc_type(r.account_type) for r in rows if r.account_type})

    personal_map: dict[tuple[str, str], PersonalInfo] = {}
    if gmails_lower and acc_types_lower:
        personals = (
            await db.scalars(
                select(PersonalInfo).where(
                    and_(
                        func.lower(PersonalInfo.gmail).in_(gmails_lower),
                        func.lower(PersonalInfo.account_type).in_(acc_types_lower),
                    )
                )
            )
        ).all()

        personal_map = {
            (_norm_acc_type(p.gmail),_norm_acc_type(p.account_type)): p for p in personals
        }

    # 3. Filter out ONLY the user's own account + keep other account types
    matched: list[tuple[ChatAddedUser, PersonalInfo | None, str]] = []
    for r in rows:
        r_id = str(r.user_id or "").strip()
        r_gmail = _norm_acc_type(r.gmail)
        r_acc = _norm_acc_type(r.account_type)

        is_me = bool(my_gmail) and (r_gmail == my_gmail) and (r_acc == my_acc)
        if is_me:
            continue

        personal = personal_map.get((r_gmail, r_acc))
        current_name = (
            (personal.full_name if personal and personal.full_name else '')
            or ""
        )

        if (
            q_lower in r_id.lower()
            or q_lower in current_name.lower()
            or q_lower in _norm_acc_type(r.user_name)
        ):
            matched.append((r, personal, current_name))

    # 4. Bulk-load friendships (ផ្គូផ្គងទាំង friend_id និង friend_account_type)
    friend_conds = [ChatUserFriends.owner_id == my_id]
    if my_acc:
        friend_conds.append(func.lower(ChatUserFriends.owner_account_type) == my_acc)

    friend_rows = (
        await db.scalars(select(ChatUserFriends).where(and_(*friend_conds)))
    ).all()

    friend_keys = {
        (_norm_acc_type(f.friend_gmail), _norm_acc_type(f.friend_account_type))
        for f in friend_rows
    }

   



    # 5. Build result
    result = []
    for r, personal, current_name in matched[:20]:
        r_gmail = _norm_acc_type(r.gmail)
        r_acc = _norm_acc_type(r.account_type)
        result.append({
            "user_id": r.user_id,                       # still the numeric id, unchanged
            "user_name": current_name if current_name else r.user_name,
            "account_type": r.account_type,
            "profile": personal.profile if personal else "",
            "gmail": r.gmail,
            "region": personal.region if personal and personal.region else "",
            "country_code": personal.country_code  if personal and personal.country_code else "",
            "is_add": (r_gmail, r_acc) in friend_keys, 
            
        })
 
    return result

@router.get("/search_friend")
async def search_friend(
    query: str,
    user_id: str,
    db: AsyncSession = Depends(get_session)
):
    q = query.strip().lower()
    if not q:
        return []

    # 1. រកតែក្នុងមិត្តភក្តិរបស់អ្នកប្រើនេះ
    friends = (await db.scalars(
        select(ChatUserFriends).where(
            ChatUserFriends.owner_id == user_id,
            (
                ChatUserFriends.friend_id.ilike(f"%{q}%") |
                ChatUserFriends.friend_name.ilike(f"%{q}%")
            )
        ).limit(30)
    )).all()

    if not friends:
        return []

    # 2. bulk-load PersonalInfo
    gmails = list({f.friend_gmail for f in friends if f.friend_gmail})
    personal_map = {}
    if gmails:
        personals = (await db.scalars(
            select(PersonalInfo).where(PersonalInfo.gmail.in_(gmails))
        )).all()
        personal_map = {(p.gmail, p.account_type.lower()): p for p in personals}

    # 3. build results — ប្រើឈ្មោះថ្មីពី PersonalInfo
    result = []
    for f in friends:
        personal = personal_map.get((f.friend_gmail, (f.friend_account_type or "").lower()))
        current_name = (personal.full_name if personal and personal.full_name else f.friend_name) or ""

        # បើ search term ត្រូវនឹងឈ្មោះថ្មី → រួមបញ្ចូល
        if q and q not in current_name.lower() and q not in (f.friend_id or "").lower():
            continue

        result.append({
            "user_id": f.friend_id,
            "user_name": current_name,
            "profile": personal.profile if personal and personal.profile else "",
            "gmail": f.friend_gmail,
            "account_type": f.friend_account_type,
            "region": personal.region if personal and personal.region else "",
            "is_add": bool(f.is_add),
          
        })
    return result


@router.post("/add")
async def add_user(
    request:Request,
    
    data: AddUserRequest,
    db: AsyncSession = Depends(get_session)):
    
    await verify_token(request)
    target_acc = _norm_acc_type(data.friend_account_type)
    owner_acc = _norm_acc_type(data.owner_account_type)
    # ✅ បើ user_id + account_type ដូចគ្នា → មិនអាច add ខ្លួនឯង
    if data.user_id == data.target_id and owner_acc == target_acc:
       raise HTTPException(400, "Cannot add yourself")

    # 1. រក target user តាម user_id + account_type
    if not target_acc:
        raise HTTPException(400, "friend_account_type is required")
 
    target = (await db.scalars(
        select(ChatAddedUser).where(
            and_(
                ChatAddedUser.user_id == data.target_id,
                func.lower(ChatAddedUser.account_type) == target_acc,
            )
        )
    )).first()
    if not target:
        raise HTTPException(404, "Target user not found")

    if not owner_acc:
       raise HTTPException(400, "owner_account_type is required")

    me = (await db.scalars(
        select(ChatAddedUser).where(
            and_(
                ChatAddedUser.user_id == data.user_id,
                func.lower(ChatAddedUser.account_type) == owner_acc,
            )
        )
    )).first()
    if not me:
        raise HTTPException(400, "Your account is not registered in the chat system")

    resolved_owner_acc = _norm_acc_type(me.account_type)

    # 3. Forward row: owner (me) -> friend (target)
    forward = (await db.scalars(
    select(ChatUserFriends).where(
        and_(
            ChatUserFriends.owner_id == me.user_id,
            func.lower(ChatUserFriends.owner_account_type) == resolved_owner_acc,
            ChatUserFriends.friend_id == target.user_id,
            func.lower(ChatUserFriends.friend_account_type) == target_acc,
        )
    )
    )).first()

    if not forward:
        db.add(ChatUserFriends(
            owner_id=me.user_id,
            owner_account_type=resolved_owner_acc,   # ✅ C's account (A ឬ B)
            friend_id=target.user_id,
            friend_account_type=target_acc,           # ✅ target's account
            friend_name=target.user_name,
            friend_gmail=target.gmail,
        ))
    else:
        forward.friend_name = target.user_name
        forward.friend_gmail = target.gmail
        db.add(forward)

    # 4. Reverse row: owner (target) -> friend (me)
    reverse = (await db.scalars(
        select(ChatUserFriends).where(
            and_(
                ChatUserFriends.owner_id == target.user_id,
                func.lower(ChatUserFriends.owner_account_type) == target_acc,
                ChatUserFriends.friend_id == me.user_id,
                func.lower(ChatUserFriends.friend_account_type) == resolved_owner_acc,
            )
        )
    )).first()

    if not reverse:
        db.add(ChatUserFriends(
            owner_id=target.user_id,
            owner_account_type=target_acc,
            friend_id=me.user_id,
            friend_account_type=resolved_owner_acc,
            friend_name=me.user_name,
            friend_gmail=me.gmail,
        ))
    else:
        reverse.friend_name = me.user_name
        reverse.friend_gmail = me.gmail
        db.add(reverse)

    await db.commit()
    return {"ok": True}



@router.delete("/delete_private")
async def delete_user(
    request:Request,
    data: DeleteFriendRequest,
    db: AsyncSession = Depends(get_session),
    csrf_protect:CsrfProtect = Depends()
):
    await csrf_protect.validate_csrf(request)
    await verify_token(request)
    
    # ✅ validate
    acc_a = _norm_acc_type(data.account_type_a or "")
    acc_b = _norm_acc_type(data.account_type_b or "")

    if not acc_a or not acc_b:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="account_type_a and account_type_b are required",
        )

    # 1. Delete forward friend link
    await db.execute(
        delete(ChatUserFriends).where(
            ChatUserFriends.owner_id == data.user_id,
            ChatUserFriends.friend_id == data.target_id,
            func.lower(ChatUserFriends.owner_account_type) == acc_a,
            func.lower(ChatUserFriends.friend_account_type) == acc_b,
        )
    )

    # 2. Delete reverse friend link
    await db.execute(
        delete(ChatUserFriends).where(
            ChatUserFriends.owner_id == data.target_id,
            ChatUserFriends.friend_id == data.user_id,
            func.lower(ChatUserFriends.owner_account_type) == acc_b,
            func.lower(ChatUserFriends.friend_account_type) == acc_a,
        )
    )

    # 3. Delete private messages
    await db.execute(
        delete(ChatMessage).where(
            ChatMessage.message_type == "private",
            or_(
                and_(
                    ChatMessage.sender_id == data.user_id,
                    func.lower(ChatMessage.sender_account_type) == acc_a,
                    ChatMessage.receiver_id == data.target_id,
                    func.lower(ChatMessage.receiver_account_type) == acc_b,
                ),
                and_(
                    ChatMessage.sender_id == data.target_id,
                    func.lower(ChatMessage.sender_account_type) == acc_b,
                    ChatMessage.receiver_id == data.user_id,
                    func.lower(ChatMessage.receiver_account_type) == acc_a,
                ),
            ),
        )
    )

    # 4. Delete thread
    await db.execute(
        delete(ChatPrivateThread).where(
            or_(
                and_(
                    ChatPrivateThread.user_a_id == data.user_id,
                    func.lower(ChatPrivateThread.user_a_account_type) == acc_a,
                    ChatPrivateThread.user_b_id == data.target_id,
                    func.lower(ChatPrivateThread.user_b_account_type) == acc_b,
                ),
                and_(
                    ChatPrivateThread.user_a_id == data.target_id,
                    func.lower(ChatPrivateThread.user_a_account_type) == acc_b,
                    ChatPrivateThread.user_b_id == data.user_id,
                    func.lower(ChatPrivateThread.user_b_account_type) == acc_a,
                ),
            )
        )
    )
    await db.commit()
    return {"ok": True}

@router.get("/history")
async def private_history(
    request: Request,
    user_a: str,
    user_b: str,
    gmail_b: str,
    gmail_a: str,
    account_type_a: str,
    account_type_b: str,
    reader_id: str,
    reader_account_type: str | None = None,
    limit: int = 30,        # ✅ new
    offset: int = 0,        # ✅ new
    db: AsyncSession = Depends(get_session),
):
    await verify_token(request)
    acc_a = _norm_acc_type(account_type_a)
    acc_b = _norm_acc_type(account_type_b)

    # កំណត់អ្នកផ្ញើដែល reader កំពុងអានសារពីគេ
    if reader_id == user_a:
        sender_id = user_b
        sender_acc = acc_b
        resolved_reader_acc = _norm_acc_type(reader_account_type) or acc_a
    else:
        sender_id = user_a
        sender_acc = acc_a
        resolved_reader_acc = _norm_acc_type(reader_account_type) or acc_b

    pair_filter = or_(
        and_(
            ChatMessage.sender_id == user_a,
            func.lower(ChatMessage.sender_account_type) == acc_a,
            ChatMessage.receiver_id == user_b,
            func.lower(ChatMessage.receiver_account_type) == acc_b,
        ),
        and_(
            ChatMessage.sender_id == user_b,
            func.lower(ChatMessage.sender_account_type) == acc_b,
            ChatMessage.receiver_id == user_a,
            func.lower(ChatMessage.receiver_account_type) == acc_a,
        ),
    )

    limit = max(1, min(limit, 100))
    offset = max(0, offset)

    latest_rows = (
        await db.scalars(
            select(ChatMessage)
            .where(ChatMessage.message_type == "private", pair_filter)
            .order_by(desc(ChatMessage.id))
            .limit(limit)
            .offset(offset)
        )
    ).all()
    rows = list(reversed(latest_rows))

    # ទាញ Profile សម្រាប់គណនីទាំងពីរ (id + account_type)
    profiles = (
        await db.scalars(
            select(PersonalInfo).where(
                or_(
                    and_(
                        PersonalInfo.gmail == gmail_a,
                        func.lower(PersonalInfo.account_type) == acc_a,
                    ),
                    and_(
                        PersonalInfo.gmail == gmail_b,
                        func.lower(PersonalInfo.account_type) == acc_b,
                    ),
                )
            )
        )
    ).all()

    profile_map: dict[tuple[str, str], str] = {
        (str(p.gmail), _norm_acc_type(p.account_type)): (p.profile or "")
        for p in profiles
    }

    returned_ids = [r.id for r in rows]

    if returned_ids:
        await db.execute(
            update(ChatMessage)
            .where(
                ChatMessage.id.in_(returned_ids),
                ChatMessage.message_type == "private",
                ChatMessage.sender_id == sender_id,
                func.lower(ChatMessage.sender_account_type) == sender_acc,
                ChatMessage.receiver_id == reader_id,
                func.lower(ChatMessage.receiver_account_type) == resolved_reader_acc,
                ChatMessage.is_read.is_(False),
            )
            .values(is_read=True)
        )
        await db.commit()

    result = []
    for r in rows:
        offset_user = await _resolve_offset_user(db, r.sender_id, r.sender_account_type)
        try:
            # ✅ parse ISO time (UTC) ពី DB
            sent_utc = datetime.fromisoformat(r.created_at_iso)
            if sent_utc.tzinfo is None:
                sent_utc = sent_utc.replace(tzinfo=timezone.utc)
            # ✅ convert ទៅ sender's timezone
            tz = timezone(timedelta(seconds=int(offset_user or 0)))
            sent_local = sent_utc.astimezone(tz)
            local_time_str = sent_local.strftime("%d %b %Y (%I:%M %p)")
        except Exception:
            local_time_str = r.created_at or ""
        utc_user = await _resolve_utc(db, r.sender_id, r.sender_account_type)
        resolved_name = await _resolve_user_name(db, r.sender_id, r.sender_account_type)
        sender_acc_norm = _norm_acc_type(r.sender_account_type)
        result.append(
            {
                "id": r.id,
                "sender_id": r.sender_id,
                "sender_name": resolved_name or r.sender_name,
                "receiver_id": r.receiver_id,
                "receiver_account_type": r.receiver_account_type,
                "content": r.content,
                "sender_gmail": r.sender_gmail,
                "created_at": r.created_at,
                "created_at_iso": r.created_at_iso,
                "local_time": local_time_str,
                "offset": int(offset_user or 0),
                "message_type": r.message_type,
                "utc": utc_user,
                "sender_profile": profile_map.get(
                    (str(r.sender_gmail or r.sender_id), sender_acc_norm), ""
                ),
                "sender_account_type": sender_acc_norm if sender_acc_norm else r.sender_account_type,
                "is_read": True
                if (
                    r.sender_id == sender_id
                    and _norm_acc_type(r.sender_account_type) == sender_acc
                    and r.receiver_id == reader_id
                )
                else r.is_read,
            }
        )
    return result


async def _resolve_user_name(db, sender_id: str,account_type:str) -> str:
    added = (await db.scalars(
            select(ChatAddedUser).where((ChatAddedUser.user_id == str(sender_id)) & (func.lower(ChatAddedUser.account_type) == account_type.lower()))
        )).first()
    if not added or not added.gmail:
        return ""
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == added.gmail.lower()) &
            (func.lower(PersonalInfo.account_type) == (added.account_type or "Regular").lower())
        )
    )).first()
    return personal.full_name if personal and personal.full_name else ""
async def _resolve_utc(db: AsyncSession, sender_id: str, account_type: str) -> str:
        added = (await db.scalars(
                select(ChatAddedUser).where((ChatAddedUser.user_id == sender_id) & (func.lower(ChatAddedUser.account_type) == account_type.lower()))
            )).first()
        if not added or not added.gmail:
            return ""
        personal = (await db.scalars(
            select(PersonalInfo).where(
                (func.lower(PersonalInfo.gmail) == added.gmail.lower()) &
                (func.lower(PersonalInfo.account_type) == (added.account_type or "Regular").lower())
            )
        )).first()
        return personal.utc if personal and personal.utc else ""

async def _resolve_offset_user(db, sender_id: str,account_type:str) -> str:
    added = (await db.scalars(
            select(ChatAddedUser).where((ChatAddedUser.user_id == sender_id) & (func.lower(ChatAddedUser.account_type) == account_type.lower()))
        )).first()
    if not added or not added.gmail:
        return ""
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == added.gmail.lower()) &
            (func.lower(PersonalInfo.account_type) == (added.account_type or "Regular").lower())
        )
    )).first()
    return personal.offset if personal and personal.offset else 0

async def _resolve_user_profile(db, sender_id: str,account_type:str) -> str:
    added = (await db.scalars(
            select(ChatAddedUser).where((ChatAddedUser.user_id == sender_id) & (func.lower(ChatAddedUser.account_type) == account_type.lower()))
        )).first()
    if not added or not added.gmail:
        return ""
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == added.gmail.lower()) &
            (func.lower(PersonalInfo.account_type) == (added.account_type or "Regular").lower())
        )
    )).first()
    return personal.profile if personal and personal.profile else ""

@router.get("/public_history")
async def public_history(
    request:Request,
    reader_id: str,
    reader_account_type: str,
    limit: int = 30,       
    offset: int = 0, 
    db: AsyncSession = Depends(get_session),
):
    await verify_token(request)
   
    limit = max(1, min(limit, 100))
    offset = max(0, offset)

    latest_rows = (
        await db.scalars(
            select(ChatMessage)
            .where(ChatMessage.message_type == "public")
            .order_by(desc(ChatMessage.id))
            .limit(limit)
            .offset(offset)
        )
    ).all()
    rows = list(reversed(latest_rows))   # oldest → newest

    if not rows:
        return []

    ids = [r.id for r in rows]

    # ✅ រកសារដែល reader អានរួច
    existing = (await db.scalars(
        select(PublicMessageRead).where(
            PublicMessageRead.reader_id == reader_id,
            func.lower(PublicMessageRead.reader_account_type) == reader_account_type.lower(),
            PublicMessageRead.message_id.in_(ids),
        )
    )).all()
    already_read = {e.message_id for e in existing}

    # ✅ បង្កើត row សម្រាប់សារដែល reader មិនទាន់អាន (មិនរាប់សារខ្លួនឯង)
    new_rows: list[PublicMessageRead] = []
    for r in rows:
        if str(r.sender_id) == str(reader_id):
            continue
        if r.id in already_read:
            continue
        new_rows.append(PublicMessageRead(
            message_id=r.id,
            reader_id=reader_id,
            reader_account_type=reader_account_type,
        ))

    if new_rows:
        db.add_all(new_rows)
        await db.commit()

        # ✅ re-read after inserts
        existing = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.reader_id == reader_id,
                func.lower(PublicMessageRead.reader_account_type) == reader_account_type.lower(),
                PublicMessageRead.message_id.in_(ids),
            )
        )).all()
        already_read = {e.message_id for e in existing}

    # ✅ រកសារខ្លួនឯងដែលមានអ្នកផ្សេងអាន (bulk query)
    own_ids = [r.id for r in rows if str(r.sender_id) == str(reader_id)]
    if own_ids:
        other_reads = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.message_id.in_(own_ids),
                PublicMessageRead.reader_id != str(reader_id),
                func.lower(PublicMessageRead.reader_account_type) != reader_account_type.lower(),
            )
        )).all()
        read_by_others = {o.message_id for o in other_reads}

    # ✅ build result — គណនា offset/utc/local_time ក្នុង loop
    result = []
    for r in rows:
        offset_user = await _resolve_offset_user(db, r.sender_id, r.sender_account_type)
        utc_user = await _resolve_utc(db, r.sender_id, r.sender_account_type)

        try:
            sent_utc = datetime.fromisoformat(r.created_at_iso) if r.created_at_iso else None
            if sent_utc is None:
                local_time_str = r.created_at or ""
            else:
                if sent_utc.tzinfo is None:
                    sent_utc = sent_utc.replace(tzinfo=timezone.utc)
                tz = timezone(timedelta(seconds=int(offset_user or 0)))
                local_time_str = sent_utc.astimezone(tz).strftime("%d %b %Y (%I:%M %p)")
        except Exception:
            local_time_str = r.created_at or ""

        sender_name = await _resolve_user_name(db, r.sender_id, r.sender_account_type)
        sender_profile = await _resolve_user_profile(db, r.sender_id, r.sender_account_type)

        # ✅ is_read ត្រឹមត្រូវ
        if str(r.sender_id) == str(reader_id):
            is_read_flag = r.id in read_by_others
        else:
            is_read_flag = r.id in already_read

        result.append({
            "id": r.id,
            "sender_id": r.sender_id,
            "sender_name": sender_name if sender_name else r.sender_name,
            "content": r.content,
            "created_at": r.created_at,
            "created_at_iso": r.created_at_iso,
            "sender_profile": sender_profile if sender_profile else r.sender_profile,
            "sender_account_type": r.sender_account_type,
            "sender_gmail": r.sender_gmail,
            "local_time": local_time_str,
            "utc": utc_user or "",
            "offset": int(offset_user or 0),
            "is_read": is_read_flag,
            "message_type": r.message_type,
        })

    return result

# user public muted
@router.get("/public_mute")
async def get_public_mute(user_id: str,account_type:str, db: AsyncSession = Depends(get_session)):
    row = (await db.scalars(
        select(ChatUserPublic).where((ChatUserPublic.owner_id == user_id) & (func.lower(ChatUserPublic.owner_account_type) == account_type.lower()))
    )).first()
    if not row:
        return {"public_muted": False}
    return {"public_muted": row.public_muted}

@router.patch("/public_mute")
async def set_public_mute(data: PublicMuteRequest, db: AsyncSession = Depends(get_session)):
    row = (await db.scalars(
        select(ChatUserPublic).where((ChatUserPublic.owner_id == data.user_id) & (func.lower(ChatUserPublic.owner_account_type) == data.account_type.lower()))
    )).first()

    if not row:
        row = ChatUserPublic(owner_id=data.user_id, public_muted=data.mute,owner_account_type=data.account_type.lower())
        db.add(row)
    else:
        row.public_muted = data.mute
        row.updated_at = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        db.add(row)
    await db.commit()
    return {"ok": True, "public_muted": row.public_muted}


@router.get("/user_info")
async def get_user_info(
    request: Request,
    user_id: str,
    sender_id: str,
    user_account_type: str,
    gmail: str,
    account_type: str,
    db: AsyncSession = Depends(get_session),
):
    await verify_token(request)

    acc_norm = (account_type or "").strip().lower()
    user_acc_norm = (user_account_type or "").strip().lower()
    gmail_norm = (gmail or "").strip().lower()
    user_id_str = str(user_id)
    sender_id_str = str(sender_id or "")

    added = (await db.scalars(
        select(ChatAddedUser).where(
            (func.lower(ChatAddedUser.gmail) == gmail_norm) &
            (func.lower(ChatAddedUser.account_type) == acc_norm)
        )
    )).first()

    personal = None
    if added and added.gmail:
        personal = (await db.scalars(
            select(PersonalInfo).where(
                (func.lower(PersonalInfo.gmail) == func.lower(added.gmail)) &
                (func.lower(PersonalInfo.account_type) == func.lower(added.account_type))
            )
        )).first()


    if not personal:
        rows_sender = (await db.scalars(
            select(ChatMessage)
            .where(
                (ChatMessage.sender_id == sender_id_str) &
                (func.lower(ChatMessage.sender_account_type) == acc_norm)
            )
            .order_by(desc(ChatMessage.id))
            .limit(1)
        )).all()

        if rows_sender:
            r = rows_sender[0]
            result = {
                "user_id":sender_id_str,
                "user_name": r.sender_name or "Unknown",
                "gmail": r.sender_gmail or "",
                "account_type": r.sender_account_type or acc_norm,
                "profile": r.sender_profile or "",
                "bio": "",
                "region": "",
                "country_code": "",
                "create_at": "",
                "utc": "",
                "offset": 0,
                "is_add": False,
                "is_active": False,
            }
            return result

        return {
                "user_id": user_id_str,
                "user_name": "Unknown",
                "gmail": gmail_norm,
                "account_type": acc_norm,
                "profile": "",
                "bio": "",
                "region": "",
                "country_code": "",
                "create_at": "",
                "utc": "",
                "offset": 0,
                "is_add": False,
                "is_active": False,
            }

    # ✅ ៣. គណនីនៅរស់ → ប្រើ PersonalInfo
    is_user_add = (await db.scalars(
        select(ChatUserFriends).where(
            (ChatUserFriends.owner_id == user_id_str) &
            (func.lower(ChatUserFriends.owner_account_type) == user_acc_norm) &
            (ChatUserFriends.friend_id == (added.user_id if added else "")) &
            (func.lower(ChatUserFriends.friend_account_type) == (added.account_type.lower() if added else ""))
        )
    )).first()

    result = {
        "user_id": added.user_id if added else user_id_str,
        "user_name": personal.full_name if personal and personal.full_name else "Unknown",
        "gmail": added.gmail if added else gmail_norm,
        "account_type": added.account_type if added else acc_norm,
        "profile": personal.profile if personal else "",
        "bio": personal.bio if personal else "",
        "region": personal.region if personal else "",
        "country_code": personal.country_code if personal and personal.country_code else "",
        "create_at": personal.change_at if personal else "",
        "utc": personal.utc if personal and personal.utc else "",
        "offset": personal.offset if personal else 0,
        "is_add": is_user_add.is_add if is_user_add else False,
        "is_active": bool(added.is_active if added else False),
    }
    return result
    
@router.get("/last_message")
async def last_chat(
    user_a: str,
    user_b: str,
    account_type_a: str,
    account_type_b: str,
    db: AsyncSession = Depends(get_session),
):
    acc_a = _norm_acc_type(account_type_a)
    acc_b = _norm_acc_type(account_type_b)
    last = (
        await db.scalars(
            select(ChatMessage)
            .where(
                ChatMessage.message_type == "private",
                or_(
                    and_(
                        ChatMessage.sender_id == user_a,
                        func.lower(ChatMessage.sender_account_type) == acc_a,
                        ChatMessage.receiver_id == user_b,
                        func.lower(ChatMessage.receiver_account_type) == acc_b,
                    ),
                    and_(
                        ChatMessage.sender_id == user_b,
                         func.lower(ChatMessage.sender_account_type) == acc_b,
                        ChatMessage.receiver_id == user_a,
                        func.lower(ChatMessage.receiver_account_type) == acc_a,
                    ),
                ),
            )
            .order_by(desc(ChatMessage.id))
        )
    ).first()
   
    if not last:
        return {
            "last_message": "",
            "last_message_at": "",
            "offset": 0,
            "last_sender_id": "",
            "last_sender_account_type": "",
            "is_read": False,
            "offset":0,
            "utc":""
        }
    sender_utc = await _resolve_utc(db, last.sender_id, last.sender_account_type) 
    sender_offset = await _resolve_offset_user(db, last.sender_id, last.sender_account_type)
    return {
        "last_message": last.content,
        "last_message_at": last.created_at_iso or "",
        "last_sender_id": last.sender_id,
        "last_sender_account_type": last.sender_account_type or "",
        "is_read": bool(last.is_read),
        "offset":sender_offset,
        "utc":sender_utc
    }
    
@router.get("/last_public")
async def last_public(
    user_id: str,
    account_type: str,
    db: AsyncSession = Depends(get_session),
):
    acc_norm = _norm_acc_type(account_type)

    last = (
        await db.scalars(
            select(ChatMessage)
            .where(
                ChatMessage.message_type == "public",
                ChatMessage.is_deleted.is_(False),
            )
            .order_by(ChatMessage.id.desc())
        )
    ).first()

    if not last:
        return {
            "last_message": "",
            "last_message_at": "",
            "last_sender_id": "",
            "last_sender_account_type": "",
            "last_sender_name": "",
            "is_read": True,
            "offset": 0
        }
 
    is_mine = (last.sender_id == user_id and _norm_acc_type(last.sender_account_type) == acc_norm)

    if is_mine:
        # ✅ រកថាតើមានអ្នកផ្សេង (មិនមែន sender) អានសារនេះឬអត់
        read = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.message_id == last.id,
                PublicMessageRead.reader_id != last.sender_id,   # ✅ អ្នកផ្សេង
                func.lower(PublicMessageRead.reader_account_type) != account_type.lower()
            ).limit(1)
        )).first()
        is_read = read is not None
    else:
        read = (await db.scalars(
            select(PublicMessageRead).where(
                PublicMessageRead.message_id == last.id,
                PublicMessageRead.reader_id == user_id,
                func.lower(PublicMessageRead.reader_account_type) == account_type.lower()
            )
        )).first()
        is_read = read is not None

    resolved_name = await _resolve_user_name(
        db, last.sender_id, last.sender_account_type
    )
    sender_offset = await _resolve_offset_user(db, last.sender_id, last.sender_account_type)
    return {
        "last_message": last.content,
        "last_message_at": last.created_at_iso,
        "last_sender_id": last.sender_id,
        "last_sender_account_type": last.sender_account_type,
        "last_sender_name": resolved_name if resolved_name else last.sender_name,
        "is_read": is_read,
        "offset":sender_offset
    }

# online user
@router.get("/online_status")
async def online_status(gmail: str, account_type: str,
                        db: AsyncSession = Depends(get_session)):
    added = (await db.scalars(
        select(ChatAddedUser).where(
            (ChatAddedUser.gmail == gmail) &
            (func.lower(ChatAddedUser.account_type) == account_type.lower())
        )
    )).first()

    if not added:
        raise HTTPException(404, "User not found")

    return {
        "user_id": added.user_id,
        "gmail":added.gmail,
        "is_active": bool(added.is_active),
    }


@router.patch("/toggle_online")
async def toggle_online(
    gmail: str,
    account_type: str,
    is_online: bool,
    user_id: str,
    db: AsyncSession = Depends(get_session),
):
    gmail_norm = (gmail or "").strip().lower()
    acc_norm = (account_type or "").strip().lower()

    # រក row ដែលមានស្រាប់
    existing = (await db.scalars(
        select(ChatOnlineUser).where(
            (func.lower(ChatOnlineUser.gmail) == gmail_norm) &
            (func.lower(ChatOnlineUser.account_type) == acc_norm)
        )
    )).first()

    if existing:
        existing.is_online = is_online
        existing.last_seen = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        db.add(existing)
    else:
        db.add(ChatOnlineUser(
            gmail=gmail,
            account_type=account_type,
            user_id=user_id,  # ← ត្រូវការ user_id ពី query
            is_online=is_online,
            last_seen=datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)"),
        ))

    await db.commit()
    return {"ok": True, "is_online": is_online}

@router.get("/public_unread")
async def public_unread(
    reader_id: str,
    reader_account_type: str,
    db: AsyncSession = Depends(get_session),
):
    reader_id_str = str(reader_id)
    acc_norm = (reader_account_type or "").strip().lower()

    # សារ public ទាំងអស់ (មិនរាប់សារខ្លួនឯង)
    public_msgs = (await db.scalars(
        select(ChatMessage.id).where(
            ChatMessage.message_type == "public",
            ChatMessage.sender_id != reader_id_str,
        )
    )).all()

    if not public_msgs:
        return {"count": 0}

    # សារដែល reader អានរួច
    read_rows = (await db.scalars(
        select(PublicMessageRead.message_id).where(
            PublicMessageRead.reader_id == reader_id_str,
            func.lower(PublicMessageRead.reader_account_type) == acc_norm,
            PublicMessageRead.message_id.in_(public_msgs),
        )
    )).all()

    read_set = set(read_rows)
    unread_count = sum(1 for mid in public_msgs if mid not in read_set)

    return {"count": unread_count}

@router.get("/private_unread")
async def private_unread(
    reader_id: str,
    reader_account_type: str,
    db: AsyncSession = Depends(get_session),
):
    reader_id_str = str(reader_id)
    acc_norm = (reader_account_type or "").strip().lower()

    rows = (await db.scalars(
        select(ChatMessage).where(
            ChatMessage.message_type == "private",
            ChatMessage.receiver_id == reader_id_str,
            func.lower(ChatMessage.receiver_account_type) == acc_norm,
            ChatMessage.is_read.is_(False),
        )
    )).all()

    # Group by sender
    counts: dict[str, int] = {}
    for r in rows:
        key = f"{r.sender_id}_{(r.sender_account_type or '').lower()}"
        counts[key] = counts.get(key, 0) + 1

    return {"counts": counts}

@router.get("/ws-token")
async def get_ws_token(request: Request):
    # អាន access_token ពី Cookie
    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No access token in cookie",
        )
    # ពិនិត្យថា Token នៅមានសុពលភាព
    try:
        payload = await decode_token(token, expected_type="access")
    except HTTPException:
        raise
    # ត្រឡប់ Token ទៅ Frontend
    return {"access_token": token}