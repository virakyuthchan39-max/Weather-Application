import { RefObject , Dispatch, SetStateAction} from "react";
import { playAnimeClick, playButtonSound } from "../../../Effect_Service/Effect/sound_effect";
import type { ChatMessage } from "../../../Effect_Service/Api/service/chat_fetch";
import type { ChatUser, ChatUserInfo } from "../../../Effect_Service/Api/service/chat_user_fetch";
import ChatPersonal from "./chat_personal";
interface chatComponentProps {
  // ── UI / layout state ──
  showOptions: boolean;
  isDarkMode: boolean;
  sidebarOpen: boolean;
  boxRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  error: string;
  friendSearchQuery: string;
  connected: boolean;
  isSearchingFriends: boolean;
  senderUser?: ChatMessage 
  // ── Chat / message state ──
  chatType: "public" | "private" | "select";

  visibleMessages: ChatMessage[];
  newMessage: string;
  chatError: string | null;

  // ── User / receiver state ──
  receiverId: string;
  receiverAccountType: string;
  currentUserId: string;
  userGmail: string;
  userAccountType: string;
  userProfile: string;
  userOffset: number;
  currentChatUser: ChatUser | undefined;
  isCurrentChatUserOnline: boolean;
  lastSeen: string;
  isBlock: boolean;
  isBlockedBy: boolean;

  // ── Sidebar / lists ──
  chatUsers: ChatUser[];
  friendResults: ChatUser[];
  onlineUsers: Set<string>;
  onlineCount: number;
  lastChatMap: Record<
    string,
    {
      message: string;
      at: string;
      created_at_iso?: string;
      offset?: number;
      sender_id: string;
      is_read: boolean;
      sender_account_type: string;
    }
  >;
  mutedFriends: Record<string, boolean>;
  publicMuted: boolean;
  privateUnread: Record<string, number>;
  publicUnread: number;

  // ── Public-chat preview ──
  lastPublicContent: string;
  lastPublicSenderName: string;
  lastPublicIsMine: boolean;
  lastPublicReadByAnyone: boolean;
  PublicSendAt: string;
  PublicSendOffset: number;

  // ── Loading flags ──
  isInitialLoading: boolean;
  isLoadingMore: boolean;

  showScrollToBottom: boolean;

  // ── Modals / dialogs ──
  showAddModal: boolean;
  showDelete: boolean;
  showClear: boolean;
  isDelete: boolean;
  isClear: boolean;
  showUserInfo: boolean;
  selectedUserInfo: ChatUserInfo | null;

  // ── Add-user search ──
  userSearchQuery: string;
  searchResults: ChatUser[];
  isSearchingUser: boolean;

  setShowOptions: Dispatch<SetStateAction<boolean>>;
  setShowAddModal: Dispatch<SetStateAction<boolean>>;
  setFriendSearchQuery: Dispatch<SetStateAction<string>>;
  setChatType: Dispatch<SetStateAction<"public" | "private" | "select">>;
  setReceiverId: Dispatch<SetStateAction<string>>;
  setSidebarOpen: Dispatch<SetStateAction<boolean>>;
  setReceiverAccountType: Dispatch<SetStateAction<string>>;
  setNewMessage: Dispatch<SetStateAction<string>>;
  setShowDelete: Dispatch<SetStateAction<boolean>>;
  setShowClear: Dispatch<SetStateAction<boolean>>;
  setIsDelete: Dispatch<SetStateAction<boolean>>;
  setIsClear: Dispatch<SetStateAction<boolean>>;
  setUserInfo: Dispatch<SetStateAction<boolean>>;
  setSelectedUserInfo: Dispatch<SetStateAction<ChatUserInfo | null>>;
  setUserSearchQuery: Dispatch<SetStateAction<string>>;
  setSearchResults: Dispatch<SetStateAction<ChatUser[]>>;
  // ── Handlers ──
  onClose: () => void;
  sendMessage: (e: React.SubmitEvent) => void;
  handleScroll: () => void;
  scrollToBottom: () => void;
  handleSelectUser: (user: ChatUser) => void;
  handleAddUser: (user: ChatUser | ChatUserInfo) => void;
  handleToggleMute: () => void;
  handleTogglePublicMute: () => void;
  handleBlockUser: () => void;
  handleClearHistory: () => void;
  handleDeletePrivate: () => void;
  handleShowUserInfo: (
    user_id: string,
    senderId: string,
    gmail: string,
    account_type: string
  ) => void;

  // ── Helpers ──
  mutedKey: (userId: string, accType: string) => string;
  toMs: (s?: string) => number;
  formatSenderTime: (createdAtIso: string, offsetSeconds: number, viewerOffsetSeconds?: number) => string;
  formatLastSeen: (lastSeenIso: string) => string;
}


const ChatComponent: React.FC<chatComponentProps> = ({
  // UI / layout
  showOptions, isDarkMode, sidebarOpen, boxRef, scrollRef, error,
  friendSearchQuery, connected, isSearchingFriends,

  // Chat / messages
  chatType, visibleMessages, newMessage, chatError,senderUser,

  // User / receiver
  receiverId, receiverAccountType, currentUserId, userGmail,
  userAccountType, userProfile, currentChatUser,
  isCurrentChatUserOnline, lastSeen, isBlock, isBlockedBy,

  // Sidebar / lists
  chatUsers, friendResults, onlineUsers, onlineCount, lastChatMap,
  mutedFriends, publicMuted, privateUnread, publicUnread,

  // Public-chat preview
  lastPublicContent, lastPublicSenderName, lastPublicIsMine,
  lastPublicReadByAnyone, PublicSendAt, PublicSendOffset,

  // Loading
  isInitialLoading, isLoadingMore, showScrollToBottom,

  // Modals
  showAddModal, showDelete, showClear, isDelete, isClear,
  showUserInfo, selectedUserInfo,

  // Add-user search
  userSearchQuery, searchResults, isSearchingUser,

  // Setters
  setShowOptions, setShowAddModal, setFriendSearchQuery, setChatType,
  setReceiverId, setSidebarOpen, setReceiverAccountType, setNewMessage,
  setShowDelete, setShowClear, setIsDelete, setIsClear, setUserInfo,
  setSelectedUserInfo, setUserSearchQuery, setSearchResults,

  // Handlers
  onClose, sendMessage, handleScroll, scrollToBottom, handleSelectUser,
  handleAddUser, handleToggleMute, handleTogglePublicMute, handleBlockUser,
  handleClearHistory, handleDeletePrivate, handleShowUserInfo,

  // Helpers
  mutedKey, toMs, formatSenderTime, formatLastSeen,
})=>{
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
                  {lastSeen !== "" ? `Last Seen: ${formatLastSeen(lastSeen)}`: "Last Seen: Long time ago"}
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
      (u:any) =>
        u.user_id === selectedUserInfo.user_id &&
        (u.account_type || "").toLowerCase() === (selectedUserInfo.account_type || "").toLowerCase()
    );
      if (!target) {
    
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

export default ChatComponent