import React, { useState } from 'react';
import { FavoriteSchemes } from '../../../Effect_Service/Api/service/favorite.tsx';
import { playAnimeClick } from '../../../Effect_Service/Effect/sound_effect.tsx';
import FavoriteList from './favorite_list.tsx';



interface FavoriteHistoryProps {
  error: string;
  refresh: boolean;
  isKm:boolean;
  isMile: boolean;
  isCelsius: boolean;
  islocalHour: boolean;
  isfarh: boolean;
  isWindySecond: boolean;
  cloneCity: string | undefined;
  isOpen: boolean;
  count: number;
  onSearch: (city: string,country_code:string,country:string,lat:number,lon:number) => void;
  onClose: () => void;
  favList: FavoriteSchemes[];
  isDarkMode: boolean;
  onDelete: (fav_id: string) => void;
  onDeleteAll: () => void;
  onRefresh: () => void;
}

const FavoriteHistory: React.FC<FavoriteHistoryProps> = ({
  isCelsius,
  isWindySecond,
  error,
  refresh,
  isMile,
  count,
  isKm,

  islocalHour,
  isfarh,
  isOpen,
  onClose,
  onSearch,
  favList,
  isDarkMode,
  onDelete,
  onDeleteAll,
  onRefresh,
}) => {
  if (!isOpen) return null;

  const handleClearAll = () => {
    playAnimeClick();
    onDeleteAll();
  };

  const handleClose = () => {
    playAnimeClick();
    onClose();
  };

  const handleDeleteByOne = (fav_id: string) => {
    playAnimeClick();
    onDelete(fav_id);
  };

  const handleResearch = (city: string,country_code:string,country:string,lat:number,lon:number) => {
    onSearch(city,country_code,country,lat,lon);
  }

  const [isRefresh, setIsRefresh] = useState(false);
  const handleRefreshData = ()=> {
      
    if (onRefresh) {
      onRefresh();
      setIsRefresh(true);
    }
    setTimeout(() => setIsRefresh(false),4000);
  
    
  };
  
  return (
    <div 
    onClick={()=>{onClose()}}
    className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 transition-opacity duration-300">
      <div
       onClick={(e) => {e.stopPropagation()}}
        className={`
          animate-modal-pop w-[95vw] max-w-2xl p-6 rounded-3xl shadow-2xl max-h-screen flex flex-col backdrop-blur-md ${
            !isDarkMode
              ? "bg-black/80 text-white"
              : "bg-white/80 text-black"
          }`}
      >
        <h2
          className={`text-2xl mx-auto text-nowrap flex font-bold mb-4 text-center border-b-2 pb-5 ${
            !isDarkMode ? "text-white" : "text-black"}
             max-[500px]:mt-15
            `}
            
        >
          Favorite History
          <img
            src={
              !isDarkMode
                ? "/Icon/weather icon/feature/darkmode/history_white.svg"
                : "/Icon/weather icon/feature/daymode/history_black.svg"
            }
            className={`w-8 h-8 pb-0 relative mx-4 -top-0.5 active:scale-90 hover:scale-95`}
            alt="history icon"
          />
        </h2>
        
        {refresh ?
          <p
         className = {`text-md my-4 border-4 p-1 w-18 rounded-xl border-solid absolute transition-all duration-500  ${!isDarkMode ? "text-white":"text-black"}
          max-[500px]:top-1 max-[500px]:w-25
          `}>Updated</p>
          :
          (error && count !== 0 ) && (
        <p className="text-center p-4 font-bold text-red-500 max-[600px]:text-xs max-[500px]:scale-90 relative max-[500px]:right-4">
          {error.toLowerCase().includes("weather service unreachable:") && favList.length === 0
            ? "Failed the connection! Please check your network" 
            : (error.toLowerCase().includes("429") ? `Too much request! Please wait for a minute ${count <= 1? `${count} second`:`${count} seconds`} `: error)}
        </p>
      )
          }
        
   
        <button 
          disabled={count !== 0 || error.toLowerCase().includes("failed")}
          onClick={handleRefreshData}
          className="absolute right-8 max-[500px]:right-6 hover:scale-95 active:scale-90"
        >
          <img
            src={isDarkMode ? "/Icon/weather icon/feature/daymode/refresh_black.svg" : "/Icon/weather icon/feature/darkmode/refresh_white.svg"}
            className={`w-10 h-10 max-[500px]:w-8 max-[500px]:h-8 ${count !== 0 ? "":"active:rotate-180"}  transition-all duration-200  cursor-pointer `}
            alt="refresh button"
          />
        </button>
       
        {/* Scrollable list container */}
        <FavoriteList
          favList={favList}
          isDarkMode={isDarkMode}
          isMile={isMile}
          isWindySecond={isWindySecond}
          isKm={isKm}
          islocalHour={islocalHour}
          isRefresh={isRefresh}
          isfarh={isfarh}
          isCelsius={isCelsius}
          handleDeleteByOne={handleDeleteByOne}
          handleResearch={handleResearch}
        />

        <div className="flex gap-4 pt-2">
          <button
            onClick={handleClearAll}
            disabled={favList.length === 0}
            className="flex-1 py-2.5 bg-red-800 hover:bg-red-600 disabled:opacity-50 text-white font-bold rounded-xl transition-all active:scale-95"
          >
            Clear All
          </button>
          <button
            onClick={handleClose}
            className={`flex-1 py-2.5 font-bold rounded-xl transition-all active:scale-95 ${
              !isDarkMode ? "bg-gray-700 hover:bg-gray-600 text-white" : "bg-gray-300 hover:bg-gray-400 text-black"
            }`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default FavoriteHistory;