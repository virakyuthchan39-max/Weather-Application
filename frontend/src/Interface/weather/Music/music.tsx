import React ,{useState,useEffect} from 'react';

import '../Service/weather.css';
import { playAnimeClick,playButtonSound } from '../../../Effect_Service/Effect/sound_effect';
import { savePersonalSong } from '../../../Effect_Service/Api/service/personal_fetch';
import { ORC,TRACKS,EDM,Musician,JAPANESE ,LRC_MAP} from './music_list';
import MusicComponent from './music_component';


export const ALL_TRACKS = [...ORC, ...TRACKS, ...EDM, ...Musician,...JAPANESE];
interface MusicListProps {
  isOpen: boolean;
  loop: boolean;
  user: any;
  random: boolean;
  isDarkMode: boolean;
  volumeSlide: (e:React.ChangeEvent<HTMLInputElement>) => void;
  volume: number;
  randomSwitch: () => void;
  loopMusic: ()=> void;
  isMusicStart: boolean;
  handleMusicStart: ()=> void;
  onClose: () => void;
  isPlaying: boolean;
  currentTrack: string;
  onSelect: (path: string) => void;
  audioRef: React.RefObject<HTMLAudioElement | null>; 
}

const MusicList: React.FC<MusicListProps> = ({handleMusicStart, isPlaying,isOpen,isDarkMode,volume,volumeSlide,user, audioRef,random,loop,loopMusic,randomSwitch,isMusicStart,onClose, currentTrack, onSelect }) => {


async function fetchLrcText(path: string,signal?:AbortSignal): Promise<string | undefined> {
  if (!LRC_MAP[path]) return undefined;
  try {
    const res = await fetch(LRC_MAP[path], { signal });
    if (!res.ok) return undefined;
    return await res.text();
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return undefined;
    return undefined;
  }
}
  
  const [lrcText, setLrcText] = useState<string | undefined>(undefined);
  const [fallbackQuote, setFallbackQuote] = useState<string>("");
  useEffect(() => {
    const controller = new AbortController();

    const loadLyric = async () => {
      try {
        const text = await fetchLrcText(currentTrack, controller.signal);
        setLrcText(text);
        setFallbackQuote(""); // បើអ្នកចង់ Reset fallback ពេលប្តូរបទ
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          console.error(err);
        }
      }
    };

    loadLyric();

    return () => {
      controller.abort();
    };
  }, [currentTrack]);

  const handleCloseBanner = () =>{
    playButtonSound();
    onClose();
  }
  const [isHide,setHide]= useState<boolean>(true)
  const [iconVisible,setIconVisible] =useState<string>("/Icon/weather icon/feature/darkmode/visible_white.svg")
  const handleHiddenClick = ()=>{
      playAnimeClick();
      if(isHide) 
       {setHide (false);setIconVisible("/Icon/weather icon/feature/visible_disabled.svg")}
      else{
      setHide(true)
      setIconVisible("/Icon/weather icon/feature/darkmode/visible_white.svg")
      };
  }
  const handleSelect = async (track:string) =>{
    playAnimeClick();
    onSelect(track);
    try{
      await savePersonalSong({
      id: user.id,
      gmail: user.gmail,
      account_type: user.account_type,
      song: track
    })
  }catch(err){console.log("Failed to save personal song:", err)}
    
  }
  const [currentTime,setCurrentTime] = useState(0)
  const [duration,setDuration] = useState(0)
  const [seeking,setSeeking] = useState(false)
  useEffect(() =>{
    if(!isOpen) return;
    const id = window.setInterval(() =>{
    const a = audioRef.current;
    if (!a || seeking) return ;
    setCurrentTime(a.currentTime);
    setDuration(Number.isFinite(a.duration) ? a.duration:0)
    },250)
    return () => window.clearInterval(id);
  },[isOpen,audioRef,seeking])
   
  const formatTimeMusic = (s:number)=>{
    if(!Number.isFinite(s) || s < 0) return "0:00";
    const m = Math.floor(s/60)
    const sec = Math.floor(s % 60).toString().padStart(2,"0");
    return `${m}:${sec}`
  }
  // skip forward or backward
  const [showSkipText, setShowSkipText] = useState<{ type: 'forward' | 'backward' | null }>({ type: null });
   if (!isOpen) return null;
 const handleSkip = (seconds: number, type: 'forward' | 'backward') => {
  if (!audioRef.current) return;
  
  let newTime = audioRef.current.currentTime + seconds;
  if (newTime > audioRef.current.duration) newTime = audioRef.current.duration;
  if (newTime < 0) newTime = 0;

  audioRef.current.currentTime = newTime;
  setCurrentTime(newTime); 

  // ✅ បង្ហាញអត្ថបទ រួចលាក់វិញក្នុងរយៈពេល ១ វិនាទី
  setShowSkipText({ type });
  setTimeout(() => {
    setShowSkipText({ type: null });
  }, 3000);

};
   const currentTrackData = ALL_TRACKS.find(track => track.path === currentTrack)
   return (
     <MusicComponent
    isDarkMode={isDarkMode}

    // ---- playback state ----
    isPlaying={isPlaying}
    isMusicStart={isMusicStart}
    currentTrack={currentTrack}
    currentTrackData={{
      id: currentTrackData?.id  ?? undefined,
      album: currentTrackData?.album,
      background: currentTrackData?.background,
      path: currentTrackData?.path,
      name: currentTrackData?.name
    }}

    // ---- audio element & progress ----
    audioRef={audioRef}
    currentTime={currentTime}
    duration={duration}

    setSeeking={setSeeking}
    setCurrentTime={setCurrentTime}
    formatTimeMusic={formatTimeMusic}

    // ---- skip controls ----
    handleSkip={handleSkip}
    showSkipText={showSkipText}

    // ---- volume ----
    volume={volume}
    volumeSlide={volumeSlide}

    // ---- loop / random ----
    loop={loop}
    loopMusic={loopMusic}
    random={random}
    randomSwitch={randomSwitch}

    handleSelect={handleSelect}

    // ---- start / close ----
    handleMusicStart={handleMusicStart}
    handleCloseBanner={handleCloseBanner}

    // ---- hide / icon toggle ----
    isHide={isHide}
    iconVisible={iconVisible}
    handleHiddenClick={handleHiddenClick}

    // ---- lyrics ----
    lrcText={lrcText}
    fallbackQuote={fallbackQuote}
  />
);
   
};

export default MusicList;