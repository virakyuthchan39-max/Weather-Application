import React, { useEffect,useContext, useState, useRef,useMemo} from 'react';
import { playButtonSound, playAnimeClick } from '../../Effect_Service/Effect/sound_effect';
import {  type ChatMessage } from '../../Effect_Service/Api/service/chat_fetch';
import  ChatPersonal  from './chat_personal';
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
} from '../../Effect_Service/Api/service/chat_user_fetch';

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

  const normalizeReceiverId = (v: any) => {
    if (v === null || v === undefined || v === "") return "null";
    return String(v);
  };

  const msgKey = (m: ChatMessage) =>
    `k:${String(m.sender_id)}|${(m.sender_account_type ?? "").toLowerCase()}|${normalizeReceiverId(m.receiver_id)}|${(m.receiver_account_type ?? "").toLowerCase()}|${m.content}`;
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

function formatSenderTime(
  createdAtIso: string,
  offsetSeconds: number,
  viewerOffsetSeconds?: number  
): string {
  if (!createdAtIso) return "";

  // 1. Parse UTC
  const utcMs = new Date(createdAtIso).getTime();
  if (Number.isNaN(utcMs)) return createdAtIso;   // fallback

  // 2. បម្លែងទៅ sender's local
  const offsetMs = (offsetSeconds || 0) * 1000;
  const senderLocalMs = utcMs + offsetMs;
  const senderLocal = new Date(senderLocalMs);

  // 3. សម្រាប់ប្រៀបធៀប "today/yesterday" — ប្រើ viewer's local ឬ sender's local?
  //    ជម្រើសសុខស្រួល: ប្រើ viewer's "now" + sender's date ដើម្បីធៀប
  const now = new Date();
  const viewerOffsetMs = (viewerOffsetSeconds ?? -now.getTimezoneOffset() * 60) * 1000;
  const nowSenderLocal = new Date(now.getTime() + viewerOffsetMs);

  // 4. ធៀបថ្ងៃ (year/month/day) — ប្រើ sender's local dates
  const ymd = (d: Date) => `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
  const todayYmd = ymd(nowSenderLocal);
  const yesterdayYmd = ymd(new Date(nowSenderLocal.getTime() - 86_400_000));
  const msgYmd = ymd(senderLocal);

  // 5. Format time (HH:MM AM/PM) — ប្រើ UTC getters ព្រោះយើងបាន shift រួច
  const timeStr = senderLocal.toLocaleTimeString("en-US", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  // 6. Format date (d Mon yyyy)
  const dateStr = senderLocal.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  // 7. សម្រេច
  if (msgYmd === todayYmd) return timeStr;            // "2:00 PM"
  if (msgYmd === yesterdayYmd) return "Yesterday";    // "Yesterday"
  return dateStr;                                      // "1 Dec 2026"
}

function formatLastSeen(lastSeenIso: string): string {
  if (!lastSeenIso) return "";

  // ✅ បង្ខំឱ្យមាន Timezone ច្បាស់លាស់ (បើគ្មាន → បន្ថែម Z)
  let iso = lastSeenIso.trim();
  if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(iso)) {
    iso = iso + "Z";   // ✅ សន្មតថា UTC បើគ្មាន Timezone
  }

  const lastSeen = new Date(iso);
  if (Number.isNaN(lastSeen.getTime())) return "";

  const now = new Date();
  const diffMs = now.getTime() - lastSeen.getTime();
  if (diffMs < 0) return "Just now";   // clock skew

  const diffMin  = Math.floor(diffMs / 60_000);
  const diffHour = Math.floor(diffMs / 3_600_000);

  if (diffMin < 1)  return "Just now";
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? "" : "s"} ago`;
  if (diffHour < 24) return `${diffHour} hour${diffHour === 1 ? "" : "s"} ago`;

  // ធៀបថ្ងៃ (Local)
  const ymd = (d: Date) =>
    `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

  const nowDate = new Date();
  const yesterday = new Date(nowDate);
  yesterday.setDate(nowDate.getDate() - 1);

  const lastSeenLocal = new Date(lastSeen);   // auto Local
  if (ymd(lastSeenLocal) === ymd(yesterday)) return "Yesterday";

  return "Long time ago";
}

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
    <div onClick={() => {
    if (showOptions) {
       setShowOptions(false);
    }
  }}
  
 className={` ${!isDarkMode ? "bg-black/50":"bg-white/50"} fixed inset-0 z-50 flex items-center justify-center  backdrop-blur-sm`}>
      <div
        ref={boxRef}
     
        className={`animate-modal-pop relative w-full  h-full flex rounded-2xl shadow-2xl border border-white/10 overflow-hidden
          ${!isDarkMode ? 'bg-black/80 text-white' : 'bg-white/90 text-black'}`}
      >
        <div
          className={`
            ${!isDarkMode ? "bg-black border-white/10 ":"bg-white border-black/10 "}
            ${sidebarOpen ? 'w-80 max-[900px]:w-70  max-[700px]:w-screen h-full max-[700px]:absolute max-[700px]:z-20 ' : 'w-0'
          } transition-all duration-300 overflow-hidden border-r flex flex-col`}
        >
          {/* Header */}
          <div className={` p-4 border-b ${isDarkMode ? "border-white/10":"border-black/10"} max-[700px]:mt-15`}>
            <div className="flex items-center justify-between relative -top-2 mb-3">
              <h3 className="text-lg font-bold">{error.toLowerCase().includes("failed") || !connected ? "Connecting...":"Chats"}</h3>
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
              placeholder="Search friend by name or ID..."
              value={friendSearchQuery}
              onChange={(e) => setFriendSearchQuery(e.target.value)}
              className={`w-full px-3 py-2 text-sm relative top-2 rounded-lg ${!isDarkMode ? "bg-gray-800 text-white border-gray-600/20":"text-black bg-gray-100 border-black/20"} border  focus:outline-none focus:border-cyan-400 `}
            />
             <img 
                src="/Icon/weather icon/feature/darkmode/search_white.svg" 
                className={`w-6 h-6  relative left-[85%] -top-6  scale-120   ${isDarkMode ? "invert":""} max-[700px]:left-[90%] `} 
                alt="Search icon" 
              />
          </div>

          {/* User List */}
          <div className={`flex-1 overflow-y-auto no-scrollbar ${!isDarkMode ? "text-white":"text-black"}`}>
              {/* Public room */}
              {!isSearchingFriends && !friendSearchQuery.trim()  &&
                  <button
                   type="button"
                    onClick={() => {
                      playAnimeClick();
                      setChatType('public');
                      setReceiverId('');
                      setSidebarOpen(false);
                     setReceiverAccountType(''); 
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
                      <p className="text-xs opacity-60 relative left-[75%] -top-7.5">{formatSenderTime(PublicSendAt,PublicSendOffset)}</p>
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

                      <p className="flex text-xs relative left-[85%]   bottom-1 opacity-80 mt-1 max-[700px]:left-[80%]">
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
                                className="w-4 h-4 relative -left-3"
                              />
                            )}
                          </>
                        ) : (publicUnread > 0 ?
                          <span className=" left-[-2.5%] absolute -bottom-1">
                              <span className={`text-xs rounded-full w-5 h-5 ${publicMuted ? "bg-gray-400" : "bg-emerald-400"}
                                 text-center absolute bottom-1.5 left-[65%] max-[700px]:left-[80%]`}>
                                    <span className={`${publicMuted ? "text-slate-50":"text-slate-100"} relative top-0.5`}>   {publicUnread >= 99 ? "+99" : publicUnread}</span>
                                </span>
                          </span>
                            :""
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
                       <p className={`${!isDarkMode ? "text-white":"text-black"} text-center text-2xl opacity-50 italic relative top-10`}>No Friends Found!</p>
                  </div>
                )
              )}   
            {/* Search results or user list */}
            {(friendSearchQuery ? friendResults : chatUsers).map((user) => {
              const userKey = mutedKey(user.user_id, user.account_type);
              const isUserOnline = onlineUsers.has(`${user.user_id}|${(user.account_type || "").toLowerCase()}`);
              return(
                <div
                key={`${user.account_type}_${user.user_id}`}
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
                  {isUserOnline && (
                    <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-black transition-transform duration-500 ${isUserOnline
                       ? "scale-100":"scale-0"}`} />
                  )}
                </div>
                 
                {/* Info */}
                <div className="flex-1 min-w-0 text-left">
                    <p className="font-bold flex text-sm truncate">{user.user_name.length > 15 ? user.user_name.slice(0, 15) + "..." : user.user_name}
                        {!mutedFriends[userKey] && (
                        <img src="/Icon/weather icon/feature/darkmode/unmuted_white.svg" className={`w-5 h-5 opacity-60  scale-120 ml-3 ${isDarkMode ? "invert":""} `} alt="Unmute icon" />
                      )}
                    </p>
                    <p className="flex text-xs opacity-80  relative top-2.5 ">
                      {lastChatMap[userKey]?.message.length > 0 ? lastChatMap[userKey]?.message.slice(0,5) + "..." : lastChatMap[userKey]?.message || "No messages yet"}
                        {lastChatMap[userKey]?.sender_id === currentUserId && lastChatMap[userKey].sender_account_type ===  userAccountType ? (
                            <span>
                                <img
                                src="/Icon/weather icon/feature/isMine.svg"
                                alt="My Message send"
                                className="w-4 h-4 absolute left-[85%] scale-110 max-[700px]:left-[80%]"
                              />
                              { lastChatMap[userKey]?.is_read === true && <img
                                src="/Icon/weather icon/feature/isMine.svg"
                                alt="My Message read"
                                className="w-4 h-4 absolute left-[84%] scale-110 max-[700px]:left-[80.5%]"
                              />}
                            </span>
                            
                          ) : (privateUnread[userKey] > 0  ?
                          <span className=" absolute left-[82.5%] -bottom-1">
                              <span className={`text-xs rounded-full w-5 h-5 ${!mutedFriends[userKey] ? "bg-gray-400" : "bg-emerald-400"}
                                 text-center absolute  bottom-1.5 `}>
                                    <span className={`${mutedFriends[userKey] ? "text-slate-50":"text-slate-100"} absolute right-1.5 top-0.5`}>  
                                      {privateUnread[userKey] >= 99
                                      ? "+99"
                                      : privateUnread[userKey]}
                                      </span>
                                </span>
                          </span>
                            :""
                          )}
                      </p>
                      <p className="text-xs opacity-60 relative left-[75%] -top-9.5">
                        {lastChatMap[userKey]?.created_at_iso
                          ? formatSenderTime(
                              lastChatMap[userKey]!.created_at_iso,
                              lastChatMap[userKey]!.offset ?? 0 
                            )
                          : ""}
                      </p>
                    
                  </div>
                </div>
                )
              })}
          </div>
        </div>
    <div className="flex-1 flex flex-col">
    <div className={` ${!isDarkMode ? "border-white/20":"border-black/20"} flex justify-between items-center p-4 border-b`}>
    <div className={`flex relative items-center gap-3 ${chatType === "private" && lastSeen !== "" ? "mb-5":""}`}>
      <div className={`border-b ${!isDarkMode ? "border-white/20":"border-black/20"} opacity-70 w-screen  absolute rounded mb-2 right-0 left-0`} />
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
          {isCurrentChatUserOnline && (
            <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-black transition-transform duration-500 ${!isCurrentChatUserOnline ? "scale-0":"scale-100"}` }/>
          )}
         
         <span
                className={`absolute top-8 left-12 rounded ${
                  isCurrentChatUserOnline
                    ? "text-emerald-400 bg-emerald-500/50"
                    : !isDarkMode
                    ? "text-gray-400 bg-gray-500/50"
                    : "text-gray-300 bg-gray-500/80"
                } px-3 py-0 text-sm transition-transform duration-500 scale-90
                 max-[500px]:top-10`}
              >
                {isCurrentChatUserOnline ? "◉ Online" : "◯ Offline"}
              </span>

              {!isCurrentChatUserOnline && (
                <span
                  className={`opacity-50 ${
                    !isDarkMode ? "text-white" : "text-black"
                  } absolute top-13 left-13 text-sm font-extrabold max-[500px]:top-16`}
                >
                  {lastSeen !== "" && `Last Seen: ${formatLastSeen(lastSeen)}`}
                </span>
              )}
        </div>
        
      )}
      
      <span>
        {chatType === 'public' && connected === true ? 'Public Chat': ""}
        {chatType ==="private" && connected ===true ? (currentChatUser?.user_name  && currentChatUser?.user_name.length  >= 20 ? currentChatUser?.user_name.slice(0, 20) + '...' : currentChatUser?.user_name):""}
        {chatType === 'select' && connected === true ? "Select a user":""}
        {connected === false && "Connecting..."}
      </span>

      {currentChatUser && chatType === 'private' && (
        <span className="ml-3 text-sm px-2 py-1 rounded bg-cyan-500/20 text-cyan-400">
          {chatType.toUpperCase()}
        </span>
      )}
      {chatType === 'public' && (
        <span className="ml-3 text-sm px-2 py-1  rounded bg-cyan-500/20 text-cyan-400">
          {chatType.toUpperCase()}
        </span>
      )}

      {chatType === 'public' && (
        <span className="text-sm text-emerald-400 block text-left mx-2 px-3 py-1 bg-emerald-400/40 rounded-md">
          Online: {onlineCount}
        </span>
      )}
      {chatType === "private" && !mutedFriends[mutedKey(currentChatUser?.user_id ?? "", currentChatUser?.account_type ?? "")] && (
          <img src="/Icon/weather icon/feature/darkmode/unmuted_white.svg" className ={` left-4 ${isDarkMode ? "invert":""} opacity-60 scale-120 h-6 w-6 relative `} />
        )}
        {publicMuted && chatType === "public" && (
          <img src="/Icon/weather icon/feature/darkmode/unmuted_white.svg" className ={` opacity-60 left-4 ${isDarkMode ? "invert":""} scale-150 h-6 w-6 relative `} />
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
            <button type="button" onClick={handleToggleMute} className="text-left  px-3 py-2 rounded-lg cursor-pointer font-bold text-sm truncate hover:bg-cyan-500/20">
              {!mutedFriends[mutedKey(receiverId, receiverAccountType)] ? 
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
            <button type="button" onClick={() => { playAnimeClick(); handleShowUserInfo(
                                                      currentUserId,
                                                      senderUser?.sender_id ?? "",
                                                      currentChatUser?.gmail || "",
                                                      currentChatUser?.account_type || "",
                                                    );}} 
              className="text-left flex cursor-pointer px-3 py-2 rounded-lg font-bold text-sm truncate hover:bg-cyan-500/20">
              Info <img src="/Icon/weather icon/feature/darkmode/detail_white.svg" className={`h-4 w-4 cursor-pointer ml-0.5 scale-180 pt-1 relative left-2 bottom-0.5 ${isDarkMode ? "invert":""}`}/>
              
            </button>
            <button type="button" onClick={() => { playAnimeClick(),handleBlockUser(),setShowOptions(false)}} className="flex cursor-pointer text-left px-3 py-2 rounded-lg font-bold text-sm text-red-500 truncate hover:bg-red-500/20">
                   {!isBlock ?
                   <span className = "flex">Block User
                       <img src="/Icon/weather icon/feature/block.svg" className={`h-4 w-4 scale-240 pt-1 relative left-2.5 bottom-0.5 `}/>
                   </span>
                   :
                    <span className = "flex">Unblock User
                       <img src="/Icon/weather icon/feature/unblock.svg" className={`h-4 w-4 scale-240 pt-1 relative left-2.5 bottom-0.5 `}/>
                   </span>
                       }
          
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
    onClick={() => { playButtonSound(); onClose()}}
    className="cursor-pointer right-5 absolute top-3 hover:scale-90 transition-transform max-[700px]:z-50 max-[700px]:right-4"
  >
    <img src="/Icon/weather icon/feature/exit.svg" className={`w-10 h-10 ${!isDarkMode ? "invert":""}`} alt="close icon" />
  </button>
</div>
          {/* Messages */}
          <div ref={scrollRef} onScroll={handleScroll} className={`flex-1 ${visibleMessages.length === 0 && visibleMessages ? "":"overflow-y-auto"} p-4 space-y-3 no-scrollbar`}>
            {showScrollToBottom && (
                <button
                  type="button"
                  onClick={() => { playAnimeClick(); scrollToBottom(); }}
                  className={`absolute bottom-20 right-6 z-50 w-10 h-10 rounded-full shadow-2xl 
                    flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95
                    ${!isDarkMode ? 'bg-cyan-500 text-white' : 'bg-cyan-400 text-black'}`}
                  title="Scroll to bottom"
                >
        
                  <svg xmlns="http://www.w3.org/2000/svg" width="1.5em" height="1.5em" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M12 16.5l-6-6h12l-6 6z"/>
                  </svg>
                
                </button>
              )}
         
         
            {isLoadingMore && (
                <div className="flex items-center justify-center py-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="1.8em" height="1.8em" viewBox="0 0 24 24">
                    <path fill={isDarkMode ? "#000" : "#fff"} d="M12,4a8,8,0,0,1,7.89,6.7A1.53,1.53,0,0,0,21.38,12h0a1.5,1.5,0,0,0,1.48-1.75,11,11,0,0,0-21.72,0A1.5,1.5,0,0,0,2.62,12h0a1.53,1.53,0,0,0,1.49-1.3A8,8,0,0,1,12,4Z">
                      <animateTransform attributeName="transform" dur="0.8s" repeatCount="indefinite" type="rotate" values="0 12 12;360 12 12"/>
                    </path>
                  </svg>
                </div>
              )}

              {/* Initial loading (public OR private, never in select) */}
              {isInitialLoading ? (
                <div className={`block opacity-50 scale-200 z-100 relative top-[30%] left-full py-8 ${isDarkMode ? "invert" : ""} `}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="2.5em" height="2.5em" viewBox="0 0 24 24">
                    <path fill="#fffbfb" d="M12,4a8,8,0,0,1,7.89,6.7A1.53,1.53,0,0,0,21.38,12h0a1.5,1.5,0,0,0,1.48-1.75,11,11,0,0,0-21.72,0A1.5,1.5,0,0,0,2.62,12h0a1.53,1.53,0,0,0,1.49-1.3A8,8,0,0,1,12,4Z">
                      <animateTransform attributeName="transform" dur="0.8s" repeatCount="indefinite" type="rotate" values="0 12 12;360 12 12"/>
                    </path>
                  </svg>
                  <p className={` text-center text-2xl flex italic relative right-6 top-5 text-white `}>Loading
                    <span className="animate-[bounce_1s_linear_0ms_infinite] flex ml-2">.</span>
                    <span className="animate-[bounce_1s_linear_500ms_infinite] flex">.</span>
                    <span className="animate-[bounce_1s_linear_1000ms_infinite]">.</span>
                  </p>
                </div>
              ) : (
                
                chatType !== 'select' && visibleMessages.length === 0 && visibleMessages && !isInitialLoading ? (
                  <div className="flex flex-col items-center justify-center h-full">
                    <picture>
                      <source srcSet="/Background/feature/weather/avif/not_found_notif.avif" type="image/avif" />
                      <source srcSet="/Background/feature/weather/webp/not_found_notif.webp" type="image/webp" />
                      <img
                        src="/Background/feature/weather/webp/not_found_notif.webp"
                        alt="no messages"
                        className="w-50 opacity-30 drop-shadow-lg/20 h-50 scale-125 object-contain"
                      />
                    </picture>
                    <p className="text-center text-2xl opacity-50 italic relative top-10">
                      No messages yet.
                    </p>
                  </div>
                )
                :
                (
                chatType === "select" &&
                <div className="flex flex-col items-center justify-center h-full">
                    <picture>
                      <source srcSet="/Background/feature/weather/avif/select_user.avif" type="image/avif" />
                      <source srcSet="/Background/feature/weather/webp/select_user.webp" type="image/webp" />
                      <img
                        src="/Background/feature/weather/webp/not_found_notif.webp"
                        alt="no messages"
                        className="w-50 opacity-30 drop-shadow-lg/20 h-50 scale-150 object-contain"
                      />
                    </picture>
                    <p className="text-center text-2xl opacity-50 italic relative top-5">
                     Select The User to Chat
                    </p>
                  </div>
                )
              )}
            {visibleMessages.map((msg,index) => {
               const uniqueKey = msg.isSystem
                                  ? `system_${index}`
                                  : msg.id
                                    ? `${msg.id}`                                         // ✅ ប្រើ id ពី DB/temp
                                    : `${msg.sender_account_type}_${msg.sender_id}_${index}_${toMs(msg.created_at_iso)}`;
              const isMine = msg.sender_gmail.toLowerCase() === userGmail.toLowerCase() && msg.sender_account_type.toLowerCase() === userAccountType.toLowerCase() && !msg.isSystem;
    
    
    return (
      <div
        key={uniqueKey}
        className={`flex items-end scale-80 relative ${isMine ? 'justify-end -right-20  max-[900px]:-right-15 max-[400px]:-right-8' : 'justify-start -left-20 max-[1000px]:-left-15 max-[900px]:-left-15 max-[800px]:-left-12 max-[400px]:-left-8'}`}
      >
        {!isMine && !msg.isSystem &&  chatType === "public" && (
            <button
              type="button"
              onClick={() =>  handleShowUserInfo(
                                    currentUserId,
                                    msg.sender_id,
                                    msg.sender_gmail,
                                    msg.sender_account_type.toLowerCase(),
                                  )}
              className="cursor-pointer"
            >
              <img
                src={
                  (msg.sender_profile && msg.sender_profile !== "")
                    ? msg.sender_profile
                    : !isDarkMode ? "/Icon/weather icon/feature/darkmode/profile_white.svg":"/Icon/weather icon/feature/daymode/profile_black.svg"
                }
                className="w-5 h-5 rounded-full border-2 relative top-5 -left-1 border-cyan-400/50 scale-200 ml-2.5 mr-3 mb-2"
                alt={msg.sender_name}
              />
            </button>
          )}
          
        { !msg.isSystem && <div  className={`max-w-sm max-[400px]:w-50 ${chatType === "public" ? "py-5 px-4" : "py-3 px-5"} wrap-break-word rounded-xl  text-sm ${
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
                <span className="block text-xs opacity-60 mt-1 relative top-2.5">{formatSenderTime(msg.created_at_iso ,msg.offset)}</span>
        </div>
        }
              {isMine && userProfile && chatType === "public"  ? (
                <img
                  src={userProfile}
                  className="w-5 h-5 rounded-full border-2 relative top-5 left-1 border-cyan-400/50 scale-200 ml-2.5  mr-3 mb-2"
                  alt="me"
                />
              )
              :
               (isMine && !msg.isSystem && chatType === "public" &&
              <img
                  src={(!isDarkMode ? "/Icon/weather icon/feature/darkmode/profile_white.svg":"/Icon/weather icon/feature/daymode/profile_black.svg")}
                  className="w-5 h-5 rounded-full border-2 relative top-5 left-1 border-cyan-400/50 scale-200 ml-2.5  mr-3 mb-2"
                  alt="User no profile"
                />
                )}
                 {isMine && msg.sender_id === currentUserId ? (
                            <span className="relative top-7.5 w-4 h-4">
                                <img
                                src="/Icon/weather icon/feature/isMine.svg"
                                alt="My Message send"
                                className="absolute  scale-110"
                              />
                              {msg && msg.is_read === true && isMine && <img
                                src="/Icon/weather icon/feature/isMine.svg"
                                alt="My Message read"
                                className="absolute left-1  scale-110"
                              />}
                            </span>
                            
                          ):""
                        }
            </div>
          );
        })}
      </div>
      {/* Composer */}
      {isBlock && chatType === "private" ? (
          <div className="p-4 border-t border-white/10 flex items-center justify-center gap-3 bg-black/20">
            <button  onClick={() => {handleBlockUser()}} className="text-lg px-8 py-2 bg-red-500/30 rounded-xl font-bold cursor-pointer text-red-500">
              Unblock this user
            </button>
          </div>
        ) : isBlockedBy && chatType === "private" ? (
          <div className="p-4 border-t border-white/10 flex items-center justify-center gap-3 bg-black/20">
            <span className="text-lg font-bold px-8 py-2 bg-red-500/30 rounded-xl text-red-500">
              You got blocked by this user.
            </span>
          </div>
        ) :
      <>
            {chatError && (
        <div className="px-4 pb-2">
          <div
            className={`animate-fadeIn flex text-center items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold shadow-lg
              ${!isDarkMode
                ? "bg-red-500/20 border-red-500/50 text-red-300"
                : "bg-red-100 border-red-400 text-red-700"
              }`}
          >
    
            <span className="flex-1">⚠️{chatError}</span>
          </div>
        </div>
      )}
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
                    chatType === 'select'
                      ? 'Select a user from the sidebar...'
                      : 'Type a message...'
                  }
                  maxLength={2000}
                  disabled={chatType === 'private' && !receiverId}
                  className={`flex-1  pl-4 pr-10 py-2.5 resize-none overflow-y-auto wrap-break-word no-scrollbar rounded-2xl ${!isDarkMode ? "bg-gray-800/50 border-gray-600 text-white":"bg-gray-200 border-gray-500 text-black"} border focus:outline-none focus:border-cyan-400  disabled:opacity-50`}
                />
            <button
              type="submit"
              disabled={chatType === 'select' || (chatType === 'private' && !receiverId) || (newMessage.length === 0) || chatError?.includes("fast")}
              className={`px-6 py-2 rounded-full cursor-pointer transition-all active:scale-90 hover:scale-95 disabled:opacity-30 disabled:cursor-not-allowed `}
            >
                 <img 
                  src="/Icon/weather icon/feature/send.svg" 
                  className={`w-6 h-6 scale-180  ${!isDarkMode ? "invert":""} `} 
                  alt="Send Icon" 
                />
            </button>
          </form>
          </>
        }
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
                          <source srcSet="/Background/feature/weather/avif/clear_history.avif" type="image/avif" />
                          <source srcSet="/Background/feature/weather/webp/clear_history.webp" type="image/webp" />
                          <img 
                            src="/Background/feature/weather/webp/clear_history.webp" 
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
          <div className={` ${!isDarkMode ? "bg-black/50":"bg-white/50"} absolute inset-0 z-100 flex items-center justify-center backdrop-blur-sm`}>
            <div className={`w-[50%] ${!isDarkMode ? "bg-black border-white/20":"bg-white border-black/20"}  rounded-xl p-6 border max-[700px]:w-[90%] max-[500px]:w-[95%]`}>
              <h3 className={`${!isDarkMode ? "text-white":"text-black"} opacity-70 text-lg font-bold mb-4`}>Add User to Chat</h3>
                <div className= {`w-full h-10 flex py-2 rounded-lg border ${!isDarkMode ? "bg-black border-white/20 ":"bg-white border-black/20"} px-3`}>
                  <input
                    type="text"
                    placeholder="Search by name or ID..."
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    className={`w-full py-3 flex rounded-lg relative focus:outline-none  focus:border-cyan-400 ${!isDarkMode ? "text-white":"text-black"} mb-4`}
                    autoFocus
                  />
                  <img 
                      src="/Icon/weather icon/feature/darkmode/search_white.svg" 
                      className={`w-6 h-6  relative right-0 top-0 scale-120   ${isDarkMode ? "invert":""} `} 
                      alt="Search icon" 
                    />
                </div>    
              <div className="max-h-60 w-[90%]  relative left-5 overflow-y-auto space-y-2 mt-2 mb-4 pr-3 custom-scrollbar-right">
                {searchResults.map((user) => (
                   
                 <div
                    key={`${user.account_type}_${user.user_id}`}
                    className={` shadow-xs mb-2.5 ${!isDarkMode ? "text-white shadow-white border-white/10 hover:bg-gray-800 ":"text-black shadow-black hover:bg-gray-300  border-black/10"} border flex items-center gap-3 p-2 rounded-lg mt-4 `}
                  >
                    <img src = {user.profile && user.profile !== "" ? user.profile : (!isDarkMode ? "/Icon/weather icon/feature/darkmode/profile_white.svg":"/Icon/weather icon/feature/daymode/profile_black.svg")} className="w-8 h-8 relative  rounded-full flex items-center justify-center  font-bold border-2 border-cyan-400/30" />
                    <div className={` flex-1 mb-2`}>
                        <p className="font-extrabold text-sm  mb-2">{user.user_name}</p>
                        <p className="text-xs opacity-60  mb-2">ID: {user.user_id}</p>
                        <p className="text-xs opacity-60 mb-2 text-nowrap flex">Account: {user.account_type} {(user.account_type && user.account_type !== "" ) &&                         
                              <img
                                src={user.account_type.toLowerCase() === "github" ? "/Icon/weather icon/feature/github.svg"
                                  :
                                  (user.account_type.toLowerCase() === "google" ? "/Icon/weather icon/feature/google.svg"
                                  :
                                  (user.account_type.toLowerCase() === "facebook" ? "/Icon/Facebook logo.avif": "/Icon/weather icon/feature/darkmode/profile_white.svg"))}
                                alt="Brand Icon"
                                className={`
                                  ${user.account_type.toLowerCase() === "regular" && isDarkMode ? "invert":""}
                                  ${user.account_type.toLowerCase() === "github" && !isDarkMode ? "invert":""} 
                                  w-4 h-4 ml-2 scale-80 relative bottom-0 right-1  object-contain rounded-sm `}
                              />
                          }</p>
                        <p className="text-xs opacity-60  flex text-nowrap">
                          Region: {user.region.split(",")[1]}
                          {(user.country_code && user.country_code != "") &&                         
                                <img
                                  src={`https://flagcdn.com/w80/${user.country_code.toLowerCase()}.png`} 
                                  alt="Country Flag"
                                  className="w-8 h-4 ml-2 scale-70 right-2 relative  object-contain rounded-xl"
                                />
                            }
                        </p>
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
                <div className={`${isDarkMode ? "invert":""} flex items-center justify-center py-8`}>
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
                  <p className={` ${!isDarkMode ? "text-white":"text-black"} text-center text-md  opacity-50 my-5 italic mt-6`}>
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
                className={`w-[50%] relative left-[25%] py-2 rounded-lg ${isDarkMode ? "bg-gray-300 hover:bg-gray-500 text-black":"bg-gray-700 hover:bg-gray-600 text-white"} font-bold`}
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
    onSelectUser={() => {
      const target = chatUsers.find(
      (u) =>
        u.user_id === selectedUserInfo.user_id &&
        (u.account_type || "").toLowerCase() === (selectedUserInfo.account_type || "").toLowerCase()
    );
      if (!target) {
        // ✅ User មិនទាន់ add → បង្ហាញ "Add User" button ជំនួស
        console.log("Target not in chatUsers — user not added yet");
      } else {
        handleSelectUser(target);
      }
    }}
    onAddUser={() => {
      handleAddUser({
        user_id: selectedUserInfo.user_id,
        user_name: selectedUserInfo.user_name,
        profile: selectedUserInfo.profile,
        gmail: selectedUserInfo.gmail,
        is_add: selectedUserInfo.is_add,
        account_type: selectedUserInfo.account_type,
        region: selectedUserInfo.region,
        utc: selectedUserInfo.utc,
        bio:selectedUserInfo.bio,
        create_at: selectedUserInfo.create_at || "",
        create_at_iso: selectedUserInfo.create_at_iso,
        country_code: selectedUserInfo.country_code,
        offset: selectedUserInfo.offset,
      } as ChatUserInfo);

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
