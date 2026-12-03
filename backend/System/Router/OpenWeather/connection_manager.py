# chat_manager.py
from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone
from typing import Dict, Optional

from fastapi import WebSocket, status
from pydantic import BaseModel


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%d %b %Y (%I:%M %p)")


class OutgoingMessage(BaseModel):
    type: str
    sender: str
    receiver: Optional[str] = None
    content: str
    timestamp: str
    sender_name: str  = ""
    sender_profile: str = ""
    sender_account_type: str = "Regular"
    sender_gmail: str = ""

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
    
) -> dict:
    return OutgoingMessage(
        type=msg_type,
        sender=sender,
        receiver=receiver,
        content=content,
        sender_name=sender_name,
        timestamp=_now_iso(),
        sender_profile=sender_profile,
        sender_gmail=sender_gmail,
        sender_account_type=sender_account_type,
        is_read=is_read
        
    ).model_dump()


class ConnectionManager:
    def __init__(self) -> None:
        self.active_connections: Dict[str, WebSocket] = {}
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket, user_id: str) -> bool:
        await websocket.accept()
        async with self._lock:
            existing = self.active_connections.get(user_id)
            if existing is not None:
                try:
                    await existing.close(code=status.WS_1008_POLICY_VIOLATION)
                except Exception:
                    pass
            self.active_connections[user_id] = websocket

        await self.broadcast(
            _make_payload("system", "server", f"{user_id} joined the chat.")
        )
        await self._broadcast_online_users()
        return True

    async def disconnect(self, user_id: str) -> None:
        async with self._lock:
            socket = self.active_connections.pop(user_id, None)
        if socket is not None:
            await self.broadcast(
                _make_payload("system", "server", f"{user_id} left the chat.")
            )
            await self._broadcast_online_users()

    async def broadcast(self, message: dict) -> None:
        dead: list[str] = []
        async with self._lock:
            snapshot = list(self.active_connections.items())

        for user_id, ws in snapshot:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(user_id)

        for user_id in dead:
            async with self._lock:
                self.active_connections.pop(user_id, None)

    async def send_personal_message(
        self, message: dict, receiver_id: str, sender_id: str
    ) -> bool:
        async with self._lock:
            receiver_ws = self.active_connections.get(receiver_id)
            sender_ws = self.active_connections.get(sender_id)

        delivered = False

        # 1. send to receiver if online
        if receiver_ws is not None:
            try:
                await receiver_ws.send_json(message)
                delivered = True
            except Exception:
                async with self._lock:
                    self.active_connections.pop(receiver_id, None)

        # 2. always echo to sender (so their own bubble appears immediately)
        if sender_ws is not None and sender_ws is not receiver_ws:
            try:
                await sender_ws.send_json(message)
            except Exception:
                pass

        return delivered

    async def _broadcast_online_users(self) -> None:
        async with self._lock:
            users = sorted(self.active_connections.keys())
        payload = _make_payload(
            "system", "server", json.dumps({"online_users": users})
        )
        payload["kind"] = "online_users"
        await self.broadcast(payload)