# connection_manager.py
from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone
from typing import Dict, Optional

from fastapi import WebSocket, status
from pydantic import BaseModel


def _now_display() -> str:
    """សម្រាប់បង្ហាញ (display)"""
    return datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")


def _now_iso() -> str:
    """សម្រាប់គណនា (ISO)"""
    return datetime.now(timezone.utc).isoformat()


class OutgoingMessage(BaseModel):
    id: Optional[int] = None          # ✅ បន្ថែម (DB id ពេល save)
    type: str
    sender: str
    receiver: Optional[str] = None
    receiver_account_type: Optional[str] = None
    content: str
    timestamp: str
    created_at_iso: str = ""          # ✅ បន្ថែម
    sender_name: str = ""
    sender_profile: str = ""
    sender_account_type: str = "Regular"
    sender_gmail: str = ""
    is_read: bool = False
    offset: int = 0
    utc: str = ""


def _make_payload(
    msg_type: str,
    sender: str,
    content: str,
    sender_profile: str = "",
    sender_account_type: str = "",
    sender_name: str = "Unknown",
    sender_gmail: str = "",
    is_read: bool = False,
    receiver: Optional[str] = None,
    receiver_account_type: Optional[str] = None,
    offset: int = 0,
    utc: str = "",
    message_id: Optional[int] = None,   # ✅ បន្ថែម
) -> dict:
    return OutgoingMessage(
        id=message_id,                   # ✅
        type=msg_type,
        sender=sender,
        receiver=receiver,
        receiver_account_type=receiver_account_type,
        content=content,
        sender_name=sender_name,
        timestamp=_now_display(),
        created_at_iso=_now_iso(),       # ✅ ISO
        sender_profile=sender_profile,
        sender_gmail=sender_gmail,
        sender_account_type=sender_account_type,
        is_read=is_read,
        offset=offset,
        utc=utc,
    ).model_dump()
class ConnectionManager:
    def __init__(self) -> None:
        # ✅ key = f"{user_id}|{account_type.lower()}"
        self.active_connections: Dict[str, WebSocket] = {}
        self._lock = asyncio.Lock()

    @staticmethod
    def _key(user_id: str, account_type: str) -> str:
        return f"{user_id}|{(account_type or 'regular').strip().lower()}"

    async def connect(self, websocket: WebSocket, user_id: str,
                      account_type: str = "Regular") -> bool:
        await websocket.accept()
        key = self._key(user_id, account_type)
        async with self._lock:
            existing = self.active_connections.get(key)
            if existing is not None:
                try:
                    await existing.close(code=status.WS_1008_POLICY_VIOLATION)
                except Exception:
                    pass
            self.active_connections[key] = websocket

        # ✅ broadcast ត្រូវមាន
        await self.broadcast(
            _make_payload("system", "server", f"{user_id} joined the chat.")
        )
        await self._broadcast_online_users()
        return True

    async def disconnect(self, user_id: str, account_type: str = "Regular") -> None:
        key = self._key(user_id, account_type)
        async with self._lock:
            socket = self.active_connections.pop(key, None)
        if socket is not None:
            await self.broadcast(
                _make_payload("system", "server", f"{user_id} left the chat.")
            )
            await self._broadcast_online_users()

    # ✅ method នេះខ្វះ — ត្រូវបន្ថែម
    async def broadcast(self, message: dict) -> None:
        dead: list[str] = []
        async with self._lock:
            snapshot = list(self.active_connections.items())

        for key, ws in snapshot:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(key)

        for key in dead:
            async with self._lock:
                self.active_connections.pop(key, None)

    async def send_personal_message(
        self, message: dict, receiver_id: str, sender_id: str,
        receiver_account_type: str = "", sender_account_type: str = "",
    ) -> bool:
        receiver_key = self._key(receiver_id, receiver_account_type)
        sender_key = self._key(sender_id, sender_account_type)

        async with self._lock:
            receiver_ws = self.active_connections.get(receiver_key)
            sender_ws = self.active_connections.get(sender_key)

        delivered = False

        if receiver_ws is not None:
            try:
                await receiver_ws.send_json(message)
                delivered = True
            except Exception:
                async with self._lock:
                    self.active_connections.pop(receiver_key, None)

        if sender_id == receiver_id and sender_ws is not None:
            try:
                await sender_ws.send_json(message)
            except Exception:
                pass

        return delivered

    async def _broadcast_online_users(self) -> None:
        async with self._lock:
            keys = sorted(self.active_connections.keys())
        payload = _make_payload(
            "system", "server", json.dumps({"online_users": keys})
        )
        payload["kind"] = "online_users"
        await self.broadcast(payload)   