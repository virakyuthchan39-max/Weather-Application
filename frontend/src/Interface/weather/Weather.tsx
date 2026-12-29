import React, { useState, useEffect, useRef,useCallback } from 'react';
import "./weather.css";
import "../welcome/account.css"
import Background,{getWeatherIcon} from "./Background";
import Notification from './Notification.tsx';
import { fetchWeather } from '../../Effect_Service/Api/service/open_weather.tsx';
import { useWeatherService} from "./weather_service";
import { playButtonSound, playAnimeClick, playSlideOn,playSlideOff, setSoundEffectsEnabled,stopCurrentSfx,stopWeatherSound} from '../../Effect_Service/Effect/sound_effect.tsx';
import MusicList from './music_list.tsx';
// favorite_list called
import FavoriteHistory from './favorite_history.tsx';
import { FavoriteSchemes, getFavoriteList, deleteFavoriteById, deleteAllFavorites, getFavoriteAdd } from '../../Effect_Service/Api/service/favorite.tsx';
// called the similar city API
import FetchSimilarCity, {SimilarSchemes} from '../../Effect_Service/Api/service/similar_city_fetch.tsx';

// logout called
import { logoutAccount,   logoutGoogle, logoutGithub, logoutFacebook, ensureFreshToken } from '../../Effect_Service/Api/service/fetch.tsx';
import { ChatSocketProvider } from './chatSocketProvider.tsx';
import { deleteAccount } from '../../Effect_Service/Api/service/fetch.tsx';
import { deleteGoogleAccount } from '../../Effect_Service/Api/ThirdParty/google_fetch.tsx';
import { deleteGithubAccount } from '../../Effect_Service/Api/ThirdParty/github_fetch.tsx';
import { deleteFacebookAccount } from '../../Effect_Service/Api/ThirdParty/facebook_fetch.tsx';
import { clearUserInfo } from '../../Effect_Service/Api/service/fetch.tsx';
import PersonalInfo from './personal.tsx';
import {getPersonalSong, savePersonalAccount } from '../../Effect_Service/Api/service/personal_fetch.tsx';
import Feedback from './feedback.tsx';
// summary
import Summary from './summary.tsx';
import ChatRoom from './chat.tsx';
// sidebar
import SideBarElement from './sidebar.tsx';
// text weather
import TextWeather from './texture.tsx';
interface WeatherProps {
  ttl: number;
  hasUnread: boolean;
  onUnreadChange?: (v: boolean) => void;
  user: {
    id: number;
    gmail: string;
    account_type: string;
    username?: string;
    full_name?: string;
    profile: string;
    created_at: string
    country:string
    region: string
    country_code:string
    darkmode: boolean;
    bio:string;
    effect_on:boolean;
    utc:string;
    profile_ok:boolean
  };
  onUserUpdate?: (updated: { profile?: string; bio?: string; full_name?: string }) => void;
  onLogout?: () => void;
  onDetail?: () => void;
}

const Weather: React.FC<WeatherProps> =  ({ ttl,onUnreadChange,hasUnread,user,onLogout, onUserUpdate }) => {
   const user_id = user.id;
  const email = user.gmail;
  const account_type = user.account_type;
  const username = user.full_name;
  const profile_user = user.profile
  const [notifRefresh, setNotifRefresh] = useState(0);
  // share the music
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const {
    Coord,
    cloneCity,
    weather,
    daytime,
    setSearchCoord,
    setError,
    city,
    setCity,
    error,
    handleSearch,
    searchCoord,
     fetchCityWeather,
  } = useWeatherService(user_id,email,account_type,()=> {setNotifRefresh(prev => prev +  1)});

  const [open, setOpen] = useState(false);
  const [settingClick, setSettingClick] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showPersonalInfo, setShowPersonalInfo] = useState(false); // show personal conatiner
  const [logouting,setLogouting] = useState(false);
  const [LevelIcon, setLevelIcon] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false); //show feedback
  const [showSummary, setShowSummary] = useState(false); // show summary

  const settingsRef = useRef<HTMLDivElement>(null);

  const toggleSidebar = () => {playAnimeClick(); setOpen((prev) => !prev)};
  const closeSidebar = () => {playAnimeClick();setOpen(false)};

  const handleSettingClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    playAnimeClick();
    setSettingClick((prev) => !prev);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        playAnimeClick();
        setSettingClick(false);
      }
    };
    if (settingClick) {
      window.addEventListener('click', handleClickOutside);
    }
    return () => {
      window.removeEventListener('click', handleClickOutside);
    };
  }, [settingClick]);

 

  const [isCelsius,setIsCelsius] = useState(true);
  const [isKevin,setIsKevin] = useState(false);
  const [isfarh,setIsfarh] = useState(false);
  const [islocalHour,setIsLocalHours]  = useState(false);
  const [isForecastOn, setIsForecastOn] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(user.darkmode);
  const [isMusicStart, setMusicStart] = useState(false);
  const [isEffectOn, setEffectOn] = useState(user.effect_on);
  const [isKm,setKm] = useState(false)
  const [isMeter,setMeter] = useState(true);
  const [isMile,setMile] =useState(false)
  const [showHistory, setShowHistory] = useState(false);
  const [favList, setFavList] = useState<FavoriteSchemes[]>([]);
  const [mapCoord,setMapCoords] = useState({lat:0,lon:0});
  const [isWindySecond,setWindySecond] = useState(true);
  const [showNotification, setShowNotification] = useState(false);
  const [showChat, setShowChat] = useState(false); // show the chat


  // play username overflow animation
  const textContainerRef = useRef<HTMLParagraphElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [scrollDistance, setScrollDistance] = useState(0);
    const handleOpenChat = async () => {
  playAnimeClick();
   try {
        await ensureFreshToken();
        setShowChat(true);
      } catch (err) {
        console.error("Failed to refresh token:", err);
        // បង្ហាញ error ឬ redirect ទៅ login
      }
    }
  useEffect(() => {
    if (textContainerRef.current && textRef.current && open) {
      // វាស់ទទឹងពី <p> (container) និង <span> (អត្ថបទ)
      const containerWidth = textContainerRef.current.clientWidth;
      const textWidth = textRef.current.scrollWidth;
      const diff = textWidth - containerWidth;
      setScrollDistance(diff > 0 ? diff : 0);
    }
  }, [username, open]);

  // create the continue timeclock
  const [liveClock,setLiveTime] = useState("")
    useEffect(() => {
      if (weather?.datetime.offset === undefined || weather?.datetime.offset === null)  return;

    const updateClock = () => {
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      const cityTime = new Date(utcTime + (weather.datetime.offset * 1000));
      
      // ទាញយកម៉ោង នាទី និងវិនាទី
      let hours = cityTime.getHours();
      const minutes = cityTime.getMinutes().toString().padStart(2, '0');
      const seconds = cityTime.getSeconds().toString().padStart(2, '0');
      
 

      if (!islocalHour) {
        // បើជា 12H ធម្មតា (មាន AM/PM ស្រាប់)
        setLiveTime(cityTime.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        }));
      } else {
        const formatted24H = `${hours.toString().padStart(2, '0')}:${minutes}:${seconds}`;
        setLiveTime(formatted24H);
      }
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);

    return () => clearInterval(timer);
  }, [weather, islocalHour]);



    // changing the icon level (average/cold/hot)
  useEffect(() =>{
    if (!weather) return;
    const level = weather.level.toLowerCase();
    const modePath = isDarkMode ? "daymode":"darkmode";
    if (level === "hot" || level === "extremely hot") {
      setLevelIcon("/Icon/weather icon/feature/hot.svg");
    } else if (level === "cold" || level === "extremely cold") {
      setLevelIcon("/Icon/weather icon/feature/cold.svg");
    } else if (level === "average") {
      setLevelIcon(`/Icon/weather icon/feature/${modePath}/average_${isDarkMode ? "black" : "white"}.svg`);
    }
  },[weather,isDarkMode])
  
 

  // ២. គណនា isStarred ដោយផ្ទាល់
  const isStarred = favList.some(
    (fav) => fav.city === weather?.location.city 
    && fav.country_code === weather?.location.country_code 


  );
  const [isMuteNotif,setIsMuteNotif] = useState<boolean>(false)
  const handleMuteNotifi=  () => {
        if(isMuteNotif) return setIsMuteNotif(false);
        setIsMuteNotif(true)
    };
 const handleWindySpeedClick = () => {
    
      if(isWindySecond)   playSlideOn()
        setWindySecond(!isWindySecond)
       playSlideOff()
    }
  
    const handleForecastClick =()=>{
         if(isForecastOn) playSlideOn();
    
         setIsForecastOn(!isForecastOn)
         playSlideOff()
    }
  
    const handleMusicClick = () =>{
      if(isMusicStart) playSlideOn()
      setMusicStart(!isMusicStart);
    }
  
    const handleTemperatureClick = () => {
      playSlideOn();
      if (isCelsius) {
        setIsCelsius(false);
        setIsfarh(true);
        setIsKevin(false);
      } else if (isfarh) {
        setIsCelsius(false);
        setIsfarh(false);
        setIsKevin(true);
      } else if (isKevin) {
        setIsCelsius(true);
        setIsfarh(false);
        setIsKevin(false);
      }
    };
    const handleMeassureClick = () =>{
        playSlideOn();
      if (isKm) {
        setKm(false);
        setMeter(true);
        setMile(false);
      } else if (isMeter) {
        setKm(false);
        setMeter(false);
        setMile(true);
      } else if (isMile) {
        setKm(true);
        setMeter(false);
        setMile(false);
      }
    }
    const [isEffectActive,setIsEffectActive] = useState<boolean>(false)
    const handleEffectClick = async () => {
    if (isEffectActive) return 
    setIsEffectActive(true)
    const nextEffectOn = !isEffectOn;
    setEffectOn(nextEffectOn);


    if (nextEffectOn) {
      setSoundEffectsEnabled(true);
      playSlideOn();
    } else {
      playSlideOff();
      setSoundEffectsEnabled(false);
      stopCurrentSfx();
      stopWeatherSound();
    }
  
    try {
      const res = await savePersonalAccount({
        id: user.id,
        full_name: user.full_name || user.username || "User",
        gmail: user.gmail,
        account_type: user.account_type,
        bio: user.bio,
        profile: user.profile,
        region: user.region,
        country_code: user.country_code,
        utc: user.utc,
        created_at: user.created_at,
        effect_on: nextEffectOn,   
        darkmode: isDarkMode === true,     
      });
      setEffectOn(res.user_info.effect_on);


    } catch (err) {
      console.log("Failed to save personal effect on", err);
      setEffectOn(!nextEffectOn);  
      setIsEffectActive(false)
    } finally {
    // ✅ ៦. បើក Button វិញជានិច្ច
    setIsEffectActive(false);
  }
  };
 useEffect(() => {
  console.log(isDeleting);

  if (logouting) {
    setEffectOn(true);
    setSoundEffectsEnabled(true);   
    return;
  }
  if (isDeleting) {
    setEffectOn(true);
    setSoundEffectsEnabled(true);   
    return;
  }
  setSoundEffectsEnabled(isEffectOn);
  if (!isEffectOn) {
    stopCurrentSfx();
    stopWeatherSound();
  }
}, [isEffectOn, isDeleting, logouting]);
  const [isDarkmodeSaving, setIsDarkmodeSaving] = useState<boolean>(false)
  const handleModeClick = async () => {
    if (isDarkmodeSaving) return
    setIsDarkmodeSaving(true)
  const nextDarkMode = !isDarkMode;
  setIsDarkMode(nextDarkMode);

  if (nextDarkMode) {
    playSlideOn();
  } else {
    playSlideOff();
  }

  try {
    const res = await savePersonalAccount({
      id: user.id,
      full_name: user.full_name || user.username || "User",
      gmail: user.gmail,
      account_type: user.account_type,
      bio: user.bio,
      profile: user.profile,
      region: user.region,
      country_code: user.country_code,
      utc: user.utc,
      created_at: user.created_at,
      effect_on: isEffectOn === true,     // ✅ រក្សា effect_on ដដែល (មិនប្តូរ)
      darkmode: nextDarkMode,    // ✅ ប្តូរតែ darkmode
    });
    setEffectOn(res.user_info.effect_on);
      
  } catch (err) {
    console.log("Failed to save personal mode", err);
    setIsDarkMode(!nextDarkMode);  
    setIsDarkmodeSaving(false)
  }finally{
      setIsDarkmodeSaving(false)
  }
};
    const handleHourClick = () =>{
      if(islocalHour) playSlideOn()
      setIsLocalHours(!islocalHour);
      playSlideOff()
    }
  
    useEffect(() => {
      fetchFavorites();
    }, []);

 const handleStarClick = async () => {
   playAnimeClick();
  
  if (favList.length >= 10) return  setError("Your limit favorite city is only 10 at below !")
 ;
  if (!isStarred ) {
    const current_city = weather?.location.city;
    const current_country = weather?.location.country;
    const current_country_code= weather?.location.country_code;
    const isAntarctica = current_city?.toLowerCase().includes("antarctica");

   if (!current_city || (!isAntarctica && (!current_country || !current_country_code))) return;
    const tempFav: FavoriteSchemes = {
        fav_id: "temp-" + Date.now(),
        user_id: user_id,
        city: current_city,
        country: current_country || (isAntarctica ? "N/A":""),
        country_code: current_country_code || "",
        daytime:weather.weather.daytime,
        climate: weather.weather.climate,
        offset: weather.datetime.offset,
        lon: weather.location.lon,
        lat: weather.location.lat,
        wind_speed: weather.weather.wind.speed,
        temp:{
          kelvin: weather.temperature.kelvin,
          celsius: weather.temperature.celsius,
          fahrenheit: weather.temperature.fahrenheit,
          feel_like_celsius: weather.temperature.feel_like_celsius,
          feel_like_level: weather.temperature.feel_like_level,
          feel_like_farhrenheit: weather.temperature.feel_like_farhrenheit,
          feel_like_kelvin: weather.temperature.feel_like_kelvin,
          pressure: weather.temperature.pressure,
          visibility: weather.temperature.visibility,
          humidity:weather.temperature.humidity
        },
        territory: weather.location.territory,
        time: "Adding...",
        full_date: "Adding..."
      };
    setFavList((prev) => [...prev, tempFav]);
    await fetchFavoritesAdd();

  } else {
    
    const target = favList.find(
      (fav) =>
        fav.city === weather?.location.city 
        && fav.country_code === weather?.location.country_code
  
    );

    if (target) {
      try {
        await deleteFavoriteById(target.fav_id, {
          user_id,
          email,
          account_type,
        });
        await fetchFavorites(); // Refresh List ក្រោយលុប

      } catch (err) {
        console.error(err);
      }
    }
  }
};

  const handleConfirmLogout = async () => {
    playButtonSound();
    setLogouting(true);
    try {
      // ពិនិត្យមើល Account Type ដើម្បីហៅ API ឱ្យត្រូវ
      if (account_type === "Google") {
        await logoutGoogle({ gmail: email });
      } else if (account_type === "Github") {
        await logoutGithub({ gmail: email });
      } else if (account_type === "Facebook") {
        await logoutFacebook({ gmail: email });
      } else {
        // Regular Account
        await logoutAccount({ gmail: email });
      }

      // បើជោគជ័យ -> លុប Token និងបិទ Modal
      setLogouting(false)
      setShowLogoutModal(false);
      if (onLogout) {
        onLogout(); 
      }
    } catch (err) {
      console.error("Logout failed:", err);
      setLogouting(false)
      setShowLogoutModal(false);
      if (onLogout) {
        onLogout(); 
      }
    }
  };


  const handleDeclineButton = () =>{
    playButtonSound();
    setShowLogoutModal(false)
  }

  //play the music switching
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [currentMusic, setCurrentMusic] = useState(  "/Audio/Music/weather/Stay_justin_bieber.mp3");
   const handleChangeMusic = () =>{
    playButtonSound();
    setShowMusicModal(true);
  }
  const [Loop,setLoop] = useState(false)
  const [random,setRandom] =useState(true);
  const handleClickLoop = () =>{
      playButtonSound();
       setLoop(true)
       setRandom(false)
    }
  const handleClickRandom =()=>{
      playButtonSound();
      setRandom(true);
      setLoop(false)
    }

   const fetchFavoritesAdd = async () => {
     const current_city = weather?.location.city;
    const current_country = weather?.location.country;
    const current_country_code = weather?.location.country_code;
    const isAntarctica = current_city?.toLowerCase().includes("antarctica");
    const FavLengthList = await getFavoriteList(user_id, email, account_type);
    if (FavLengthList.fav_list.length >= 10) return setError("Your limit favorite city is only 10 at below !")
   
    if (!current_city || (!isAntarctica && (!current_country || !current_country_code))) return
    
    try {
      const res = await getFavoriteAdd({
        user_id: user_id,
        account_type: account_type,
        email: email,
        city: weather.location.city,
        country: weather.location.country || "N/A",
        country_code:weather.location.country_code || "",
        daytime:weather.weather.daytime,
        climate: weather.weather.climate,
        lon: weather.location.lon,
        lat: weather.location.lat,
        offset: weather.datetime.offset,
        wind_speed: weather.weather.wind.speed,
        temp:{
          kelvin: weather.temperature.kelvin,
          celsius: weather.temperature.celsius,
          fahrenheit: weather.temperature.fahrenheit,
          feel_like_celsius: weather.temperature.feel_like_celsius,
          feel_like_level: weather.temperature.feel_like_level,
          feel_like_farhrenheit: weather.temperature.feel_like_farhrenheit,
          feel_like_kelvin: weather.temperature.feel_like_kelvin,
          pressure: weather.temperature.pressure,
          visibility: weather.temperature.visibility,
          humidity:weather.temperature.humidity
        },
        territory: weather.location.territory
      }); 
   
      setFavList(res.fav_list);
    } catch (err) {
      console.error("Failed to fetch favorites", err);
    }
  };



  const fetchFavorites = async () => {
    try {
      const res = await getFavoriteList(user_id, email, account_type);
      setFavList(res.fav_list)
      
    } catch (err) {
      console.error("Failed to fetch favorites", err);
    }
  };

  const handleOpenHistory = () => {
    playButtonSound();
    setShowHistory(true);
    fetchFavorites();
  };

 const handleDeleteFavorite = async (fav_id: string) => {
    try {
      // លុបចេញពី UI ភ្លាមៗ
      setFavList((prev) => prev.filter((f) => f.fav_id !== fav_id));
      
      // ហៅ API
      await deleteFavoriteById(fav_id, { user_id, email, account_type });
      await fetchFavorites();
    } catch (err) {
      console.error(err);
      fetchFavorites();
    }
  };

  const handleDeleteAllFavorites = async () => {
    try {
      await deleteAllFavorites({ user_id, email, account_type });
      fetchFavorites();
    } catch (err) {
      console.error(err);
    }
  };
  
  // Similar city fetch

  const [suggestions, setSuggestions] = useState<SimilarSchemes[]>([]);
  const [favCoord,setFavCoord] = useState({lat:0,lon:0})
  const handleSearchFromHistory = (selectCity: string, country_code: string,country:string, lat: number, lon: number) => {
    if (error.includes("429")) return;
    setShowHistory(false);
    setFavCoord({lat:lat,lon:lon})
    if (selectCity.includes(",")) {
      const partial = selectCity.split(",");
      const CityName = partial[0].trim();
      const territory = partial[1].trim();
      setCity(CityName);
      fetchCityWeather(
        CityName,
        "",
        lat,
        lon,
        territory,
        country, 
        country_code 
      );
    } else {
      setCity(selectCity);
      fetchCityWeather(
        selectCity,
         "",
        lat,
        lon,
        "", 
        country,
        country_code 
      );
    }
  };
  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if(error.includes("429")) return
    const val = e.target.value;
    setCity(val);

    if (val.length >= 2) { 
      try {
        const data = await FetchSimilarCity(val);
        setSuggestions(data.city_list_info);
      } catch (err) {
        console.error(err);
        setSuggestions([]);
      }
    } else {
      setSuggestions([]); 
    }
  };

  const handleSelectSuggestion = (item: SimilarSchemes) => {
    setCity(item.city);
    setSuggestions([]);
    setMapCoords({ lat: item.lat, lon: item.lon }); 
    setSearchCoord({ lat: 0, lon: 0 });
    fetchCityWeather(item.city, item.country_code, item.lat, item.lon, item.type, item.country, item.country_code);
  };
    const handleFormSubmit = async (e: React.SubmitEvent) => {
      e.preventDefault();
      if(error.includes("429")) return
      if (suggestions.length > 0) {
        const targetCity = city.toLowerCase().trim();

        if (targetCity === "antarctica") {
        setCity("Antarctica");
        setSuggestions([]);
        fetchCityWeather("Antarctica", "");
        return; // Stop here, don't look for suggestions
        }

        let currentSuggestions = suggestions;
        if (currentSuggestions.length === 0 && city.trim().length >= 2) {
            try {
              const data = await FetchSimilarCity(city.trim());
              currentSuggestions = data.city_list_info || [];
              setSuggestions(currentSuggestions); // Update UI just in case
            } catch (err) {
              console.error("Failed to fetch suggestions on submit:", err);
            }
          }
        // 1. Find exact match
        const exactMatch = suggestions.find(s =>
          s.city.toLowerCase() === targetCity ||
          `${s.city}, ${s.country}`.toLowerCase() === targetCity ||
          (s.type && `${s.city}, ${s.type}`.toLowerCase() === targetCity
        )
        );
        
        // 2. Fallback to the first suggestion if no exact match is found
        const bestMatch = exactMatch || suggestions[0];

        if (!bestMatch) return handleSearch(e as any,0,0);

        handleSelectSuggestion(bestMatch);
        setSuggestions([]);
      } else {
        // If the user pressed Enter before the fetch finished, do a normal search
        handleSearch(e as any,0,0);
      }
    };

    // find the country_code on fa
    const getCountryCodeFromFav = (cityName: string): string => {
    const cityLower = cityName.toLowerCase().trim();
    const found = favList.find(fav => 
      fav.city.toLowerCase().trim().startsWith(cityLower) ||
      fav.city.toLowerCase().trim() === cityLower
    );
    return found?.country_code || "";
  };
  // find the country in fav
    const getCountryFromFav = (cityName: string): string => {
    const cityLower = cityName.toLowerCase().trim();
    const found = favList.find(fav => 
      fav.city.toLowerCase().trim().startsWith(cityLower) ||
      fav.city.toLowerCase().trim() === cityLower
    );
    return found?.country || "";
  };
    const [refresh,setRefresh] = useState(false);
    const refreshTimeoutRef = useRef<number|null>(null)

   const handleRefresh = async () => {
      playAnimeClick();
      if (favList && favList.length === 0 && !error.toLowerCase().includes("failed the connection!")) 
      {
      setError("There is no favorite city to refresh data")
   
      return
        }
      if (error.includes("429"))  return
      setRefresh(true);
      const currentCity = weather?.location.city.split(",")[0].trim() || "";
      
      // ✅ រក country_code ពី favList ជំនួសឱ្យ weather
      
      let currentCountryCode = getCountryCodeFromFav(currentCity);
      let currentCountry = getCountryFromFav(currentCity);
      
      // ប្រសិនបើរកមិនឃើញក្នុង favList សូមប្រើពី weather ជា fallback
      if (!currentCountryCode) {
        currentCountryCode = weather?.location.country_code || "";
      }
      if (!currentCountry) {
        currentCountry = weather?.location.country || "";
      }

      const currentLon = weather?.location.lon || 0;
      const currentLat = weather?.location.lat || 0;

      if (currentCity) {
      
        fetchCityWeather(
          currentCity,
          "", // country (ទុកទទេ)
          currentLat,
          currentLon,
          "", // suggestionTerritory
          currentCountry, // suggestionCountry
          currentCountryCode 
        );
      }


    // 2. Refresh ALL favorite cities in the modal
    try {
      const updatedFavs = await Promise.all(
        favList.map(async (fav) => {
          const cityName = fav.city.split(",")[0].trim();
          const res = await fetchWeather(cityName, fav.country_code || "", fav.lat, fav.lon);
          // save lon and lat

          const current_city = res.location.city;
          const current_country = res.location.country;
          const current_country_code = res.location.country_code;
          const isAntarctica = current_city.toLowerCase().includes("antarctica");

          if (!current_city || (!isAntarctica && (!current_country || !current_country_code))) return fav
          await getFavoriteAdd({
                  user_id: user_id,
                  account_type: account_type,
                  email: email,
                  city:fav.city,
                  country:fav.country || "N/A",
                  country_code: res.location.country_code || "",
                  daytime:res.weather.daytime,
                  climate: res.weather.climate,
                  lon: res.location.lon,
                  lat: res.location.lat,
                  offset:res.datetime.offset,
                  wind_speed: res.weather.wind.speed,
                  temp:{
                    kelvin: res.temperature.kelvin,
                    celsius: res.temperature.celsius,
                    fahrenheit: res.temperature.fahrenheit,
                    feel_like_celsius:res.temperature.feel_like_celsius,
                    feel_like_level: res.temperature.feel_like_level,
                    feel_like_farhrenheit:res.temperature.feel_like_farhrenheit,
                    feel_like_kelvin: res.temperature.feel_like_kelvin,
                    pressure: res.temperature.pressure,
                    visibility: res.temperature.visibility,
                    humidity:res.temperature.humidity
                  },
                  territory: res.location.territory
                }); 
                if (res && res.weather){
                  return {
                    ...fav,
                    temp: res.temperature,
                    wind_speed: res.weather.wind.speed,
                    climate: res.weather.climate,
                    daytime:res.weather.daytime,
                    offset: res.datetime.offset,
                  }
                }
          return fav;
        })
      );
    
      // Update the UI with the new data
      setFavList(updatedFavs);
  
    }catch (error) {
      console.error("Failed to refresh favorites", error);
    }

    // 3. Hide "Updated" text after 1.5s
    if (refreshTimeoutRef.current) clearTimeout(refreshTimeoutRef.current);
    refreshTimeoutRef.current = window.setTimeout(() => {
      setRefresh(false);
    }, 1500);
  };

    const [count, setCount] = useState(60);
    const [Iscounting,setCounting] = useState(false)
    const targetTimeRef = useRef<number | null>(null);

   useEffect(() => {
      if (!error || !error.includes("429")) {
        targetTimeRef.current = null; // Reset if error is gone
        setCount(0)
        setCounting(false)
        return;
      }

      // Only set a new target time if there isn't an active one
      if (!targetTimeRef.current || Date.now() > targetTimeRef.current) {
        targetTimeRef.current = Date.now() + 60000;
      }

      const updateCountdown = () => {
        const remaining = Math.max(0, Math.ceil
          
        ((targetTimeRef.current! - Date.now()) / 1000));

        setCount(remaining);
        setCounting(true)
     

        if (remaining === 0) {
          setCounting(false)
          setError("")
          targetTimeRef.current = null;
        }
      };

      updateCountdown(); // Run immediately
      const timer = setInterval(updateCountdown, 1000);

      return () => clearInterval(timer);
    }, [error]);

  // make the notification content
    const [hasUnreadNotif, setHasUnreadNotif] = useState(false);
  const [notifPingColor, setNotifPingColor] = useState("green");

  const handleNotifUpdate = useCallback((hasUnread: boolean, color: string) => {
    setHasUnreadNotif(hasUnread);
    if (color) setNotifPingColor(color)}, []);

    const [volume,setVolume] = useState<number>(50)
    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>)=>{
        // playSlideOn()
        setVolume(Number(e.target.value));
      }
 
  // delete account
  const [showDelete,setShowDelete] = useState(false)
  const handleShowDelete=()=>{
      setShowDelete(!showDelete)
  }
  const handleDeleteAccount = async () => {
  playButtonSound();
  setIsDeleting(true);

    try {
      if (account_type === "Google") {
        await deleteGoogleAccount({ gmail: email, account_type: "Google" });
      } else if (account_type === "Github") {
        await deleteGithubAccount({ gmail: email, account_type: "Github" });
      } else if (account_type === "Facebook") {
        await deleteFacebookAccount({ gmail: email, account_type: "Facebook" });
      } else {
        await deleteAccount({ gmail: email, account_type: "Regular" });
      }

      clearUserInfo();
      localStorage.removeItem("weather_user");
      localStorage.removeItem("user_notification");

      window.setTimeout(() => {
        if (onLogout) onLogout();
      }, 1000);
    } catch (err) {
      console.error("Delete failed:", err);
      setIsDeleting(false);
    }
  };
//  pull the last click music
  useEffect (() =>{
    let mount = true;
    const loadSong = async () =>{
        try{
          const res = await getPersonalSong(user_id,email,account_type);
          if(!mount) return 
          if (res?.user_info?.song){
            setCurrentMusic(res.user_info.song);
          }
        }catch(err) {
          console.log("No personal song yet. using default", err);
        }
    }
    loadSong()
    return () => {mount = false}
  },[user_id,email,account_type])
  const [colorText,setColorText] = useState<string>("")
  useEffect(()=>{
  if(!weather?.weather.climate || !weather?.weather.daytime) return
  const lower = weather?.weather.climate.toLowerCase();
  const lower_daytime = weather?.weather.daytime.toLowerCase();

  if ((lower.includes("rain") || lower.includes("drizzle")) && lower_daytime.includes("day")) {
     setColorText("from-blue-400 via-blue-200 to-white");
  } else if (lower.includes("thunder") || lower.includes("storm")) {
    setColorText("from-gray-500 to-white");
  } else if (lower.includes("snow") && lower_daytime.includes("night")) {
     setColorText("from-sky-600 to-white");
  } else if ((lower.includes("mist") || lower.includes("fog") || lower.includes("haze")) && lower_daytime.includes("night")) {
     setColorText("from-gray-400 to-white");
  }
  else if ((lower.includes("mist") || lower.includes("fog") || lower.includes("haze"))  && lower_daytime.includes("day")) {
     setColorText("from-gray-500 to-white");
  } else if ((lower.includes("cloud") || lower.includes("overcast")) && lower_daytime.includes("day")) {
     setColorText("from-gray-200 via-yellow-50 to-white");
  } else if (lower.includes("wind") || lower.includes("breeze")) {
     setColorText("from-blue-500 via-blue-300 to-white");
  } else if (lower.includes("rain") && lower_daytime.includes("night")) {
     setColorText("from-blue-500 via-blue-300 to-white");
  } else if (lower.includes("clear") && lower_daytime.includes("day")) {
     setColorText("from-yellow-100 via-yellow-50 to-white");
  } else if (lower.includes("cloud") && lower_daytime.includes("night")) {
     setColorText("from-blue-700 via-blue-400 to-white");
  } else if (lower.includes("clear") && lower_daytime.includes("night")) {
         setColorText("from-blue-900 via-blue-500 to-white");
  } else if (lower.includes("snow") && lower_daytime.includes("day")) {
     setColorText("from-sky-400 via-sky-200 to-white");
  }

},[weather?.weather.climate,weather?.weather.daytime])
  return (
<div className={`relative font-weather overflow-y-auto overflow-x-hidden mt-20 min-h-screen w-full font-welcome transition-colors duration-500
   ${!isDarkMode ? "bg-black":"bg-white"}

    ${isDeleting ? "anim-fade-page" : ""}`}>
      <Background climate={weather?.weather.climate || "clear_sky"} daytime={daytime} isEffectOn={isEffectOn} />
       <div className={`fixed inset-0   ${!isDarkMode ? "bg-black/40":"bg-white/40"}`} />
         <TextWeather
                  isMuteNotif={isMuteNotif}
                  handleFormSubmit={handleFormSubmit}
                  setShowNotification={setShowNotification}
                  handleInputChange={handleInputChange}
                  setSuggestions={setSuggestions}
                  handleSelectSuggestion={handleSelectSuggestion}
                  setShowChat={ handleOpenChat}
                  getWeatherIcon={getWeatherIcon}
                  handleStarClick={handleStarClick}
                  colorText={colorText}
                  searchCoord={searchCoord}
                  weather={weather}
                  city={city}
                  Iscounting={Iscounting}
                  count={count}
                  error={error}
                  isDarkMode={isDarkMode}
                  suggestions={suggestions}
                  islocalHour={islocalHour}
                  isForecastOn={isForecastOn}
                  isStarred={isStarred}
                  isfarh={isfarh}
                  isKevin={isKevin}
                  isCelsius={isCelsius}
                  hasUnreadNotif={hasUnreadNotif}
                  isMile={isMile}
                  isKm={isKm}
                  notifPingColor={notifPingColor}
                  isWindySecond={isWindySecond}
                  hasUnread={hasUnread}
                  favCoord={favCoord}
                  mapCoord={mapCoord}
                  Coord={Coord}
                  liveClock={liveClock}
                  LevelIcon={LevelIcon}
         />   
      
         <SideBarElement
              isDarkmodeSaving={isDarkmodeSaving}
              open={open}
              isMeter={isMeter}
              isEffectActive={isEffectActive}
              isKm={isKm}
              isMile={isMile}
              isWindySecond={isWindySecond}
              isDarkMode={isDarkMode}
              isfarh={isfarh}
              isKevin={isKevin}
              isCelsius={isCelsius}
              islocalHour={islocalHour}
              isForecastOn={isForecastOn}
              isEffectOn={isEffectOn}
              isMusicStart={isMusicStart}
              random={random}
              volume={volume}
              showLogoutModal={showLogoutModal}
              Loop={Loop}
              username={username || ""}
              settingsRef={settingsRef}
              profile_user={profile_user}
              settingClick={settingClick}
              currentMusic={currentMusic}
              audioRef={audioRef}
              scrollDistance={scrollDistance}
              textRef={textRef}
              textContainerRef={textContainerRef}
              logouting={logouting}
              toggleSidebar={toggleSidebar}
              closeSidebar={closeSidebar}
              handleMeassureClick={handleMeassureClick}
              handleForecastClick={handleForecastClick}
              handleTemperatureClick={handleTemperatureClick}
              handleWindySpeedClick={handleWindySpeedClick}
              handleHourClick={handleHourClick}
              handleModeClick={handleModeClick}
              handleOpenHistory={handleOpenHistory}
              handleMusicClick={handleMusicClick}
              handleChangeMusic={handleChangeMusic}
              handleSettingClick={handleSettingClick}
              handleEffectClick={handleEffectClick}
              setShowFeedback={setShowFeedback}
              setShowSummary={setShowSummary}
              setSettingClick={setSettingClick}
              setShowLogoutModal={setShowLogoutModal}
              setShowPersonalInfo={setShowPersonalInfo}
              setCurrentMusic={setCurrentMusic}
              handleDeclineButton={handleDeclineButton}
              handleConfirmLogout={handleConfirmLogout}
            />
            <MusicList 
            volume={volume}
            volumeSlide={(e) => handleVolumeChange(e)}
              isOpen={showMusicModal} 
              isDarkMode={isDarkMode}
              handleMusicStart={handleMusicClick}
              loop ={Loop}
              isPlaying={isMusicStart}
              random={random}
              randomSwitch={handleClickRandom}
              loopMusic={handleClickLoop}
              isMusicStart={isMusicStart}
              onClose={() => setShowMusicModal(false)} 
              currentTrack={currentMusic}
              user={user}
              onSelect={(path) => setCurrentMusic(path)}
              audioRef={audioRef}
            />
            <FavoriteHistory
          error={error}
          count={count}
          isKm={isKm}
          isWindySecond={isWindySecond}

          isMile= {isMile}
          refresh={refresh}
          islocalHour={islocalHour}
          onRefresh={handleRefresh}
          onSearch={handleSearchFromHistory}
          isCelsius ={isCelsius}
          isfarh={isfarh}
          cloneCity={cloneCity}
          isOpen={showHistory}
          onClose={() => setShowHistory(false)}
          favList={favList}
          isDarkMode={isDarkMode}
          onDelete={handleDeleteFavorite}
          onDeleteAll={handleDeleteAllFavorites}
        />
        <Notification
        isOpen={showNotification}
        time_live={ttl}
        onClose={() => setShowNotification(false)}
        isDarkMode={isDarkMode}
        user={user}
        onUpdateStatus={handleNotifUpdate}
        refreshTrigger={notifRefresh}
        handleMuteNotifi={handleMuteNotifi}
        isMuteNotif={isMuteNotif}
      />
    <PersonalInfo
        isOpen={showPersonalInfo}
        onClose={() => setShowPersonalInfo(false)}
        isDarkMode={isDarkMode}
        user={user}
        isDelete={isDeleting}
        showDelete={showDelete}
        onDeleteShow={handleShowDelete}
        onDelete={() => {setShowPersonalInfo(false); handleDeleteAccount(); }}
        onUserUpdate={onUserUpdate}  
    />
      <Summary
      isOpen={showSummary}
      onClose={() => setShowSummary(false)}
      isDarkMode={isDarkMode}
    />
    <Feedback
        isOpen={showFeedback}
        onClose={() => setShowFeedback(false)}
        isDarkMode={isDarkMode}
        user={user}
    />

<ChatSocketProvider
      isActive={showChat}
      currentUserId={user.id.toString()}
      userGmail={user.gmail}
      userAccountType={user.account_type}
      currentUserName={user.full_name || user.username || "User"}
      onAuthError={() => {
  }}
      
      >
        <ChatRoom
        error={error}
        isOpen={showChat}
        userAccountType={user.account_type}
        onClose={() => setShowChat(false)}
        isDarkMode={isDarkMode}
        currentUserId={user.id.toString()}
        userGmail={user.gmail}
        userProfile={user.profile}
        onUnreadChange={onUnreadChange}   
      />
   </ChatSocketProvider>

</div>
  
  );
}

export default Weather;