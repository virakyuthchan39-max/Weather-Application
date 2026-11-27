import React, { useEffect, useState, useRef } from 'react';
import { playButtonSound, playAnimeClick } from '../../Effect_Service/sound_effect';
import { createChatSocket, type ChatMessage } from '../../Effect_Service/Api/service/chat_fetch';
import {
  fetchChatUsers,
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
  const [chatType, setChatType] = useState<'public' | 'private'>('public');
  const [receiverId, setReceiverId] = useState('');
  const [connected, setConnected] = useState(false);
  const [friendResults, setFriendResults] = useState<ChatUser[]>([]); // friend search
  const [showOptions, setShowOptions] = useState(false); // show the container of optioinal
  const [mutedFriends, setMutedFriends] = useState<Record<string, boolean>>({});  // Mute user
  const [publicMuted, setPublicMuted] = useState(false); // mute public
  console.log(connected)
  // Telegram-like sidebar
  const [chatUsers, setChatUsers] = useState<ChatUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ChatUser[]>([]);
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

  useEffect(() => {
  if (!searchQuery.trim()) {
    setFriendResults([]);
    return;
  }
  const timer = setTimeout(async () => {
    try {
      const results = await searchChatFriends(searchQuery.trim(), currentUserId);
      setFriendResults(results);
    } catch (err) {
      console.error('Friend search error:', err);
    }
  }, 300);
  return () => clearTimeout(timer);
  }, [searchQuery, currentUserId]);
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
    const client = createChatSocket(
      currentUserId,
      userGmail,
      userAccountType,
      currentUserName,
      (msg) => {
        const incomingPublic = msg.receiver_id === null;
        const isMuted = incomingPublic
          ? muteStateRef.current.publicMuted
          : muteStateRef.current.friends[msg.sender_id] === true;

        if (!isMuted) {
          playAnimeClick();
        }
        setMessages((prev) => [...prev, msg]);
      },
      (err) => console.error('[chat] error', err),
      () => setConnected(false),
    
      
    );
    socketRef.current = client;

    client.socket.addEventListener('open', () => setConnected(true));

    return () => {
      client.close();
      socketRef.current = null;
    };
  }, [isOpen, currentUserId]);

  useEffect(() => {
  if (!showAddModal) return;
  if (!searchQuery.trim()) {
    setSearchResults([]);
    return;
  }
  const timer = setTimeout(async () => {
    try {
      const results = await searchChatUsers(searchQuery.trim(), userGmail, userAccountType);
      setSearchResults(results);
    } catch (err) {
      console.error('User search error:', err);
    }
  }, 300);
  return () => clearTimeout(timer);
}, [searchQuery, showAddModal, userGmail, userAccountType]);

  // Auto-scroll
  useEffect(() => {

    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Load history when switching
  useEffect(() => {
    if (!isOpen) return;

    if (chatType === 'public') {
      fetchPublicHistory()
        .then((data) => {
          const mapped = data.map((m: any) => ({
            id: `${m.id}`,
            sender_id: m.sender_id,
            sender_name: m.sender_name,
            receiver_id: null,
            content: m.content,
            timestamp: m.created_at,
            isSystem: false,
            profile: m.profile || "",
            account_type: m.account_type
            
          }));
          setMessages(mapped);
        })
        .catch(() => setMessages([]));
    } else if (receiverId.trim()) {
      fetchPrivateHistory(currentUserId, receiverId.trim())
        .then((data) => {
          const mapped = data.map((m: any) => ({
            id: `${m.id}`,
            sender_id: m.sender_id,
            sender_name: m.sender_name,
            receiver_id: m.receiver_id,
            content: m.content,
            timestamp: m.created_at,
            isSystem: false,
            profile: m.profile || "",
            account_type: m.account_type
          }));
          setMessages(mapped);
        })
        .catch(() => setMessages([]));
    } else {
      setMessages([]);
    }
  }, [isOpen, chatType, receiverId, currentUserId]);

  const sendMessage = (e: React.SubmitEvent) => {
    e.preventDefault();
    const trimmed = newMessage.trim();
    if (!trimmed || !socketRef.current) return;

    playAnimeClick();

    if (chatType === 'public') {
      socketRef.current.sendPublic(trimmed);
    } else {
      if (!receiverId.trim()) {
        setMessages((prev) => [
          ...prev,
          {
            id: `sys-${Date.now()}`,
            sender_id: 'system',
            sender_name: 'System',
            receiver_id: null,
            content: 'Please enter a receiver ID.',
            timestamp: new Date().toISOString(),
            isSystem: true,
            profile: "",
            account_type: "Regular"
          },
        ]);
        return;
      }
      socketRef.current.sendPrivate(receiverId.trim(), trimmed);
    }

    setNewMessage('');
  };

  const handleSelectUser = (user: ChatUser) => {
    playAnimeClick();
    setChatType('private');
    setReceiverId(user.user_id);
    setSidebarOpen(false);
  };

 const handleAddUser = async (user: ChatUser) => {
    playAnimeClick();
    try {
      await addChatUser(currentUserId, user.user_id);
      const refreshed = await fetchChatUsers(currentUserId);
      setChatUsers(refreshed);
      setSearchResults([]);
      setSearchQuery('');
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

  if (!isOpen) return null;

  const visibleMessages = messages.filter((m) => {
    if (m.isSystem) return true;
    if (chatType === 'public') return m.receiver_id === null;
    return (
      (m.sender_id === currentUserId && m.receiver_id === receiverId) ||
      (m.sender_id === receiverId && m.receiver_id === currentUserId)
    );
  });
// set the sender_name
function resolveSenderName(
  senderUser: { user_name?: string } | undefined,
  msgSenderName: string | undefined,
  currentUserName: string,
  isSystem: boolean
): string {
  if (isSystem) return "System";

  const raw =
    senderUser?.user_name ||       // 1. real DB name
    msgSenderName ||               // 2. payload name
    currentUserName ||             // 3. fallback (rare)
    "User";

  return raw.length >= 20 ? raw.slice(0, 19) + "..." : raw;
} 
const handleToggleMute = async () => {
  playAnimeClick();
  if (!receiverId) return;
  const next = !mutedFriends[receiverId];
  setMutedFriends((prev) => ({ ...prev, [receiverId]: next }));
  setShowOptions(false);
  try {
    await muteChatUser(currentUserId, receiverId, next);
  } catch (err) {
    console.error(err);
  }
};

const handleClearHistory = async () => {
  playAnimeClick();
  if (!receiverId) return;
  setShowOptions(false);
  try {
    await clearPrivateHistory(currentUserId, receiverId);
    setMessages([]);
  } catch (err) {
    console.error(err);
  }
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
      const handleDeletePrivate = async () => {
        playAnimeClick();
        if (!receiverId) return;
        setShowOptions(false);
        try {
          await deletePrivateChat(currentUserId, receiverId);
          setChatUsers((prev) => prev.filter((u) => u.user_id !== receiverId));
          setReceiverId('');
          setMessages([]);
        } catch (err) {
          console.error(err);
        }
      };
      
  return (
    <div className="fixed inset-0 z-300 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        ref={boxRef}
        className={`animate-modal-pop relative w-full  h-full flex rounded-2xl shadow-2xl border border-white/10 overflow-hidden
          ${!isDarkMode ? 'bg-black/80 text-white' : 'bg-white/90 text-black'}`}
      >
        <div
          className={`${
            sidebarOpen ? 'w-80 max-[900px]:w-50  max-[700px]:w-screen h-full max-[700px]:absolute max-[700px]:z-20 max-[700px]:bg-black' : 'w-0'
          } transition-all duration-300 overflow-hidden border-r border-white/10 flex flex-col bg-black/30`}
        >
          {/* Header */}
          <div className="p-4 border-b border-white/10">
            <div className="flex items-center justify-between relative -top-2 mb-3">
              <h3 className="text-lg font-bold">Chats</h3>
              <button
                onClick={() => { playAnimeClick(); setShowAddModal(true); }}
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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 text-sm relative top-2 rounded-lg bg-gray-800/50 border border-gray-600 focus:outline-none focus:border-cyan-400 text-white"
            />
          </div>

          {/* User List */}
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {/* Public room */}
            <button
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
                <p className="font-bold text-sm">Public Chat</p>
                <p className="text-xs opacity-60">Everyone can join</p>
              </div>
            </button>

            {/* Search results or user list */}
            {(searchQuery ? friendResults : chatUsers).map((user) => (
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
                  <p className="font-bold text-sm truncate">{user.user_name}</p>
                  <p className="text-xs opacity-60 truncate">ID: {user.user_id}</p>
                  <p className="text-xs opacity-60 truncate">Last Chat: {user.is_online}
                    <span  className="text-xs mx-3">Don't be gay dude!</span>
                  </p>
                  <span className="text-xs opacity-60">{user.gmail}</span>
                </div>

              

                {/* Add button for search results */}
                {searchQuery && user.is_add && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddUser(user);
                    }}
                    className="w-7 h-7 rounded-full bg-green-600 hover:bg-green-500 text-white flex items-center justify-center text-sm font-bold"
                    title="Add"
                  >
                    +
                  </button>
                )}
              </div>
            ))}

            {searchQuery && searchResults.length === 0 && (
              <p className="text-center text-sm opacity-50 italic mt-6">
                No users found.
              </p>
            )}
          </div>
        </div>

    <div className="flex-1 flex flex-col">
  <div className="flex justify-between items-center p-4 border-b border-white/10 bg-black/20">
  <div className="flex relative items-center gap-3">
    <div className="border-b-2 border-white/60 opacity-70 w-screen absolute rounded mb-2 left-0 right-0" />

    <h2 className="text-xl mt-15 relative font-bold max-w-screen flex items-center">
      {chatType === 'private' && currentChatUser && (
        <div className="relative mr-3">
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

      <span className="ml-3 text-sm px-2 py-1 rounded bg-cyan-500/20 text-cyan-400">
        {chatType.toUpperCase()}
      </span>

      {chatType === 'public' && (
        <span className="text-sm text-emerald-400 block text-left mx-2 px-3 py-1 bg-emerald-400/40 rounded-md">
          Online: {onlineCount}
        </span>
      )}
    </h2>

    {chatType === 'private' && receiverId && (
      <div className="fixed right-6 top-20 z-50">
        <button
          onClick={() => { playAnimeClick(); setShowOptions((p) => !p); }}
          className="hover:scale-110 transition-transform duration-300 cursor-pointer active:scale-105 scale-120"
          type="button"
        >
          <img
            src="/Icon/weather icon/feature/dot_3.svg"
            className={`w-6 h-6 ${!isDarkMode ? 'invert' : ''}`}
            alt="Option icon"
          />
        </button>

        {showOptions && (
          <div
            className={`animate-modal-pop absolute right-0 top-8 z-50 w-44 rounded-xl shadow-2xl border-2 p-2 flex flex-col gap-1
              ${!isDarkMode ? 'bg-black text-white border-gray-700' : 'bg-white text-black border-gray-300'}`}
          >
            <button type="button" onClick={handleToggleMute} className="text-left px-3 py-2 rounded-lg font-bold text-sm truncate hover:bg-cyan-500/20">
              {mutedFriends[receiverId] ? 'Unmute' : 'Mute'}
            </button>
            <button type="button" onClick={handleClearHistory} className="text-left px-3 py-2 rounded-lg font-bold text-sm truncate hover:bg-cyan-500/20">
              Clear History
            </button>
            <button type="button" onClick={() => { playAnimeClick(); setShowOptions(false); }} className="text-left px-3 py-2 rounded-lg font-bold text-sm truncate hover:bg-cyan-500/20">
              Info
            </button>
            <button type="button" onClick={handleDeletePrivate} className="text-left px-3 py-2 rounded-lg font-bold text-sm text-red-500 truncate hover:bg-red-500/20">
              Delete Chat
            </button>
          </div>
        )}
      </div>
    )}
    {chatType === 'public' && (
      <div className="fixed right-6 top-20 z-50">
        <button
          onClick={() => { playAnimeClick(); setShowOptions((p) => !p); }}
          className="hover:scale-110 transition-transform duration-300 cursor-pointer active:scale-105 scale-120"
          type="button"
        >
          <img
            src="/Icon/weather icon/feature/dot_3.svg"
            className={`w-6 h-6 ${!isDarkMode ? 'invert' : ''}`}
            alt="Option icon"
          />
        </button>

        {chatType === 'public' && (
              <div className="fixed right-6 top-20 z-50">
                <button
                  onClick={() => { playAnimeClick(); setShowOptions((p) => !p); }}
                  className="hover:scale-110 transition-transform duration-300 cursor-pointer active:scale-105 scale-120"
                  type="button"
                >
                  <img
                    src="/Icon/weather icon/feature/dot_3.svg"
                    className={`w-6 h-6 ${!isDarkMode ? 'invert' : ''}`}
                    alt="Option icon"
                  />
                </button>

                {showOptions && (
                  <div
                    className={`animate-modal-pop absolute right-0 top-8 z-50 w-44 rounded-xl shadow-2xl border-2 p-2 flex flex-col gap-1
                      ${!isDarkMode ? 'bg-black text-white border-gray-700' : 'bg-white text-black border-gray-300'}`}
                  >
                    <button
                      type="button"
                      onClick={handleTogglePublicMute}
                      className="text-left px-3 py-2 rounded-lg font-bold text-sm truncate hover:bg-cyan-500/20"
                    >
                      {publicMuted ? 'Unmute' : 'Mute'}
                    </button>
                  </div>
                )}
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
    onClick={() => { playButtonSound(); onClose(); }}
    className="cursor-pointer right-5 absolute top-3 hover:scale-90 transition-transform"
  >
    <img src="/Icon/weather icon/feature/red_cross.svg" className="w-8 h-8" alt="close icon" />
  </button>
</div>
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
            {visibleMessages.length === 0 && (
              <p className="text-center text-2xl opacity-50 italic relative top-70">No messages yet.</p>
            )}
            {visibleMessages.map((msg) => {
              const isMine = msg.sender_id === currentUserId && !msg.isSystem;
              const senderUser = chatUsers.find((u) => u.user_id === msg.sender_id);
            
    return (
      <div
        key={msg.id}
        className={`flex items-end scale-80 relative ${isMine ? 'justify-end -right-20 max-[900px]:-right-15 max-[400px]:-right-8' : 'justify-start -left-20 max-[900px]:-left-15 max-[400px]:-left-8'}`}
      >
        {!isMine && (senderUser || msg.profile) && (
          <img
            src={
                (senderUser?.profile && senderUser.profile !== "")
                  ? senderUser.profile
                  : (msg.profile && msg.profile !== "")
                    ? msg.profile
                    : "/Icon/weather icon/feature/darkmode/profile_white.svg"
              }
            className="w-5 h-5 rounded-full border-2 relative top-5 -left-1 border-cyan-400/50 scale-200 ml-2.5 mr-3 mb-2"
            alt={senderUser?.user_name || msg.sender_name}
          />
        )}
      
        <div
          className={`max-w-md py-2 px-4 wrap-break-word rounded-xl  text-sm ${
                  msg.isSystem
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                    : (isMine
                        ? 'bg-cyan-500 text-white rounded-br-xs'
                        : 'bg-gray-700/80 text-white rounded-bl-xs')
                }`}
              >
              
                <span className="block text-sm mb-2">
                    <span className="block text-sm opacity-80 mb-2">
                          {resolveSenderName(senderUser, msg.sender_name, currentUserName, !!msg.isSystem)}
                    </span>
                </span>
                <span>{msg.content}</span>
              </div>
              {isMine && (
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
                  maxLength={4000}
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

        {/* ==================== ADD USER MODAL ==================== */}
        {showAddModal && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="w-[90%]  bg-gray-900 rounded-xl p-6 border border-white/20">
              <h3 className="text-lg font-bold mb-4 text-white">Add User to Chat</h3>
                <div className= "w-full h-10 flex py-2 rounded-lg bg-gray-800 border-gray-600 px-3">
                  <input
                    type="text"
                    placeholder="Search by name or ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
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
                        <p className="text-white text-sm font-bold">{user.user_name}</p>
                        <p className="text-xs opacity-60 text-white">ID: {user.user_id}</p>
                        <p className="text-xs opacity-60 text-white">Gmail: {user.gmail}</p>
                        <p className="text-xs opacity-60 text-white">Region: {user.region.split(",")[1]}</p>
                    </div>
                  {!user.is_add  &&
                      <button
                        onClick={() => handleAddUser(user)}
                        className="px-3 py-1 cursor-pointer rounded-full"
                      >          
                        <img 
                          src="/Icon/weather icon/feature/darkmode/add_white.svg" 
                          className={`w-6 h-6 ${isDarkMode ? "invert":""} `} 
                          alt="add icon" 
                        />
                      </button>
                  }
                  </div>
                ))}
                {searchQuery && searchResults.length === 0 &&  !friendResults && (
                  <p className="text-center text-md opacity-50 my-5 italic">No users found.</p>
                )}
                {searchQuery && friendResults.length === 0 && !searchResults && (
                  <p className="text-center text-md opacity-50 my-5 italic mt-6">
                    No friends found.
                  </p>)}
              </div>
              <button
                onClick={() => {
                  playAnimeClick();
                  setShowAddModal(false);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="w-full py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-bold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}