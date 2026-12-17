import React, { useEffect, useState} from 'react';
import { deleteNotificationById, deleteAllNotifications, NotificationData, fetchReadNotif, fetchReadAllNotif } from '../../Effect_Service/Api/service/notification_fetch';
import { playAnimeClick } from '../../Effect_Service/Effect/sound_effect';
import { fetchNotificationsList } from '../../Effect_Service/Api/service/notification_fetch';


interface NotificationProps {
  isOpen: boolean;
  time_live: number;
  onClose: () => void;
  isDarkMode: boolean;
  user: any;
  refreshTrigger?:number;
  handleMuteNotifi: () => void;
  isMuteNotif: boolean;
  onUpdateStatus?: (hasUnread: boolean, color: string) => void; 
}

export const Notification: React.FC<NotificationProps> = ({time_live, isOpen, refreshTrigger,isMuteNotif,handleMuteNotifi, onClose, isDarkMode, user, onUpdateStatus }) => {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  
  const token = localStorage.getItem("access_token") || "";
  const loadNotifications = async () => {
     try{
      const res = await fetchNotificationsList(user.gmail,user.account_type);
      if(res && res.notifications){setNotifications(res.notifications)}
      const readSet= new Set<string>();
      res.notifications.forEach((n:any) => {
        if(n.is_read) readSet.add(n.notification_id)
      })
     setReadIds(readSet);
     }catch(err){
      console.error("Failed to load notifications", err);
    }
  };
  
  useEffect(() => {
    if ((!isOpen || isOpen) && user) {
      loadNotifications();
    }
  }, [isOpen, user,refreshTrigger]); 
  // គណនា Ping និងពណ៌
  useEffect(() => {
    if (!onUpdateStatus) return;
    const unreadNotifs = notifications.filter(n => !readIds.has(n.notification_id));
    
    if (unreadNotifs.length === 0) {
      onUpdateStatus(false, "green"); 
      return;
    }
    
    let topColor = "green";
    if (unreadNotifs.some(n => n.color.toLowerCase() === 'red')) topColor = "red";
    else if (unreadNotifs.some(n => n.color.toLowerCase() === 'yellow')) topColor = "yellow";
    
    onUpdateStatus(true, topColor);
  }, [notifications, readIds, onUpdateStatus]);
  
  const getColorClasses = (color: string) => {
    const c = color.toLowerCase();
    if (c === "green") return { ping: "bg-emerald-500", outline: "bg-emerald-400" };
    if (c === "yellow") return { ping: "bg-yellow-500", outline: "bg-yellow-400" };
    return { ping: "bg-red-500", outline: "bg-red-400" };
  };

  // ✅ ២. ពេលចុច Read ត្រូវ Update ក្នុង LocalStorage ផង
  const handleReadClick = async (id: string) => {
        playAnimeClick();

      setReadIds(prev => new Set(prev).add(id));
      setNotifications(prev => prev.map(n => 
        n.notification_id === id ? { ...n, is_read: true } : n
      ));

      try {
        await fetchReadNotif(id, user.id, user.gmail, user.account_type);
      } catch (err) {
        console.error("Failed to save read status: ", err);
        // បើ Error សូមត្រឡប់ UI ដើមវិញ
        setReadIds(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        setNotifications(prev => prev.map(n => 
          n.notification_id === id ? { ...n, is_read: false } : n
        ));
      }
    };

  // ✅ ៣. ពេលចុច Read All ត្រូវ Update ក្នុង LocalStorage ផង
  const handleReadAll = async () => {
    playAnimeClick();
    const allIds = notifications.map(n => n.notification_id);
  
  // ✅ Update UI ភ្លាមៗ
  setReadIds(new Set(allIds));
  setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    try {
      await fetchReadAllNotif(user.id, user.gmail, user.account_type);
    } catch (err) {
      console.error("Failed to save read all status: ", err);
    }
  };

  const handleDelete = async (id: string) => {
    playAnimeClick();
    try {
      await deleteNotificationById(id, user.id, user.gmail, user.account_type, token);
      setNotifications(prev => prev.filter(n => n.notification_id !== id));
      setReadIds(prev => {
      const next = new Set(prev);
      next.delete(id);
      return next
      });

    } catch (err) {
      console.error(err);
    }
  };

  

  const handleDeleteAll = async () => {
    playAnimeClick();
    try {
      await deleteAllNotifications(user.id, user.gmail, user.account_type, token);
      setNotifications([]);
      
    } catch (err) {
      console.error(err);
    }
  };
  
 
  if (!isOpen) return null;
  
  return (
    // ... (UI របស់អ្នកនៅដដែល គ្មានអ្វីផ្លាស់ប្តូរទេ)
    <div onClick={() => { onClose(); }} className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 transition-opacity duration-300">
      <div
        onClick={(e) => e.stopPropagation()}  
       className={`animate-modal-pop w-[90vw]  max-w-2xl h-400  p-6 rounded-3xl shadow-2xl flex flex-col max-h-150  backdrop-blur-md
         ${!isDarkMode ? "bg-black/20 text-white" : "bg-white/20 text-black"}`}>
        
        <div className="flex justify-between items-center border-b-2 pb-4 mb-4 max-[500px]:pb-12">
          <h2 className="text-2xl flex font-bold">
            Notifications
            <img src ={!isDarkMode ? "/Icon/weather icon/feature/darkmode/notification_white.svg":"/Icon/weather icon/feature/daymode/notification_black.svg"} className="w-8 h-8 ml-2" alt="Notification icon" />
          </h2>
           <div onClick={()=>{ playAnimeClick(),handleMuteNotifi()}} className= "absolute flex cursor-pointer w-35 top-5 scale-90 left-[65%] items-center justify-center rounded-full bg-gray-600  shadow-inner \
           max-[700px]:left-[60%] max-[600px]:left-[55%] max-[500px]:top-15 max-[500px]:scale-80 max-[500px]:left-2">
                            <div className = {`absolute h-8 w-16.5 rounded-full  from-cyan-400
                              to-blue-500  shadow-md drop-shadow-lg/90 transition-transform duration-500 ease-in-out ${!isMuteNotif ? "-translate-x-8 bg-linear-to-r":"translate-x-8 bg-linear-to-l"}`}/>
                            <div className = {`relative left-3 z-10 flex w-0.5  items-center justify-center py-2.5 font-bold transition-colors  ${!isMuteNotif  ? "text-white":"text-gray-400 text-shadow-gray-900 text-shadow-lg/80"}`}>Unmute</div>
                            <div className={`relative left-6 z-10 flex w-1/2 items-center ml-5 justify-center py-2.5 font-bold transition-colors  ${isMuteNotif  ? 'text-white' : 'text-gray-400 text-shadow-gray-900 text-shadow-lg/80'}`}>Mute</div>
            </div>    
          <button onClick={() => { playAnimeClick(); onClose(); }} className="text-2xl font-bold hover:text-red-500 active:scale-90 cursor-pointer transition-transform">
              <img src="/Icon/weather icon/feature/exit.svg" className={` ${!isDarkMode ? "invert":""} w-10 h-10 ml-2`} alt="Close icon" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col p-4 gap-4">
          {notifications.length === 0 ? (
            <div className= "relative top-[30%] bottom-0">
              <picture>
                  <source srcSet="/Background/feature/weather/avif/not_found.avif" type="image/avif" />
                  <source srcSet="/Background/feature/weather/webp/not_found.webp" type="image/webp" />
                  <img 
                    src="/Background/feature/weather/webp/not_found.webp" 
                    alt="anime girl question mark" 
                    className= {`w-50 opacity-50 relative drop-shadow-lg/20 -top-10 left-[33%] h-50 scale-125 object-contain 
                    max-[600px]:left-[28%] 
                    max-[500px]:left-[25%] 
                    max-[450px]:left-[21%]
                     max-[400px]:left-[12.5%]`}
                  />
            </picture>
              <p className="text-center text-2xl  relative -top-10 bottom-0 right-0 left-0 italic opacity-70"
              >No notifications yet.       
              </p>
            </div>
          ) : (
            notifications.map((notif) => {
              const colors = getColorClasses(notif.color);
              const isRead = readIds.has(notif.notification_id);
              
              return (
                <React.Fragment key={notif.notification_id}>
                  <div className={`relative  ${isRead ?"showForecast":"hideForecast"} `}>
                    <div className={`w-7 h-7 ${colors.outline} rounded-full absolute top-2.5 -left-1 animate-ping duration-400 transition-all`}/>
                    <div className={`w-5 h-5 ${colors.ping} absolute top-3 rounded-full`}/>
                  </div>
                
                  <div className={`relative p-4 rounded-xl shadow-lg/40 traanimate-[pulse_4s_infinite] transition-opacity duration-300
                  ${isRead ? "opacity-50":"opacity-100"}
                    ${notif.color.toLowerCase() === "green" ? "bg-emerald-500/80" :
                      notif.color.toLowerCase() === "yellow" ? "bg-yellow-400/80" : "bg-red-500/80"
                    }`}>
                    
                    <button onClick={() => handleDelete(notif.notification_id)} className="absolute top-2 right-2 text-red-600 font-bold hover:scale-110 active:scale-90 transition-transform">
                      <img src="/Icon/weather icon/feature/trash.svg" className="w-8 h-8 ml-2" alt="Trash icon" />
                    </button>
                    
                    <button onClick={() => handleReadClick(notif.notification_id)} className="absolute top-2 right-20 text-red-600 font-bold hover:scale-110 active:scale-90 transition-transform">
                      <img 
                        src={isRead ? "/Icon/weather icon/feature/read_green.svg" : (isDarkMode ? "/Icon/weather icon/feature/daymode/read_black.svg" : "/Icon/weather icon/feature/darkmode/read_white.svg")}
                        className="w-8 h-8 ml-2" alt="Read icon" />
                    </button>
                  
                    <h3 className={`font-bold border-b-2 pb-2 text-xl mb-2 mt-10 pr-6 
                     max-[800px]:text-lg
                     max-[500px]:text-lg`}>{notif.title}
                    </h3>
                  <p className="text-lg text-nowrap opacity-60 mb-3 absolute bottom-1.5 max-[600px]:text-sm">
                     {time_live <= 1 ? `${time_live} day before delete`:`${time_live} days before delete`}
                  </p>
                    <p className="text-lg opacity-90 mb-3 whitespace-pre-wrap pr-12 \
                    max-[600px]:text-sm max-[600px]:pr-5">{notif.message}</p>
                    <p className="text-md text-right opacity-60  text-nowrap font-semibold
                    max-[600px]:text-sm max-[600px]:my-10 max-[600px]:text-left">{notif.sended_at}</p>
                  </div>
                </React.Fragment>
              )
            })
          )}
        </div>

        <div className="mt-4 flex gap-4 pt-2">
          <button onClick={handleDeleteAll} disabled={notifications.length === 0} className="flex-1 py-2 bg-red-800 hover:bg-red-600 disabled:opacity-50 text-white font-bold rounded-xl transition-all active:scale-95
          disabled:cursor-not-allowed">
            Clear All
          </button>
          <button onClick={handleReadAll} disabled={notifications.length === 0} className={`flex-1 py-2 font-bold rounded-xl transition-all active:scale-95 disabled:opacity-50 ${!isDarkMode ? "bg-gray-700 hover:bg-gray-600 text-white" : "bg-gray-300 hover:bg-gray-400 text-black"}`}>
            Read All
          </button>
        </div>
      </div>
    </div>
  );
};

export default Notification;