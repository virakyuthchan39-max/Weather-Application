# websocket.py
from sqlalchemy import func
from fastapi import APIRouter,status
from fastapi.websockets import WebSocket, WebSocketDisconnect
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select
import json 
from Router.OpenWeather.chat_user import is_blocked_between  
from Security.Encryption.refresh_token import blacklist_token,decode_token
from typing import Annotated
from datetime import datetime, timezone
from sqlalchemy.exc import IntegrityError
from Database.model_application import (
    ChatMessage, ChatOnlineUser, ChatPrivateThread,
    ChatAddedUser,PersonalInfo
    )
from Database.database import AsyncSessionLocal   
from .connection_manager import ConnectionManager, _make_payload
from Memory.localStorage import is_chat_rate_limited

manager = ConnectionManager()
router = APIRouter()


async def _save_message(db: AsyncSession, data: dict):
    msg = ChatMessage(
        sender_id=data["sender"],
        sender_name=data.get("sender_name") or data.get("sender") or "Unknown",
        receiver_id=data.get("receiver"),
        receiver_account_type=data.get("receiver_account_type"),
        receiver_name=data.get("receiver_name"),
        content=data["content"],
        message_type="private" if data.get("receiver") else "public",
        created_at=data["timestamp"],
        created_at_iso=datetime.now(timezone.utc).isoformat(),
        sender_account_type=data.get("sender_account_type") or "Regular",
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
        print(f"[_save_message] data that caused failure: {data}")
        return None

async def _ensure_thread(db: AsyncSession, a_id: str, b_id: str,a_name: str, b_name: str,a_account_type: str = "", 
    b_account_type: str = "") -> None:
    pair = f"{min(a_id, b_id)}_{a_account_type.lower()}_{max(a_id, b_id)}_{b_account_type.lower()}"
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


async def _touch_thread(db, a_id, b_id, a_account_type, b_account_type, preview):
    pair = f"{min(a_id, b_id)}_{a_account_type.lower()}_{max(a_id, b_id)}_{b_account_type.lower()}"
    thread = (await db.scalars(
        select(ChatPrivateThread).where(ChatPrivateThread.pair_key == pair)
    )).first()
    if thread:
        thread.last_message = preview
        thread.last_message_at = datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")
        db.add(thread)
        await db.commit()
  


async def _register_online(db, user_id, user_name, gmail="", account_type="Regular"):
    try:
        acc_norm = account_type.strip().lower()
        gmail_norm = gmail.strip().lower()

        added = None
        if gmail_norm:
            added = (await db.scalars(
                select(ChatAddedUser).where(
                    (func.lower(ChatAddedUser.gmail) == gmail_norm) &
                    (func.lower(ChatAddedUser.account_type) == acc_norm)
                )
            )).first()

        user_name_query = (await db.scalars(
            select(PersonalInfo).where(
                (func.lower(PersonalInfo.gmail) == gmail_norm) &
                (func.lower(PersonalInfo.account_type) == acc_norm)
            )
        )).first()

        resolved_name = (
                user_name_query.full_name 
                if user_name_query and user_name_query.full_name 
                else user_name
            )
   
        if not added:
            db.add(ChatAddedUser(
                user_id=user_id,
                user_name=resolved_name,
                gmail=gmail,
                account_type=account_type,
                is_active=True,
            ))
        else:
            added.user_name = resolved_name
            added.gmail = gmail or added.gmail
            added.is_active = True
            db.add(added)
        await db.commit()

        # ✅ រក ឬបង្កើត ChatOnlineUser
        online = (await db.scalars(
            select(ChatOnlineUser).where(
                (func.lower(ChatOnlineUser.gmail) == gmail_norm) &
                (func.lower(ChatOnlineUser.account_type) == acc_norm)
            )
        )).first()

        now = datetime.now(timezone.utc).isoformat()

        if not online:
            db.add(ChatOnlineUser(
                user_id=user_id,
                user_name=resolved_name,
                gmail=gmail,
                account_type=account_type,
                is_online=True,
                last_seen=now,
            ))
            
        else:
            online.user_name = resolved_name
            online.is_online = True          # ← កែពី False ទៅ True
            online.last_seen = now
            db.add(online)
        await db.commit()
        return True
    except IntegrityError:
        await db.rollback()
        return False

async def _unregister_online(db, gmail, user_id, account_type):
    acc_norm = (account_type or "regular").strip().lower()
    gmail_norm = (gmail or "").strip().lower()

    # កំណត់ is_active = False នៅពេល websocket បិទ
    added = (await db.scalars(
        select(ChatAddedUser).where(
            (func.lower(ChatAddedUser.gmail) == gmail_norm) &
            (func.lower(ChatAddedUser.account_type) == acc_norm)
        )
    )).first()
    if added:
        added.is_active = False
        db.add(added)

    # កំណត់ is_online = False
    online = (await db.scalars(
        select(ChatOnlineUser).where(
            (func.lower(ChatOnlineUser.gmail) == gmail_norm) &
            (func.lower(ChatOnlineUser.account_type) == acc_norm)
        )
    )).first()
    if online:
        online.is_online = False
        online.last_seen =datetime.now(timezone.utc).isoformat()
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

async def _resolve_user_name_by_gmail(db, gmail, account_type):
    personal = (await db.scalars(
        select(PersonalInfo).where(
            (func.lower(PersonalInfo.gmail) == gmail.lower()) &
            (func.lower(PersonalInfo.account_type) == account_type.lower())
        )
    )).first()
    return personal.full_name if personal and personal.full_name else ""

@router.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: str,
    user_name: str = "Unknown",
    account_type: str = "Regular",
    gmail: str = ""
):
    
    await websocket.accept()
    try:
        auth_msg = await websocket.receive_json()
        if auth_msg.get("type") != "auth":
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
        
        csrf_token = auth_msg.get("signed_token")
        cookie_csrf = websocket.cookies.get("fastapi-csrf-token")
        print(f"Crsf Token: {csrf_token}")
        print(f"Cookie csrf: {cookie_csrf}")
        if not csrf_token or csrf_token != cookie_csrf:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
        token = auth_msg.get("token")
        if not token:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
        
        await decode_token(token, expected_type="access")
    except Exception as e:
        print(f"[ws] auth failed: {e}")
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    async with AsyncSessionLocal() as db:
        try:
            await _register_online(db, user_id, user_name, gmail, account_type)
        except Exception as e:
            print(f"[_register_online] failed: {e}")

        await manager.connect(websocket, user_id, account_type)

        sender_profile = await _resolve_profile(db, gmail, account_type)
        sender_offset = await _resolve_offset(db, gmail, account_type)   # ✅
        sender_utc = await _resolve_utc(db, gmail, account_type)         # ✅
        resolved_sender_name = await _resolve_user_name_by_gmail(db, gmail, account_type)
        if not resolved_sender_name:
            resolved_sender_name = user_name
        if not resolved_sender_name or resolved_sender_name == "Unknown":
            # Fallback ចុងក្រោយ
            added = (await db.scalars(
                select(PersonalInfo).where(
                    (func.lower(PersonalInfo.gmail) == gmail.lower()) &
                    (func.lower(PersonalInfo.account_type) == account_type.lower())
                )
            )).first()
            if added:
                resolved_sender_name = added.full_name
        try:
            while True:
                try:
                    raw = await websocket.receive_text()
                    auth_msg = json.loads(raw)
                except Exception as e:
                    print(f"[ws] invalid auth message: {e}")
                    await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
                    return
                

                data = json.loads(raw)
                
                payload = _make_payload(
                    msg_type=data["type"],
                    sender=user_id,
                    sender_name = resolved_sender_name ,
                    content=data["content"],
                    receiver=data.get("receiver"),
                    receiver_name=data.get("receiver_name"),       # ✅ បន្ថែម
                    sender_profile=sender_profile,
                    sender_account_type=account_type,
                    receiver_account_type=data.get("receiver_account_type"),
                    sender_gmail=gmail,
                    is_read=data.get("is_read", False),
                    offset=sender_offset,
                    utc=sender_utc,
                )
                if await is_chat_rate_limited(user_id, account_type):
                        await websocket.send_json({
                            "type": "error",
                            "code": 429,
                            "detail": "You're sending too fast. Please wait a moment!",
                        })
                        continue  
                msg_id = await _save_message(db, payload)
                if msg_id is None:
                    await websocket.send_json(_make_payload(
                        "system", "server", "Failed to save message."
                    ))
                    continue

                payload["id"] = msg_id
                if data["type"] == "public":
                    await manager.broadcast(payload)
                else:
                    receiver_acc = data.get("receiver_account_type")
                    receiver_id = data.get("receiver")
                    if not receiver_id:
                        await websocket.send_json(_make_payload(
                            "system", "server",
                            "Private message requires a 'receiver'."
                        ))
                        continue
                  
                    if await is_blocked_between(db, user_id, account_type, receiver_id, receiver_acc):
                        await websocket.send_json(_make_payload(
                            "system", "server",
                            "Cannot send message. One of you has blocked the other."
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
                    await _touch_thread(
                                db, user_id, receiver_id,
                                account_type,
                                data.get("receiver_account_type", ""),
                                data["content"][:60]
                            )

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
            await _unregister_online(db, gmail, user_id, account_type)
            key = manager._key(user_id, account_type)
            if manager.active_connections.get(key) is websocket:
                await manager.disconnect(user_id, account_type)