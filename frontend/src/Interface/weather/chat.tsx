import React, { useEffect, useState, useRef } from 'react';
import { playButtonSound, playAnimeClick } from '../../Effect_Service/sound_effect';
import { createChatSocket, type ChatMessage } from '../../Effect_Service/Api/service/chat_fetch';
import  ChatPersonal  from './chat_personal';

import {
  MuteChat,
  fetchChatUsers,
  fetchChatUserInfo,
  ChatUserInfo,
  searchChatUsers,
  searchChatFriends,
  addChatUser,
  fetchPrivateHistory,
  fetchPublicHistory,
  muteChatUser,
  clearPrivateHistory,
  deletePrivateChat,
  fetchPublicMute,
  setPublicMute,
  type ChatUser,
  onlineUser,
  fetchLastChatUser,
  fetchLastPublic,
} from '../../Effect_Service/Api/service/chat_user_fetch';
interface ChatRoomProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  currentUserId: string;
  currentUserName: string;
  userProfile: string
  userGmail: string;
  userAccountType: string;
}

export default function ChatRoom({
  isOpen, onClose, isDarkMode, currentUserId, currentUserName,userProfile,userGmail,userAccountType
}: ChatRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatType, setChatType] = useState<'public' | 'private' | "select">('select');
  const [receiverId, setReceiverId] = useState('');
  const [connected, setConnected] = useState(false);
  const [showOptions, setShowOptions] = useState(false); // show the container of optioinal
  const [showUserInfo,setUserInfo] = useState<boolean>(false);
  const [showInfoMenu,setInfoMenu] = useState<boolean>(false);
  const [selectedUserInfo, setSelectedUserInfo] = useState<ChatUserInfo | null>(null);
 useEffect(() => {
    console.log(showInfoMenu);
  }, [showInfoMenu]);

  const [friendResults, setFriendResults] = useState<ChatUser[]>([]); // friend search
  const [mutedFriends, setMutedFriends] = useState<Record<string, boolean>>({});  // Mute user
  const [publicMuted, setPublicMuted] = useState(false); // mute public
  const [friendSearchQuery, setFriendSearchQuery] = useState<string>("")
  const [isSearchingFriends, setIsSearchingFriends] = useState(false); // is finding friend

  
  // Telegram-like sidebar
  const [chatUsers, setChatUsers] = useState<ChatUser[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ChatUser[]>([]);
  const [isSearchingUser, setIsSearchingUser] = useState(false);
  const [lastPublicContent, setLastPublicContent] = useState<string>("");
  const [lastPublicSenderName, setLastPublicSenderName] = useState("");
  const [lastPublicSenderId, setLastPublicSenderId] = useState("");
  const [lastPublicReadByMe, setLastPublicReadByMe] = useState(true);
  const [lastPublicReadByAnyone, setLastPublicReadByAnyone] = useState(false);

  const lastPublicIsMine = lastPublicSenderId === currentUserId;

  const [showAddModal, setShowAddModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const boxRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<ReturnType<typeof createChatSocket> | null>(null);
 
  useEffect(() => {
  if (!isOpen) return;
    fetchPublicMute(currentUserId)
    .then((res) => setPublicMuted(res.public_muted))
    .catch((err) => console.error('Failed to load public mute:', err));
  
      
}, [isOpen, currentUserId]);

  // Click outside → close
  useEffect(() => {
    if (!isOpen) return;
    console.log(connected)
    const handleClickOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  // Load chat users list
  useEffect(() => {
    if (!isOpen) return;
    fetchChatUsers(currentUserId)
      .then(setChatUsers)
      .catch((err) => console.error('Failed to load chat users:', err));
  }, [isOpen, currentUserId]);

 
  const currentChatUser = chatUsers.find((u) => u.user_id === receiverId);

  const muteStateRef = useRef<{ friends: Record<string, boolean>; publicMuted: boolean }>({
      friends: {},
      publicMuted: false,
    });

    useEffect(() => {
      muteStateRef.current = { friends: mutedFriends, publicMuted };
    }, [mutedFriends, publicMuted]);

  // Open / close WebSocket
  useEffect(() => {
    if (!isOpen) {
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
        const incomingPublic = msg.receiver_id === null;
         if (incomingPublic) {
            setLastPublicContent(msg.content);
            setLastPublicSenderName(msg.sender_name || msg.sender_id);
            setLastPublicSenderId(msg.sender_id);
            setLastPublicReadByMe(true);                      // we just saw it
            setLastPublicReadByAnyone(msg.sender_id === currentUserId ? false : false);

            
          }
        const isMuted = incomingPublic
          ? muteStateRef.current.publicMuted
          : muteStateRef.current.friends[msg.sender_id] === true;

        if (!isMuted) {
          playAnimeClick();
        }
        setMessages((prev) => [...prev, msg]);
      },
      (err) => { if (!cancelled) console.error(err); },
      () => { if (!cancelled) setConnected(false); },   // ✅ ignore old
    );

    socketRef.current = client;
    client.socket.addEventListener('open', () => {
      if (!cancelled) setConnected(true);
    });

    return () => {
      cancelled = true;          // ← cleanup សម្គាល់ថា effect នេះចាស់
      client.close();
      if (socketRef.current === client) socketRef.current = null;
    };
  }, [isOpen, currentUserId]);

  useEffect(() => {
  const trimmed = friendSearchQuery.trim();
  if (!trimmed) {
    setFriendResults([]);
    setIsSearchingFriends(false);
    
    return;
  }

  let cancelled = false;
  setIsSearchingFriends(true);
  setFriendResults([])
  const timer = setTimeout(async () => {
    try {
      const results = await searchChatFriends(trimmed, currentUserId);
      if (!cancelled) {
        setFriendResults(results);
      }
    } catch (err) {
      if (!cancelled) {
        console.error('Friend search error:', err);
        setFriendResults([]);
      }
    } finally {
      if (!cancelled) {
        setIsSearchingFriends(false);
      }
    }
  }, 300);

  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}, [friendSearchQuery, currentUserId]);

    useEffect(() => {
    if (!showAddModal) {
      setUserSearchQuery('');
      setSearchResults([]);
      setIsSearchingUser(false);
      return;
    }

    const trimmed = userSearchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearchingUser(false);
      return;
    }
    let cancelled = false;
    setIsSearchingUser(true);

    const timer = setTimeout(async () => {
      try {
        const results = await searchChatUsers(trimmed, currentUserId, userGmail, userAccountType);
        if (!cancelled) {
          setSearchResults(results);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('User search error:', err);
          setSearchResults([]);
        }
      } finally {
        if (!cancelled) {
          setIsSearchingUser(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [showAddModal, userSearchQuery, userGmail, userAccountType]);
   useEffect(() => {
      if (!isOpen) return;

      const load = async () => {
        try {
          const res = await fetchLastPublic(currentUserId);
          setLastPublicContent(res.last_message || "");
          setLastPublicSenderName(res.last_sender_name || "");
          setLastPublicSenderId(res.last_sender_id || "");
          setLastPublicReadByMe(
            res.last_sender_id === currentUserId ? true : res.is_read === true
          );
          setLastPublicReadByAnyone(
            res.last_sender_id === currentUserId ? res.is_read === true : false
          );
        } catch (err) {
          console.error("Failed to load last public:", err);
        }
      };

      load();
    }, [isOpen, currentUserId, chatType]);
  // Auto-scroll
  useEffect(() => {

    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);
  const [lastChatMap, setLastChatMap] = useState<
  Record<string, { message: string; at: string; sender_id: string; is_read: boolean }>
>({});
  // Load history when switching
  const [publicSendAt,setPublicSendAt] = useState<string>("")
  useEffect(() => {
  if (!isOpen || justClearedRef.current) return;
  if (chatType === 'select') {                 
    setMessages([]);
    return;
  }

  let cancelled = false;

  const loadChatData = async () => {
    try {
      if (chatType === 'public') {
        const read_id = currentUserId;
        const data = await fetchPublicHistory(read_id);
        if (cancelled) return;
       
        const mapped = data.map((m: any) => ({
          id: `${m.id.toString()}`,
          sender_id: m.sender_id,
          sender_name: m.sender_name,
          receiver_id: null,
          content: m.content,
          created_at: m.created_at,
          isSystem: false,
          sender_profile: m.sender_profile,
          sender_account_type: m.sender_account_type,
          sender_gmail: m.sender_gmail,
          created_at_iso:m.created_at_iso,
          is_read: m.is_read === true
        }));
     
   
     
     
        setLastPublicContent(mapped.length > 0 ? mapped[mapped.length - 1].content : "");
        setPublicSendAt(mapped.length > 0 ? mapped[mapped.length - 1].created_at_iso : "")
        setMessages((prev) => {
  
          const dbKeys = new Set(
            mapped.map((m) => `${m.sender_id}|${m.receiver_id}|${m.content}`)
          );
          const extra = prev.filter((m) => {
            const key = `${m.sender_id}|${m.receiver_id}|${m.content}`;
            return !dbKeys.has(key);
          });
          return [...mapped, ...extra];
        });
      } else if (receiverId.trim()) {
            const targetId = receiverId.trim();
            const otherUser = chatUsers.find((u) => u.user_id === receiverId);
            const [resMessage, historyData] = await Promise.all([
              fetchLastChatUser(currentUserId, targetId),
              fetchPrivateHistory(currentUserId, targetId,otherUser?.account_type ?? "",otherUser?.gmail ?? "",currentUserId),
            ]);

            if (cancelled) return;

            // ✅ update map សម្រាប់ user នេះ
            setLastChatMap((prev) => ({
              ...prev,
              [targetId]: {
                message: resMessage.last_message || "",
                at: resMessage.last_message_at || "",
                sender_id: resMessage.last_sender_id || "",
                is_read: resMessage.is_read === true
              },
            }));
          
            const mapped = historyData.map((m: any) => ({
              id: `${m.id}`,
              sender_id: m.sender_id,
              sender_name: m.sender_name,
              receiver_id: m.receiver_id,
              content: m.content,
              created_at: m.created_at,
              isSystem: false,
              created_at_iso:m.created_at_iso,
              sender_profile: m.sender_profile,
              sender_account_type: m.sender_account_type,
              sender_gmail: m.sender_gmail,
              is_read: m.is_read === true
            }));
         
            setMessages((prev) => {
              const dbKeys = new Set(
                mapped.map((m) => `${m.sender_id}|${m.receiver_id}|${m.content}`)
              );
              const extra = prev.filter((m) => {
                const key = `${m.sender_id}|${m.receiver_id}|${m.content}`;
                return !dbKeys.has(key);
              });
              return [...mapped, ...extra];
            });
          } else {
        setMessages([]);
      }
    } catch (err) {
      if (!cancelled) {
        console.error('Failed to load chat history:', err);
        setMessages([]);
      }
    }
  };

  loadChatData();

  return () => {
    cancelled = true;
  };
}, [isOpen, chatType, receiverId, currentUserId]);

// update the last chat of public
useEffect(() => {
  if (!isOpen) return;
  if (chatType !== 'public') return;
  const read_id = currentUserId;
  fetchPublicHistory(read_id)
    .then((data) => {
      if (data && data.length > 0) {
        setLastPublicContent(data[data.length - 1].content || "");
      }
    })
    .catch(() => {});
}, [isOpen]);

 const sendMessage = async (e: React.SubmitEvent) => {
  e.preventDefault();
  const trimmed = newMessage.trim();
  if (!trimmed || !socketRef.current) return;

  playAnimeClick();

  if (chatType === 'public') {
    socketRef.current.sendPublic(trimmed);
  } else {
    if (!receiverId.trim()) {return; }

    const targetId = receiverId.trim();
    socketRef.current.sendPrivate(targetId, trimmed);
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const mm = months[now.getMonth()];
    const yyyy = now.getFullYear();
    let hh = now.getHours();
    const ampm = hh >= 12 ? "PM" : "AM";
    hh = hh % 12 || 12;
    const hhStr = String(hh).padStart(2, "0");
    const miStr = String(now.getMinutes()).padStart(2, "0");
    const at = `${dd} ${mm} ${yyyy} (${hhStr}:${miStr} ${ampm})`;
    
    setLastChatMap((prev) => ({
      ...prev,
      [targetId]: { message: trimmed, at, sender_id: currentUserId ,is_read: false},
    }));

    // ✅ ទាញ history ថ្មីពី backend ដើម្បីជំនួស optimistic
    try {
      const otherUser = chatUsers.find((u) => u.user_id === receiverId);
      const history = await fetchPrivateHistory(currentUserId, targetId,otherUser?.account_type ?? "",otherUser?.gmail ?? "",currentUserId);
      const mapped = history.map((m: any) => ({
        id: `${m.id}`,
        sender_id: m.sender_id,
        sender_name: m.sender_name,
        receiver_id: m.receiver_id,
        content: m.content,
        created_at: m.created_at,
        isSystem: false,
        sender_profile: m.sender_profile,
        sender_account_type: m.sender_account_type,
        sender_gmail: m.sender_gmail,
        is_read: m.is_read === true,
        created_at_iso: m.create_at_iso
      }));
   
      setMessages((prev) => {
      const dbKeys = new Set(
        mapped.map((m) => `${m.sender_id}|${m.receiver_id}|${m.content}`)
      );
      const extra = prev.filter((m) => {
        const key = `${m.sender_id}|${m.receiver_id}|${m.content}`;
        return !dbKeys.has(key);
      });
      return [...mapped, ...extra];
    });
    } catch (err) {
      console.error("Failed to refresh history:", err);
    }
  }

  setNewMessage('');
};
  //auto read mark update
  useEffect(() => {
    if (!isOpen || chatType !== 'private' || !receiverId) return;

    const id = setInterval(async () => {
      try {
        const otherUser = chatUsers.find((u) => u.user_id === receiverId);
        const history = await fetchPrivateHistory(
          currentUserId, receiverId,
          otherUser?.account_type ?? "", otherUser?.gmail ?? "",currentUserId
        );
        setMessages((prev) =>
          prev.map((p) => {
            const fresh = history.find((h: any) => `${h.id}` === p.id);
            return fresh ? { ...p, is_read: fresh.is_read === true } : p;
          })
        );
      } catch (err) {
        console.error(err);
      }
    }, 5000);

    return () => clearInterval(id);
  }, [isOpen, chatType, receiverId, currentUserId, chatUsers]);
 useEffect(() => {
  if (!isOpen || chatUsers.length === 0) return;
  let cancelled = false;
  const loadAllLastChats = async () => {
    const entries = await Promise.all(
      chatUsers.map(async (u) => {
        try {
          const res = await fetchLastChatUser(currentUserId, u.user_id);
          return [
            u.user_id,
            { message: res.last_message || "", at: res.last_message_at || "",    sender_id: res.last_sender_id || "",is_read:res.is_read === true},
          ] as const;
        } catch {
          return [u.user_id, { message: "", at: "" ,  sender_id: "",is_read: false}] as const;
        }
      })
    );

    if (cancelled) return;
    const map: Record<string, { message: string; at: string; sender_id: string,is_read:boolean }> = {};
    for (const [id, info] of entries) map[id] = info;
    setLastChatMap(map);
  };

  loadAllLastChats();

  return () => {
    cancelled = true;
  };
}, [isOpen, chatUsers, currentUserId]);

  const handleSelectUser = async (user: ChatUser) => {
  playAnimeClick();
  setChatType('private');
  setReceiverId(user.user_id);
  setSidebarOpen(false);

  // ✅ fetch last chat សម្រាប់ user នេះភ្លាមៗ
  try {
    const res = await fetchLastChatUser(currentUserId, user.user_id,);
    setLastChatMap((prev) => ({
      ...prev,
      [user.user_id]: {
        message: res.last_message || "",
        at: res.last_message_at || "",
        sender_id: res.last_sender_id || "",
        is_read: res.is_read === true
      },
    }));
   
  } catch (err) {
    console.error("Failed to fetch last chat:", err);
  }
};
 const handleAddUser = async (user: ChatUser) => {
    playAnimeClick();
    try {
      await addChatUser(currentUserId, user.user_id);
      const refreshed = await fetchChatUsers(currentUserId);
      setChatUsers(refreshed);
      setSearchResults([]);
      setUserSearchQuery('');
      setShowAddModal(false);
    } catch (err) {
      console.error('Failed to add user:', err);
    }
};

 const [onlineCount, setOnlineCount] = useState<number>(0);

  useEffect(() => {
    let isMounted = true; // ការពារកុំឲ្យ update state ពេល component បិទបាត់

    const handleOnlineUser = async () => {
      try {
        const res = await onlineUser();
        if (isMounted && res?.online_counted !== undefined) {
          setOnlineCount(res.online_counted);
        }
      } catch (error) {
        console.error("Failed to fetch online users:", error);
      }
    };

    // ១. ហៅភ្លាមៗមួយដងដំបូង (កុំឲ្យ User រង់ចាំ ២ វិនាទីទើបឃើញលេខ)
    handleOnlineUser();

    // ២. កំណត់ឲ្យហៅម្តងទៀតរៀងរាល់ ២ វិនាទី (2000 milliseconds)
    const intervalId = setInterval(() => {
      handleOnlineUser();
    }, 2000);

    // ៣. Cleanup Function៖ បញ្ឈប់ Timer វិញនៅពេល User ចាកចេញពីទំព័រនេះ
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []); // ✅ ប្រើ [] ទទេ ដើម្បីឲ្យ Timer បង្កើតតែម្តងគត់ពេល Component បើក

 // set datetime format in chat
 // utils/formatChatTime.ts
const [, setTick] = useState(0);
useEffect(() => {
  const id = setInterval(() => setTick(t => t + 1), 60_000);
  return () => clearInterval(id);
}, []);


function parseStoredDate(stored: string): Date | null {
  // Example input: "1 Dec 2026 (4:00 PM)"
  const match = stored.match(
    /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\s+\((\d{1,2}):(\d{2})\s*(AM|PM)\)$/i
  );
  if (!match) return null;

  const [, dayStr, monthStr, yearStr, hourStr, minuteStr, ampm] = match;
  const day = Number(dayStr);
  const year = Number(yearStr);
  const hour12 = Number(hourStr);
  const minute = Number(minuteStr);

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const month = months.indexOf(monthStr.slice(0, 3).replace(/^./, c => c.toUpperCase()));
  if (month === -1) return null;

  let hour = hour12 % 12;
  if (ampm.toUpperCase() === "PM") hour += 12;
  return new Date(year, month, day, hour, minute);
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatChatTime(stored: string): string {
  const date = parseStoredDate(stored);
  if (!date) return stored;   // fallback: show raw string

  const now = new Date();

  // TODAY → "4:00 PM"
  if (isSameDay(date, now)) {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }

  // YESTERDAY → "Yesterday"
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) {
    return "Yesterday";
  }

  // OLDER → "1 Dec 2026"
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
  const visibleMessages = messages.filter((m) => {
    if (m.isSystem) return true;
    if (chatType === 'public') return m.receiver_id === null;
    const sender = String(m.sender_id);
    const recv = m.receiver_id === null ? "" : String(m.receiver_id);
    return (
      (sender === currentUserId && recv === receiverId) ||
      (sender === receiverId && recv === currentUserId)
    );
  });

const [isMute,setIsMute] = useState<boolean>(false)
const handleToggleMute = async () => {
  playAnimeClick();
  if (!receiverId) return;
  const res_user = await MuteChat({ user_id: currentUserId, target_id: receiverId, mute: mutedFriends[receiverId] ? true : false });
  setIsMute(res_user.is_mute)
  const next = !mutedFriends[receiverId];
  setMutedFriends((prev) => ({ ...prev, [receiverId]: next }));
  setShowOptions(false);
  try {
    await muteChatUser(currentUserId, receiverId, next);
  } catch (err) {
    console.error(err);
  }
};
// console.log(connected)
console.log(searchResults.map((u) => u.is_add))
const [isClear,setIsClear] = useState<boolean>(false)
const [showClear,setShowClear] = useState<boolean>(false)
const justClearedRef = useRef(false);
const handleClearHistory = async () => {
  playAnimeClick();
  
  if (!receiverId) return;
  setShowOptions(false);
  setIsClear(false);
  setShowClear(false)
  try {
     justClearedRef.current = true;  
    await clearPrivateHistory(currentUserId, receiverId)
    setMessages([]);
    setLastChatMap((prev) => {
        const copy = { ...prev };
        delete copy[receiverId];
        return copy;
      });
 
  } catch (err) {
    console.error(err);
  }
   setTimeout(() => { justClearedRef.current = false; }, 1000);
};
      const handleTogglePublicMute = async () => {
        playAnimeClick();
        const next = !publicMuted;
        setPublicMuted(next);
        setShowOptions(false);
        try {
         await setPublicMute(currentUserId, next);
          
        } catch (err) {
          console.error(err);
        }
      };
      const [isDelete,setIsDelete] = useState<boolean>(false);
      const [showDelete,setShowDelete] = useState<boolean>(false);
      const handleDeletePrivate = async () => {
        playAnimeClick();
        if (!receiverId) return;
        setShowOptions(false);
        try {
          await deletePrivateChat(currentUserId, receiverId,userAccountType);
          setChatUsers((prev) => prev.filter((u) => u.user_id !== receiverId));
          setReceiverId('');
          setMessages([]);
          setShowDelete(false);
          setIsDelete(false);
        } catch (err) {
          console.error(err);
        }
      };
     const handleShowUserInfo = async (senderId: string) => {
        playAnimeClick();
        setUserInfo(true);

        try {
          const info = await fetchChatUserInfo(senderId);
          setSelectedUserInfo(info);
        } catch (err) {
          console.error("Failed to load user info:", err);
          setSelectedUserInfo(null);
        }
      };

  if(!isOpen) return null
  return (
    <div onClick={() => {
    if (showOptions) {
       setShowOptions(false);
    }
  }}
  
 className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        ref={boxRef}
     
        className={`animate-modal-pop relative w-full  h-full flex rounded-2xl shadow-2xl border border-white/10 overflow-hidden
          ${!isDarkMode ? 'bg-black/80 text-white' : 'bg-white/90 text-black'}`}
      >
        <div
          className={`${
            sidebarOpen ? 'w-80 max-[900px]:w-70  max-[700px]:w-screen h-full max-[700px]:absolute max-[700px]:z-20 max-[700px]:bg-black' : 'w-0'
          } transition-all duration-300 overflow-hidden border-r border-white/10 flex flex-col bg-black/30`}
        >
          {/* Header */}
          <div className="p-4 border-b border-white/10 max-[700px]:mt-15">
            <div className="flex items-center justify-between relative -top-2 mb-3">
              <h3 className="text-lg font-bold">Chats</h3>
              <button
                onClick={() => { playAnimeClick(); setShowAddModal(true);}}
                className="w-8 h-8 rounded-full scale-120 cursor-pointer active:scale-90 hover:scale-95  flex items-center justify-center font-bold text-xl transition-all duration-200"
                title="Add user"
              >   
                <img 
                  src="/Icon/weather icon/feature/darkmode/add_white.svg" 
                  className={`w-6 h-6 ${isDarkMode ? "invert":""} `} 
                  alt="add icon" 
                />
              </button>
            </div>
            <input
              type="text"
              maxLength={51}
              placeholder="Search by name or ID..."
              value={friendSearchQuery}
              onChange={(e) => setFriendSearchQuery(e.target.value)}
              className="w-full px-3 py-2 text-sm relative top-2 rounded-lg bg-gray-800/50 border border-gray-600 focus:outline-none focus:border-cyan-400 text-white"
            />
          </div>

          {/* User List */}
          <div className="flex-1 overflow-y-auto no-scrollbar">
              {/* Public room */}
              {!isSearchingFriends && !friendSearchQuery.trim()  &&
                  <button
                   type="button"
                    onClick={() => {
                      playAnimeClick();
                      setChatType('public');
                      setReceiverId('');
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 p-3 hover:bg-cyan-500/10 border-b border-white/5 transition-colors ${
                      chatType === 'public' ? 'bg-cyan-500/20' : ''
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-linear-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-white font-bold text-lg">
                      🌍
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-bold flex text-sm">
                        Public Chat
                        {publicMuted && (
                          <img
                            src="/Icon/weather icon/feature/darkmode/unmuted_white.svg"
                            className={`w-5 h-5 opacity-60 scale-120 ml-3 ${isDarkMode ? "invert" : ""}`}
                            alt="Mute"
                          />
                        )}
                      </p>

                      <p className="text-xs opacity-60">Everyone can join</p>
                      <p className="text-xs opacity-60 relative left-[80%] -top-9.5 max-[700px]:left-[85%]">{formatChatTime(publicSendAt)}</p>
                      <p className="text-xs opacity-80 relative top-3 truncate">
                        {lastPublicSenderName
                          ? `${lastPublicSenderName.length > 10
                              ? lastPublicSenderName.slice(0, 10) + "..."
                              : lastPublicSenderName}: `
                          : ""}
                        {lastPublicContent.length > 10
                          ? lastPublicContent.slice(0, 10) + "..."
                          : lastPublicContent || "No messages yet"}
                      </p>

                      <p className="flex text-xs relative left-[85%]  max-[700px]:left-[90%] bottom-1 opacity-80 mt-1">
                        {lastPublicIsMine ? (
                          <>
                            <img
                              src="/Icon/weather icon/feature/isMine.svg"
                              alt="Sent"
                              className="w-4 h-4"
                            />
                            {lastPublicReadByAnyone && (
                              <img
                                src="/Icon/weather icon/feature/isMine.svg"
                                alt="Read"
                                className="w-4 h-4 -ml-2"
                              />
                            )}
                          </>
                        ) : (
                          !lastPublicReadByMe && (
                            <span className={`${!publicMuted ? "bg-emerald-400":"bg-gray-400"} rounded-full w-3 h-3 scale-150 inline-block`} />
                          )
                        )}
                      </p>
                    </div>
                  </button>}
            {isSearchingFriends ? (
                <div className="flex items-center justify-center py-8">
                  <svg xmlns="http://www.w3.org/2000/svg" width="2.5em" height="2.5em" viewBox="0 0 24 24">
                    <path
                      fill="#fffbfb"
                      d="M12,4a8,8,0,0,1,7.89,6.7A1.53,1.53,0,0,0,21.38,12h0a1.5,1.5,0,0,0,1.48-1.75,11,11,0,0,0-21.72,0A1.5,1.5,0,0,0,2.62,12h0a1.53,1.53,0,0,0,1.49-1.3A8,8,0,0,1,12,4Z"
                    >
                      <animateTransform
                        attributeName="transform"
                        dur="0.8s"
                        repeatCount="indefinite"
                        type="rotate"
                        values="0 12 12;360 12 12"
                      />
                    </path>
                  </svg>
                </div>
              ) : (
                friendSearchQuery.trim() &&
                friendResults.length === 0 && (
                   <div className="flex flex-col scale-60 relative -top-20 items-center justify-center h-full"> 
                      <picture>
                          <source srcSet="/Background/feature/weather/avif/no_friend.avif" type="image/avif" />
                          <source srcSet="/Background/feature/weather/webp/no_friend.webp" type="image/webp" />
                          <img 
                            src="/Background/feature/weather/webp/no_friend.webp" 
                            alt="anime girl dissapoint mark" 
                            className= {`w-50 opacity-30 drop-shadow-lg/20  h-50 scale-125 object-contain 
                            `}
                        />
                       </picture>
                       <p className="text-center text-2xl opacity-50 italic relative top-10">No Friends Found!</p>
                  </div>
                )
              )}   
            {/* Search results or user list */}
            {(friendSearchQuery ? friendResults : chatUsers).map((user) => (
              
              <div
                key={user.user_id}
                className={`flex items-center gap-3 p-3 hover:bg-cyan-500/10 border-b border-white/5 transition-colors group cursor-pointer ${
                  receiverId === user.user_id && chatType === 'private' ? 'bg-cyan-500/20' : ''
                }`}
                onClick={() => handleSelectUser(user)}
              >
                {/* Profile Image */}
                <div className="relative">
                  {user.profile ? (
                    <img
                      src={user.profile}
                      alt={user.user_name}
                      className="w-10 h-10 rounded-full object-cover border-2 border-white/50"
                    />
                  ) : (           
                    <div className="w-10 h-10 rounded-full bg-linear-to-br from-purple-400 to-pink-600 flex items-center justify-center text-white font-bold text-sm">
                    <img
                      src="/Icon/weather icon/feature/darkmode/profile_white.svg"
                      alt={user.user_name}
                      className={` ${isDarkMode ? "invert":""} w-10 h-10 rounded-full object-cover border border-white/20`}
                    />
                    </div>
                  )}
                  {user.is_online && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-black transition-all duration-400" />
                  )}
                </div>
                 
                {/* Info */}
                <div className="flex-1 min-w-0 text-left">
                    <p className="font-bold flex text-sm truncate">{user.user_name.length > 15 ? user.user_name.slice(0, 15) + "..." : user.user_name}
                        {mutedFriends[user.user_id] && (
                        <img src="/Icon/weather icon/feature/darkmode/unmuted_white.svg" className={`w-5 h-5 opacity-60  scale-120 ml-3 ${isDarkMode ? "invert":""} `} alt="Unmute icon" />
                      )}
                    </p>
                    <p className="flex text-xs opacity-60 truncate relative top-2.5">
                      {lastChatMap[user.user_id]?.message.length > 5 ? lastChatMap[user.user_id]?.message.slice(0,5) + "..." : lastChatMap[user.user_id]?.message || "No messages yet"}
                     
                       {lastChatMap[user.user_id]?.sender_id === currentUserId ? (
                          <span>
                              <img
                              src="/Icon/weather icon/feature/isMine.svg"
                              alt="My Message send"
                              className="w-4 h-4 absolute left-[85%] scale-110 max-[700px]:left-[90%]"
                            />
                            { lastChatMap[user.user_id]?.is_read === true && <img
                              src="/Icon/weather icon/feature/isMine.svg"
                              alt="My Message read"
                              className="w-4 h-4 absolute left-[82.5%] scale-110 max-[700px]:left-[89%]"
                            />}
                          </span>
                          
                        ) : (!lastChatMap[user.user_id]?.is_read ?
                          <span className={`text-xs rounded-full w-5 h-5 ${!isMute ? "bg-gray-400" : "bg-emerald-400"} relative bottom-0 left-[65%] max-[700px]:left-[80%]`} />:""
                        )}
                    </p>
                    <p className="text-xs opacity-60 relative left-[80%] -top-9.5 max-[700px]:left-[85%]">
                      {lastChatMap[user.user_id]?.at
                          ? formatChatTime(lastChatMap[user.user_id]!.at)
                          : ""}
                    </p>
                   
                </div>
                
              </div>
              
            ))}
          </div>
        </div>
    <div className="flex-1 flex flex-col">
    <div className="flex justify-between items-center p-4 border-b border-white/10 bg-black/20">
    <div className="flex relative items-center gap-3">
      <div className="border-b-2 border-white/60 opacity-70 w-screen absolute rounded mb-2 left-0 right-0" />
      <h2 className="text-xl mt-15 relative font-bold max-w-screen -right-5 flex items-center max-[500px]:scale-70 max-[500px]:right-10 max-[400px]:right-5 text-nowrap ">
      {chatType === 'private' && currentChatUser && (
        <div className="relative right-2.5">
          {currentChatUser.profile ? (
            <img
              src={currentChatUser.profile}
              alt={currentChatUser.user_name}
              className="w-10 h-10 rounded-full object-cover border-2 border-white/50"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-linear-to-br from-purple-400 to-pink-600 flex items-center justify-center text-white font-bold text-sm">
              <img
                src="/Icon/weather icon/feature/darkmode/profile_white.svg"
                alt="Default profile"
                className="w-10 h-10 rounded-full object-center border-2 border-white/50"
              />
            </div>
          )}
          {currentChatUser.is_online && (
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-black transition-all duration-400" />
          )}
        </div>
      )}

      <span>
        {chatType === 'public'
          ? 'Public Chat'
          : currentChatUser
            ? currentChatUser.user_name.length >= 20
              ? currentChatUser.user_name.slice(0, 20) + '...'
              : currentChatUser.user_name
            : 'Select a user'}
      </span>

      {currentChatUser && chatType === 'private' && (
        <span className="ml-3 text-sm px-2 py-1 rounded bg-cyan-500/20 text-cyan-400">
          {chatType.toUpperCase()}
        </span>
      )}
      {chatType === 'public' && (
        <span className="ml-3 text-sm px-2 py-1 rounded bg-cyan-500/20 text-cyan-400">
          {chatType.toUpperCase()}
        </span>
      )}

      {chatType === 'public' && (
        <span className="text-sm text-emerald-400 block text-left mx-2 px-3 py-1 bg-emerald-400/40 rounded-md">
          Online: {onlineCount}
        </span>
      )}
    </h2>

        {chatType === 'private' && receiverId && (
      <div     onClick={(e) => e.stopPropagation()} className="fixed right-6 top-20 z-10">
        <button
        
          onClick={(e) => { e.stopPropagation(); playAnimeClick(); setShowOptions((p) => !p); }}
          className="hover:scale-110 transition-transform duration-300 z-1 cursor-pointer active:scale-105 scale-120"
          type="button"
        >
          <img src="/Icon/weather icon/feature/dot_3.svg" className={`w-6 h-6 ${!isDarkMode ? 'invert' : ''}`} alt="Option icon" />
        </button>

        {showOptions && (
          <div
            className={`animate-modal-pop absolute right-0 top-8 z-300 w-44 rounded-xl shadow-2xl border-2 p-2 flex flex-col gap-1
              ${!isDarkMode ? 'bg-black text-white border-gray-700' : 'bg-white text-black border-gray-300'}`}
          >
            <button type="button" onClick={handleToggleMute} className="text-left cursor-pointer px-3 py-2 rounded-lg cursor-pointer font-bold text-sm truncate hover:bg-cyan-500/20">
              {mutedFriends[receiverId] ? 
              <span className = "flex ">Unmute
                   <img src="/Icon/weather icon/feature/daymode/muted_black.svg" className={`h-4 w-4 cursor-pointer scale-200 pt-1 relative left-2 bottom-0.5 ${!isDarkMode ? "invert":""}`}/>
              </span>
               :
               <span className ="flex">Mute
                      <img src="/Icon/weather icon/feature/daymode/unmuted_black.svg" className={`h-4 w-4 cursor-pointer scale-200 pt-1 relative left-2 bottom-0.5 ${!isDarkMode ? "invert":""}`}/>
              </span>}
            </button>
            {visibleMessages.length > 0 && (
              <button type="button" onClick={() => { playAnimeClick(); setShowClear(true); }} className="text-left flex cursor-pointer px-3 py-2 rounded-lg font-bold text-sm truncate hover:bg-cyan-500/20">
                Clear History <img src="/Icon/weather icon/feature/clear_history.svg" className={`h-4 w-4 cursor-pointer ml-0.5 scale-160 pt-1 relative left-2 bottom-0.5 ${!isDarkMode ? "invert":""}`}/>
              </button>
            )}
            <button type="button" onClick={() => { playAnimeClick(); handleShowUserInfo(currentChatUser?.user_id || ""),setInfoMenu((p) => !p)}} className="text-left flex cursor-pointer px-3 py-2 rounded-lg font-bold text-sm truncate hover:bg-cyan-500/20">
              Info <img src="/Icon/weather icon/feature/darkmode/detail_white.svg" className={`h-4 w-4 cursor-pointer ml-0.5 scale-180 pt-1 relative left-2 bottom-0.5 ${isDarkMode ? "invert":""}`}/>
              
                
           
            </button>
            <button type="button" onClick={() => { playAnimeClick(); setShowDelete(true); }} className="flex cursor-pointer text-left px-3 py-2 rounded-lg font-bold text-sm text-red-500 truncate hover:bg-red-500/20">
                   Delete Chat
                  <img src="/Icon/weather icon/feature/trash.svg" className={`h-4 w-4 scale-190 pt-1 relative left-2 bottom-0.5 `}/>
            </button>
          </div>
        )}
      </div>
    )}
      {chatType === 'public' && (
      <div className="fixed right-6 top-20 z-10">
        <button
          onClick={(e) => { e.stopPropagation(); playAnimeClick(); setShowOptions((p) => !p); }}
          className="hover:scale-110 transition-transform  duration-300 cursor-pointer active:scale-105 scale-120"
          type="button"
        >
          <img src="/Icon/weather icon/feature/dot_3.svg" className={`w-6 h-6 ${!isDarkMode ? 'invert' : ''}`} alt="Option icon" />
        </button>

        {showOptions && (
          <div
            
            className={`animate-modal-pop absolute right-0 top-8 z-50 w-44 rounded-xl shadow-2xl border-2 p-2 flex flex-col gap-1
              ${!isDarkMode ? 'bg-black text-white border-gray-700' : 'bg-white text-black border-gray-300'}`}
          >
             <button type="button" onClick={handleTogglePublicMute} className="text-left px-3 py-2 rounded-lg font-bold text-sm truncate hover:bg-cyan-500/20">
              {publicMuted ? 
              <span className = "flex ">Unmute
                   <img src="/Icon/weather icon/feature/daymode/muted_black.svg" className={`h-4 w-4 scale-200 pt-1 relative left-2 bottom-0.5 ${!isDarkMode ? "invert":""}`}/>
              </span>
               :
               <span className ="flex">Mute
                      <img src="/Icon/weather icon/feature/daymode/unmuted_black.svg" className={`h-4 w-4 scale-200 pt-1 relative left-2 bottom-0.5 ${!isDarkMode ? "invert":""}`}/>
              </span>}
            </button>
          </div>
        )}
      </div>
    )}
  </div>

  <button
    onClick={() => { playAnimeClick(); setSidebarOpen(!sidebarOpen); }}
    className="text-2xl absolute cursor-pointer scale-110 top-2 hover:scale-100 transition-transform"
    title="Toggle sidebar"
  >
    ☰
  </button>

  <button
    type = "button"
    onClick={() => { playButtonSound(); onClose(); }}
    className="cursor-pointer right-5 absolute top-3 hover:scale-90 transition-transform max-[700px]:z-50 max-[700px]:right-4"
  >
    <img src="/Icon/weather icon/feature/exit.svg" className={`w-10 h-10 ${!isDarkMode ? "invert":""}`} alt="close icon" />
  </button>
</div>
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
            {visibleMessages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full"> 
                    <picture>
                        <source srcSet="/Background/feature/weather/avif/not_found_notif.avif" type="image/avif" />
                        <source srcSet="/Background/feature/weather/webp/not_found_notif.webp" type="image/webp" />
                        <img 
                          src="/Background/feature/weather/webp/not_found_notif.webp" 
                          alt="anime girl dissapoint mark" 
                          className= {`w-50 opacity-30 drop-shadow-lg/20  h-50 scale-125 object-contain 
                          `}
                        />
                    </picture>
                    <p className="text-center text-2xl opacity-50 italic relative top-10">No messages yet.</p>
              </div>
            )}
            {visibleMessages.map((msg) => {
              const isMine = msg.sender_id === currentUserId && !msg.isSystem;
    return (
      <div
        key={msg.id}
        className={`flex items-end scale-80 relative ${isMine ? 'justify-end -right-20  max-[900px]:-right-15 max-[400px]:-right-8' : 'justify-start -left-20 max-[1000px]:-left-15 max-[900px]:-left-15 max-[800px]:-left-12 max-[400px]:-left-8'}`}
      >
        {!isMine && !msg.isSystem && (
            <button
              type="button"
              onClick={() => handleShowUserInfo(msg.sender_id)}
              className="cursor-pointer"
            >
              <img
                src={
                  (msg.sender_profile && msg.sender_profile !== "")
                    ? msg.sender_profile
                    : "/Icon/weather icon/feature/darkmode/profile_white.svg"
                }
                className="w-5 h-5 rounded-full border-2 relative top-5 -left-1 border-cyan-400/50 scale-200 ml-2.5 mr-3 mb-2"
                alt={msg.sender_name}
              />
            </button>
          )}
        { !msg.isSystem && <div  className={`max-w-xs max-[400px]:w-50 ${chatType === "public" ? "py-5 px-4" : "py-3 px-5"} wrap-break-word rounded-xl  text-sm ${
                   (isMine
                        ? 'bg-cyan-500 text-white rounded-br-xs'
                        : 'bg-gray-700/80 text-white rounded-bl-xs')}`}>
                <span className="block text-sm mb-2 relative -top-2">
                    { chatType === "public" && <span className="block text-sm opacity-80">
                          {msg.sender_name.length > 10
                            ? `${msg.sender_name.slice(0, 10)}...`
                            : msg.sender_name}
                    </span>}
                </span>
                <span className="block text-sm relative -top-2">{msg.content}</span>
                <span className="block text-xs opacity-60 mt-1 relative top-2.5">{formatChatTime(msg.created_at || "")}</span>
        </div>}
              {isMine &&   (
                <img
                  src={userProfile}
                  className="w-5 h-5 rounded-full border-2 relative top-5 left-1 border-cyan-400/50 scale-200 ml-2.5  mr-3 mb-2"
                  alt="me"
                />
              )}
            </div>
          );
        })}
      </div>
      {/* Composer */}
       <form onSubmit={sendMessage} className="p-4 border-t border-white/10 flex items-end gap-2 bg-black/20">
           <textarea
                  rows={1}
                  value={newMessage}
                  onChange={(e) => {
                      setNewMessage(e.target.value);
                      const el = e.target;
                      el.style.height = "auto";
                      const next = Math.min(el.scrollHeight, 150);
                      requestAnimationFrame(() => { el.style.height = `${next}px`; });
                    }}
                  onKeyDown={(e) => {
                    // ចុច Enter ដើម្បីផ្ញើសារ និង Shift + Enter ដើម្បីចុះបន្ទាត់ថ្មី
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      // ហៅ function ផ្ញើសាររបស់អ្នកនៅទីនេះ រួច Reset កម្ពស់មក 1 ជួរវិញ៖
                      
                      // e.currentTarget.style.height = "auto";
                    }
                  }}
                  placeholder={
                    chatType === 'private' && !receiverId
                      ? 'Select a user from the sidebar...'
                      : 'Type a message...'
                  }
                  maxLength={2000}
                  disabled={chatType === 'private' && !receiverId}
                  className="flex-1  pl-4 pr-10 py-2.5 resize-none overflow-y-auto wrap-break-word no-scrollbar rounded-2xl bg-gray-800/50 border border-gray-600 focus:outline-none focus:border-cyan-400 text-white disabled:opacity-50"
                />
            <button
              type="submit"
              disabled={(chatType === 'private' && !receiverId) || (newMessage.length === 0)}
              className={`px-6 py-2 rounded-full cursor-pointer transition-all active:scale-90 hover:scale-95 disabled:opacity-30 disabled:cursor-not-allowed `}
            >
                 <img 
                  src="/Icon/weather icon/feature/send.svg" 
                  className={`w-6 h-6 scale-180  ${!isDarkMode ? "invert":""} `} 
                  alt="Send Icon" 
                />
            </button>
          </form>
        </div>
        {showDelete && (
                <div className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity">
                  <div className={`p-8 rounded-2xl shadow-2xl max-w-lg w-full mx-4 ${isDarkMode ? "bg-white text-black" : "bg-black text-white"} border border-white/10`}>
                    <h3 className="text-xl block font-bold mb-6 text-center 
                     max-[700px]:text-lg">
                      Are you sure you want to delete your friend's chat?
                      <picture>
                          <source srcSet="/Background/feature/weather/avif/delete_friend.avif" type="image/avif" />
                          <source srcSet="/Background/feature/weather/webp/delete_friend.webp" type="image/webp" />
                          <img 
                            src="/Background/feature/weather/webp/delete_friend.webp" 
                            alt="anime girl calling icon" 
                            loading="lazy"
                            className="w-30 opacity-80 relative drop-shadow-lg/20 scale-140 my-15 drop-shadow-blue-400 top-0 left-[35%] h-30 object-contain 
                            max-[500px]:left-[30%]" 
                          />
              
                    </picture>
                      <span className = "block text-red-500 my-2 text-sm">
                      The data might be vanishing during chatting execution
                      </span>
                    </h3>
                    <div className="flex justify-center cursor-pointer gap-20">
                      <button 
                        disabled={isDelete}
                        onClick={() => {playButtonSound(); setIsDelete(true); handleDeletePrivate();}}
                        className=" px-8 py-2 rounded-xl bg-red-600 border-b-8 border-red-900   text-white font-bold transition-all duration-300 active:scale-95
                        hover:bg-red-500 hover:border-b-7 hover:translate-y-1
                        active:border-b-0 active:text-blue-500 active:translate-y-2
                        disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isDelete ? "Working...":"Yes"}
                      </button>
                      <button 
                        onClick={() => { playButtonSound(); setShowDelete(false); setIsDelete(false);}}
                        className={`px-8 py-2 rounded-xl font-bold transition-all duration-200 active:scale-95
                           ${isDarkMode ? "bg-gray-900 border-b-8 border-black  hover:bg-gray-600 text-white \
                            hover:border-b-7 hover:translate-y-1 \
                            active:border-b-0 active:text-blue-500 active:translate-y-2" 
                            : 
                            "bg-gray-50 border-b-8 border-gray-500 hover:bg-gray-400 text-black  \
                            hover:border-b-7 hover:translate-y-1 \
                            active:border-b-0 active:text-blue-500 active:translate-y-2"}`}
                      >
                        No
                      </button>
                    </div>
                  </div>
                </div>
              )}    
         {showClear && (
                <div className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity">
                  <div className={`p-8 rounded-2xl shadow-2xl max-w-lg w-full mx-4 ${isDarkMode ? "bg-white text-black" : "bg-black text-white"} border border-white/10`}>
                    <h3 className="text-xl block font-bold mb-6 text-center 
                     max-[700px]:text-lg">
                      Are you sure you want to clear all history chat with this user?
                      <picture>
                          <source srcSet="/Background/feature/weather/avif/delete_friend.avif" type="image/avif" />
                          <source srcSet="/Background/feature/weather/webp/delete_friend.webp" type="image/webp" />
                          <img 
                            src="/Background/feature/weather/webp/delete_friend.webp" 
                            alt="anime girl calling icon" 
                            loading="lazy"
                            className="w-30 opacity-80 relative drop-shadow-lg/20 scale-140 my-15 drop-shadow-blue-400 top-0 left-[35%] h-30 object-contain 
                            max-[500px]:left-[30%]" 
                          />
              
                    </picture>
                      <span className = "block text-red-500 my-2 text-sm">
                      The data might be vanishing during chatting execution
                      </span>
                    </h3>
                    <div className="flex justify-center cursor-pointer gap-20">
                      <button 
                        disabled={isClear}
                        onClick={() => {playButtonSound(); setIsClear(true); handleClearHistory();}}
                        className=" px-8 py-2 rounded-xl bg-red-600 border-b-8 border-red-900   text-white font-bold transition-all duration-300 active:scale-95
                        hover:bg-red-500 hover:border-b-7 hover:translate-y-1
                        active:border-b-0 active:text-blue-500 active:translate-y-2
                        disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isClear ? "Working...":"Yes"}
                      </button>
                      <button 
                        onClick={() => { playButtonSound(); setShowClear(false); setIsClear(false);}}
                        className={`px-8 py-2 rounded-xl font-bold transition-all duration-200 active:scale-95
                           ${isDarkMode ? "bg-gray-900 border-b-8 border-black  hover:bg-gray-600 text-white \
                            hover:border-b-7 hover:translate-y-1 \
                            active:border-b-0 active:text-blue-500 active:translate-y-2" 
                            : 
                            "bg-gray-50 border-b-8 border-gray-500 hover:bg-gray-400 text-black  \
                            hover:border-b-7 hover:translate-y-1 \
                            active:border-b-0 active:text-blue-500 active:translate-y-2"}`}
                      >
                        No
                      </button>
                    </div>
                  </div>
                </div>
              )}          
        {/* ==================== ADD USER MODAL ==================== */}
        {showAddModal && (
          <div className="absolute inset-0 z-100 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="w-[50%] bg-gray-900 rounded-xl p-6 border border-white/20 max-[700px]:w-[90%] max-[500px]:w-[95%]">
              <h3 className="text-lg font-bold mb-4 text-white">Add User to Chat</h3>
                <div className= "w-full h-10 flex py-2 rounded-lg bg-gray-800 border-gray-600 px-3">
                  <input
                    type="text"
                    placeholder="Search by name or ID..."
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    className="w-full py-3 flex rounded-lg relative focus:outline-none  focus:border-cyan-400 text-white mb-4"
                    autoFocus
                  />
                  <img 
                      src="/Icon/weather icon/feature/darkmode/search_white.svg" 
                      className={`w-6 h-6  relative right-0 top-0 scale-120 drop-shadow-lg/60  ${isDarkMode ? "invert":""} `} 
                      alt="Search icon" 
                    />
                </div>    
              <div className="max-h-60 overflow-y-auto space-y-2 mb-4">
                {searchResults.map((user) => (
                   
                 <div
                    key={user.user_id}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-800"
                  >
                    <img src = {user.profile} className="w-8 h-8 relative  rounded-full flex items-center justify-center text-white font-bold border-2 border-cyan-400/30" />
                    <div className="flex-1">
                        <p className="text-white text-sm font-bold">{user.user_name.length > 10 ? user.user_name.slice(0, 10) + "..." : user.user_name || "Unknown User"}</p>
                        <p className="text-xs opacity-60 text-white">ID: {user.user_id}</p>
                        <p className="text-xs opacity-60 text-white">Region: {user.region.split(",")[1]}</p>
                    </div>
                  {user && user.is_add === false  &&
                      <button
                        onClick={() => handleAddUser(user)}
                        className="px-3 py-1 cursor-pointer rounded-full"
                      >          
                        <img 
                          src="/Icon/weather icon/feature/darkmode/add_white.svg" 
                          className={`w-6 h-6 ${isDarkMode ? "invert":""}`} 
                          alt="add icon" 
                        />
                      </button>
                  }
                  </div>
                ))}
                {isSearchingUser ? (
                <div className="flex items-center justify-center py-8">
                  <svg xmlns="http://www.w3.org/2000/svg" width="2.5em" height="2.5em" viewBox="0 0 24 24">
                    <path
                      fill="#fffbfb"
                      d="M12,4a8,8,0,0,1,7.89,6.7A1.53,1.53,0,0,0,21.38,12h0a1.5,1.5,0,0,0,1.48-1.75,11,11,0,0,0-21.72,0A1.5,1.5,0,0,0,2.62,12h0a1.53,1.53,0,0,0,1.49-1.3A8,8,0,0,1,12,4Z"
                    >
                      <animateTransform
                        attributeName="transform"
                        dur="0.8s"
                        repeatCount="indefinite"
                        type="rotate"
                        values="0 12 12;360 12 12"
                      />
                    </path>
                  </svg>
                </div>
              ) : (
                userSearchQuery.trim() &&
                searchResults.length === 0 && (
                  <p className="text-center text-md text-white opacity-50 my-5 italic mt-6">
                    No user found.
                  </p>
                )
              )}
               
              </div>
              <button
                onClick={() => {
                  playAnimeClick();
                  setShowAddModal(false);
                  setUserSearchQuery('');
                  setSearchResults([]);
                }}
                className="w-[80%] relative left-[10%] py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-bold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
     {selectedUserInfo && (
  <ChatPersonal
    isDarkMode={isDarkMode}
    user={selectedUserInfo}
    chatType={chatType}
    isFriend={chatUsers.some((u) => u.user_id === selectedUserInfo.user_id)}
    onSelectUser={() => {
      const target = chatUsers.find((u) => u.user_id === selectedUserInfo.user_id);
      if (target) {
        handleSelectUser(target);
        setUserInfo(false);
        setSelectedUserInfo(null);
      }
    }}
    onAddUser={() => {
      handleAddUser({
        user_id: selectedUserInfo.user_id,
        user_name: selectedUserInfo.user_name,
        profile: selectedUserInfo.profile,
        gmail: selectedUserInfo.gmail,
        account_type: selectedUserInfo.account_type,
        region: selectedUserInfo.region,
      } as ChatUser);
      setUserInfo(false);
      setSelectedUserInfo(null);
    }}
    onClose={() => { setUserInfo(false); setSelectedUserInfo(null); }}
    isOpen={showUserInfo}
  />
)}
    </div>
  );
}