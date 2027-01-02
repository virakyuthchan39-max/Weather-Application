// ChatSocketProvider.tsx
import React, { createContext, useEffect, useRef, useState } from "react";
import { createChatSocket, type ChatMessage } from "../../../Effect_Service/Api/service/chat_fetch";
import { SessionExpiredError, refreshAccessToken } from "../../../Effect_Service/Api/service/fetch";

interface Ctx {
  connected: boolean;
  messages: ChatMessage[];
  socketRef: React.RefObject<Awaited<ReturnType<typeof createChatSocket>> | null>;
  clearMessages: () => void;
  chatError: string | null;
}

export const ChatSocketContext = createContext<Ctx | null>(null);
export const ChatSocketProvider: React.FC<{
  isActive: boolean;
  currentUserId: string;
  userGmail: string;
  userAccountType: string;
  currentUserName: string;
  onIncoming?: (msg: ChatMessage) => void;
  onAuthError?: () => void;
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
  const [chatError, setChatError] = useState<string | null>(null);
  const chatErrorTimerRef = useRef<number | null>(null);
  const onIncomingRef = useRef(onIncoming);
  onIncomingRef.current = onIncoming;
  const onAuthErrorRef = useRef(onAuthError);
  onAuthErrorRef.current = onAuthError;
  const reconnectAttemptsRef = useRef(0);
  const MAX_RECONNECT_ATTEMPTS = 3;
  const isConnectingRef = useRef(false);

  // ✅ ប្រើ useRef សម្រាប់ reconnectTimer និង connectRef
  const reconnectTimerRef = useRef<number | null>(null);
  const connectRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    if (!currentUserId) return;

    if (!isActive) {
      reconnectAttemptsRef.current = 0;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      socketRef.current?.close();
      socketRef.current = null;
      setConnected(false);
      return;
    }
    let cancelled = false;
    async function connect() {
      if (cancelled) return;
      if (isConnectingRef.current) return;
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
            if (!cancelled && reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
              reconnectAttemptsRef.current++;
              if (reconnectTimerRef.current) {
                clearTimeout(reconnectTimerRef.current);
              }
              reconnectTimerRef.current = window.setTimeout(() => {
                reconnectTimerRef.current = null;
                if (!cancelled) connectRef.current?.();
              }, 2000 * reconnectAttemptsRef.current);
            }
          },
          () => {
            handleAuthFailure();
          },
          (rateMsg) => {
            setChatError(rateMsg);
            if (chatErrorTimerRef.current) clearTimeout(chatErrorTimerRef.current);
            chatErrorTimerRef.current = window.setTimeout(() => {
              setChatError(null);
              chatErrorTimerRef.current = null;
            }, 5000);
          },
        );

        if (cancelled) {
          client.close();
          return;
        }

        socketRef.current = client;
        client.socket.addEventListener("open", () => {
          if (!cancelled) {
            setConnected(true);
            reconnectAttemptsRef.current = 0;
          }
        });
      } catch (err) {
        if (cancelled) return;
        console.error("[chat] failed to create socket:", err);

        if (err instanceof SessionExpiredError) {
          handleAuthFailure();
        } else if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttemptsRef.current++;
          if (reconnectTimerRef.current) {
            clearTimeout(reconnectTimerRef.current);
          }
          reconnectTimerRef.current = window.setTimeout(() => {
            reconnectTimerRef.current = null;
            if (!cancelled) connectRef.current?.();
          }, 2000 * reconnectAttemptsRef.current);
        }
      } finally {
        isConnectingRef.current = false;
      }
    }

    async function handleAuthFailure() {
      if (cancelled) return;
      try {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          reconnectAttemptsRef.current = 0;
          await connectRef.current?.();
          return;
        }
      } catch (err) {
        console.error("[chat] refresh token failed:", err);
      }
      onAuthErrorRef.current?.();
    }

    connectRef.current = connect;
    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      socketRef.current?.close();
      socketRef.current = null;
      isConnectingRef.current = false;
      if (chatErrorTimerRef.current) {
        clearTimeout(chatErrorTimerRef.current);
        chatErrorTimerRef.current = null;
      }
    };
  }, [currentUserId, isActive, userGmail, userAccountType, currentUserName]);

  return (
    <ChatSocketContext.Provider
      value={{
        connected,
        messages,
        socketRef,
        clearMessages: () => setMessages([]),
        chatError,
      }}
    >
      {children}
    </ChatSocketContext.Provider>
  );
};