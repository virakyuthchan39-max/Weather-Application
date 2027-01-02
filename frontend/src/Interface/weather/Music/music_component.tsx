import { RefObject,Fragment } from 'react';
import AudioVisualizer from './music_visualizer'; 
import { playAnimeClick} from '../../../Effect_Service/Effect/sound_effect';
import { VibeCueDisplay } from './music_text';
import { EDM,Musician,JAPANESE, TRACKS, ORC } from './music_list';
import { ALL_TRACKS } from './music';
interface MusicComponentProps{
    currentTrackData: {
        id:number | undefined;
        path:string | undefined ;
        name:string | undefined; 
        background?:string 
        album: string | undefined
    };
    currentTrack:string;
    handleCloseBanner: ()=> void;
    handleHiddenClick: ()=> void;
    handleSkip: (minus:number,value:"forward" | "backward")=> void;
    setSeeking: (value:boolean) => void;
    handleSelect: (value:string)=> void;
    formatTimeMusic: (value:number)=> string;
    volumeSlide: (e:React.ChangeEvent<HTMLInputElement>)=> void
    handleMusicStart: ()=> void;
    setCurrentTime: (value:number) => void;
    randomSwitch: () => void;
    loopMusic: ()=> void;
    lrcText: string | undefined;
    isDarkMode: boolean;
    loop: boolean;
    random: boolean;
    isHide: boolean;
    iconVisible:string;
    audioRef: RefObject<HTMLAudioElement | null>
    volume: number;
    currentTime: number;
    isMusicStart:boolean
    duration: number;
    isPlaying: boolean;
    showSkipText: {
        type:string | null
    } 
    fallbackQuote: string
}
const MusicComponent:React.FC<MusicComponentProps>= ({ 
    formatTimeMusic,handleSkip,handleSelect,handleHiddenClick,setSeeking,randomSwitch,handleMusicStart,handleCloseBanner,volumeSlide,loopMusic,
    setCurrentTime,
    duration,isMusicStart,audioRef,volume,currentTrack,iconVisible,isHide,currentTrackData,isDarkMode,
    fallbackQuote,loop,lrcText,random,isPlaying,showSkipText,currentTime
})=>{

  return (
    <>    
        <div 
        onClick={(e) => e.stopPropagation()}
        className={`fixed inset-0 z-200 h-full outline-none  flex items-center justify-center backdrop-blur-[2px] ${!isDarkMode ? "bg-black":"bg-white"} transition-opacity duration-300`}>
        <div className={`animate-modal-pop w-full h-full p-6   hide-scrollbar shadow-2xl`}>
          {currentTrackData && (
              <video
                key={currentTrackData.path}
                autoPlay
                loop
                playsInline
                muted
                preload="auto"
                className={`bg-cover bg-center  opacity-95    w-full h-full absolute top-0 right-0 left-0 blur-xs drop-shadow-lg/95 drop-shadow-blue-400 -z-1 max-[500px]:blur-[1px] max-[500px]:left-0 object-cover
                  ${currentTrackData.name === "Joyful" ? "object-top-left":""}
                  ${(currentTrackData.name === "Peace of love" || currentTrackData.name === "Echoes of lumen emotional"
                  || currentTrackData.name === "Ocean Of Peace" || currentTrackData.name === "Calming" || currentTrackData.name === "We'll Be Alright (Tenki No Go)" || currentTrackData.name === "Try To Feel Alive (Portor Robinson)" ) ? "object-fill":""}
                  ${currentTrackData.name === "Motion Chill" ? "object-fill":""}
                  ${currentTrackData.name === "Night Dance (Imase)" ? "object-fill":""}
                  `}
              >
                {currentTrackData.background ? (
                  <>
                    <source src={`/Audio/Music/music_switch/${currentTrackData.background}.webm`} type="video/webm" />
                    <source src={`/Audio/Music/music_switch/${currentTrackData.background}.mp4`} type="video/mp4" />
                  </>
                ) : (
                  <>
                    <source src="/Audio/Video/webm/amano_hina.webm" type="video/webm" />
                    <source src="/Audio/Video/mp4/amano_hina.mp4" type="video/mp4" />
                  </>
                )}
                Your browser does not support the video tag.
              </video>
            )}
            <div
              className={` ${isHide ? "hideForecast":"showForecast"} absolute inset-0 -z-1 pointer-events-none h-full ${
                !isDarkMode ? "bg-black/40 " : "bg-white/20"
              }`}
            />
          <button
              onClick={handleCloseBanner}
              className="flex cursor-pointer relative left-[95%] "
            >
              <img 
              src ="/Icon/weather icon/feature/exit.svg" 
              className ={`w-10 h-10 ${!isDarkMode ? "invert":""} drop-shadow-lg/90 hover:scale-90 active:scale-80`}
              alt = "exit button"/>
            </button>
          <button
              onClick={handleHiddenClick}
              className={`${isDarkMode ? "invert":""} scale-110 flex cursor-pointer  absolute top-6 left-5`}
            >
              <img 
              src ={iconVisible}
              className = "w-8 h-8 hover:scale-90 active:scale-80  "
              alt = "Hidden button"/>
            </button>
          
              <div
                  className={`absolute transition-all
                   
                    max-[900px]:scale-90
                    max-[800px]:scale-80
                    max-[500px]:scale-70
                    max-[400px]:scale-60
                    ${
                    !isHide
                      ? "right-[60%]  top-1/2  scale-120 opacity-40 z-50 \
                      max-[2000px]:scale-170 max-[2000px]:right-[20%] \
                      max-[900px]:right-0 \
                      max-[800px]:-right-55 \
                      max-[500px]:-right-70"
                      : "left-42 top-83 scale-100 opacity-50 z-1 \
                      max-[900px]:left-38 max-[900px]:top-82 \
                      max-[800px]:top-83 \
                      max-[700px]:top-87 \
                      max-[500px]:top-90 max-[500px]:left-22 \
                      max-[400px]:left-15 \
                      "
                  }`}
                >
                        <AudioVisualizer
                          audioRef={audioRef}
                          isHide={isHide}
                          isDarkMode={isDarkMode}
                          currentTrack={currentTrack}
                        />
                    </div>
          <div className ={`${isHide ? "hideForecast":"showForecast"}  h-full`}> 
            <div className = {`flex mx-15 text-nowrap mb-3 relative left-2 \
                max-[700px]:mt-5 \
                max-[500px]:block max-[500px]:-left-5 max-[400px]:-left-10`}>
                    <h2 className={`text-2xl flex font-bold border-b-2 w-55 pb-1 relative ${isDarkMode ? "text-black":"text-white"}  text-center tracking-wider left-8`}>
                      Music Playlist
                      <img src = {!isDarkMode ? "/Icon/weather icon/feature/darkmode/music_white.svg":"/Icon/weather icon/feature/daymode/music_black.svg"} 
                      className = "w-8 h-8 ml-3 drop-shadow-lg/20"/>
                      :
                    </h2>
                    <div className="gap-10 flex absolute top-15 scale-85 -left-25 ">
                      <button onClick = {loopMusic}
                      className= {`w-10 h-10 drop-shadow-lg/20 relative cursor-pointer scale-150 bottom-0 left-20
                      transition-all duration-500 
                      hover:scale-145 active:scale-140`}>
                             <img
                                  src= "/Icon/weather icon/feature/loop.svg"
                                  alt="Loop Icon"
                                  title='Loop Music'
                                  className={`w-8 h-8  transition-colors duration-200 ${loop ? 
                                      (!isDarkMode ? "filter-[brightness(0)_saturate(100%)_invert(64%)_sepia(88%)_saturate(1532%)_hue-rotate(147deg)_brightness(96%)_contrast(96%)]":"filter-[brightness(0%)_invert(33%)_sepia(88%)_saturate(6397%)_hue-rotate(338deg)_brightness(101%)_contrast(106%)]") 
                                      :""}
                                    ${!isDarkMode ? "invert":""}`}
                              />
                        </button>
                     <button 
                            onClick={() => { playAnimeClick(); handleSkip(-5, 'backward'); }}
                            className="relative w-10 h-10 cursor-pointer scale-150 bottom-0 left-20 transition-all duration-500 hover:scale-145 active:scale-140"
                          >
                            <img
                              src="/Icon/weather icon/feature/skip_forward.svg"
                              alt="Skip Backward Icon"
                              title="Skip Backward 5s"
                              className={`w-8 h-8 rotate-180 drop-shadow-md transition-colors duration-200 ${!isDarkMode ? "invert" : ""}`}
                            />
                            {/* ✅ បង្ហាញ -5 នៅក្រោម Icon */}
                            {showSkipText.type === 'backward' && (
                              <span className={`absolute -bottom-4 left-1/2 -translate-x-1/2 text-sm font-bold ${!isDarkMode ? "text-cyan-400":"text-red-500"} animate-fadeIn`}>
                                -5
                              </span>
                            )}
                          </button>
                        <button onClick = {handleMusicStart}
                      className= {`w-10 h-10  relative cursor-pointer ${isPlaying ? "scale-140 hover:scale-135 active:scale-130":"scale-110 hover:scale-105  active:scale-100"} bottom-0 left-20 
                      transition-all duration-500`}>
                             <img
                                  src= {!isPlaying ? `/Icon/weather icon/feature/play_button.svg`: `/Icon/weather icon/feature/pause_button.svg`}
                                  alt="Play/Pause Icon"
                                  title='Play/Pause Music'
                                  className={`w-8 h-8  drop-shadow-md transition-colors duration-200 ${!isDarkMode ? "invert":""}`}
                              />
                        </button>
                      <button 
                            onClick={() => { playAnimeClick(); handleSkip(5, 'forward'); }}
                            className="relative w-10 h-10 cursor-pointer scale-150 bottom-0 left-20 transition-all duration-500 hover:scale-145 active:scale-140"
                          >
                            <img
                              src="/Icon/weather icon/feature/skip_forward.svg"
                              alt="Skip Forward Icon"
                              title="Skip Forward 5s"
                              className={`w-8 h-8 drop-shadow-md transition-colors duration-200 ${!isDarkMode ? "invert" : ""}`}
                            />
                            {/* ✅ បង្ហាញ +5 នៅក្រោម Icon */}
                            {showSkipText.type === 'forward' && (
                              <span className={`absolute -bottom-4 left-1/2 -translate-x-1/2 text-sm font-bold  ${!isDarkMode ? "text-cyan-400":"text-red-500"} animate-fadeIn`}>
                                +5
                              </span>
                            )}
                          </button>
                      <button  onClick = {randomSwitch}
                      className= {`w-10 h-10 rounded-xl drop-shadow-lg/20 relative cursor-pointer bottom-0 scale-120  left-18
                        transition-all duration-500
                        hover:scale-115 active:scale-110`}>
                        <img
                            src= "/Icon/weather icon/feature/randomize_button.svg"
                            alt="Randomize Icon"
                            className={`w-8 h-8  ${random ?
                               (!isDarkMode ? "filter-[brightness(0)_saturate(100%)_invert(64%)_sepia(88%)_saturate(1532%)_hue-rotate(147deg)_brightness(96%)_contrast(96%)]":"filter-[brightness(0%)_invert(33%)_sepia(88%)_saturate(6397%)_hue-rotate(338deg)_brightness(101%)_contrast(106%)]")
                              :""} 
                            ${!isDarkMode ? "invert":""}`}
                            title='Randomize Music'
                        />
                      </button>
                  </div>
              </div>
              <div className = "mb-10 w-sm mt-10 flex top-8 relative left-13 \
                  max-[500px]:left-2 max-[500px]:w-92.5 max-[500px]:mt-15 \
                  max-[400px]:-left-6 max-[400px]:w-85 max-[400px]:scale-90">
                  <img src = {volume !== 0  ? "/Icon/weather icon/feature/darkmode/muted_white.svg"
                :    
                  "/Icon/weather icon/feature/darkmode/unmuted_white.svg"
                  }
                  className = {`
                  ${(isDarkMode && volume !== 0 ) ? "invert":""}
                   ${(isDarkMode && volume === 0) ? "invert":""}
                    w-15 h-15 relative max-[500px]:left-2 max-[400px]:left-4`}/>
                  <input type = "range" min="0" max="100" value={volume} onChange={volumeSlide}
                    className = {`flex-1 mr-2 ml-5 relative top-0.5 cursor-pointer focus:outline-none  ${!isDarkMode ? "accent-blue-400":"accent-red-500"} max-[400px]:left-0`}/>
                  <span className = {`  ${!isDarkMode ? "text-cyan-400":"text-red-500"} text-md relative top-1 font-welcome font-bold max-[400px]:absolute max-[450px]:right-10 max-[450px]:-top-3 max-[400px]:right-0`}>{volume}%</span>
                </div>  
                <div className = " mb-10 w-sm  mt-10 flex relative left-15 \
                  max-[650px]:mb-20 max-[550px]:mb-25 \
                  max-[500px]:left-5 \
                  max-[400px]:-left-1 max-[400px]:w-95 max-[400px]:scale-88">
                    {ALL_TRACKS.map((track:any) =>
                      currentTrack === track.path ? (
                        <Fragment key ={track.id}>
                          <picture  key={track.id}>
                                <source srcSet = {`/Background/feature/music/avif${track.album}.avif`} type="image/avif"/>
                                <source srcSet = {`/Background/feature/music/webp${track.album}.webp`} type="image/webp"/>
                                <img
                                src={`/Background/feature/music/webp${track.album}.webp`}                                     
                                className={`w-20 h-20 rounded-full object-cover opacity-90 relative right-5 scale-90
                                          border-4 border-sky-400/40 drop-shadow-sm
                                          ${(track.id === 3 && track.name === "Calming" ) ? "object-bottom-right":""}
                                          ${ !isDarkMode ? "drop-shadow-blue-500":"drop-shadow-red-400"}
                                          animate-[spin_10s_linear_infinite]`}
                                style={{
                                  animationPlayState: isMusicStart ? 'running' : 'paused', 
                                }}
                              />
                          </picture>
                        
                            {isMusicStart && 
                              <div className = {`bg-transparent scale-90 animate-[spin_2s_linear_infinite]   border-b-4 absolute right-81 shadow-xl/50 backdrop-brightness-90  border-solid rounded-full w-20 h-20 \
                              ${ !isDarkMode ? "shadow-blue-400 border-b-blue-400":"shadow-red-500  border-b-red-500"} 
                              max-[500px]:right-80`}/>
                            }
                          <div className = "absolute right-[-180%] -top-10 \
                          max-[1200px]:right-[-140%] \
                          max-[1000px]:right-[-125%] max-[900px]:right-[-110%] \
                          max-[800px]:right-[-90%] \
                          max-[700px]:right-[-53%] max-[650px]:top-30 max-[650px]:right-18 \
                          max-[500px]:top-30 max-[500px]:right-18 max-[400px]:-bottom-24">
                              <VibeCueDisplay
                                audioRef={audioRef}
                                isDarkMode={isDarkMode}
                                lrcText={lrcText}
                                fallbackQuote={fallbackQuote}
                                isPlaying={isMusicStart}
                              />
                            </div> 
                        </Fragment>
                      ) : undefined
                  )}
                  <span className={` ${!isDarkMode ? "text-cyan-400":"text-red-500"} text-md font-welcome font-bold -mr-6.5 text-right `}>
                      {formatTimeMusic(currentTime)}
                    </span>

                    <input
                        type="range"
                        min={0}
                        max={duration || 0}
                        step={0.1}
                        value={Math.min(currentTime, duration || 0)}
                        disabled={!duration}
                        onMouseDown={() => setSeeking(true)}
                        onTouchStart={() => setSeeking(true)}
                        onChange={(e) => {
                          const t = Number(e.target.value);
                          if (audioRef.current) audioRef.current.currentTime = t;
                          setCurrentTime(t);
                        }}
                        onMouseUp={() => setSeeking(false)}
                        onTouchEnd={() => setSeeking(false)}
                        className={`flex-1 cursor-pointer focus:outline-none  ${!isDarkMode ? "accent-blue-400":"accent-red-500"} disabled:opacity-50`}
                      />

                    <span className={`${!isDarkMode ? "text-cyan-400":"text-red-500"} text-md font-welcome font-bold w-12 relative max-[450px]:right-10`}>
                      {formatTimeMusic(duration)}
                    </span>
                    {ALL_TRACKS.map((track:any)=>
                      currentTrack === track.path ? <span  
                      className ={`text-nowrap text-lg ${!isDarkMode ? "text-cyan-400":"text-red-600"}  absolute top-15 left-22 max-[500px]:text-[0.95rem]`}
                      key ={track.id}>{track.name}</span>
                      :
                      undefined
                    )}
                  
                
                </div> 
            <div className = "flex gap-15 overflow-y-auto w-screen no-scrollbar relative h-full  border-t-3 border-white/20 pt-4    \
            max-[800px]:gap-3 max-[800px]:block  max-[650px]:mt-30 \
            max-[2000px]:grid max-[2000px]:grid-cols-3 max-[2000px]:justify-items-center max-[1800px]:content-normal \
            max-[1200px]:grid max-[1200px]:grid-cols-2 max-[400px]:right-5 max-[400px]:scale-90 max-[400px]:mt-0">
                <ul className="flex flex-col gap-4  mb-10">
                  <span className = {`text-center ${!isDarkMode ? "text-white drop-shadow-black":"text-black"} text-shadow-lg/20  text-2xl
                  max-[500px]:mb-5`}
                  >Relax Music:</span>
                  {TRACKS.map((track) => (
                    <li key={track.id}>
                      <button
                        onClick={() => {handleSelect(track.path)}}
                        className={`w-85 relative flex text-left whitespace-break-spaces  text-[0.95rem] px-5 py-3 cursor-pointer rounded-xl transition-all duration-300 font-semibold border-b-4 
                        max-[800px]:w-80    
                          ${currentTrack === track.path 
                            ? 'bg-cyan-600 border-cyan-900 text-white shadow-lg/50' 
                            : `${isDarkMode ? "bg-gray-900/90 text-white  border-b-4 border-black \
                                hover:bg-gray-600 hover:border-gray-500 \
                                active:bg-gray-600"
                                :
                                "bg-white/90 text-black border-b-4 border-gray-400 \
                                hover:bg-gray-500 hover:border-gray-500 \
                                ative:bg-gray-500"}  `}
                                active:border-b-0 active:translate-y-1`}
                      >
                        {track.name}
                      {currentTrack !== track.path ? 
                      <picture  key={track.id}>
                                <source srcSet = {`/Background/feature/music/avif${track.album}.avif`} type="image/avif"/>
                                <source srcSet = {`/Background/feature/music/webp${track.album}.webp`} type="image/webp"/>
                                <img
                      
                                src={`/Background/feature/music/webp${track.album}.webp`}                                     
                              className = {`w-8 h-8 drop-shadow-lg/50 ml-10 absolute top-1.5 right-4 border border-white/20  rounded-full ${track.id === 1 ? "object-cover":""}`}
                              />
                          </picture>

                      : undefined}   

                      {currentTrack === track.path && <img src = {isMusicStart ? "/Icon/weather icon/feature/darkmode/muted_white.svg":"/Icon/weather icon/feature/darkmode/unmuted_white.svg"}
                          alt = "Volume Music" 
                          className = {`w-9 h-9 absolute left-75 -m-1.5
                          max-[800px]:left-70`}/>}
                        </button>
                    </li>
                  ))}
                </ul>
                <ul className="flex flex-col gap-4  mb-20 ">
                  <span className = {`text-center ${!isDarkMode ? "text-white":"text-black drop-shadow-whit"} text-shadow-lg/20 text-2xl 
                  max-[500px]:my-5`
                  }>Orchestra Music:</span>
                  {ORC.map((track:any) => (
                    <li key={track.id}>
                      <button
                        onClick={() => {handleSelect(track.path)}}
                        className={`w-85 relative flex text-left px-5 py-3 cursor-pointer rounded-xl transition-all duration-300 font-semibold border-b-4 
                          max-[800px]:w-80 
                        
                          ${currentTrack === track.path 
                            ? 'bg-cyan-600 border-cyan-900 text-white shadow-lg/50' 
                            : `${isDarkMode ? "bg-gray-900/90 text-white  border-b-4 border-black \
                                hover:bg-gray-600 hover:border-gray-500 \
                                active:bg-gray-600"
                                :
                                "bg-white/90 text-black border-b-4 border-gray-400 \
                                hover:bg-gray-500 hover:border-gray-500 \
                                ative:bg-gray-500"}  `}
                          } active:border-b-0 active:translate-y-1`}
                      >
                        {track.name}
                        {currentTrack !== track.path ? 
                        <picture   key={track.id}>
                                <source srcSet = {`/Background/feature/music/avif${track.album}.avif`} type="image/avif"/>
                                <source srcSet = {`/Background/feature/music/webp${track.album}.webp`} type="image/webp"/>
                                <img
              
                                src={`/Background/feature/music/webp${track.album}.webp`}                                     
                              className = "w-8 h-8 drop-shadow-lg/50 ml-10 absolute top-1.5 right-4 border border-white/20  rounded-full"
                              />
                          </picture>
                      : undefined}   
                      {currentTrack === track.path && <img src = {isMusicStart ? "/Icon/weather icon/feature/darkmode/muted_white.svg":"/Icon/weather icon/feature/darkmode/unmuted_white.svg"}
                        alt = "Volume Music" 
                        className = {`w-9 h-9 absolute left-75 -m-1.5          
                          max-[800px]:left-70`}/>}
                      </button>
                    </li>
                  ))}
                </ul>
                
                <ul className="flex flex-col gap-4 mb-20">
                  <span className = {`text-center ${!isDarkMode ? "text-white":"text-black   drop-shadow-white"} text-shadow-lg/20 text-2xl
                  max-[500px]:my-5`}>EDM Music:</span>
                  {EDM.map((track) => (
                    <li key={track.id}>
                      <button
                        onClick={() => {handleSelect(track.path)}}
                        className={`w-85 relative flex text-left px-5 py-3 cursor-pointer rounded-xl transition-all duration-300 font-semibold border-b-4 
                        max-[800px]:w-80 
                          ${currentTrack === track.path 
                            ? 'bg-cyan-600 border-cyan-900 text-white shadow-lg/50' 
                            : `${isDarkMode ? "bg-gray-900/90 text-white  border-b-4 border-black \
                                hover:bg-gray-600 hover:border-gray-500 \
                                active:bg-gray-600"
                                :
                                "bg-white/90 text-black border-b-4 border-gray-400 \
                                hover:bg-gray-500 hover:border-gray-500 \
                                ative:bg-gray-500"}  `}
                          } active:border-b-0 active:translate-y-1`}
                      >
                        {track.name}
                      {currentTrack !== track.path ? 
                        <picture  key={track.id}>
                                <source srcSet = {`/Background/feature/music/avif${track.album}.avif`} type="image/avif"/>
                                <source srcSet = {`/Background/feature/music/webp${track.album}.webp`} type="image/webp"/>
                                <img
                                src={`/Background/feature/music/webp${track.album}.webp`}                                     
                              className = "w-8 h-8 drop-shadow-lg/50 ml-10 absolute top-1.5 right-4 border border-white/20  rounded-full"
                              />
                          </picture>
                      : undefined}   
                      {currentTrack === track.path && <img src = {isMusicStart ? "/Icon/weather icon/feature/darkmode/muted_white.svg":"/Icon/weather icon/feature/darkmode/unmuted_white.svg"}
                        alt = "Volume Music"
                        className = {`w-9 h-9 absolute left-75 -m-1.5
                        max-[800px]:left-70
                        max-[500px]:left-70`}/>}
                      </button>
                    </li>
                  ))}
                </ul>
                <ul className="flex flex-col gap-4  mb-20 ">
                  <span className = {`text-center ${!isDarkMode ? "text-white":"text-black drop-shadow-whit"} text-shadow-lg/20 text-2xl 
                  max-[500px]:my-5`
                  }>Japanese Music:</span>
                  {JAPANESE.map((track) => (
                    <li key={track.id}>
                      <button
                        onClick={() => {handleSelect(track.path)}}
                        className={`w-85 relative flex text-left px-5 py-3 cursor-pointer rounded-xl transition-all duration-300 font-semibold border-b-4 
                          max-[800px]:w-80     
                          ${currentTrack === track.path 
                            ? 'bg-cyan-600 border-cyan-900 text-white shadow-lg/50' 
                            : `${isDarkMode ? "bg-gray-900/90 text-white  border-b-4 border-black \
                                hover:bg-gray-600 hover:border-gray-500 \
                                active:bg-gray-600"
                                :
                                "bg-white/90 text-black border-b-4 border-gray-400 \
                                hover:bg-gray-500 hover:border-gray-500 \
                                ative:bg-gray-500"}  `}
                          } active:border-b-0 active:translate-y-1`}
                      >
                        {track.name}
                        {currentTrack !== track.path ? 
                        <picture   key={track.id}>
                                <source srcSet = {`/Background/feature/music/avif${track.album}.avif`} type="image/avif"/>
                                <source srcSet = {`/Background/feature/music/webp${track.album}.webp`} type="image/webp"/>
                                <img             
                                src={`/Background/feature/music/webp${track.album}.webp`}                                     
                                className = "w-8 h-8 drop-shadow-lg/50 ml-10 absolute top-1.5 right-4 border border-white/20  rounded-full"
                              />
                          </picture>
                      : undefined}   
                      {currentTrack === track.path && <img src = {isMusicStart ? "/Icon/weather icon/feature/darkmode/muted_white.svg":"/Icon/weather icon/feature/darkmode/unmuted_white.svg"}
                        alt = "Volume Music" 
                        className = {`w-9 h-9 absolute left-75 -m-1.5          
                          max-[800px]:left-70`}/>}
                      </button>
                    </li>
                  ))}
                </ul>
                  <ul className="flex flex-col gap-4 mb-150">
                  <span className = {`text-center  ${!isDarkMode ? "text-white":"text-black   drop-shadow-white"} text-shadow-lg/20 text-2xl   
              max-[500px]:my-5`}>Pop Music:</span>
                  {Musician.map((track:any) => (
                    <li key={track.id}>
                      <button
                        onClick={() => {handleSelect(track.path)}}
                        className={`w-85 relative flex text-left px-5 py-3.5 cursor-pointer rounded-xl text-[0.75rem] transition-all duration-300 font-semibold border-b-4 
                        max-[800px]:w-80 
                          ${currentTrack === track.path 
                            ? 'bg-cyan-600 border-cyan-900 text-white shadow-lg/50' 
                            : `${isDarkMode ? "bg-gray-900/90 text-white  border-b-4 border-black \
                                hover:bg-gray-600 hover:border-gray-500 \
                                active:bg-gray-600"
                                :
                                "bg-white/90 text-black border-b-4 border-gray-400 \
                                hover:bg-gray-500 hover:border-gray-500 \
                                ative:bg-gray-500"}  `}
                          } active:border-b-0 active:translate-y-1`}
                      >
                      {track.name}
                      {currentTrack !== track.path ? 
                      <picture key={track.id}>
                                <source srcSet = {`/Background/feature/music/avif${track.album}.avif`} type="image/avif"/>
                                <source srcSet = {`/Background/feature/music/webp${track.album}.webp`} type="image/webp"/>
                                <img
            
                                src={`/Background/feature/music/webp${track.album}.webp`}                                     
                              className = "w-8 h-8 drop-shadow-lg/50 ml-10 absolute top-1.5 right-4 border border-white/20  rounded-full"
                              />
                          </picture>
                      : undefined}   
                      {currentTrack === track.path && <img src = {isMusicStart ? "/Icon/weather icon/feature/darkmode/muted_white.svg":"/Icon/weather icon/feature/darkmode/unmuted_white.svg"}
                        alt = "Volume Music"
                        className = {`w-9 h-9 top-2.5 absolute left-75 -m-1.5
                        max-[800px]:left-70`}/>}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
    </>
  );

}
export default MusicComponent;