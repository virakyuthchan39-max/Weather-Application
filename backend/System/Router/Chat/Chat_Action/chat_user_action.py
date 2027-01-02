from fastapi import APIRouter, Depends, HTTPException,Request
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from Database.database import get_session
from Database.model_application import ChatAddedUser, PersonalInfo,ChatMessage,ChatUserFriends
from fastapi_csrf_protect import CsrfProtect
from sqlalchemy import (cast, String,func,and_, or_, select)
from datetime import datetime,timezone
from pydantic import BaseModel
from .chat_private import (
    verify_token,_norm_acc_type
)
router = APIRouter()

class AddUserRequest(BaseModel):
    user_id: str
    target_id: str
    owner_account_type:str
    friend_account_type:str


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

