# websocket.py
from operator import add

from fastapi import APIRouter
from fastapi.websockets import WebSocket, WebSocketDisconnect
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select
import json
from datetime import datetime, timezone

from Database.model_application import (
    ChatMessage, ChatOnlineUser, ChatPrivateThread,
    ChatAddedUser, ChatDeletedUser,PersonalInfo
    )
from Database.database import AsyncSessionLocal   # ← ប្រើ Session factory ដោយផ្ទាល់
from .connection_manager import ConnectionManager, _make_payload

manager = ConnectionManager()
router = APIRouter()


async def _save_message(db: AsyncSession, data: dict) -> None:
    msg = ChatMessage(
        sender_id=data["sender"],
        sender_name=data.get("sender_name", data["sender"]),
        receiver_id=data.get("receiver"),
        receiver_name=data.get("receiver_name"),
        content=data["content"],
        message_type="private" if data.get("receiver") else "public",
        created_at=data["timestamp"],
        created_at_iso=datetime.now(timezone.utc).fromisoformat(),
        sender_account_type=data.get("sender_account_type", "Regular"),
        sender_profile=data.get("sender_profile") or "",  
        sender_gmail=data.get("sender_gmail") or "",
        is_read=data.get("is_read", False)
    )
    db.add(msg)
    await db.commit()


async def _ensure_thread(db: AsyncSession, a_id: str, b_id: str,
                        a_name: str, b_name: str) -> None:
    pair = f"{min(a_id, b_id)}_{max(a_id, b_id)}"
    existing = (await db.scalars(
        select(ChatPrivateThread).where(ChatPrivateThread.pair_key == pair)
    )).first()
    if not existing:
        db.add(ChatPrivateThread(
            pair_key=pair,
            user_a_id=min(a_id, b_id),
            user_a_name=a_name,
            user_b_id=max(a_id, b_id),
            user_b_name=b_name,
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
  


async def _register_online(db: AsyncSession, user_id: str, user_name: str,gmail: str = "",account_type:str = "Regular") -> None:
    added = (await db.scalars(
        select(ChatAddedUser).where(ChatAddedUser.user_id == user_id)
    )).first()
    user_name_query = (await db.scalars(
        select(PersonalInfo).where((PersonalInfo.gmail == gmail) & (PersonalInfo.account_type == account_type.title()))
    )).first()
    if not added:
        db.add(ChatAddedUser(user_id=user_id, user_name=user_name_query.full_name if user_name_query else user_name,gmail=gmail,account_type=account_type))
        await db.commit()
    else: 
         added.user_name = user_name_query.full_name if user_name_query else user_name
         db.add(added)
         await db.commit()
    online = (await db.scalars(
        select(ChatOnlineUser).where(ChatOnlineUser.user_id == user_id)
    )).first()
    if not online:
        db.add(ChatOnlineUser(user_id=user_id, user_name=user_name_query.full_name if user_name_query else user_name,account_type=account_type,gmail=gmail))
    else:
        online.last_seen = datetime.now(timezone.utc).fromisoformat()
        db.add(online)
    await db.commit()


async def _unregister_online(db: AsyncSession, user_id: str):
    online = (await db.scalars(
        select(ChatOnlineUser).where(ChatOnlineUser.user_id == user_id)
    )).first()
    if online:
        await db.delete(online)
        await db.commit()

async def _resolve_profile(db: AsyncSession, gmail: str, account_type: str) -> str:
    if not gmail:
        return ""
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (PersonalInfo.gmail == gmail) &
            (PersonalInfo.account_type == account_type.title())
        )
    )).first()
    return personal.profile if personal and personal.profile else ""
# ---------------- WebSocket endpoint ----------------
@router.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: str,
    user_name: str = "Unknown",
    account_type: str = "Regular",
    gmail: str = "",
):   
    await manager.connect(websocket, user_id)

    # ✅ ប្រើ AsyncSessionLocal ដោយផ្ទាល់ ដើម្បីគ្រប់គ្រង lifecycle ដោយខ្លួនឯង
    async with AsyncSessionLocal() as db:
        await _register_online(db, user_id, user_name,gmail,account_type)
        sender_profile= await _resolve_profile(db,gmail,account_type)
    
        try:
            while True:
                raw = await websocket.receive_text()
                data = json.loads(raw)

                payload = _make_payload(
                    msg_type=data["type"],
                    sender=user_id,
                    sender_name = user_name,
                    content=data["content"],
                    receiver=data.get("receiver"),
                    sender_profile=sender_profile,
                    sender_account_type=account_type,
                    sender_gmail=gmail,
                    is_read=data.get("is_read", False)
                )

                await _save_message(db, payload)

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
                        db, user_id, receiver_id,
                        user_name, data.get("receiver_name", receiver_id)
                    )
                    await _touch_thread(db, user_id, receiver_id, data["content"][:60])

                    await manager.send_personal_message(
                            payload, receiver_id=receiver_id, sender_id=user_id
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
            await _unregister_online(db, user_id)

    # ✅ Cleanup manager នៅខាងក្រៅ session block
    await manager.disconnect(user_id)