import { useRef ,useState,useEffect} from "react";
import { playAnimeClick } from "../../Effect_Service/sound_effect";
import { ChatUserInfo } from "../../Effect_Service/Api/service/chat_user_fetch";
interface ChatPersonalInfo {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  chatType: "public" | "private";
  isFriend: boolean;
  onSelectUser: () => void;
  onAddUser: () => void;
  user: ChatUserInfo;
}

const ChatPersonal:React.FC<ChatPersonalInfo> = ({isOpen,onClose,isDarkMode,user,chatType,isFriend,onSelectUser,onAddUser}) => {
    const boxRef = useRef<HTMLDivElement>(null);
     const [isZoomed, setIsZoomed] = useState(false);
     const handleClose = () => { playAnimeClick(); onClose()};
     const handleProfileClick = () => {
        setIsZoomed(true);
        setTimeout(() => setIsZoomed(false),2000);
      };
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
    if (!isOpen) return null;
    return (
       <div className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div
              ref={boxRef}
              className={`animate-modal-pop relative p-8 rounded-2xl shadow-2xl max-w-md w-full max-[2000px]:scale-85 mx-4 border border-white/10
                max-[1000px]:scale-75  [@media(max-height:700px)]:scale-65
                ${isDarkMode ? "bg-white/50 text-black" : "bg-black/50 text-white"}`}
            >
              <button
                onClick={handleClose}
                className="absolute top-3 right-3 cursor-pointer hover:scale-90 active:scale-80 transition-transform"
              >
                <img src="/Icon/weather icon/feature/exit.svg" className={`w-10 h-10 ${!isDarkMode ? "invert":""}`} alt="close" />
              </button>
    
              <h2 className="text-2xl font-bold text-center mb-6 border-b-2 border-dashed pb-3">
                Personal Information
              </h2>
    
              <div className="flex flex-col items-center mb-6">
                <img
                  onClick={handleProfileClick}
                  src={user.profile ||
                    (isDarkMode
                      ? "/Icon/weather icon/feature/daymode/profile_black.svg"
                      : "/Icon/weather icon/feature/darkmode/profile_white.svg")
                  }
                  alt="User profile"
                  className={`w-24 h-24  ${isZoomed ? "scale-700 relative z-30 top-50 max-[500px]:scale-600 max-[400px]:scale-500" : "scale-100 relative z-0"} cursor-pointer duration-400
                   transition-all ease-in-out rounded-full object-contain border-4
                   border-cyan-400 drop-shadow-cyan-500 shadow-lg/70 mb-3`}
                />
                <p className="text-md opacity-90 mb-5">{user.user_name}</p>
                <p className="text-md opacity-70">{user.gmail}</p>
              </div>
    
              <div className={`rounded-xl p-4 mb-4 ${isDarkMode ? "bg-gray-200" : "bg-gray-800"}`}>
                      <div className="mb-3">
                          <span className="text-sm font-bold opacity-70">User ID</span>
                          <p className="text-lg">#{user.user_id}</p>
                      </div>
                      <div className = "mb-3 ">
                          <span className="text-sm block font-bold opacity-70">Bio</span>
                        <p className="text-md">{user.bio}</p>
                      
                        
                      </div>
                      <div className = "mb-3">
                          <span className="text-sm font-bold opacity-70">Joined at:</span>
                          <p className="text-md italic opacity-90">
                          - {user.create_at}
                          </p>
                      </div>
                      <div className = "mb-3">
                          <span className="text-sm font-bold opacity-70">Location:</span>
                          <p className="text-md italic opacity-90">
                          { 
                          (user.region !== undefined) ?
                           user.region
                           :
                           "Unknown"}
                          </p>
                      </div>
                      <div>
                </div>
    
              </div>
             
             <div className="flex text-nowrap justify-center gap-10 mt-6">
                {chatType === "public" && (
                  isFriend ? (
                    <button
                      onClick={() => { playAnimeClick(); onSelectUser(); }}
                      className="px-6 py-2 rounded-xl border-b-6 font-bold bg-emerald-400 border-b-emerald-600
                        hover:opacity-80 hover:translate-y-1 hover:border-b-4
                        active:border-b-0 active:translate-y-2 active:scale-95 transition-all duration-300"
                    >
                      Chat This User
                    </button>
                  ) : (
                    <button
                      onClick={() => { playAnimeClick(); onAddUser(); }}
                      className="px-6 py-2 rounded-xl border-b-6 font-bold bg-cyan-500 border-b-cyan-700 text-white
                        hover:opacity-80 hover:translate-y-1 hover:border-b-4
                        active:border-b-0 active:translate-y-2 active:scale-95 transition-all duration-300"
                    >
                      Add User
                    </button>
                  )
                )}
              </div>
            </div>
          
          </div>
          )
}
export default ChatPersonal;