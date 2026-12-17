import React from "react";
import { playAnimeClick } from "../../Effect_Service/Effect/sound_effect";
import SimilarCity from "./similar_city";
import WeatherMap from "./map";
import {WeatherResponse } from "../../Effect_Service/Api/service/open_weather";
import {SimilarSchemes } from "../../Effect_Service/Api/service/similar_city_fetch";
export interface TextWeatherProp{
    handleFormSubmit:(e: React.SubmitEvent)=> void
    setShowNotification: (value: boolean) => void;
    handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    setSuggestions: (value: SimilarSchemes[]) => void;
    handleSelectSuggestion: (item: SimilarSchemes) => void;
    setShowChat: (value:boolean) => void;
    getWeatherIcon: (climate:string,daytime:string) => string;
    handleStarClick: () => void;
    colorText: string;
    searchCoord: {lon:number,lat: number}
    weather: WeatherResponse | null
    city: string;
    Iscounting: boolean;
    count:number;
    error: string;
    isDarkMode: boolean;
    suggestions: SimilarSchemes[] 
    islocalHour: boolean;
    isForecastOn: boolean;
    isStarred: boolean;
    isfarh: boolean;
    isKevin: boolean
    isCelsius: boolean;
    hasUnreadNotif: boolean
    isMile:boolean;
    isKm: boolean;
    notifPingColor: string
    isWindySecond: boolean
    hasUnread: boolean
    favCoord: {lat:number,lon:number}
    mapCoord: {lat:number,lon:number}
    Coord: {lat:number,lon:number}
    liveClock: string
    LevelIcon: string
    isMuteNotif: boolean;
}

const TextWeather:React.FC<TextWeatherProp> = ({
    handleFormSubmit,handleInputChange,setShowNotification,handleSelectSuggestion,setSuggestions,setShowChat,getWeatherIcon
    ,handleStarClick,
    city,Iscounting,isDarkMode,count,error,searchCoord,suggestions,islocalHour,isMuteNotif,isForecastOn,isStarred,favCoord,liveClock,LevelIcon,
    isCelsius,isfarh,isKevin,weather,hasUnreadNotif,notifPingColor,hasUnread,colorText,isKm,isMile,isWindySecond,mapCoord,Coord
})=>{
    return(
    <main className="relative z-10 font-welcome border-t border-t-white/10 overflow-y-auto no-scrollbar flex min-h-screen items-center justify-center p-8">
        <form onSubmit={handleFormSubmit} className="pointer-events-auto fixed top-5 right-20 z-10 w-full max-w-md  mx-2
        max-[800px]:w-120
        max-[700px]:w-100
        max-[650px]:w-85
        max-[600px]:right-20 max-[600px]:w-80
        max-[500px]:w-70 max-[500px]:right-10
        max-[400px]:w-50">
          <input
            type="text"
            name="search"
            disabled={Iscounting}
            value={city}
            onChange={handleInputChange}
            placeholder="Search location..."
            className={`w-full py-2.5 pl-4.5 pr-14 rounded-full drop-shadow-lg/50 bg-linear-to-r shadow-lg text-lg focus:outline-none
              
              ${!isDarkMode 
                ? "text-white from-black/40 to-black/10 backdrop-blur-md font-bold placeholder-white" 
                : "text-black bg-white/30 backdrop-blur-md placeholder-gray-800 font-bold"
              }
              max-[600px]:text-sm`}
          />
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center z-10">
                <img
                  onClick={playAnimeClick}
                  src="/Icon/weather icon/feature/darkmode/search_white.svg"
                  alt="search icon"
                  className={`h-11 w-11 p-1.5 rounded-full drop-shadow-lg/60 bg-linear-to-bl ${isDarkMode ? "invert":""}`}
            />
           </div>
           <SimilarCity 
            count={count}
            error={error}
            onClose={() => setSuggestions([])}
            results={suggestions} 
            isDarkMode={isDarkMode} 
            onSelect={handleSelectSuggestion} 
          />
        </form>
        <button 
             onClick = {() => { playAnimeClick(); setShowNotification(true); }}
             className = "transition-transform z-50 duration-200 fixed drop-shadow-lg/20  top-20 right-4 cursor-pointer hover:scale-95 active:scale-90 \
             max-[600px]:right-5.5 \
             max-[500px]:right-0 \
             max-[400px]:right-1">
             <img src = "/Icon/weather icon/feature/darkmode/notification_white.svg"
             alt = "Notification button"
             className = {` ${isDarkMode ? "invert":""} w-13 h-13 scale-110 max-[600px]:w-11 max-[600px]:h-11 max-[400px]:w-9 max-[400px]:h-9`}/>
             {hasUnreadNotif && !isMuteNotif && (
               <>
                 <div className={`animate-ping ${notifPingColor === 'red' ? 'bg-red-500' : notifPingColor === 'yellow' ? 'bg-yellow-500' : 'bg-emerald-200'} w-4 h-4 rounded-full absolute right-0 drop-shadow-lg/50 bottom-2`}></div>
                 <div className={`${notifPingColor === 'red' ? 'bg-red-500' : notifPingColor === 'yellow' ? 'bg-yellow-500' : 'bg-emerald-400'} w-4 h-4 rounded-full absolute right-0 drop-shadow-lg/50 bottom-2 max-[400px]:w-2.5 max-[400px]:h-2.5`}></div>
               </>
             )}
        </button>

      <button 
        className = " cursor-pointer \
        hover:scale-105 active:scale-100 z-100 fixed top-5 drop-shadow-lg/30  left-25 \
        max-[600px]:left-[88%] max-[600px]:top-35 max-[600px]:scale-95 \
        max-[500px]:left-[90%] \
        max-[400px]:left-[90%] max-[400px]:top-33 max-[400px]:scale-95"
        onClick={()=>{playAnimeClick(); setShowChat(true)}}>
              <img src = "/Icon/weather icon/feature/chat.svg"
              alt = "Chatting button"
             className = {` ${isDarkMode ? "":"invert"} w-13 h-13 scale-110 drop-shadow-lg/20
               max-[600px]:w-11 max-[600px]:scale-115 max-[600px]:h-11 
               max-[400px]:w-9 max-[400px]:h-9 max-[400px]:scale-95`}/>
      </button>
       {hasUnread && (
        <>
          <div className="animate-ping bg-emerald-400 z-101 w-4 h-4 rounded-full fixed left-35 drop-shadow-lg/50 top-14 max-[600px]:top-42 max-[600px]:left-[94%] max-[500px]:left-[96.5%] max-[400px]:top-39.5"></div>
          <div className="bg-emerald-400 w-4 h-4 z-102 rounded-full fixed left-35 drop-shadow-lg/50 top-14 max-[400px]:w-2.5 max-[400px]:h-2.5 max-[600px]:top-42 max-[600px]:left-[94%] max-[500px]:left-[97%] max-[400px]:top-40"></div>
        </>
      )}


        <div className={`absolute left-20 -mt-10  top-1/6  flex flex-col gap-1 font-semibold  text-shadow-lg/20 ${isDarkMode ? "text-slate-900/80 text-shadow-black" : "text-slate-100/80 text-shadow-black"}
            max-[1100px]:left-5
          
            [@media(max-height:1000px)]:top-55
            [@media(max-height:900px)]:top-30  [@media(max-height:900px)]:scale-90  [@media(max-height:900px)]:left-5  
            max-[800px]:absolute max-[800px]:top-30 
            max-[500px]:left-10`}>
          <h1 className={`text-4xl relative flex ${isDarkMode ? "text-black" : "text-white"}
          max-[1200px]:scale-80 max-[1200px]:right-15
          max-[900px]:right-10
          max-[500px]:text-2xl 
          max-[600px]:text-3xl max-[600px]:right-10
          max-[500px]:text-[1.4rem]  max-[500px]:scale-90 max-[500px]:right-8`}>
             <img 
             alt = "Location icon"
             src ="/Icon/weather icon/feature/darkmode/location_white.svg"
              className={`relative ${ isDarkMode ? "invert": ""} w-13 h-13 mr-3
              max-[800px]:-top-2
              max-[500px]:w-6 max-[500px]:h-6 max-[500px]:scale-150 max-[500px]:top-1.5
              `}/>
            <span className = "relative top-3 ">
               {weather?.location.country_code === "" ? "Antarctica": weather?.location.city || <span className = {` ${!isDarkMode ? "bg-white":"bg-black"} px-50 py-1 rounded-sm animate-pulse durataion-400 transition-all max-[500px]:px-30`} ></span>}
                    <span className = {` text-4xl relative py-4.5 scale-90 flex drop-shadow-lg/60 text-shadow-none mt-4 bg-linear-to-t from-gray-400 via-gray-200 to-white bg-clip-text text-transparent  font-country \
                max-[900px]:text-[1.8rem] 
                max-[800px]:py-2.5 max-[800px]:text-[1.6rem]
                max-[600px]:-mx-1`}>
                  {(weather?.location.country.toLocaleUpperCase() === "N/A"? "": (weather?.location.country_code === "" ? "ANTARCTICA":weather?.location.country.toLocaleUpperCase()))
                   ||
                    <span className = {`px-20 mx-4.5  my-2 relative bottom-2.5 right-3 max-[600px]:right-6 rounded-sm animate-pulse durataion-400 transition-all ${!isDarkMode ? "bg-white":"bg-black"}`}></span>}
                    { weather?.location.country !== undefined ?
                      <img src={weather?.location.country_code !== "" ? `https://flagcdn.com/w80/${weather?.location.country_code.toLowerCase()}.png`:"/Icon/weather icon/feature/antartica_flag.svg"}
                     alt="Country Flag" 
                     className="w-14 h-14 ml-5 relative -top-2.5 object-contain rounded-[15px] \
                        max-[900px]:-top-3
                        max-[800px]:-top-4
                        max-[600px]:w-12 max-[600px]:h-12 max-[600px]:-top-3
                        max-[500px]:w-10 max-[500px]:h-10 max-[500px]:-top-2.5" 
                      /> 
                      :
                       <span className = {`px-8 py-5 mb-5 relative max-[500px]:right-4 rounded-sm animate-pulse durataion-400 transition-all  ${!isDarkMode ? "bg-white":"bg-black"}`}></span>
                    }
                  </span>
            </span>
          </h1>
              <p className={`text-3xl pl-15.5 flex ${isDarkMode  ? "text-slate-900" : "text-gray-50"}
              max-[900px]:text-[1.4rem]
              max-[800px]:text-[1.6rem]
            max-[500px]:text-xl max-[500px]:-mb-5 max-[500px]:relative max-[500px]:right-5.5 text-shadow-lg/20  max-[500px]:pl-9.5`}>
                It's <span className = {`drop-shadow-lg/50 text-shadow-none font-bold ml-3 flex bg-linear-to-t ${colorText} bg-clip-text text-transparent`}>{weather?.weather.climate || <span className = {`px-15 py-1 max-[500px]:px-15 rounded-sm animate-pulse durataion-400 transition-all ${!isDarkMode ? "bg-white":"bg-black"}`}></span>}
                 {weather?.weather.climate !==  undefined ?
                  <img 
                   src = {getWeatherIcon(weather?.weather.climate,weather?.weather.daytime)} 
                   className = "w-8 h-8 ml-3 relative drop-shadow-lg/20 max-[500px]:bottom-1"
                   alt = "Weather Icon"/> 
                 :
                  <span className = {`px-10 mx-3 py-2 rounded-sm animate-pulse durataion-400 transition-all ${!isDarkMode ? "bg-white":"bg-black"} `}></span>}
                  </span>
              </p>  
              <span className = {`text-3xl pl-15.5  font-bold flex py-5 ${isDarkMode ? "text-slate-300":"text-slate-300 "}
              max-[900px]:text-[1.5rem] 
              max-[800px]:text-[1.6rem]
               max-[500px]:text-xl  max-[500px]:relative max-[500px]:right-5.5 text-shadow-lg/20 max-[500px]:top-2 max-[500px]:pl-9.5`}>
                  <span className ={` mr-2  ${isDarkMode ? "text-black":"text-white"}`}>Level: </span>
                  { weather?.level ?
                    <span className={`drop-shadow-lg/50 text-shadow-none bg-linear-to-t ${colorText} bg-clip-text text-transparent`}>{weather?.level}</span>
                    :
                    <span className = {`px-20 py-1  rounded-sm animate-pulse durataion-400 transition-all ${!isDarkMode ? "bg-white":"bg-black"}`}></span>}
                {LevelIcon &&  (<img src={LevelIcon}  alt = "level status icon" className = "ml-2.5  w-8 h-8 drop-shadow-lg/40 max-[500px]:pb-1 "/>)}
                
                </span>
          <h1 className={`text-[9rem] px-5 relative -top-15 mx-7 mb-15 mt-10 flex text-nowrap drop-shadow-lg/50 text-shadow-none bg-linear-to-t ${colorText}  bg-clip-text text-transparent 
                  max-[1100px]:text-[7rem]
                  max-[1000px]:text-[6rem]
                  max-[900px]:text-[4.5rem] max-[900px]:ml-9
                  max-[800px]:text-[5rem]
                  max-[500px]:text-[4.2rem] max-[500px]:m-2 max-[500px]:-top-8 max-[500px]:right-5`}>
                    {isCelsius ? (weather?.temperature.celsius === undefined ? (<span className = {`px-30 py-15 m-5 rounded-sm animate-pulse durataion-400 transition-all ${!isDarkMode ? "bg-white":"bg-black"}`} />):weather?.temperature.celsius.toFixed(1) + " " + "°C")
                    :
                    weather?.temperature.fahrenheit === undefined ? (<span className = {`px-30 py-15 m-5 rounded-sm animate-pulse durataion-400 transition-all ${!isDarkMode ? "bg-white":"bg-black"}`} />)
                    :
                    (isfarh ? weather?.temperature.fahrenheit.toFixed(1) + " " + "°F"
                    :
                    weather?.temperature.kelvin.toFixed(1) + " °K")}
          </h1>
         <div className= "block px-15 text-nowrap relative text-3xl -top-30 \
         max-[500px]:px-0 max-[500px]:-top-10">
              <h1 className={`text-4 mb-3 text-nowrap ${isDarkMode ? "text-black" : "text-white"}\
              max-[1000px]:text-[1.2rem]
              max-[450px]:text-xl`}>
                {weather?.datetime.full_date}
              </h1>
              <h1 className={`text-3xl flex  ${isDarkMode ? "text-black" : "text-white"}
              max-[1000px]:text-[1.2rem]
              max-[500px]:text-xl`}>
                {liveClock || <span className = {`px-20 py-1 rounded-sm animate-pulse durataion-400 ${!isDarkMode ? "bg-white":"bg-black"} transition-all `}></span>}
                <p className = {`text-3xl relative left-5 ${isDarkMode  ? "text-black" : "text-gray-50"}
              max-[1000px]:text-[1.2rem]
               max-[500px]:mb-3 max-[500px]:text-xl  text-shadow-lg/20  max-[500px]:pl-1.5`}>{weather?.weather.daytime}
                </p>
                {
               weather?.weather.daytime !== undefined ?
              <img
               src = {(weather?.weather.daytime.toLowerCase().includes("night") ? "/Icon/weather icon/feature/darkmode/whitemoon.svg":"/Icon/weather icon/feature/darkmode/light_white.svg")}
                className = {`w-9 h-9 ml-8 drop-shadow-lg/20 relative max-[500px]:pb-2 max-[1000px]:bottom-2 \
                max-[500px]:bottom-0 max-[500px]:ml-5 max-[400px]:bottom-0.5 ${isDarkMode ? "invert":""}`}
                alt = "Mode icon"/>
                : 
                <span className = {` ${!isDarkMode ? "bg-white":"bg-black"} px-10 py-4 rounded-sm animate-pulse durataion-400 transition-all`}/>
               }
              </h1>
          </div>  
        </div>

      <button disabled={count !== 0} type = "button" onClick={handleStarClick}>
          <img 
          alt = "Favorite Star icon"
            src={(isStarred ? "/Icon/weather icon/feature/add_favorite.svg" : "/Icon/weather icon/feature/daymode/daymode_favorite.svg")} 
            className={`fixed top-4 z-50 right-5 cursor-pointer ${!isDarkMode && !isStarred ? "invert":""} ? w-12 h-12 \
            max-[500px]:w-10 max-[500px]:h-10 max-[500px]:top-5.5 max-[500px]:right-1`}
        
          />
        </button>
       <div className ={`absolute top-40 right-2 cursor-move rounded-2xl w-120 h-150 ${!isDarkMode ? "bg-black/20":"bg-white/20"}  backdrop-blur-sm
    
        max-[900px]:overflow-y-hidden  max-[900px]:top-150  max-[900px]:w-150 max-[900px]:left-20 
        max-[600px]:top-130 max-[600px]:left-10 max-[600px]:w-120
        max-[500px]:left-0 max-[500px]:top-120 max-[400px]:top-110
     
        ${!isForecastOn ? "showForecast":"hideForecast "}
      `}>
            <div className = "absolute no-scrollbar overflow-y-auto left-2  top-0  pl-5 h-full">
                <WeatherMap 
                    isLocalHour = {islocalHour}
                    isWindySecond={isWindySecond}
                    isCelsius = {isCelsius}
                    isKelvin={isKevin}
                    isfarh= {isfarh} 
                    isKm={isKm}
                    isMile={isMile}
                    weather={weather}
                    isDarkMode={isDarkMode}
                    lat={ searchCoord.lat || favCoord.lat || mapCoord.lat || Coord.lat}
                    lon={ searchCoord.lon || favCoord.lon || mapCoord.lon || Coord.lon}
                    cityName={city}
                    />         
          </div>
        </div>
      </main>

    )
}

export default TextWeather;