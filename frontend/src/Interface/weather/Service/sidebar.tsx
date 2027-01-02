import React from "react"
import { playButtonSound} from "../../../Effect_Service/Effect/sound_effect";
import { WeatherMusicPlay } from "../../../Effect_Service/Effect/background_music";
import { ALL_TRACKS } from "../Music/music";
export interface SideBarProp{
    open: boolean;
    isMeter: boolean;
    isKm: boolean;
    isMile: boolean;
    isWindySecond: boolean;
    isDarkMode: boolean;
    isfarh: boolean;
    isKevin: boolean
    isCelsius: boolean;
    islocalHour: boolean
    isForecastOn : boolean
    isEffectOn: boolean;
    isMusicStart: boolean;
    random: boolean;
    volume: number;
    showLogoutModal: boolean;
    Loop: boolean;
    username: string;
    settingsRef:   React.RefObject<HTMLDivElement | null>; 
    profile_user: string;
    settingClick: boolean;
    currentMusic: string;
    audioRef: React.RefObject<HTMLAudioElement | null>; 
    scrollDistance: number;
    textRef: React.RefObject<HTMLSpanElement | null>; 
    textContainerRef: React.RefObject<HTMLParagraphElement | null>; 
    logouting: boolean;
    isDarkmodeSaving: boolean;
    isEffectActive: boolean;
    toggleSidebar: ()=> void;
    closeSidebar: ()=> void;
    handleMeassureClick: ()=> void;
    handleForecastClick: ()=> void;
    handleTemperatureClick: ()=> void;
    handleWindySpeedClick: () => void;
    handleHourClick: () => void;
    handleModeClick: ()=> void;
    handleOpenHistory: () => void;
    handleMusicClick: () => void;
    handleChangeMusic: () => void;
    handleSettingClick: (e: React.MouseEvent)=> void;
    handleEffectClick: () => void;
    setShowFeedback: (value:boolean) => void;
    setShowSummary: (value:boolean) => void
    setSettingClick:(value:boolean) => void;
    setShowLogoutModal:(value:boolean) => void;
    setShowPersonalInfo: (value:boolean) => void;
    setCurrentMusic:(value:string) => void;
    handleDeclineButton: () => void;
    handleConfirmLogout:()=> void;



}




const SideBarElement:React.FC<SideBarProp> = ({
    closeSidebar,toggleSidebar,handleForecastClick,handleSettingClick,handleTemperatureClick,handleMeassureClick,handleEffectClick,setShowFeedback,
    handleHourClick,handleWindySpeedClick,handleModeClick,handleOpenHistory,handleChangeMusic,handleMusicClick,setShowSummary,setSettingClick,
    setShowLogoutModal,setShowPersonalInfo,setCurrentMusic,handleConfirmLogout,handleDeclineButton,
    isDarkMode,isCelsius,isfarh,isKevin,open,isWindySecond,isMeter,isKm,isMile,isForecastOn,islocalHour,isEffectOn,volume,isMusicStart,Loop,isDarkmodeSaving
    ,random,profile_user,username,scrollDistance,isEffectActive,settingsRef,currentMusic,audioRef,textRef,settingClick,textContainerRef,showLogoutModal,logouting
})=>{
    

    return (
    <>
        <button
        type="button"
        onClick={toggleSidebar}
        className={`fixed top-5 left-5 z-50 flex h-12 w-12 cursor-pointer flex-col items-center justify-center rounded-lg  
          max-[400px]:h-10 max-[400px]:w-10 max-[400px]:top-4
           ${!isDarkMode ? "bg-white hover:bg-gray-400":"bg-black hover:bg-gray-500"} backdrop-blur-md shadow-lg`}
        aria-label="Toggle menu"
      >
          <span className={`bar  ${isDarkMode ? "darkmode":""} ${open ? "open-1": ""}`} />
          <span className={`bar  ${isDarkMode ? "darkmode":""} ${open ? "open-2" : ""}`} />
          <span className={`bar  ${isDarkMode ? "darkmode":""} ${open ? "open-3" : ""}`} />
      </button>

      {/* ---------- Backdrop ---------- */}
      <button
        type="button"

        onClick={closeSidebar}
        className={`fixed inset-0 z-30 transition-opacity duration-350 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />
    
      <aside
        className={`sidebar fixed top-0 left-0 z-40  h-full -backdrop-blur-[1px] w-72 ${!isDarkMode ? "bg-black/50 drop-shadow-lg/20 drop-shadow-gray-500":"bg-white/50 backdrop-blur-[2px]  font-bold text-black  drop-shadow-lg/90"}  p-6  rounded-tr-[5%] rounded-br-[5%] ${
          open ? "translate-x-0" : "-translate-x-full"} 
          max-[400px]:w-60 max-[400px]:text-[0.8rem] max-[400px]:border
        `}
      >
        <div className= {`flex mb-10 -right-3 mt-20 text-[1.2em]  font-extrabold text-nowrap ${!isDarkMode ? "text-white":"text-black"} max-[400px]:mt-15 max-[400px]:text-[1rem] relative max-[400px]:-right-2 `}>
          <span className="animate-[spin_2s_linear_infinite] -left-1  transition-all duration-400 absolute">☀</span>
          <h2 className="ml-6 border-b-2   border-dashed text-linear-to-r from-cyan-400 to-blue-600">
            Weather Application
          </h2>
        </div>
        <div className="flex flex-col gap-1 text-lg overflow-y-auto overflow-x-hidden pl-1 no-scrollbar h-full">
          <span className = {` flex text-xl border-dashed  font-bold mb-5 border-b-5 pb-2 justify-center ${!isDarkMode ? "text-white":"text-black "} `}>Preference
             <img 
               alt = "preference settings"
                src = "/Icon/weather icon/feature/darkmode/preference_white.svg"
                className = {`ml-1.5 w-7 h-7 animate-[spin_2s_linear_infinite] transition-all duration-800 ${isDarkMode ? "invert":""}`}
             />
          </span>
          <span className={` font-bold flex ${!isDarkMode ? "text-white":"text-black"} `}>Forecast <span className={`${isDarkMode ? "text-slate-900":"text-slate-400"} text-3xl relative -top-0.5`}>/</span>Map
               <img 
               alt = "forecast icon"
               src = {!isDarkMode ? "/Icon/weather icon/feature/darkmode/forecast_white.svg":"/Icon/weather icon/feature/daymode/forecast_black.svg"}
              className = {`${isDarkMode ? "w-10 h-10 pb-2.5 ml-0.5":"w-7 h-7 ml-2"}  `}/>
          </span> 
          <div onClick={handleForecastClick} className= "relative flex  cursor-pointer w-35 my-5 items-center justify-center rounded-full bg-gray-600  shadow-inner">
                  <div className = {`absolute h-9 w-17 rounded-full  from-cyan-400 to-blue-500  shadow-md drop-shadow-lg/90 transition-transform duration-500 ease-in-out ${isForecastOn ? "-translate-x-8 bg-linear-to-r":"translate-x-8 bg-linear-to-l"}`}/>
                  <div className = {`relative left-3 z-10 flex w-0.5items-center justify-center py-2 font-bold transition-colors  ${isForecastOn ? "text-white":"text-gray-400 text-shadow-gray-900 text-shadow-lg/80"}`}>ON</div>
                  <div className={`relative left-3 z-10 flex w-1/2 items-center ml-5 justify-center py-2 font-bold transition-colors  ${!isForecastOn ? 'text-white' : 'text-gray-400 text-shadow-gray-900 text-shadow-lg/80'}`}>OFF</div>
          </div>  
          <span className={` font-bold flex ${!isDarkMode ? "text-white":"text-black"} `}>Temperature 
               <img 
               alt= "temperature icon"
               src = "/Icon/weather icon/feature/darkmode/temperature_white.svg"
              className = {`${isDarkMode ? "invert":""} w-10 h-10 pb-3 ml-1.5`}/>
          </span>
         <div onClick={handleTemperatureClick} className="relative flex py-3 cursor-pointer w-40 my-5 items-center justify-between px-2 rounded-full bg-gray-600 shadow-inner">
              <div className={`absolute h-9 w-11 rounded-full from-cyan-400 to-blue-500 drop-shadow-lg/90 shadow-md transition-transform duration-500 ease-in-out 
                ${isCelsius ? "translate-x-0 bg-linear-to-r" : isfarh ? "translate-x-12 bg-linear-to-r" : "translate-x-25 bg-linear-to-r"}`} />
              {/* អក្សរ C° */}
              <div className={`relative z-10 w-10 text-center font-bold transition-colors ${isCelsius ? "text-white" : "text-gray-400 text-shadow-lg/80"}`}>°C</div>            
              {/* អក្សរ F° */}
              <div className={`relative z-10 w-10 text-center font-bold transition-colors ${isfarh ? "text-white" : "text-gray-400 text-shadow-lg/80"}`}>°F</div>
              {/* អក្សរ K */}
              <div className={`relative z-10 w-10 text-center font-bold transition-colors ${isKevin ? "text-white" : "text-gray-400 text-shadow-lg/80"}`}>°K</div>
            </div>
              <span className={` font-bold flex ${!isDarkMode ? "text-white":"text-black"} `}>Meassure
                  <img src = "/Icon/weather icon/feature/darkmode/meassure_white.svg"
                  className = {`${isDarkMode ? "invert":"" } w-10 h-10 pb-3 ml-1.5`} 
                  alt = "Meassure Icon"/>
              </span>
         <button onClick={handleMeassureClick} className="relative flex py-3 cursor-pointer w-40 my-5 items-center justify-between px-2 rounded-full bg-gray-600 shadow-inner">
              <div className={`absolute h-9 w-11 rounded-full from-cyan-400 to-blue-500 drop-shadow-lg/90 shadow-md transition-transform duration-500 ease-in-out 
                ${isKm ? "translate-x-0 bg-linear-to-r" : isMeter ? "translate-x-12 bg-linear-to-r" : "translate-x-25 bg-linear-to-r"}`} 
              />    
              {/* អក្សរ C° */}
              <div className={`relative z-10 w-10 text-center font-bold transition-colors ml-0.5 ${isKm ? "text-white" : "text-gray-400 text-shadow-lg/80"}`}>Km</div>
              
              {/* អក្សរ F° */}
              <div className={`relative z-10 w-10 text-center font-bold transition-colors ${isMeter ? "text-white" : "text-gray-400 text-shadow-lg/80"}`}>M</div>
              
              {/* អក្សរ K */}
              <div className={`relative z-10 w-10 text-center font-bold transition-colors ${isMile ? "text-white" : "text-gray-400 text-shadow-lg/80"}`}>Mi</div>
          </button>
             <span className = {` font-bold flex ${!isDarkMode ? "text-white":"text-black"} `}>Windy Speed
              <img src = "/Icon/weather icon/feature/darkmode/wind_white.svg"
              className = {` ${isDarkMode ? "invert":""} w-8 h-8 ml-2 pb-1`}
              alt = "Windy Icon"/>
            </span>

             <button  onClick={handleWindySpeedClick} className= "relative flex cursor-pointer w-35 my-5 items-center justify-center rounded-full bg-gray-600  shadow-inner">
                  <div className = {`absolute h-9 w-17 rounded-full  from-cyan-400
                    to-blue-500  shadow-md drop-shadow-lg/90 transition-transform duration-500 ease-in-out ${isWindySecond ? "-translate-x-8 bg-linear-to-r":"translate-x-8 bg-linear-to-l"}`}/>
                  <div className = {`relative left-3 z-10 flex w-0.5  items-center justify-center py-2 font-bold transition-colors  ${isWindySecond ? "text-white":"text-gray-400 text-shadow-gray-900 text-shadow-lg/80"}`}>Second</div>
                  <div className={`relative left-6 z-10 flex w-1/2 items-center ml-5 justify-center py-2 font-bold transition-colors  ${!isWindySecond ? 'text-white' : 'text-gray-400 text-shadow-gray-900 text-shadow-lg/80'}`}>Hour</div>
             </button>
          
            <span className = {` font-bold flex ${!isDarkMode ? "text-white":"text-black"} `}>Hours
              <img src = "/Icon/weather icon/feature/darkmode/time_white.svg"
              className = {`${isDarkMode ? "invert":""} w-8 h-8 ml-2 pb-1`}
              alt = "Clock Icon"/>
            </span>

             <div onClick={handleHourClick} className= "relative flex cursor-pointer w-35 my-5 items-center justify-center rounded-full bg-gray-600  shadow-inner">
                  <div className = {`absolute h-9 w-17 rounded-full  from-cyan-400
                    to-blue-500  shadow-md drop-shadow-lg/90 transition-transform duration-500 ease-in-out ${islocalHour ? "-translate-x-8 bg-linear-to-r":"translate-x-8 bg-linear-to-l"}`}/>
                  <div className = {`relative left-3 z-10 flex w-0.5  items-center justify-center py-2 font-bold transition-colors  ${islocalHour ? "text-white":"text-gray-400 text-shadow-gray-900 text-shadow-lg/80"}`}>24H</div>
                  <div className={`relative left-6 z-10 flex w-1/2 items-center ml-5 justify-center py-2 font-bold transition-colors  ${!islocalHour ? 'text-white' : 'text-gray-400 text-shadow-gray-900 text-shadow-lg/80'}`}>12H</div>
             </div>    
          <span className = {` font-bold flex ${!isDarkMode ? "text-white":"text-black"} `}>Mode
               <img
               alt = "Sunlight icon"
               src =  "/Icon/weather icon/feature/darkmode/light_white.svg"
              className = {`${isDarkMode ? "invert":""} w-10 h-10 pb-3 ml-1`}/>
          </span>     
           <button type = "button" disabled={isDarkmodeSaving} onClick={handleModeClick} className= "relative flex cursor-pointer w-35 my-5 p-3 items-center justify-center rounded-full bg-gray-600  shadow-inner">
                  <div className = {`absolute h-9 w-17 rounded-full  
                     shadow-md drop-shadow-lg/90 p-5 transition-transform duration-500 ease-in-out 
                     ${isDarkMode ? "-translate-x-8 bg-linear-to-r  from-cyan-400 to-blue-600":"translate-x-8 bg-linear-to-l  from-black/80 via-white/5 to-black/90"}`}
                     />           
                    <img src ="/Icon/weather icon/feature/darkmode/light_white.svg" className = {`${!isDarkMode ? "invert":""} w-7 h-7 z-20 mr-8`} alt= "Daymode Icon"/>
                    <img src ="/Icon/weather icon/feature/daymode/darkmoon.svg" className = {`w-7 h-7 z-20 ${!isDarkMode ? "invert":""}`} alt= "Darkmode Icon" />
            </button>
          <span className ={` font-bold flex  my-10 ${!isDarkMode ? "text-white":"text-black"} `}>Favorite
               <img
               alt= "Yellow Star"
               src = "/Icon/weather icon/feature/add_favorite.svg"
              className = "w-10 h-10 pb-3 ml-1" />
               <button  className = "cursor-pointer transition-all duration-300" onClick={handleOpenHistory}  type = "button">
                    <img src = "/Icon/weather icon/feature/darkmode/history_white.svg"
                    alt= "History Icon"
                    className = {`w-8 h-8 pb-0  relative left-20 top-0
                    ${isDarkMode ? "invert":""}
                    active:scale-90 hover:scale-95
                    max-[400px]:left-9`}/>
                </button>
          </span>   
             <span className ={` font-bold flex ${!isDarkMode ? "text-white":"text-black"} `}>Music
                  <img
                  alt = "Music icon"
                   src ="/Icon/weather icon/feature/darkmode/music_white.svg"
                  className = {` ${isDarkMode ? "invert":""} w-8 h-8 ml-2  pb-1`}/>
            
                  <button  className = "cursor-pointer transition-all duration-300" onClick={handleChangeMusic} type = "button">
                    <img 
                    alt = "Switch icon"
                    src = "/Icon/weather icon/feature/darkmode/change_music_white.svg"
                    className = {`w-8 h-8 pb-0  relative left-25 -top-0.5
                      ${isDarkMode ? "invert":""}
                    active:scale-90 hover:scale-95
                    max-[400px]:left-14`}/>
                  </button>
             </span>     
                  <div onClick={handleMusicClick} className= "relative flex cursor-pointer w-35 my-5 items-center justify-center rounded-full bg-gray-600 shadow-inner">
                    <div className = {`absolute h-9 w-17 rounded-full  from-cyan-400 to-blue-500 drop-shadow-lg/90 shadow-md transition-transform duration-500 ease-in-out ${isMusicStart ? "-translate-x-8 bg-linear-to-r":"translate-x-8 bg-linear-to-l"}`}/>
                    <div className = {`relative left-3 z-10 flex w-0.5  items-center justify-center text-[0.95rem] py-2.5 font-bold transition-colors ${isMusicStart? "text-white":"text-gray-400 text-shadow-lg/80"}`}>ON</div>
                    <div className={`relative left-6 z-10 flex w-1/2  items-center ml-5 text-[0.95rem] justify-center py-2 font-bold transition-colors  ${!isMusicStart ? 'text-white' : 'text-gray-400 text-shadow-gray-900 text-shadow-lg/80 '}`}>OFF</div>
                    <WeatherMusicPlay
                      volume={volume}
                      play={isMusicStart}
                      random={random}
                      track={currentMusic}
                      loop={Loop}
                      tracks={ALL_TRACKS.map((t) => t.path)
                      }
                       onNext={setCurrentMusic} 
                       audioRef = {audioRef}
                       />
                </div>
            <span className = {` font-bold flex ${!isDarkMode ? "text-white":"text-black"} `}>Sound Effects
                    <img 
                    alt = "Volume icon"
                    src = {isEffectOn ? 
                      "/Icon/weather icon/feature/darkmode/muted_white.svg"
                      :
                     "/Icon/weather icon/feature/darkmode/unmuted_white.svg"
                    }
                    className = {` 
                     ${!isEffectOn && isDarkMode  ? "invert":""} 
                     ${isEffectOn && isDarkMode ? "invert":""}
                     -top-0.5 relative pl-1 ml-1 w-9 pb-1.5 h-9`}
                    />              
            </span>
             <button type="button" disabled={isEffectActive} onClick={handleEffectClick} className= "relative flex cursor-pointer w-35 my-5 items-center justify-center rounded-full bg-gray-600  shadow-inner">
                  <div className = {`absolute h-9 w-17 rounded-full  from-cyan-400
                    to-blue-500  shadow-md drop-shadow-lg/90 transition-transform duration-500 ease-in-out ${isEffectOn ? "-translate-x-8 bg-linear-to-r":"translate-x-8 bg-linear-to-l"}`}/>
                  <div className = {`relative left-3 z-10 flex w-0.5  items-center justify-center py-2 font-bold transition-colors  ${isEffectOn ? "text-white":"text-gray-400 text-shadow-gray-900 text-shadow-lg/80"}`}>ON</div>
                  <div className={`relative left-6 z-10 flex w-1/2 items-center ml-5 justify-center py-2 font-bold transition-colors  ${!isEffectOn ? 'text-white' : 'text-gray-400 text-shadow-gray-900 text-shadow-lg/80'}`}>OFF</div>
             </button>   
         

              <span className={`flex  justify-center border-t-5 border-dashed pt-5 font-bold text-xl text-center  ${!isDarkMode ? "text-white":"text-black"} `}>About
                    <img 
                    alt = "Book icon"
                    src = "/Icon/weather icon/feature/darkmode/about_white.svg"
                    className = {`${isDarkMode ? "invert":""} pl-1 w-7 h-7`}
                    />              
              </span>
                <div className = "mt-5 font-bold gap-4 flex justify-around max-[400px]:text-sm">
                
                        <button 
                         onClick={() => { playButtonSound(); setShowSummary(true); }}
                        className = {`transition-all cursor-pointer duration-400 block text-center px-9 py-3 rounded-[10px] border-b-8 \
                          ${!isDarkMode ? " bg-linear-to-tl from-blue-400 via-cyan-300 border-blue-900 to-blue-600  shadow-lg/50 hover:shadow-blue-600 active:shadow-blue-600 text-black":" shadow-lg/50 hover:shadow-blue-600 active:shadow-blue-600 bg-linear-to-tl from-black/90 via-gray-600 to-black border-gray-900 text-white"} \
                        hover:border-b-7 hover:translate-y-1  \
                        active:border-b-0 active:text-blue-200 active:translate-y-2`}>Summary</button>
                      
                  </div>
                   <span className={`flex justify-center  border-t-5 border-dashed pt-5 font-bold text-xl text-center mt-10  ${!isDarkMode ? "text-white":"text-black"} `}>Contact
                        <img 
                        alt = "Book icon"
                        src = "/Icon/weather icon/feature/darkmode/contact_white.svg"
                        className = {`pl-1 relative bottom-0.5 left-1 w-8 h-8 drop-shadow-lg/20 ${isDarkMode ? "invert":""}`}
                        />       
                     </span>      
                   <div className = "mt-5 font-bold gap-4 mb-70  relative left-10 block justify-around max-[400px]:text-sm max-[400px]:left-7">
                    <button 
                        onClick={() => { playButtonSound(); setShowFeedback(true); }}
                        className = {`transition-all duration-400 block text-center px-10 py-3 rounded-[10px] border-b-8 \            
                        ${!isDarkMode ? " bg-linear-to-tl from-blue-400 via-cyan-300 border-blue-900 to-blue-600  shadow-lg/50 hover:shadow-blue-600 active:shadow-blue-600 text-black":" shadow-lg/50 hover:shadow-blue-600 active:shadow-blue-600 bg-linear-to-tl from-black/90 via-gray-600 to-black border-gray-900 text-white"} \
                        hover:border-b-7 hover:translate-y-1  \
                        active:border-b-0 active:text-blue-200 active:translate-y-2`}>Feedback</button>
                  </div>     
        </div>
        {/* User Profile & Settings Container */}
        <div ref={settingsRef} className={`absolute drop-shadow-lg/60 z-100 block px-4 py-4  rounded-[15px] bottom-0 w-65 right-4 text-md ${isDarkMode ? "text-black bg-white":"text-white bg-gray-900"}
        max-[400px]:w-[90%] `}>
          <div className="flex items-center">
            <img
              src={        
             !profile_user ?
            (!isDarkMode  ? "/Icon/weather icon/feature/darkmode/profile_white.svg":"/Icon/weather icon/feature/daymode/profile_black.svg")
            :
            profile_user
          }  
            className= {`  relative rounded-full border-3  drop-shadow-lg/20 top-0 object-contain w-12 border-solid border-cyan-400/80 h-12 mr-3 mb-1 `}
            alt="User profile" /> 
          <p ref={textContainerRef} className="w-full overflow-hidden whitespace-nowrap">

              <span
                ref={textRef}
                className="font-bold inline-block"
                style={
                  scrollDistance > 0
                    ? {
                        animation: `scroll-marquee 10s linear infinite`,
                        ['--scroll-amount' as any]: `${scrollDistance + 40}px`, // បន្ថែមចន្លោះ
                      }
                    : {}
                }
              >
                {username}
              </span>
              {scrollDistance > 0 && (
                <span
                  className="font-bold inline-block ml-8"
                  style={{
                    animation: `scroll-marquee 10s linear infinite`,
                    ['--scroll-amount' as any]: `${scrollDistance + 40}px`,
                  }}
                >
                  {username}
                </span>
              )}

            </p>
            <img 
              onClick={handleSettingClick}
              src= "/Icon/weather icon/feature/darkmode/setting_white.svg"
              className= {`${isDarkMode ? "invert":""} w-6 h-6 relative top-0.1 left-1 ml-auto transition-all duration-500 animate-[spin_2s_linear_infinite]  cursor-pointer hover:scale-90 active:scale-80`}
              alt="settings"
            />
          </div>

          {/* ---------- Settings Popup Menu ---------- */}
          <div className={`settings-popup absolute bottom-11 left-55 z-45 ${!isDarkMode ? "bg-black text-white border-gray-800":"bg-white text-black border-gray-200"} w-52 text-left p-3 text-lg font-bold rounded-[15px] border-2 drop-shadow-lg/10 ${settingClick ? "open" : ""}
          max-[400px]:left-45 max-[400px]:w-40  max-[500px]:text-[0.8rem]`}>
            <ul className="space-y-1">
              <div 
                onClick={(e) => { e.stopPropagation(); setSettingClick(false); setShowLogoutModal(true); }} 
                className= {`flex items-center px-3 py-2 rounded-[10px] ${isDarkMode ? "hover:bg-gray-400 active:bg-gray-400 ":"hover:bg-gray-700 active:bg-gray-700" } cursor-pointer`}
              >
                <img src="/Icon/weather icon/feature/logout.svg" className="w-5 h-5 mr-2" alt="logout" />
                <li className="text-red-500 list-none">Logout</li>
              </div>  
              <div 
                onClick={(e) => { e.stopPropagation(); setSettingClick(false); setShowPersonalInfo(true); }}
                className={`flex items-center text-nowrap px-3 py-2 rounded-[10px] ${isDarkMode ? "hover:bg-gray-400 active:bg-gray-400 ":"hover:bg-gray-700 active:bg-gray-700" } cursor-pointer
                max-[500px]:text-[0.8rem]`}
              >
                <img 
                src= "/Icon/weather icon/feature/darkmode/detail_white.svg" className= {` ${isDarkMode ? "invert":""} w-5 h-5 mr-2 `} alt="detail" />
                <li className="list-none">Personal Info</li>
              </div> 
            </ul>
          </div>
        </div>
      </aside>
        {/* ---------- Logout Modal ---------- */}
        {showLogoutModal && (
          <div className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity">
            <div className={`p-8 rounded-2xl shadow-2xl max-w-lg w-full mx-4 ${isDarkMode ? "bg-white text-black" : "bg-black text-white"} border border-white/10`}>
              <h3 className="text-xl block font-bold mb-6 text-center
              max-[700px]:text-lg">
                Are you sure you want to logout your own account?
                <picture>
                    <source srcSet="/Background/feature/weather/avif/suprise_girl.avif" type="image/avif" />
                    <source srcSet="/Background/feature/weather/webp/suprise_girl.webp" type="image/webp" />
                    <img 
                      src="/Background/feature/weather/webp/not_found.webp" 
                      alt="anime girl question mark" 
                      className="w-30  opacity-80 relative drop-shadow-lg/20  drop-shadow-blue-400 top-5 scale-120 left-[35%] h-30 object-contain 
                      max-[500px]:left-[30%]" 
                    />
              </picture>
                <span className = "block text-red-500 my-2 text-sm">
                Your data still contain in our database so it cannot be vanishing!
                </span>
              </h3>
              <div className="flex justify-center cursor-pointer gap-20">
                <button 
                  disabled={logouting}
                  onClick={handleConfirmLogout}
                  className=" px-8 py-2 rounded-xl bg-red-600 border-b-8 border-red-900   text-white font-bold transition-all duration-300 active:scale-95
                  hover:bg-red-500 hover:border-b-7 hover:translate-y-1
                  active:border-b-0 active:text-blue-500 active:translate-y-2
                  disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {logouting ? "Working...":"Yes"}
                </button>
                <button 
                  onClick={handleDeclineButton}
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
    </>      
    )
}

export default SideBarElement;