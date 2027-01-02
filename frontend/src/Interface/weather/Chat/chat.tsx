import React, { useEffect,useContext, useState, useRef,useMemo} from 'react';
import { playButtonSound, playAnimeClick } from '../../../Effect_Service/Effect/sound_effect';
import {  type ChatMessage } from '../../../Effect_Service/Api/service/chat_fetch';
import ChatComponent from './chat_component';
import { ChatSocketContext } from './chatSocketProvider';
import {
  MuteChat,
  fetchPublicUnread,
  fetchPrivateUnread,
  fetchChatUsers,
  fetchChatUserInfo,
  ChatUserInfo,
  searchChatUsers,
  searchChatFriends,
  addChatUser,
  fetchPrivateHistory,
  fetchPublicHistory,
  toggleOnline,
  clearPrivateHistory,
  deletePrivateChat,
  fetchPublicMute,
  setPublicMute,
  type ChatUser,
  onlineUser,
  fetchLastChatUser,
  fetchLastPublic,
  BlockUserChat,
} from '../../../Effect_Service/Api/service/chat_user_fetch';
import { formatLastSeen, formatSenderTime } from './chatFormatTime';

interface ChatRoomProps {
  error: string;
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  currentUserId: string;
  userProfile: string
  userGmail: string;
  userAccountType: string;
  onUnreadChange?: (hasUnread: boolean) => void
}

export default function ChatRoom({
  isOpen, onClose, isDarkMode,error, currentUserId,userProfile,userGmail,userAccountType, onUnreadChange
}: ChatRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatType, setChatType] = useState<'public' | 'private' | "select">(() => ('select'));
  const [mutedFriends, setMutedFriends] = useState<Record<string, boolean>>({});
  const [receiverId, setReceiverId] = useState(() => localStorage.getItem('last_receiver_id') || '');
  const [receiverAccountType, setReceiverAccountType] = useState(() => localStorage.getItem('last_receiver_account_type') || '');   // ✅ ថ្មី
  const [showOptions, setShowOptions] = useState(false); // show the container of optioinal
  const [showUserInfo,setUserInfo] = useState<boolean>(false);
  const [selectedUserInfo, setSelectedUserInfo] = useState<ChatUserInfo | null>(null);
 

   const [friendResults, setFriendResults] = useState<ChatUser[]>([]); // friend search
  const mutedKey = (userId: string, accType: string) =>
  `${userId}_${accType.trim().toLowerCase()}`; // Mute user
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
  const [LastPublicSenderAccountType,setLastPublicSenderAccountType] = useState<string>("")

  const [lastPublicReadByAnyone, setLastPublicReadByAnyone] = useState(false);

  const lastPublicIsMine = lastPublicSenderId === currentUserId && LastPublicSenderAccountType === userAccountType

  const [showAddModal, setShowAddModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const boxRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const ctx = useContext(ChatSocketContext);
  if (!ctx) throw new Error("ChatRoom must be used inside <ChatSocketProvider>");
  const {messages:socketMessages,socketRef,connected,chatError} = ctx;
  const toMs = (s?: string) => {
      if (!s) return 0;
      const t = new Date(s).getTime();
      return Number.isNaN(t) ? 0 : t;
    };


  const msgKey = (m: ChatMessage) => {
    if (m.id.startsWith("temp-")) {
      return `temp:${m.sender_id}|${m.sender_account_type}|${m.receiver_id}|${m.receiver_account_type}|${m.content}|${m.created_at_iso}`;
    }
    return `db:${m.id}`;
  };
  useEffect(() => {
    if (socketMessages.length === 0) return;
    const last = socketMessages[socketMessages.length - 1];
    if (!last) return;

    setMessages((prev) => {
      // ✅ ពិនិត្យថា Socket message នេះសមស្របនឹង Chat បច្ចុប្បន្នឬអត់
      const isPublic = last.receiver_id === null;
      if (chatType === 'public' && !isPublic) return prev;
      if (chatType === 'private') {
        const isRelated =
          (String(last.sender_id) === receiverId &&
            (last.sender_account_type || "").toLowerCase() === (receiverAccountType || "").toLowerCase()) ||
          (String(last.sender_id) === currentUserId &&
            String(last.receiver_id) === receiverId &&
            (last.receiver_account_type || "").toLowerCase() === (receiverAccountType || "").toLowerCase());
        if (!isRelated) return prev;
      }
      if (chatType === 'select') return prev;

      // ✅ ជំនួស temp message
      const tempIdx = prev.findIndex((m) =>
        m.id.startsWith("temp-") &&
        String(m.sender_id) === String(last.sender_id) &&
        (m.sender_account_type || "").toLowerCase() === (last.sender_account_type || "").toLowerCase() &&
        m.receiver_id === last.receiver_id &&
        (m.receiver_account_type || "").toLowerCase() === (last.receiver_account_type || "").toLowerCase() &&
        m.content === last.content
      );
      if (tempIdx >= 0) {
        const updated = [...prev];
        updated[tempIdx] = last;
        return updated;
      }

      // ✅ បន្ថែមបើមិនស្ទួន
      const seen = new Set(prev.map(msgKey));
      if (seen.has(msgKey(last))) return prev;
      return [...prev, last];
    });
  }, [socketMessages, chatType, receiverId, receiverAccountType, currentUserId]);
  
  useEffect(() => {
  if (!isOpen) return;
    fetchPublicMute(currentUserId,userAccountType)
    .then((res) => setPublicMuted(res.public_muted))
    .catch((err) => console.error('Failed to load public mute:', err));
  
      
}, [isOpen, currentUserId,userAccountType]);

  // Click outside → close
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  // Load chat users list
    const [chatUsersLoaded, setChatUsersLoaded] = useState(false);
   useEffect(() => {
  if (!isOpen) return;
  let cancelled = false;

  const loadUsers = async () => {
    try {
      const users = await fetchChatUsers(currentUserId, userGmail, userAccountType);
      if (!cancelled) {
        setChatUsers(users);
        setChatUsersLoaded(true);
      }
    } catch (err) {
      console.error('Failed to load chat users:', err);
      if (!cancelled) {
        setTimeout(() => { if (!cancelled) loadUsers(); }, 3000);  
      }
    }
  };

  loadUsers();
  return () => { cancelled = true; };
}, [isOpen, currentUserId, userGmail, userAccountType]);
  // active user online if they click chat button
 useEffect(() => {
    let cancelled = false;

    const syncOnline = async (online: boolean) => {
      try {
        await toggleOnline(userGmail, userAccountType, online,currentUserId);
        if (cancelled) return;
        const res = await onlineUser(userGmail, userAccountType);
        if (!cancelled && res?.online_counted !== undefined) {
          setOnlineCount(res.online_counted);
        }
      } catch (err) {
        if (!cancelled) console.error("Failed to toggle online:", err);
      }
    };

    if (isOpen) {
      syncOnline(true);
    }

    return () => {
      cancelled = true;
      if (isOpen) {
        // ហៅដោយមិនរង់ចាំ → បិទ online នៅពេល unmount
        toggleOnline(userGmail, userAccountType, false,currentUserId).catch(() => {});
      }
    };
  }, [isOpen, userGmail, userAccountType,currentUserId]);

  const currentChatUser = chatUsers.find((u) => u.user_id === receiverId && u.account_type.toLowerCase() === receiverAccountType.toLowerCase());
  const muteStateRef = useRef<{ friends: Record<string, boolean>; publicMuted: boolean }>({
      friends: {},
      publicMuted: false,
    });

    useEffect(() => {
      muteStateRef.current = { friends: mutedFriends, publicMuted };
    }, [mutedFriends, publicMuted]);

 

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
  const last = socketMessages[socketMessages.length - 1];
  if (!last) return;
  const incomingPublic = last.receiver_id === null;
  if (!incomingPublic) return;

  // ✅ ពិនិត្យថា sender_name មិនមែន "Unknown" មុននឹងកំណត់
  if (last.sender_name && last.sender_name !== "Unknown") {
    setLastPublicSenderName(last.sender_name);
  }
  setLastPublicContent(last.content);
  setLastPublicSenderId(last.sender_id);
  setLastPublicSenderAccountType(last.sender_account_type);
  setLastPublicReadByAnyone(false);
}, [socketMessages]);

  useEffect(() => {
  if (!isOpen) return;

  const load = async () => {
    try {
      const res = await fetchLastPublic(currentUserId, userAccountType);
      
      // ✅ កំណត់តែពេលដែល last_sender_name មិនមែន "Unknown"
      if (res.last_message) {
        setLastPublicContent(res.last_message || "");
      }
      if (res.last_sender_name && res.last_sender_name !== "Unknown") {
        setLastPublicSenderName(res.last_sender_name);
      }
      if (res.last_sender_id) {
        setLastPublicSenderId(res.last_sender_id);
      }
      setLastPublicReadByAnyone(
        res.last_sender_id === currentUserId ? res.is_read === true : false
      );
    } catch (err) {
      console.error("Failed to load last public:", err);
    }
  };

  load();
  const intervalLastPublic = setInterval(load, 2000);
  return () => clearInterval(intervalLastPublic);
}, [isOpen, currentUserId, userAccountType]);
  // Auto-scroll
  useEffect(() => {

    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);
  const [lastChatMap, setLastChatMap] = useState<
  Record<string, { message: string; at: string; created_at_iso?: string; offset?: number;sender_id: string; is_read: boolean,sender_account_type: string }>
>({});
  const [PublicSendAt,setPublicSendAt] = useState<string>("")
  const [PublicSendOffset, setPublicSendOffset] = useState(0);
  const [publicChatLoading, setPublicChatLoading]   = useState(false);
  const [privateChatLoading, setPrivateChatLoading] = useState(false);

  // ✅ Load-more (top loader when scrolling up)
  const [loadingMorePublic, setLoadingMorePublic]   = useState(false);
  const [loadingMorePrivate, setLoadingMorePrivate] = useState(false);

  // Pagination offsets (how many messages are already loaded)
  const [publicOffset, setPublicOffset]   = useState(0);
  const [privateOffset, setPrivateOffset] = useState(0);
  const PAGE_SIZE = 10;

  // Track if no more history exists
  const [hasMorePublic, setHasMorePublic]   = useState(true);
  const [hasMorePrivate, setHasMorePrivate] = useState(true);

 const [usersLoadTimeout, setUsersLoadTimeout] = useState(false);
  useEffect(() => {
    if (chatUsersLoaded) { setUsersLoadTimeout(false); return; }
    const t = setTimeout(() => setUsersLoadTimeout(true), 5000);
    return () => clearTimeout(t);
  }, [chatUsersLoaded]);

  const isInitialLoading =
    (chatType === 'public'  && publicChatLoading) ||
    (chatType === 'private' && (privateChatLoading || (!chatUsersLoaded && !usersLoadTimeout)));


const isLoadingMore =
  (chatType === 'public'  && loadingMorePublic) ||
  (chatType === 'private' && loadingMorePrivate);

const hasMore =
  (chatType === 'public'  && hasMorePublic) ||
  (chatType === 'private' && hasMorePrivate);

const mapPublicMessage = (m: any): ChatMessage => ({
  id: `${m.id}`,
  sender_id: String(m.sender_id),
  sender_name: m.sender_name ?? "",
  receiver_id: null,
  receiver_account_type: null,
  receiver_name: null,
  content: m.content ?? "",
  created_at: m.created_at ?? "",
  created_at_iso: m.created_at_iso ?? "",
  offset: m.offset ?? 0,
  utc: m.utc ?? "",
  message_type: "public",
  isSystem: false,
  sender_profile: m.sender_profile ?? "",
  sender_account_type: m.sender_account_type ?? "",
  sender_gmail: m.sender_gmail ?? "",
  is_read: m.is_read === true,
  local_time: m.local_time ?? "",
});

// ✅ Private Mapper — រក្សា receiver_id និង receiver_account_type ពី DB!
const mapPrivateMessage = (m: any): ChatMessage => ({
  id: `${m.id}`,
  sender_id: String(m.sender_id),
  sender_name: m.sender_name ?? "",
  receiver_id: m.receiver_id ? String(m.receiver_id) : null,           // ✅ រក្សាទុក!
  receiver_account_type: m.receiver_account_type ?? null,               // ✅ រក្សាទុក!
  receiver_name: m.receiver_name ?? null,                               // ✅ រក្សាទុក!
  content: m.content ?? "",
  created_at: m.created_at ?? "",
  created_at_iso: m.created_at_iso ?? "",
  offset: m.offset ?? 0,
  utc: m.utc ?? "",
  message_type: "private",
  isSystem: false,
  sender_profile: m.sender_profile ?? "",
  sender_account_type: m.sender_account_type ?? "",
  sender_gmail: m.sender_gmail ?? "",
  is_read: m.is_read === true,
  local_time: m.local_time ?? "",
});



  const chatUsersRef = useRef<ChatUser[]>([]);
  useEffect(() => { chatUsersRef.current = chatUsers; }, [chatUsers]);

 useEffect(() => {
  if (!isOpen || justClearedRef.current) return;

  if (chatType === 'select') {
    setPublicChatLoading(false);
    setPrivateChatLoading(false);
    return;
  }

  if (chatType === 'private' && (!receiverId.trim() || !receiverAccountType.trim())) {
    return;
  }
  if (chatType === 'private' && !chatUsersLoaded) return;

  let cancelled = false;

  const loadChatData = async () => {

    if (chatType === 'public') setPublicChatLoading(true);
    else                        setPrivateChatLoading(true);

    try {
      if (chatType === 'public') {
        const data = await fetchPublicHistory(currentUserId, userAccountType, {
          limit: PAGE_SIZE,
          offset: 0,
        });
        if (cancelled) return;

        const mapped = data.map(mapPublicMessage);
        setMessages(mapped);
        setPublicOffset(mapped.length);
        setHasMorePublic(data.length === PAGE_SIZE);

        setLastPublicContent(mapped.length ? mapped[mapped.length - 1].content : "");
        setPublicSendAt(mapped.length ? mapped[mapped.length - 1].created_at_iso : "");
        setPublicSendOffset(mapped.length ? mapped[mapped.length - 1].offset ?? 0 : 0);
      } else {
        const targetId  = receiverId.trim();
        const targetAcc = receiverAccountType.trim();

        const otherUser = chatUsersRef.current.find(
          (u) => u.user_id === targetId && u.account_type === targetAcc
        );

        const [resMessage, historyData] = await Promise.all([
          fetchLastChatUser(currentUserId, targetId, userAccountType, otherUser?.account_type ?? ""),
          fetchPrivateHistory(
            currentUserId, targetId, userAccountType, targetAcc,
            userGmail, otherUser?.gmail ?? "",
            currentUserId, userAccountType,
            { limit: PAGE_SIZE, offset: 0 }
          ),
        ]);

        if (cancelled) return;

        setLastChatMap((prev) => ({
          ...prev,
          [mutedKey(targetId, targetAcc)]: {
            message: resMessage.last_message || "",
            at: resMessage.last_message_at || "",
            sender_id: resMessage.last_sender_id || "",
            is_read: resMessage.is_read === true,
            sender_account_type: resMessage.last_sender_account_type || "",
          },
        }));

        const mapped = historyData.map(mapPrivateMessage);
        setMessages(mapped);
        setPrivateOffset(mapped.length);
        setHasMorePrivate(historyData.length === PAGE_SIZE);
      }
    } catch (err) {
      if (!cancelled) {
        console.error('Failed to load chat history:', err);
        setMessages([]);
      }
    } finally {
     if (chatType === 'public') setPublicChatLoading(false);
     else                        setPrivateChatLoading(false);
    }
  };

  loadChatData();

  return () => {
    cancelled = true;

  };
}, [
  isOpen, chatType, receiverId, receiverAccountType,
  currentUserId, userAccountType, chatUsersLoaded,
]);

const [showScrollToBottom, setShowScrollToBottom] = useState(false);
const isLoadingMoreRef = useRef(false);
const lastMsgIdRef = useRef<string | null>(null);

const handleScroll = async () => {
  const el = scrollRef.current;
  if (!el) return;

  const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
  setShowScrollToBottom(distanceFromBottom > 200);

  // ✅ ២. Load More តែពេលនៅ Top
  if (el.scrollTop > 5) return;
  if (isInitialLoading || isLoadingMoreRef.current || !hasMore) return;
 isLoadingMoreRef.current = true; 

  const prevScrollTop = el.scrollTop;
  const prevHeight = el.scrollHeight;

  if (chatType === 'public') {
    setLoadingMorePublic(true);
    try {
      const data = await fetchPublicHistory(currentUserId, userAccountType, {
        limit: PAGE_SIZE,
        offset: publicOffset,
      });
      const mapped = data.map(mapPublicMessage);
      setMessages((prev) => {
        const seen = new Set(prev.map(msgKey));
        const older = mapped.filter((m: ChatMessage) => !seen.has(msgKey(m)));
        return [...older, ...prev];
      });
      setPublicOffset((p) => p + mapped.length);
      setHasMorePublic(data.length === PAGE_SIZE);
    } catch (err) {
      console.error('Load more public failed:', err);
    } finally {
      setLoadingMorePublic(false);
      // ✅ រក្សាទីតាំង Scroll (រង់ចាំ ២ frame ដើម្បីឱ្យ DOM បន្ថែមសាររួច)
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const el2 = scrollRef.current;
          if (el2) {
            const newHeight = el2.scrollHeight;
            const addedHeight = newHeight - prevHeight;
            el2.scrollTop = prevScrollTop + addedHeight;
          }
          isLoadingMoreRef.current = false;  
        });
      });
    }
  } else if (chatType === 'private') {
    setLoadingMorePrivate(true);
    try {
      const targetId  = receiverId.trim();
      const targetAcc = receiverAccountType.trim();
      const otherUser = chatUsersRef.current.find(
        (u) => u.user_id === targetId && u.account_type === targetAcc
      );

      const historyData = await fetchPrivateHistory(
        currentUserId, targetId, userAccountType, targetAcc,
        userGmail, otherUser?.gmail ?? "",
        currentUserId, userAccountType,
        { limit: PAGE_SIZE, offset: privateOffset }
      );
      const mapped = historyData.map(mapPrivateMessage);
      setMessages((prev) => {
        const seen = new Set(prev.map(msgKey));
        const older = mapped.filter((m: ChatMessage) => !seen.has(msgKey(m)));
        return [...older, ...prev];
      });
      setPrivateOffset((p) => p + mapped.length);
      setHasMorePrivate(historyData.length === PAGE_SIZE);
    } catch (err) {
      console.error('Load more private failed:', err);
    } finally {
      setLoadingMorePrivate(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const el2 = scrollRef.current;
          if (el2) {
            const newHeight = el2.scrollHeight;
            const addedHeight = newHeight - prevHeight;
            el2.scrollTop = prevScrollTop + addedHeight;
          }
          isLoadingMoreRef.current = false;
        });
      });
    }
  }
};

const scrollToBottom = () => {
  const el = scrollRef.current;
  if (!el) return;
  el.scrollTo({
    top: el.scrollHeight,
    behavior: 'smooth',
  });
  setShowScrollToBottom(false);
};

// auto load more message if reach to the top
useEffect(() => {

  const last = messages[messages.length - 1];
  if (!last) return;
  if (lastMsgIdRef.current === last.id) return;
  lastMsgIdRef.current = last.id;

  if (scrollRef.current) {
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }
}, [messages]);

// update the last chat of public
useEffect(() => {
  if (!isOpen || chatType !== 'public') return;
  fetchLastPublic(currentUserId, userAccountType)
    .then((res) => {
      if (res?.last_message) setLastPublicContent(res.last_message);
      if (res?.last_sender_name && res.last_sender_name !== "Unknown") {
        setLastPublicSenderName(res.last_sender_name);
      }
      if (res?.last_sender_id) setLastPublicSenderId(res.last_sender_id);
      setLastPublicReadByAnyone(
        res?.last_sender_id === currentUserId ? res.is_read === true : false
      );
    })
    .catch(() => {});
}, [isOpen, currentUserId, userAccountType, chatType]);


const sendMessage = async (e: React.SubmitEvent) => {
  e.preventDefault();
  const trimmed = newMessage.trim();
  if (!trimmed) return;
  if (!socketRef.current) return;
  if (chatType === 'select') return;

  playAnimeClick();

  // ✅ public
  if (chatType === 'public') {
    const ok = socketRef.current.sendPublic(trimmed);
    if (!ok) return;

    // ✅ optimistic add ទៅ messages
    const nowIso = new Date().toISOString();
    const currentUser = chatUsers.find((u) => (u.gmail.toLowerCase() === userGmail.toLowerCase()) && u.account_type.toLowerCase() === userAccountType.toLowerCase())
   const tempMsg: ChatMessage = {
        id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        sender_id: currentUserId.toString(),
        sender_name: currentUser?.user_name || userGmail,  // ← fallback
        receiver_name: currentChatUser?.user_name ?? "" ,
        receiver_id: null,
        receiver_account_type: null,
        content: trimmed,
        created_at: nowIso,
        created_at_iso: nowIso,
        offset: userOffset ?? 0,
        utc: "",
        message_type: "public",
        sender_profile: userProfile,
        sender_account_type: userAccountType,  // ← ត្រូវតែមាន
        sender_gmail: userGmail,
        is_read: false,
        isSystem: false,
        local_time: "",
      };
    setMessages((prev) => [...prev, tempMsg]);

    setNewMessage('');
    return;
  }

  // ✅ private
  if (!receiverId.trim()) return;
  const targetId = receiverId.trim();
  const targetAcc = receiverAccountType.trim();
  if (!targetAcc) return;

  const ok = socketRef.current.sendPrivate(targetId, trimmed, targetAcc,currentChatUser?.user_name ?? "");
  if (!ok) return;

  // ✅ optimistic add ទៅ messages
  const nowIso = new Date().toISOString();
  const tempMsg: ChatMessage = {
    id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    sender_id: currentUserId,
    sender_name: userProfile || currentUserId,
    receiver_id: targetId,
    receiver_account_type: targetAcc,
    content: trimmed,
    created_at: nowIso,
    created_at_iso: nowIso,
    offset: userOffset ?? 0,
    utc: "",
    receiver_name: currentChatUser?.user_name ?? "",
    message_type: "private",
    sender_profile: userProfile,
    sender_account_type: userAccountType,
    sender_gmail: userGmail,
    is_read: false,
    isSystem: false,
    local_time: "",
  };
  setMessages((prev) => [...prev, tempMsg]);

  // ✅ optimistic lastChatMap
  setLastChatMap((prev) => ({
    ...prev,
    [mutedKey(targetId, targetAcc)]: {
      message: trimmed,
      at: nowIso,
      created_at_iso: nowIso,
      offset: userOffset ?? 0,
      sender_id: currentUserId,
      is_read: false,
      sender_account_type: currentChatUser?.account_type ?? ""
    },
  }));

  setNewMessage('');
};

    // unread show up
const [publicUnread, setPublicUnread] = useState(0);
const [privateUnread, setPrivateUnread] = useState<Record<string, number>>({});

// ✅ Poll រៀងរាល់ 2 វិនាទី (បើ isOpen)
useEffect(() => {
  if (!isOpen) return;

  let cancelled = false;

  const loadUnread = async () => {
    try {
      const [pub, priv] = await Promise.all([
        fetchPublicUnread(currentUserId, userAccountType),
        fetchPrivateUnread(currentUserId, userAccountType),
      ]);
      if (cancelled) return;
      setPublicUnread(pub.count || 0);
      setPrivateUnread(priv.counts || {});
    } catch (err) {
      if (!cancelled) console.error("Failed to load unread:", err);
    }
  };

  loadUnread();
  const intervalId = setInterval(loadUnread, 2000);
  return () => {
    cancelled = true;
    clearInterval(intervalId);
  };
}, [isOpen, currentUserId, userAccountType]);

useEffect(() => {
  if (!isOpen || socketMessages.length === 0) return;

  // ហៅ API refresh
  const refresh = async () => {
    try {
      const [pub, priv] = await Promise.all([
        fetchPublicUnread(currentUserId, userAccountType),
        fetchPrivateUnread(currentUserId, userAccountType),
      ]);
      setPublicUnread(pub.count || 0);
      setPrivateUnread(priv.counts || {});
    } catch (err) {
      console.error(err);
    }
  };

  const timer = setTimeout(refresh, 2000);   // debounce 500ms
  return () => clearTimeout(timer);
}, [socketMessages, isOpen, currentUserId, userAccountType]);

    // play ping animation decorator
     const hasUnread = useMemo(() => {
  // Public unread → បង្ហាញ ping តែពេលអ្នកមិន mute public
  if (publicUnread > 0 && !publicMuted) return true;

  // Private unread → បង្ហាញ ping តែពេលអ្នកមិន mute អ្នកផ្ញើនោះ
  for (const [key, count] of Object.entries(privateUnread)) {
    if (count <= 0) continue;
    if (!mutedFriends[key]) return true;   // unmuted → បង្ហាញ ping
  }

  return false;
}, [publicUnread, privateUnread, publicMuted, mutedFriends]);

useEffect(() => {
  onUnreadChange?.(hasUnread);
}, [hasUnread, onUnreadChange]);

    //cleared unread chat when open chat user
useEffect(() => {
  if (!isOpen) return;
  if (chatType === 'private' && receiverId) {
    const key = mutedKey(receiverId, receiverAccountType);
    setPrivateUnread((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }
  if (chatType === 'public') {
    setPublicUnread(0);
  }
}, [isOpen, chatType, receiverId, receiverAccountType]);
  
//   //auto read mark update
 
// useEffect(() => {
//   if (!isOpen || chatType !== 'private' || !receiverId) return;
//   const id = setInterval(async () => {
//     try {
//       const otherUser = chatUsers.find(
//         (u) => u.user_id === receiverId && u.account_type.toLowerCase() === receiverAccountType.toLowerCase()
//       );
//       // ✅ ទាញតែ 1 សារចុងក្រោយ → មិនស៊ី Bandwidth
//       const history = await fetchPrivateHistory(
//         currentUserId, receiverId, userAccountType.toLowerCase(), otherUser?.account_type.toLowerCase() ?? "",
//         userGmail, otherUser?.gmail ?? "", currentUserId.toLowerCase(), userAccountType.toLowerCase() ?? "",
//         { limit: 1, offset: 0 }
//       );
//       if (history.length === 0) return;
//       const fresh = history[0];
//       // ✅ Update is_read សម្រាប់សារចុងក្រោយប៉ុណ្ណោះ
//       setMessages((prev) =>
//         prev.map((p) =>
//           p.id === `${fresh.id}` ? { ...p, is_read: fresh.is_read === true } : p
//         )
//       );
//     } catch (err) {
//       console.error(err);
//     }
//   }, 2000);

//   return () => clearInterval(id);
// }, [isOpen, chatType, receiverId, currentUserId, receiverAccountType, chatUsers]);

  // ✅ effect ថ្មី — refresh history ពេលមាន socket message ថ្មី
useEffect(() => {
  if (!isOpen || chatType !== 'private' || !receiverId) return;
  const last = socketMessages[socketMessages.length - 1];
  if (!last) return;

  const isRelated =
    (last.sender_id.toString() === receiverId &&
      (last.sender_account_type || "").toLowerCase() === (receiverAccountType || "").toLowerCase() &&
      last.receiver_id === currentUserId) ||
    (last.sender_id.toString() === currentUserId &&
      String(last.receiver_id) === receiverId &&
      (last.receiver_account_type || "").toLowerCase() === (receiverAccountType || "").toLowerCase());

  if (!isRelated) return;

  // ✅ Append តែបើមិនស្ទួន
  setMessages((prev) => {
    const seen = new Set(prev.map(msgKey));
    if (seen.has(msgKey(last))) return prev;
    // បើជា temp message → ជំនួស
    const tempIdx = prev.findIndex(
      (m) =>
        m.id.startsWith("temp-") &&
        m.sender_id === last.sender_id &&
        m.content === last.content
    );
    if (tempIdx >= 0) {
      const updated = [...prev];
      updated[tempIdx] = last;
      return updated;
    }
    return [...prev, last];
  });
}, [socketMessages, isOpen, chatType, receiverId, receiverAccountType, currentUserId]);

  useEffect(() => {
  if (!isOpen || chatUsers.length === 0) return;
  let cancelled = false;

  const loadAllLastChats = async () => {
    const entries = await Promise.all(
      chatUsers.map(async (u) => {
        try {
          const res = await fetchLastChatUser(currentUserId, u.user_id, userAccountType, u.account_type);
            return [
              mutedKey(u.user_id, u.account_type),
              {
                message: res.last_message || "",
                at: res.last_message_at || "",
                created_at_iso: res.last_message_at || "",   // ✅
                offset: res.offset ?? 0,                        // ✅ (បើ ChatUser មាន offset)
                sender_id: res.last_sender_id || "",
                is_read: res.is_read === true,
                sender_account_type: res.last_sender_account_type || ""
              },
            ] as const;
        } catch {
          return [
            mutedKey(u.user_id, u.account_type),
            { message: "", at: "", sender_id: "", is_read: false,sender_account_type: "" },
          ] as const;
        }
      })
    );

    if (cancelled) return;
    const map: Record<string, { message: string; at: string; sender_id: string; is_read: boolean ,sender_account_type: string}> = {};
    for (const [key, info] of entries) map[key] = info;
    setLastChatMap(map);
  };

  loadAllLastChats();
  return () => { cancelled = true; };
}, [isOpen, chatUsers, currentUserId, userAccountType]);
    const handleSelectUser = async (user: ChatUser) => {
    playAnimeClick();
    setChatType('private');
    setReceiverAccountType(user.account_type);
    setReceiverId(user.user_id);
    setSidebarOpen(false);

    try {
      // ✅ ប្រើ user.user_id និង user.account_type ដោយផ្ទាល់ (មិនមែន State)
      const otherUser = chatUsers.find(
        (u) => u.user_id === user.user_id && u.account_type === user.account_type
      );
      const res = await fetchLastChatUser(
        currentUserId, user.user_id, userAccountType, otherUser?.account_type ?? ""
      );
      setLastChatMap((prev) => ({
        ...prev,
        [mutedKey(user.user_id, user.account_type)]: {
          message: res.last_message || "",
          at: res.last_message_at || "",
          created_at_iso: res.last_message_at || "",
          offset: user.offset ?? 0,
          sender_id: res.last_sender_id || "",
          is_read: res.is_read === true,
          sender_account_type: res.last_sender_account_type || "",
        },
      }));
    } catch (err) {
      console.error("Failed to fetch last chat:", err);
    }
};
    const [isBlock, setIsBlock] = useState<boolean>(false);
    const [isBlockedBy, setIsBlockedBy] = useState<boolean>(false);
    useEffect(() => {
      if (!isOpen || !receiverId || !receiverAccountType) return;
      
      const checkBlock = async () => {
        try {
          const res = await fetchChatUsers(currentUserId, userGmail, userAccountType);
          const target = res.find(
            (u) => u.user_id === receiverId && u.account_type.toLowerCase() === receiverAccountType.toLowerCase()
          );
          if (target) {
            setIsBlock(target.is_block === true);
            setIsBlockedBy(target.is_blocked_by === true);
          }
        } catch (err) {
          console.error("Failed to check block:", err);
        }
      };
      checkBlock();
    }, [isOpen, receiverId, receiverAccountType, currentUserId, userGmail, userAccountType]);

 const handleBlockUser = async () => {
    playAnimeClick();
    try {
      const res_block_user = await BlockUserChat(
              currentUserId,
              userGmail,
              currentChatUser?.user_id ?? "",
              currentChatUser?.gmail ?? "",
              currentChatUser?.account_type ?? "",
              !isBlock,  
              userAccountType 
            );
      setIsBlock(res_block_user.is_block)
    } catch (err) {
      console.error('Failed to block user:', err);
    }
 }


 const handleAddUser = async (user: ChatUser|ChatUserInfo) => {
    playAnimeClick();

    try {
      await addChatUser(currentUserId, user.user_id,userAccountType,user.account_type);
      const refreshed = await fetchChatUsers(currentUserId,userGmail,userAccountType);
      setChatUsers(refreshed);
      setSearchResults([]);
      setUserSearchQuery('');
      setShowAddModal(false);
    } catch (err) {
      console.error('Failed to add user:', err);
    }
};

 const [onlineCount, setOnlineCount] = useState(0);

const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());   // ✅
const [onlineUsersList, setOnlineUsersList] = useState<any[]>([]);
useEffect(() => {
  if (!isOpen) return;
  let isMounted = true;

  const handleOnlineUser = async () => {
    try {
      const res = await onlineUser(userGmail, userAccountType);
    
      if (!isMounted) return;

      setOnlineCount(res.online_counted || 0);
      setOnlineUsersList(res.online_users || []); 
      // ✅ បង្កើត Set keyed by "user_id|account_type"
      const set = new Set<string>();
      for (const u of res.online_users || []) {
        if (u.is_online) {
          set.add(`${u.user_id}|${(u.account_type || "").toLowerCase()}`);
        }
      }
      setOnlineUsers(set);
    } catch (error) {
      console.error("Failed to fetch online users:", error);
    }
  };
  handleOnlineUser();
  const handleLastChat = async () =>{
    try{
      const otherUser = chatUsers.find(
      (u) => u.user_id === receiverId && u.account_type === receiverAccountType
    );
      const res = await fetchLastChatUser(currentUserId, otherUser?.user_id ?? "", userAccountType, otherUser?.account_type ?? "")
      setLastChatMap((prev) => ({
        ...prev,
        [mutedKey(otherUser?.user_id ?? "",otherUser?.account_type ?? "")]: {
          message: res.last_message || "",
          at: res.last_message_at || "",
          created_at_iso: res.last_message_at || "",
          offset: otherUser?.offset ?? 0,                        
          sender_id: res.last_sender_id || "",
              sender_account_type: res.last_sender_account_type || "",
          is_read: res.is_read === true,
        },
      }));
    }catch(err){
    console.error("Cannot auto fetch last chat user!",err)
  }
  }
  handleLastChat()
  const intervalId = setInterval(handleOnlineUser, 2000);
  const intervalLastChat = setInterval(handleLastChat,2000)

  return () => {
    isMounted = false;
    clearInterval(intervalId);
     clearInterval(intervalLastChat)
  };
}, [isOpen, userGmail, userAccountType]);

 // set datetime format in chat
 // utils/formatChatTime.ts
const [, setTick] = useState(0);
useEffect(() => {
  const id = setInterval(() => setTick(t => t + 1), 60_000);
  return () => clearInterval(id);
}, []);
// ✅ ទាញ last_seen របស់អ្នកដែលយើងកំពុងជជែក (currentChatUser)
const [lastSeen, setLastSeen] = useState<string>("");

useEffect(() => {
  if (!currentChatUser) {
    setLastSeen("");
    return;
  }

  const target = onlineUsersList.find(
    (u) =>
       u.gmail ===  currentChatUser.gmail &&
      (u.account_type || "").toLowerCase() === (currentChatUser.account_type || "").toLowerCase()
  );

  setLastSeen(target?.last_seen ?? "");
}, [currentChatUser, onlineUsersList]);


  const visibleMessages = useMemo(() => {
  if (chatType === 'public') {
    return messages.filter((m) => m.message_type === "public" || m.receiver_id === null);
  }

  if (chatType === 'private') {
    if (!receiverId || !receiverAccountType) return [];   // ✅ Guard តែ Private
    const myIdStr = String(currentUserId);
    const otherIdStr = String(receiverId);
    const myAcc = (userAccountType || "").toLowerCase();
    const otherAcc = (receiverAccountType || "").toLowerCase();

    return messages.filter((m) => {
      if (m.isSystem) return true;
      const sender = String(m.sender_id);
      const recv = m.receiver_id === null ? "" : String(m.receiver_id);
      const sAcc = (m.sender_account_type || "").toLowerCase();
      const rAcc = (m.receiver_account_type || "").toLowerCase();

      return (
        (sender === myIdStr && sAcc === myAcc && recv === otherIdStr && rAcc === otherAcc) ||
        (sender === otherIdStr && sAcc === otherAcc && recv === myIdStr && rAcc === myAcc)
      );
    });
  }

  return [];
}, [messages, chatType, receiverId, receiverAccountType, currentUserId, userAccountType]);


const handleToggleMute = async () => {
  try {
    playAnimeClick();
    if (!receiverId) return;

    // ✅ រក otherUser ដោយ composite key
    const otherUser = chatUsers.find(
      (u) => u.user_id === receiverId && u.account_type === receiverAccountType
    );
    const targetAcc = otherUser?.account_type ?? receiverAccountType;
    if (!targetAcc) return;

    const key = mutedKey(receiverId, targetAcc);
    const currentMute = mutedFriends[key] ?? false;

    await MuteChat({
      user_id: currentUserId,
      target_id: receiverId,
      mute: currentMute,          // ✅ ប្រើ currentMute ដោយផ្ទាល់
      account_type_a: userAccountType,
      account_type_b: targetAcc,
    });

    const next = !currentMute;
    setMutedFriends((prev) => ({ ...prev, [key]: next }));   // ✅ key = composite
    setShowOptions(false);
  } catch (err) {
    console.error(`Cannot set muting due: ${err}`);
  }
};

const [isClear,setIsClear] = useState<boolean>(false)
const [showClear,setShowClear] = useState<boolean>(false)
const justClearedRef = useRef(false);
const handleClearHistory = async () => {
  playButtonSound();
  
  if (!receiverId) return;
  setShowOptions(false);
  setIsClear(false);
  setShowClear(false)
  try {
     justClearedRef.current = true;  
    await clearPrivateHistory(currentUserId, receiverId,userAccountType,currentChatUser?.account_type ?? "")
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
         await setPublicMute(currentUserId, next,userAccountType);
          
        } catch (err) {
          console.error(err);
        }
      };
      const [isDelete,setIsDelete] = useState<boolean>(false);
      const [showDelete,setShowDelete] = useState<boolean>(false);
      const handleDeletePrivate = async () => {
          playButtonSound();
          if (!receiverId) return;
          setShowOptions(false);

          try {
            const otherUser = chatUsers.find(
              (u) => u.user_id === receiverId && u.account_type === receiverAccountType
            );
            const targetAcc = otherUser?.account_type ?? receiverAccountType;

            // ✅ ពិនិត្យ account_type មិនទទេ
            if (!userAccountType || !targetAcc  || !currentUserId || !receiverId) {
              console.error("Missing account_type", { userAccountType, targetAcc,currentUserId,receiverId});
              return;
            }
            await deletePrivateChat(
              currentUserId,
              receiverId,
              userAccountType.toLowerCase(),     
              targetAcc.toLowerCase()         
            );
            setChatUsers((prev) =>
              prev.filter(
                (u) => !(u.user_id === receiverId && u.account_type === receiverAccountType)
              )
            );

            setReceiverId('');
            setReceiverAccountType('');
            setMessages([]);
            setShowDelete(false);
            setChatType("select");
            setIsDelete(false);
          } catch (err) {
            console.error(err);
          }
        };
     const [userOffset, setUserOffset] = useState(0);
     const senderUser =  visibleMessages.find((msg) => msg.sender_id === currentChatUser?.user_id && msg.sender_account_type.toLowerCase() === currentChatUser.account_type.toLowerCase())
    useEffect(() => {
      if (!isOpen || !currentUserId || !userGmail) return;
     
      fetchChatUserInfo(currentUserId, senderUser?.sender_id ?? "",userAccountType, userGmail, userAccountType)
        .then((info) => setUserOffset(info.offset ?? 0))
        .catch(() => {});
    }, [isOpen, currentUserId, userAccountType, userGmail]);
     const handleShowUserInfo = async (
          user_id: string,
          senderId: string,
          gmail: string,
          account_type: string,
        ) => {
          playAnimeClick();
          setUserInfo(true);

          try {
            const info = await fetchChatUserInfo(
              user_id,
              senderId ?? "",
              userAccountType,
              gmail,
              account_type,
            );
            setSelectedUserInfo(info);
          } catch (err) {
            console.error("Failed to load user info:", err);
            setSelectedUserInfo(null);
          }
        };

  useEffect(() => {
      localStorage.setItem('last_chat_type', chatType);
      localStorage.setItem('last_receiver_id', receiverId);
      localStorage.setItem("last_receiver_account_type",receiverAccountType)
    }, [chatType, receiverId,receiverAccountType]);

  const isCurrentChatUserOnline = currentChatUser
  ? onlineUsers.has(`${currentChatUser.user_id}|${(currentChatUser.account_type || "").toLowerCase()}`)
  : false;

  if(!isOpen) return null
  return (
    
  <ChatComponent
    // ── UI / layout ──
    showOptions={showOptions}
    isDarkMode={isDarkMode}
    sidebarOpen={sidebarOpen}
    boxRef={boxRef}
    scrollRef={scrollRef}
    error={error}
    friendSearchQuery={friendSearchQuery}
    connected={connected}
    isSearchingFriends={isSearchingFriends}
  
    // ── Chat / messages ──
    chatType={chatType}
    visibleMessages={visibleMessages}
    newMessage={newMessage}
    chatError={chatError}
    senderUser={senderUser}

    // ── User / receiver ──
    receiverId={receiverId}
    receiverAccountType={receiverAccountType}
    currentUserId={currentUserId}
    userGmail={userGmail}
    userAccountType={userAccountType}
    userProfile={userProfile}
    userOffset={userOffset}
    currentChatUser={currentChatUser}
    isCurrentChatUserOnline={isCurrentChatUserOnline}
    lastSeen={lastSeen}
    isBlock={isBlock}
    isBlockedBy={isBlockedBy}
    

    // ── Sidebar / lists ──
    chatUsers={chatUsers}
    friendResults={friendResults}
    onlineUsers={onlineUsers}
    onlineCount={onlineCount}
    lastChatMap={lastChatMap}
    mutedFriends={mutedFriends}
    publicMuted={publicMuted}
    privateUnread={privateUnread}
    publicUnread={publicUnread}

    // ── Public-chat preview ──
    lastPublicContent={lastPublicContent}
    lastPublicSenderName={lastPublicSenderName}
    lastPublicIsMine={lastPublicIsMine}
    lastPublicReadByAnyone={lastPublicReadByAnyone}
    PublicSendAt={PublicSendAt}
    PublicSendOffset={PublicSendOffset}

    // ── Loading ──
    isInitialLoading={isInitialLoading}
    isLoadingMore={isLoadingMore}
    showScrollToBottom={showScrollToBottom}

    // ── Modals ──
    showAddModal={showAddModal}
    showDelete={showDelete}
    showClear={showClear}
    isDelete={isDelete}
    isClear={isClear}
    showUserInfo={showUserInfo}
    selectedUserInfo={selectedUserInfo}

    // ── Add-user search ──
    userSearchQuery={userSearchQuery}
    searchResults={searchResults}
    isSearchingUser={isSearchingUser}

    // ── Setters ──
    setShowOptions={setShowOptions}
    setShowAddModal={setShowAddModal}
    setFriendSearchQuery={setFriendSearchQuery}
    setChatType={setChatType}
    setReceiverId={setReceiverId}
    setSidebarOpen={setSidebarOpen}
    setReceiverAccountType={setReceiverAccountType}
    setNewMessage={setNewMessage}
    setShowDelete={setShowDelete}
    setShowClear={setShowClear}
    setIsDelete={setIsDelete}
    setIsClear={setIsClear}
    setUserInfo={setUserInfo}
    setSelectedUserInfo={setSelectedUserInfo}
    setUserSearchQuery={setUserSearchQuery}
    setSearchResults={setSearchResults}

    // ── Handlers ──
    onClose={onClose}
    sendMessage={sendMessage}
    handleScroll={handleScroll}
    scrollToBottom={scrollToBottom}
    handleSelectUser={handleSelectUser}
    handleAddUser={handleAddUser}
    handleToggleMute={handleToggleMute}
    handleTogglePublicMute={handleTogglePublicMute}
    handleBlockUser={handleBlockUser}
    handleClearHistory={handleClearHistory}
    handleDeletePrivate={handleDeletePrivate}
    handleShowUserInfo={handleShowUserInfo}

    // ── Helpers ──
    mutedKey={mutedKey}
    toMs={toMs}
    formatSenderTime={formatSenderTime}
    formatLastSeen={formatLastSeen}
  />
);
}
