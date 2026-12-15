import React, { useState, useEffect } from 'react';
import { FavoriteSchemes } from '../../Effect_Service/Api/service/favorite.tsx';
import { playAnimeClick } from '../../Effect_Service/Effect/sound_effect.tsx';
import { getWeatherIcon } from './Background.tsx';


// ✅ 1. Create a dedicated ticking clock component for each city
const FavoriteClock = ({ offset, islocalHour }: { offset?: number; islocalHour: boolean }) => {
  const [timeStr, setTimeStr] = useState("");
  const [dateStr, setDateStr] = useState("");
  
      
  useEffect(() => {
    // If offset is missing, fall back to 0 (UTC)
    const cityOffset = offset !== undefined ? offset : 0;

    const updateClock = () => {
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      const cityTime = new Date(utcTime + (cityOffset * 1000));

      // Format Date (e.g., Wednesday, 29 Oct 2026)
      setDateStr(cityTime.toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }));

      // Format Time
      if (!islocalHour) {
        setTimeStr(cityTime.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        }));
      } else {
        const hours = cityTime.getHours().toString().padStart(2, '0');
        const minutes = cityTime.getMinutes().toString().padStart(2, '0');
        setTimeStr(`${hours}:${minutes}`);
      }
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, [offset, islocalHour]);

  return <span>{dateStr}, {timeStr}</span>;
};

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
        <div className="flex-1  overflow-y-auto hide-scrollbar min-h-[50vh] flex flex-col gap-3 pr-1">
          {favList.length === 0 ? (
            <>
            <div className = "relative  h-full top-35">
              <picture>
                    <source srcSet="/Background/feature/weather/avif/fav_not_found.avif" type="image/avif" />
                    <source srcSet="/Background/feature/weather/webp/fav_not_found.webp" type="image/webp" />
                    <img 
                      src="/Background/feature/weather/webp/not_found.webp" 
                      alt="anime girl question mark" 
                      className= {`w-20 opacity-80 relative drop-shadow-lg/20 ${!isDarkMode ? "drop-shadow-blue-400":""} bottom-2 left-[42.5%] h-20 scale-200  object-contain 
                      max-[500px]:left-[40%]`}
                    />
              </picture>
              <p className="text-center text-md mt-10 italic opacity-70">No favorites yet.</p>
            </div>
            </>
          ) : (
           favList.map((fav) => {
             
              let windySpeed = "";
              if (isMile) { windySpeed = `${((fav.wind_speed || 0) / 1609.344).toFixed(4)} mi`; }
              else if (isKm) { windySpeed = `${((fav.wind_speed || 0) / 1000).toFixed(4)} km`; }
              else { windySpeed = `${fav.wind_speed || 0} m`; }

              let windySpeedPeriod = "";
              if (!isWindySecond && isKm) { windySpeedPeriod = `${(((fav.wind_speed || 0) * 3600) / 1000).toFixed(2)} km/h`; }
              else if (!isWindySecond && isMile) { windySpeedPeriod = `${(((fav.wind_speed || 0) * 3600) / 1609.344).toFixed(2)} mph`; }
              else if (!isWindySecond) { windySpeedPeriod = `${((fav.wind_speed || 0) * 3600)} m/h`; }
              else { windySpeedPeriod = `${windySpeed}/s`; }
              return (<React.Fragment key={fav.fav_id}>
                <div
                  className={`relative flex  justify-between items-center p-4 rounded-2xl border shadow-sm cursor-pointer active:scale-98 hover:scale-[0.99] transition-all duration-200 ${
                    isDarkMode
                      ? "border-white/10 shadow-lg/10 shadow-black bg-white/5"
                      : "bg-black/20 border-black/10 shadow-lg/20 shadow-white"
                  }`}
                >
               
                  {(fav.country_code !== undefined || fav.city.toLowerCase() === "antarctica") && (
                    <div
                      className="absolute inset-0 z-0 pointer-events-none top-1  rounded-2xl max-[500px]:left-0 opacity-80"
                      style={{
                        backgroundImage: `${(!fav.country_code || fav.country_code === "") ? `url('/Icon/weather icon/feature/antartica_flag.svg')` : `url(https://flagcdn.com/w320/${fav.country_code.toLowerCase()}.png)`}`,
                        backgroundSize: `${(!fav.country_code || fav.country_code === "") ? "cover" : "40rem 15rem"}`, 
          
                        backgroundPosition: "center",
                        backgroundRepeat: "no-repeat",
                      }}
                    />
                  )}

                  {/* Opacity Overlay */}
                  <div
                    className={`absolute inset-0 z-0 pointer-events-none rounded-2xl h-full ${
                      !isDarkMode ? "bg-black/60 " : "bg-white/40"
                    }`}
                  />

                  {/* Content Layer */}
                  <div
                    className="relative z-10 w-full text-nowrap flex items-center justify-between"
                    onClick={() => handleResearch(fav.city,fav.country_code,fav.country,fav.lat,fav.lon)}
                  >
                    <div className="flex flex-col gap-1">
                      <h1 className="font-bold relative -top-5  flex items-center text-lg">
                        <img
                          src={`${isDarkMode ? "/Icon/weather icon/feature/daymode/location_black.svg" : "/Icon/weather icon/feature/darkmode/location_white.svg"}`}
                          className={`w-5 h-5 block mr-2`}
                          alt="location icon"
                        />
                        <span className="relative top-1 text-nowrap">
                          {fav.country_code === "" ? "Antarctica" : fav.city}
                        </span>
                      </h1>
                      
                      <span className="items-center flex ml-6.5 relative -top-5 text-base font-normal opacity-90">
                        {!fav.country_code || fav.country_code === ""
                          ? "Antarctica".toUpperCase()
                          : `${fav.country.toUpperCase()}`}
                        <img
                          src={fav.country_code !== "" ? `https://flagcdn.com/w80/${fav.country_code.toLowerCase()}.png` : "/Icon/weather icon/feature/antartica_flag.svg"}
                          alt="Country Flag"
                          className="w-8 h-8 ml-2 object-contain rounded-sm"
                        />
                      </span>

                      {/* ✅ 3. Replaced the old liveClock logic with the dynamic FavoriteClock */}
                      <h3 className="text-md opacity-80 relative top-8 pl-5
                      max-[500px]:right-5">
                        <span className="mr-1 opacity-70">Local Time:</span>
                        <FavoriteClock 
                          offset={fav.offset} 
                          islocalHour={islocalHour} 
                        />
                      </h3>
                      <h3 className="text-md opacity-80 relative top-8 pl-5
                       max-[500px]:right-5">
                        <span className="mr-1 flex relaive opacity-70">Daytime:
                                <span className=" ml-2 flex relative ">
                                  {fav.daytime}
                                { fav.daytime !== undefined ?
                                    <img
                                    src = {!isDarkMode ? (fav.daytime.toLowerCase().includes("night") ? "/Icon/weather icon/feature/darkmode/whitemoon.svg":"/Icon/weather icon/feature/darkmode/light_white.svg") 
                                      :
                                      (fav.daytime.toLowerCase().includes("day") ? "/Icon/weather icon/feature/daymode/light_black.svg" : "/Icon/weather icon/feature/daymode/darkmoon.svg" )} 
                                      className = "w-6.5 h-6.5 ml-2 drop-shadow-lg/20 relative top-0 "
                                      alt = "Mode icon"/>
                                      : 
                                      <span className = "px-10 py-4 rounded-sm animate-pulse durataion-400 transition-all bg-white"></span>
                                    }
                              </span>
                        </span>
                      </h3>
                      
                      <h3 className="text-md opacity-80 relative top-8 pl-5
                       max-[500px]:right-5">
                        <span className="mr-1 opacity-70">Added:</span>
                        {fav.full_date}, {fav.time}
                      </h3>
                    </div>
           
                    <div className="flex items-center max-[400px]:right-65 gap-4 mr-12 right-58 top-0 max-[500px]:right-58   max-[500px]:top-0 relative">
                      <span className={`relative text-2xl my-18 ${isRefresh ? "text-emerald-500":""}  font-semibold flex items-center gap-2 ${(fav.temp.celsius=== undefined || fav.temp.kelvin=== undefined || fav.temp.fahrenheit=== undefined) ? "px-2 py-1  bg-white rounded-md animate-pulse duration-500 transition-all ":""}
                       max-[500px]:text-xl`}>
                       
                        {isCelsius
                          ? fav.temp.celsius === undefined
                            ? "Loading..."
                            : `${fav.temp.celsius.toFixed(1)}°C`
                          : fav.temp.fahrenheit === undefined
                          ? "Loading..."
                          : isfarh
                          ? `${fav.temp.fahrenheit.toFixed(1)}°F`
                          : `${fav.temp.kelvin.toFixed(1)}K`}
                        <img
                          src={getWeatherIcon(fav.climate, fav.daytime)}
                          alt="weather response"
                          className={`w-9 h-9 p-1  drop-shadow-lg/10 ${!fav.climate || !fav.daytime ? "px-2 py-1  bg-white rounded-md opacity-0":""}
                           max-[500px]:w-8  max-[500px]:h-8`}
                        />
                      </span>

                    </div>
                     <div className="flex items-center  max-[400px]:right-65  gap-4 mr-12 right-58 top-0 max-[500px]:right-58  max-[500px]:top-0 relative">
                      <span className={`relative ${isRefresh ? "text-emerald-500":""} text-2xl my-15 font-semibold flex items-center gap-2 
                      max-[500px]:text-xl  max-[500px]:right-2`}>
                         {windySpeedPeriod}
                        <img
                          src={isDarkMode ? "/Icon/weather icon/feature/daymode/wind_black.svg":"/Icon/weather icon/feature/darkmode/wind_white.svg"}
                          alt="weather response"
                          className={`w-9 h-9 p-1   max-[500px]:w-8  max-[500px]:h-8 `}
                        />
                      </span>

                    </div>
                    
                  </div>

                  {/* Delete Button Layer */}
                  <button
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-20 
                    max-[500px]:top-6 max-[500px]:right-3"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteByOne(fav.fav_id);
                    }}
                  >
                    <img
                      src="/Icon/weather icon/feature/trash.svg"
                      alt="trash delete"
                      className="w-7 h-7 hover:scale-110 drop-shadow-lg/30 active:scale-95 duration-200 transition-transform cursor-pointer"
                    />
                  </button>
                </div>
              </React.Fragment>
            );
}))
}
        </div>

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