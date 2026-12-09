// ChatSocketProvider.tsx
import React, { createContext, useEffect, useRef, useState } from "react";
import { createChatSocket, type ChatMessage } from "../../Effect_Service/Api/service/chat_fetch";

interface Ctx {
  connected: boolean;
  messages: ChatMessage[];
  socketRef: React.MutableRefObject<ReturnType<typeof createChatSocket> | null>;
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
  children?: React.ReactNode;
}> = ({ currentUserId, userGmail, userAccountType, currentUserName,isActive, onIncoming, children }) => {
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const socketRef = useRef<ReturnType<typeof createChatSocket> | null>(null);
  const onIncomingRef = useRef(onIncoming);
  onIncomingRef.current = onIncoming;

 useEffect(() => {
    if (!currentUserId) return;
    if (!isActive) {
      socketRef.current?.close();
      socketRef.current = null;
      setConnected(false);
      return;
    }
    let cancelled = false;
    const client = createChatSocket(
      currentUserId,
      userGmail,
      userAccountType,
      currentUserName,
      (msg) => {
        setMessages((prev) => [...prev, msg]);
        onIncomingRef.current?.(msg);
      },
      (err) => console.error("[chat] socket error", err),
      () => { if (!cancelled) setConnected(false); },
    );
    socketRef.current = client;
    client.socket.addEventListener("open", () => {
      if (!cancelled) setConnected(true);
    });

    return () => {
      cancelled = true;
      client.close();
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