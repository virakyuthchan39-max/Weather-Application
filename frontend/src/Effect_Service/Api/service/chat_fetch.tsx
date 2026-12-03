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
  content: string;
  created_at: string;
  sender_profile: string;
  sender_account_type: string;
  isSystem?: boolean;
  sender_gmail: string;
  is_read: boolean;
  created_at_iso:string;
}

export function createChatSocket(
  userId: string,
  gmail: string,
  account_type: string,
  user_name: string,
  onMessage: (msg: ChatMessage) => void,
  onError?: (err: Event) => void,
  onClose?: () => void
) {
  const socket = new WebSocket(
    `${WS_BASE_URL}/ws/${encodeURIComponent(userId)}?gmail=${encodeURIComponent(gmail)}&account_type=${encodeURIComponent(account_type)}&user_name=${encodeURIComponent(user_name)}`
  );

  socket.onopen = () => console.log(`[chat] connected as ${userId}`);
  socket.onerror = (err) => { console.error("[chat] websocket error", err); onError?.(err); };
  socket.onclose = () => {console.log("[chat] disconnected"); onClose?.();};

  socket.onmessage = (event) => {
    let payload: any;
    try { payload = JSON.parse(event.data); } catch { return; }
    if (payload.kind === "online_users") return;
    console.log(`Time: ${payload.create_at}`);
    const incoming: ChatMessage = {
      id: `${payload.timestamp ?? Date.now()}-${payload.sender}-${Math.random().toString(36).slice(2, 8)}`,
      sender_id: payload.sender,
      sender_name: payload.sender_name || payload.sender,
      receiver_id: payload.receiver ?? null,
      created_at_iso: payload.created_at_iso ?? "",
      content: payload.content,
      created_at: payload.created_at,
      isSystem: payload.type === "system",
      sender_account_type: payload.sender_account_type ?? "",
      sender_profile: payload.sender_profile,
      sender_gmail: payload.sender_gmail ?? "",
      is_read: payload.is_read ?? false
    };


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

  const sendPrivate = (receiverId: string, content: string) => {
    if (socket.readyState !== WebSocket.OPEN) return false;
    if (!receiverId.trim()) return false;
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