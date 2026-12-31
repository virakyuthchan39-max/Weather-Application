import { playAnimeClick } from "../../Effect/sound_effect";
import { ensureFreshToken} from "./fetch";
const WS_BASE_URL = "wss://weather-application-backend-5fb0.onrender.com";

export interface ChatPayload {
  type: "public" | "private" | "system";
  sender: string;
  sender_name: string;
  receiver?: string | null;
  receiver_account_type?: string | null;
  receiver_name?: string | null;     
  content: string;
  timestamp?: string;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  sender_name: string;
  receiver_id: string | null;
  receiver_account_type: string | null;
  content: string;
  created_at: string;
  created_at_iso: string;        // ✅ UTC ISO (មានស្រាប់)
  offset: number;                // ✅ បន្ថែម
  utc: string;                   // ✅ បន្ថែម
  sender_profile: string;
  sender_account_type: string;
  sender_gmail: string;
  is_read: boolean;
  isSystem?: boolean;
  receiver_name: string | null
  local_time: string;       
  message_type?:"public" | "private";     
}
function getCookie(name: string): string | null {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return decodeURIComponent(parts.pop()!.split(";").shift() || "");
  }
  return null;
}

export async function createChatSocket(
  userId: string,
  gmail: string,
  account_type: string,
  user_name: string,
  onMessage: (msg: ChatMessage) => void,
  onError?: (err: Event) => void,
  onClose?: () => void,
  onAuthError?: () => void,   
  onRateLimit?: (msg: string) => void,
) {
  // ✅ ធានាថា token នៅមានសុពលភាព
  let token: string;

  try {
    token = await ensureFreshToken();
  } catch (err) {
    console.error("[chat] failed to ensure fresh token:", err);
    onAuthError?.();
    throw err;
  }
  
  const socket = new WebSocket(
  `${WS_BASE_URL}/ws/${encodeURIComponent(userId)}?gmail=${encodeURIComponent(gmail)}&account_type=${encodeURIComponent(account_type)}&user_name=${encodeURIComponent(user_name || "")}`
);
  const csrfToken = getCookie("csrf_token");
  socket.onopen = () => {
    console.log(`[chat] connected as ${userId}`);
    socket.send(JSON.stringify({ type: "auth", token,csrf_token: csrfToken  }));
  };
  
  socket.onerror = (err) => {
    console.error("[chat] websocket error", err);
    onError?.(err);
  };
  
  socket.onclose = (event) => {
    console.log("[chat] disconnected", { code: event.code, reason: event.reason });
    onClose?.();
  };
  socket.onmessage = (event) => {
  let payload: any;
  try {
    payload = JSON.parse(event.data);
  } catch { 
    console.warn("[chat] non-JSON frame", event.data);
    return;}
  if (payload.type === "error" && payload.code === 429) {
      onRateLimit?.(payload.message || "You're sending too fast.");
      return;
    }


  // skip online_users envelope
  if (payload.kind === "online_users") return;

  const incoming: ChatMessage = {
    id: payload.id
      ? `${payload.id}`
      : `${payload.timestamp}-${payload.sender}-${Math.random().toString(36).slice(2, 8)}`,
    sender_id: String(payload.sender ?? ""),
    sender_name: payload.sender_name || payload.sender || "Unknown",   // ✅
    receiver_id: payload.receiver ?? null,
    receiver_name: payload.receiver_name ?? null,
    receiver_account_type: payload.receiver_account_type ?? null,       // ✅
    content: payload.content ?? "",
    created_at: payload.timestamp ?? new Date().toISOString(),          // ✅
    created_at_iso: payload.created_at_iso ?? new Date().toISOString(), // ✅
    sender_account_type: payload.sender_account_type ?? "Regular",      // ✅
    sender_gmail: payload.sender_gmail ?? "",                          // ✅
    sender_profile: payload.sender_profile ?? "",                      // ✅
    is_read: payload.is_read === true,                                 // ✅
    offset: payload.offset ?? 0,                                       // ✅
    utc: payload.utc ?? "",                                            // ✅
    message_type: payload.type === "private" ? "private" : payload.type === "public" ? "public" : undefined,
    isSystem: payload.type === "system",
    local_time: payload.local_time ?? ""
  };

  if (payload.sender !== userId) {
    try { playAnimeClick(); } catch {}
  }
  onMessage(incoming);
};

  const sendPublic = (content: string) => {
    if (socket.readyState !== WebSocket.OPEN) return false;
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

  const sendPrivate = (
  receiverId: string,
  content: string,
  receiver_account_type: string,
  receiver_name: string                      // ← បន្ថែម parameter
) => {
  if (socket.readyState !== WebSocket.OPEN) return false;
  if (!receiverId.trim()) return false;
  const payload: ChatPayload = {
    type: "private",
    sender: userId,
    sender_name: user_name,
    receiver_account_type: receiver_account_type,
    receiver_name: receiver_name,            // ← បន្ថែម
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