import { playAnimeClick } from '../../sound_effect';

const WS_BASE_URL = "wss://weather-application-backend-5fb0.onrender.com";

export interface ChatPayload {
  type: "public" | "private" | "system";
  sender: string;
  sender_name: string;
  receiver?: string | null;
  content: string;
  timestamp?: string;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  sender_name: string;
  receiver_id: string | null;
  profile?: string;
  content: string;
  timestamp: string;
  isSystem?: boolean;
}

/**
 * Creates a WebSocket connection for a given user.
 *
 * Returns an object that exposes:
 *   - socket         : the raw WebSocket (for advanced use)
 *   - sendPublic()   : broadcast a public message
 *   - sendPrivate()  : DM another user
 *   - close()        : cleanly disconnect
 */
export function createChatSocket(
  userId: string,
  gmail: string,
  account_type:string,
  user_name: string,
  onMessage: (msg: ChatMessage) => void,
  onError?: (err: Event) => void,
  onClose?: () => void
) {
  const socket = new WebSocket(`${WS_BASE_URL}/ws/${encodeURIComponent(userId)}?gmail=${encodeURIComponent(gmail)}&account_type=${account_type}&&user_name=${encodeURIComponent(user_name)}`);

  // ---------- lifecycle ----------
  socket.onopen = () => {
    console.log(`[chat] connected as ${userId}`);
  };

  socket.onerror = (err) => {
    console.error("[chat] websocket error", err);
    onError?.(err);
  };

  socket.onclose = () => {
    console.log("[chat] disconnected");
    onClose?.();
  };

  // ---------- incoming ----------
  socket.onmessage = (event) => {
    let payload: any;
    try {
      payload = JSON.parse(event.data);
    } catch {
      console.warn("[chat] non-JSON frame", event.data);
      return;
    }

    // The backend may send a kind: online_users" envelope
    if (payload.kind === "online_users") {
      // Ignore for now — handled separately if you need online list
      return;
    }

    const incoming: ChatMessage = {
      id: payload.sender,
      sender_id: payload.sender,
      sender_name:  payload.sender_name || payload.sender,
      receiver_id: payload.receiver ?? null,
      content: payload.content,
      timestamp: payload.timestamp ?? new Date().toISOString(),
      isSystem: payload.type === "system",
    };

    // Fire sound for non-own messages
    if (payload.sender !== userId) {
      try { playAnimeClick(); } catch { /* silent */ }
    }
    onMessage(incoming);
  };

  // ---------- helpers ----------
  const sendPublic = (content: string) => {
    if (socket.readyState !== WebSocket.OPEN) {
      console.warn("[chat] socket not open");
      return false;
    }
    const payload: ChatPayload = {
      type: "public",
      sender: userId,
      sender_name: user_name,
      content,
      timestamp: new Date().toISOString(),
    };
    socket.send(JSON.stringify(payload));
    return true;
  };

  const sendPrivate = (receiverId: string, content: string) => {
    if (socket.readyState !== WebSocket.OPEN) {
      console.warn("[chat] socket not open");
      return false;
    }
    if (!receiverId.trim()) {
      console.warn("[chat] missing receiver id");
      return false;
    }
    const payload: ChatPayload = {
      type: "private",
      sender: userId,
      sender_name: user_name,
      receiver: receiverId.trim(),
      content,
      timestamp: new Date().toISOString(),
    };
    socket.send(JSON.stringify(payload));
    return true;
  };

  const close = () => {
    if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
      socket.close(1000, "client closed");
    }
  };

  return { socket, sendPublic, sendPrivate, close };
}