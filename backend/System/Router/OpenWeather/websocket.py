# websocket.py
from sqlalchemy import func
from fastapi import APIRouter,status
from fastapi.websockets import WebSocket, WebSocketDisconnect
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select
import json
from datetime import datetime, timezone
from sqlalchemy.exc import IntegrityError
from Database.model_application import (
    ChatMessage, ChatOnlineUser, ChatPrivateThread,
    ChatAddedUser,PersonalInfo
    )
from Database.database import AsyncSessionLocal   
from .connection_manager import ConnectionManager, _make_payload

manager = ConnectionManager()
router = APIRouter()


async def _save_message(db: AsyncSession, data: dict) -> None:
    msg = ChatMessage(
        sender_id=data["sender"],
        sender_name=data.get("sender_name", data["sender"]),
        receiver_id=data.get("receiver"),
        receiver_account_type=data.get("receiver_account_type"),
        receiver_name=data.get("receiver_name"),
        content=data["content"],
        message_type="private" if data.get("receiver") else "public",
        created_at=data["timestamp"],
        created_at_iso=datetime.now(timezone.utc).isoformat(),   # ✅ ប្រើ classmethod
        sender_account_type=data.get("sender_account_type", "Regular"),
        sender_profile=data.get("sender_profile") or "",
        sender_gmail=data.get("sender_gmail") or "",
        is_read=data.get("is_read") or False
    )
    db.add(msg)
    try:
        await db.commit()
        await db.refresh(msg)
        return msg.id
    except Exception as exc:
        await db.rollback()
        print(f"[_save_message] commit failed: {exc}")   
        raise


async def _ensure_thread(db: AsyncSession, a_id: str, b_id: str,a_name: str, b_name: str,a_account_type: str = "", 
    b_account_type: str = "") -> None:
    pair = f"{min(a_id, b_id)}_{max(a_id, b_id)}"
    existing = (await db.scalars(
        select(ChatPrivateThread).where(ChatPrivateThread.pair_key == pair)
    )).first()
    if not existing:
        db.add(ChatPrivateThread(
            pair_key=pair,
            user_a_id=min(a_id, b_id),
            user_a_name=a_name,
            user_a_account_type=a_account_type.lower(),   # ✅
            user_b_id=max(a_id, b_id),
            user_b_name=b_name,
            user_b_account_type=b_account_type.lower(),   # ✅
        ))
        await db.commit()


async def _touch_thread(db: AsyncSession, a_id: str, b_id: str, preview: str) -> None:
    pair = f"{min(a_id, b_id)}_{max(a_id, b_id)}"
    thread = (await db.scalars(
        select(ChatPrivateThread).where(ChatPrivateThread.pair_key == pair)
    )).first()

    if thread:
        thread.last_message = preview
        thread.last_message_at = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        db.add(thread)
        await db.commit()
  


async def _register_online(db: AsyncSession, user_id: str, user_name: str,
                           gmail: str = "", account_type: str = "Regular") -> None:
    try:
        acc_norm = account_type.strip().lower()
        gmail_norm = gmail.strip().lower()

        # ✅ រក ChatAddedUser តាម (gmail, account_type)
        added = None
        if gmail_norm:
            added = (await db.scalars(
                select(ChatAddedUser).where(
                    (func.lower(ChatAddedUser.gmail) == gmail_norm) &
                    (func.lower(ChatAddedUser.account_type) == acc_norm)
                )
            )).first()
        else:
            # fallback: រកតាម (user_id, account_type)
            added = (await db.scalars(
                select(ChatAddedUser).where(
                    (ChatAddedUser.gmail == gmail_norm) &
                    (func.lower(ChatAddedUser.account_type) == acc_norm)
                )
            )).first()

        user_name_query = (await db.scalars(
            select(PersonalInfo).where(
                (func.lower(PersonalInfo.gmail) == gmail_norm) &
                (func.lower(PersonalInfo.account_type) == acc_norm)
            )
        )).first()

        if not added:
            db.add(ChatAddedUser(
                user_id=user_id,
                user_name=user_name_query.full_name if user_name_query else user_name,
                gmail=gmail,
                account_type=account_type,
                is_active=True,
            ))
        else:
            added.user_name = user_name_query.full_name if user_name_query else user_name
            added.is_active = True
            db.add(added)
        await db.commit()

        # ✅ រក ChatOnlineUser តាម (user_id, account_type)
        online = (await db.scalars(
            select(ChatOnlineUser).where(
                (ChatOnlineUser.gmail == gmail_norm) &
                (func.lower(ChatOnlineUser.account_type) == acc_norm)
            )
        )).first()
        print(f"{user_id}-{gmail}-{account_type}")
        if not online:
            db.add(ChatOnlineUser(
                user_id=user_id,
                user_name=user_name_query.full_name if user_name_query else user_name,
                account_type=account_type,
                gmail=gmail,
                is_online=True,
            ))
    
        else:
            online.last_seen = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
            online.is_online = True
            db.add(online)
        await db.commit()
    except IntegrityError:
        await db.rollback()


async def _unregister_online(db: AsyncSession,gmail:str, user_id: str, account_type: str = "Regular") -> bool:
    acc_norm = (account_type or "regular").strip().lower()

    added = (await db.scalars(
        select(ChatAddedUser).where(
            (ChatAddedUser.user_id == user_id) &
            (func.lower(ChatAddedUser.account_type) == acc_norm)
        )
    )).first()

    if added and added.is_active:
        return False   # permanent online → មិនបិទ

    online = (await db.scalars(
        select(ChatOnlineUser).where(
            (ChatOnlineUser.gmail == gmail) &
            (func.lower(ChatOnlineUser.account_type) == acc_norm)
        )
    )).first()
    if online:
        online.is_online = False
        online.last_seen = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        db.add(online)
        await db.commit()
    return True

async def _resolve_profile(db: AsyncSession, gmail: str, account_type: str) -> str:
    if not gmail:
        return ""
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (PersonalInfo.gmail == gmail) &
            (func.lower(PersonalInfo.account_type) == account_type.lower())
        )
    )).first()
    return personal.profile if personal and personal.profile else ""
async def _resolve_offset(db: AsyncSession, gmail: str, account_type: str) -> int:
    if not gmail:
        return 0
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == gmail.lower()) &
            (func.lower(PersonalInfo.account_type) == account_type.lower())
        )
    )).first()
    return int(personal.offset or 0) if personal else 0

async def _resolve_utc(db: AsyncSession, gmail: str, account_type: str) -> str:
    if not gmail:
        return ""
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == gmail.lower()) &
            (func.lower(PersonalInfo.account_type) == account_type.lower())
        )
    )).first()
    return personal.utc if personal else ""

@router.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: str,
    user_name: str = "Unknown",
    account_type: str = "Regular",
    gmail: str = "",
):
    await manager.connect(websocket, user_id, account_type)
    async with AsyncSessionLocal() as db:
        await _register_online(db, user_id, user_name, gmail, account_type)
        sender_profile = await _resolve_profile(db, gmail, account_type)
        sender_offset = await _resolve_offset(db, gmail, account_type)   # ✅
        sender_utc = await _resolve_utc(db, gmail, account_type)         # ✅

        try:
            while True:
                raw = await websocket.receive_text()
                data = json.loads(raw)

                payload = _make_payload(
                    msg_type=data["type"],
                    sender=user_id,
                    sender_name=user_name,
                    content=data["content"],
                    receiver=data.get("receiver"),
                    sender_profile=sender_profile,
                    sender_account_type=account_type,
                    receiver_account_type=data.get("receiver_account_type"),
                    sender_gmail=gmail,
                    is_read=data.get("is_read", False),
                    offset=sender_offset,   
                    utc=sender_utc,        
    
                )
                
                msg_id = await _save_message(db, payload)      # ✅ ទទួល id
                payload["id"] = msg_id    

                if data["type"] == "public":
                    await manager.broadcast(payload)
                else:
                    receiver_id = data.get("receiver")
                    if not receiver_id:
                        await websocket.send_json(_make_payload(
                            "system", "server",
                            "Private message requires a 'receiver'."
                        ))
                        continue

                    await _ensure_thread(
                        db,
                        user_id,
                        receiver_id,
                        user_name,
                        data.get("receiver_name"),
                        a_account_type=account_type,                                    
                        b_account_type=data.get("receiver_account_type"),   
                    )
                    await _touch_thread(db, user_id, receiver_id, data["content"][:60])

                    await manager.send_personal_message(
                        payload,
                        receiver_id=receiver_id,
                        sender_id=user_id,
                        receiver_account_type=data.get("receiver_account_type", ""),
                        sender_account_type=account_type,
                    )

        except WebSocketDisconnect:
            pass
        except Exception as exc:
            try:
                await websocket.send_json(_make_payload(
                    "system", "server",
                    f"Server error: {type(exc).__name__}"
                ))
            except Exception:
                pass
        finally:
            if manager.active_connections.get(manager._key(user_id, account_type)) is websocket:
                should_close = await _unregister_online(db,gmail, user_id, account_type)
                if should_close:
                    await manager.disconnect(user_id, account_type)