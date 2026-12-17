// ChatSocketProvider.tsx
import React, { createContext, useEffect, useRef, useState } from "react";
import { createChatSocket, type ChatMessage } from "../../Effect_Service/Api/service/chat_fetch";
import { SessionExpiredError } from "../../Effect_Service/Api/service/fetch";

interface Ctx {
  connected: boolean;
  messages: ChatMessage[];
  socketRef: React.MutableRefObject<ReturnType<typeof createChatSocket> extends Promise<infer T> ? T | null : null>;
  clearMessages: () => void;
}

export const ChatSocketContext = createContext<Ctx | null>(null);

export const ChatSocketProvider: React.FC<{
  isActive: boolean;
  currentUserId: string;
  userGmail: string;
  userAccountType: string;
  currentUserName: string;
  onIncoming?: (msg: ChatMessage) => void;
  onAuthError?: () => void;   // ← បន្ថែម
  children?: React.ReactNode;
}> = ({
  currentUserId,
  userGmail,
  userAccountType,
  currentUserName,
  isActive,
  onIncoming,
  onAuthError,
  children,
}) => {
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const socketRef = useRef<Awaited<ReturnType<typeof createChatSocket>> | null>(null);
  const onIncomingRef = useRef(onIncoming);
  onIncomingRef.current = onIncoming;
  const onAuthErrorRef = useRef(onAuthError);
  onAuthErrorRef.current = onAuthError;
  const reconnectAttemptsRef = useRef(0);
  const MAX_RECONNECT_ATTEMPTS = 3;
  const isConnectingRef = useRef(false);
  useEffect(() => {
    if (!currentUserId) return;
    if (!isActive) {
      socketRef.current?.close();
      socketRef.current = null;
      setConnected(false);
      return;
    }
    
    let cancelled = false;
    let reconnectTimer: number | null = null;

    const connect = async () => {
      if (cancelled) return;
      if (isConnectingRef.current) return;   // ← ការពារ
       isConnectingRef.current = true;
      try {
        const client = await createChatSocket(
          currentUserId,
          userGmail,
          userAccountType,
          currentUserName,
          (msg) => {
            setMessages((prev) => [...prev, msg]);
            onIncomingRef.current?.(msg);
          },
          (err) => console.error("[chat] socket error", err),
          () => {
            if (!cancelled) setConnected(false);
          // ✅ ព្យាយាម reconnect ប្រសិនបើមិនទាន់លើស MAX
          if (!cancelled && reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
            reconnectAttemptsRef.current++;
            reconnectTimer = window.setTimeout(() => {
              if (!cancelled) connect();
            }, 2000 * reconnectAttemptsRef.current);
          }
          },
          () => {
            // ✅ auth បរាជ័យ → ជូនដំណឹង parent
            if (!cancelled) onAuthErrorRef.current?.();
          },
        );
        
        if (cancelled) {
          client.close();
          return;
        }
        reconnectAttemptsRef.current = 0; 
        socketRef.current = client;
        client.socket.addEventListener("open", () => {
          if (!cancelled) setConnected(true);
        });
      }catch (err) {
          if (cancelled) return;
          console.error("[chat] failed to create socket:", err);
          
          // ✅ ព្យាយាម reconnect ប្រសិនបើមិនមែន SessionExpiredError
          if (!(err instanceof SessionExpiredError) && reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
            reconnectAttemptsRef.current++;
            reconnectTimer = window.setTimeout(() => {
              if (!cancelled) connect();
            }, 2000 * reconnectAttemptsRef.current);
          } else if (err instanceof SessionExpiredError) {
            onAuthErrorRef.current?.();
          }
        }finally {
         isConnectingRef.current = false;   // ← បន្ថែម
  }
    };
    
    connect();

    return () => {
    cancelled = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    socketRef.current?.close();
    socketRef.current = null;
  };
}, [currentUserId, isActive, userGmail, userAccountType, currentUserName]);
  return (
    <ChatSocketContext.Provider
      value={{
        connected,
        messages,
        socketRef,
        clearMessages: () => setMessages([]),
      }}
    >
      {children}
    </ChatSocketContext.Provider>
  );
};