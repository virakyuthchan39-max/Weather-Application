import React, { useEffect, useState } from 'react';
import { WeatherResponse } from '../../Effect_Service/Api/service/open_weather';
import Forecast from './forecast'; // Adjust path if needed
import { playAnimeClick } from '../../Effect_Service/Effect/sound_effect';
import { fetchElevation } from '../../Effect_Service/Api/service/open_weather';
interface SunArcGraphProps {
  dt: number;        // ម៉ោងបច្ចុប្បន្ន (Unix Timestamp)
  sunrise: number;   // ម៉ោងថ្ងៃរះ (Unix Timestamp)
  sunset: number;    // ម៉ោងថ្ងៃលិច (Unix Timestamp)
  moonrise: number;
  moonset: number;
}   

export const SunArcGraph: React.FC<SunArcGraphProps> = ({ dt, sunrise, sunset, moonrise, moonset }) => {
  // ✅ ១. គណនាតម្លៃដោយផ្ទាល់ដោយមិនប្រើ State ឬ Effect
  let isMoon = false;
  let progress = 0;

  // ពិនិត្យថាតើម៉ោងបច្ចុប្បន្នធំជាងព្រះអាទិត្យលិច ឬយល់ព្រមថាជាពេលយប់
  if (dt >= sunset || dt < sunrise) {
    isMoon = true;
    // គណនា progress សម្រាប់ព្រះចន្ទ (ពី moonrise ដល់ moonset)
    progress = (dt - moonrise) / (moonset - moonrise);
  } else {
    isMoon = false;
    // គណនា progress សម្រាប់ព្រះអាទិត្យ (ពី sunrise ដល់ sunset)
    progress = (dt - sunrise) / (sunset - sunrise);
  }

  // កំណត់ព្រំដែន 0 ដល់ 1
  if (progress < 0) progress = 0;
  if (progress > 1) progress = 1;

  // ២. កំណត់ទំហំ SVG
  const width = 300;
  const height = 150;
  const centerX = 150;
  const centerY = 140;
  const radiusX = 60;
  const radiusY = 120;

  // ៣. គណនាមុំ (Angle)
  const angle = Math.PI * (1 - progress);

  // គណនាទីតាំង X និង Y
  const celestialX = centerX + (radiusX * Math.cos(angle));
  const celestialY = centerY - (radiusY * Math.sin(angle));

  // ខ្សែកោង
  const pathD = `M ${centerX - radiusX} ${centerY} A ${radiusX} ${radiusY} 0 0 1 ${centerX + radiusX} ${centerY}`;

  return (
    <div className="relative w-full max-w-75 h-40 drop-shadow-lg/80 flex flex-col items-center">
      <svg width={width} height={height} className="overflow-visible">
        {/* Background Track */}
        <path
          d={pathD}
          fill="none"
          stroke="rgba(255, 255, 255, 0.2)"
          strokeWidth="4"
          strokeDasharray="4 4"
        />

        {/* Active Track */}
        <path
          d={pathD}
          fill="none"
          stroke="gray"
          strokeWidth="3.5"
        />

        {/* ✅ រូបតំណាងព្រះអាទិត្យ ឬ ព្រះចន្ទ */}
        <circle
          cx={celestialX}
          cy={celestialY}
          r="8"
          fill={isMoon ? "white" : "yellow"}
          className={`transition-all duration-500 drop-shadow-lg/100 ${
            isMoon ? "drop-shadow-gray-200" : "drop-shadow-yellow-400"
          }`}
        />
        
        {/* Glow Effect */}
        <circle
          cx={celestialX}
          cy={celestialY}
          r="14"
          fill={isMoon ? "white" : "yellow"}
          opacity="0.2"
          className={`transition-all duration-500 drop-shadow-lg/100 animate-pulse ${
            isMoon ? "drop-shadow-gray-200" : "drop-shadow-yellow-400"
          }`}
        />
      </svg>
    </div>
  );
};

interface WeatherStatsProps {
  isLocalHour: boolean;
  isfarh: boolean;
  isWindySecond: boolean;
  isKelvin: boolean;
  isKm: boolean;
  isMile: boolean;
  weather: WeatherResponse | null;
  isDarkMode: boolean;
}


const WeatherStats: React.FC<WeatherStatsProps> = ({ 
  isLocalHour, weather, isDarkMode, isfarh, isKelvin, isKm, isMile, isWindySecond 
}) => {
  // ១. ត្រូវដាក់ Hooks ទាំងអស់នៅខាងលើគេ (មុនពេល return)
  const [feelLikeIcon, setFeelLike] = useState("");
  const [elevation, setElevation] = useState(0);

  useEffect(() => {
    if (!weather?.location.lat || !weather?.location.lon) return;
    fetchElevation(weather.location.lat, weather.location.lon)
      .then(setElevation);
  }, [weather?.location.lat, weather?.location.lon]);
  useEffect(() => {
    if (!weather) return;
    // ចំណាំ៖ ត្រូវប្រាកដថា weather.temperature.feel_like_level មានពិត
    const level = weather.temperature.feel_like_level?.toLowerCase() || "";
    const modePath = isDarkMode ? "daymode" : "darkmode";
    if (level === "hot" || level === "extremely hot") {
     setFeelLike("/Icon/weather icon/feature/hot.svg");
    } else if (level === "cold" || level === "extremely cold") {
      setFeelLike("/Icon/weather icon/feature/cold.svg");
    } else {
       setFeelLike(`/Icon/weather icon/feature/${modePath}/average_${isDarkMode ? "black" : "white"}.svg`);
    }
  }, [weather, isDarkMode]);

  // ២. បន្ទាប់ពី Hooks រួចហើយ ទើបយើងពិនិត្យ return null បាន
  if (!weather) return null;

  let feelLike = "";
  if (isfarh) {
    feelLike = `${weather.temperature.feel_like_farhrenheit} °F`;
  } else if (isKelvin) {
    feelLike = `${weather.temperature.feel_like_kelvin} °K`;
  } else {
    feelLike = `${weather.temperature.feel_like_celsius} °C`;
  }
  let dewPoint = "";
  if (isfarh) {
   dewPoint= `${weather.forecast.hourly[0].dew_point_farhrenheit.toFixed(1)} °F`;
  } else if (isKelvin) {
    dewPoint = `${weather.forecast.hourly[0].dew_point_kelvin.toFixed(1)} °K`;
  } else {
    dewPoint = `${weather.forecast.hourly[0].dew_point_celsius.toFixed(1)} °C`;
  }

  let windySpeed = "";
  if(isMile){ windySpeed = `${(weather.forecast.hourly[0].wind_speed/1609.344).toFixed(4)} mi`; }
  else if (isKm){ windySpeed = `${(weather.forecast.hourly[0].wind_speed/1000).toFixed(4)} km`; }
  else { windySpeed = `${weather.forecast.hourly[0].wind_speed.toFixed(2)} m`; }
   
  let visibility = "";
  if(isMile){ visibility = `${(weather.temperature.visibility/1609.344).toFixed(2)} mile`; }
  else if (isKm){ visibility = `${(weather.temperature.visibility/1000)} km`; }
  else { visibility = `${weather.temperature.visibility} m`; }

  // city landscape
  let landscape = "";
  if(isMile){ landscape = `${(elevation/1609.344).toFixed(2)} mile`; }
  else if (isKm){ landscape = `${(elevation/1000)} km`; }
  else { landscape = `${elevation} m`; }

  let landscape_level= ""
  if(elevation <= 50){ landscape_level = "City"}
  else if (250 >= elevation && elevation > 50){ landscape_level = "Rolling"}
  else if( 250 < elevation && elevation <= 600){ landscape_level = "Hill"}
  else if( 600 < elevation && elevation <= 1500){ landscape_level = "Plateau"}
  else{ landscape_level = "Mountain"}
  let windySpeedPeriod = "";
  if (!isWindySecond && isKm){ windySpeedPeriod = `${((weather.weather.wind.speed * 3600)/1000).toFixed(2)} km/h`; }
  else if (!isWindySecond && isMile){ windySpeedPeriod = `${((weather.weather.wind.speed * 3600)/1609.344).toFixed(2)} mph`; }
  else if (!isWindySecond){

    windySpeedPeriod = `${((weather.weather.wind.speed * 3600).toFixed(0))} m/h`; }
  else { windySpeedPeriod = `${windySpeed}/s`; }

  // ៣. កែ Format ម៉ោងឱ្យត្រូវចិត្ត
  const formatWeatherDataTime = (dt: number, timezoneOffset: number): string | undefined => {
    const cityTimestamp = (dt + timezoneOffset) * 1000;
    const dateObject = new Date(cityTimestamp);
    
    // បើ isLocalHour ជា true (មានន័យថាជ្រើសរើស 24H)
    if (isLocalHour) { 
      const hours = dateObject.getUTCHours().toString().padStart(2, '0');
      const minutes = dateObject.getUTCMinutes().toString().padStart(2, '0');

      return `${hours}:${minutes}`; // ✅ លុប AM/PM ចេញ ព្រោះជា 24H
    } 
    // បើ isLocalHour ជា false (មានន័យថាជ្រើសរើស 12H)
    else {
      return dateObject.toLocaleTimeString('en-US', {
        timeZone: 'UTC',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true, // ✅ បង្ហាញ AM/PM
      });
    }
  };
  const [moon, setMoon] = useState<string>("");
const [rotateMoon, setRotateMoon] = useState<string>("");

useEffect(() => {
  const moon_value = weather?.forecast?.daily?.[0]?.mp_level?.toLowerCase() || "";

  // ✅ 1. Reset ការបង្វិលមកធម្មតាជានិច្ចមុននឹងពិនិត្យលក្ខខណ្ឌ
  setRotateMoon("");

  if (moon_value.includes("new")) {setMoon("/Icon/weather icon/feature/new_moon.svg");} 
  else if (moon_value.includes("waxing crescent")) { setMoon("/Icon/weather icon/feature/waxing_crescent_moon.svg");setRotateMoon("")} 
  else if (moon_value.includes("first quarter")) {setMoon("/Icon/weather icon/feature/first_quarter_moon.svg");;setRotateMoon("")}
  else if (moon_value.includes("waxing gibbous")) {setMoon("/Icon/weather icon/feature/waning_gibbous_moon.svg");setRotateMoon("rotate-180 bottom-1.5"); } 
  else if (moon_value.includes("full")) {setMoon("/Icon/weather icon/feature/full_moon.svg");setRotateMoon("")} 
  else if (moon_value.includes("waning gibbous") || moon_value.includes("gibbous")) { setMoon("/Icon/weather icon/feature/waning_gibbous_moon.svg");setRotateMoon("")} 
  else if (moon_value.includes("last quarter")) {setMoon("/Icon/weather icon/feature/first_quarter_moon.svg");setRotateMoon("rotate-180 bottom-1.5"); } 
  else if (moon_value.includes("waning crescent") || moon_value.includes("crescent")) {setMoon("/Icon/weather icon/feature/waxing_crescent_moon.svg");setRotateMoon("rotate-180 bottom-1.5")} 
  else { setMoon("/Icon/weather icon/feature/full_moon.svg");}
}, [weather]);
 
  const [activeTab, setActiveTab] = useState<'hourly' | 'daily'>('hourly');
   const handleClickCategory=()=>{
    playAnimeClick()
    if(activeTab === "hourly") return setActiveTab("daily")
    return setActiveTab("hourly")
  }
  return (
    <div className={`p-4 rounded-xl relative bottom-0 mt-2  flex flex-col gap-2 w-full ${!isDarkMode ? "text-white":"text-black"}
    max-[800px]:-bottom-10  
    max-[600px]:w-md
    max-[500px]:w-sm
    max-[400px]:w-xs`}>
      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Wind Speed 
                <img src="/Icon/weather icon/feature/darkmode/wind_white.svg"
                alt="wind icon" className={`ml-2 w-5.5 h-5.5 ${isDarkMode ? "invert":""}`}/>
        </span>
        <span className="font-bold text-sm">
          <span className = "mr-2">({weather.forecast.daily[0].wind_level})</span>
          {windySpeedPeriod}
        </span>
      </div>
      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Pressure
                <img src="/Icon/weather icon/feature/darkmode/pressure_white.svg" 
                alt="pressure icon" className={`ml-2 w-5.5 h-5.5 ${isDarkMode ? "invert":""}`}/>
        </span>
        <span className="font-bold text-sm">
          <span className = "mr-2">({weather.forecast.hourly[0].pressure_level})</span>
            {weather.temperature.pressure} hPa
          </span>
      </div>
      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Visibility
               <img src= "/Icon/weather icon/feature/darkmode/visible_white.svg"
                alt="visibility icon" className={`ml-2 w-5.5 h-5.5 ${isDarkMode ? "invert":""}`}/>
        </span>
        <span className="font-bold text-sm">{visibility}</span>
      </div>
      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Feels Like
            <img src={feelLikeIcon || `/Icon/weather icon/feature/${isDarkMode ? "darkmode" : "daymode"}/average_${isDarkMode ? "black" : "white"}.svg`} alt="Feels Like icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">{feelLike}</span>
      </div>
      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Humidity
            <img src="/Icon/weather icon/feature/darkmode/humidity_white.svg"
                alt="humidity icon" className={`${isDarkMode ? "invert":""} ml-2 w-5.5 h-5.5`}/>
        </span>
        <span className="font-bold text-sm">{weather.temperature.humidity}%</span>
      </div>
       <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Update Weather Time 
               <img src="/Icon/weather icon/feature/darkmode/time_white.svg"
                alt="visibility icon" className={`ml-2 w-5.5 h-5.5 ${isDarkMode ? "invert":""}`}/>
        </span>
        <span className="font-bold flex  text-sm"> 
          <span className="mx-10 relative flex -right-8
          max-[500px]:-right-4 h-0">
              <img
                  src={weather.location.country_code !== "" ? `https://flagcdn.com/w80/${weather.location.country_code.toLowerCase()}.png` : "/Icon/weather icon/feature/antartica_flag.svg"}
                  alt="Country Flag"
                  className="w-7 h-7 drop-shadow-lg/20 bottom-1 ml-2 object-contain rounded-sm relative
                  max-[500px]:scale-95 max-[500px]:bottom-1
                  max-[400px]:scale-300 max-[400px]:bottom-1 max-[400px]:right-2"/>
          </span>
          {formatWeatherDataTime(weather.datetime.dt, weather.datetime.offset)}
        </span>
      </div>
      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">UV Rate
            <img src="/Icon/weather icon/feature/darkmode/uv_white.svg"
                alt="UV rate icon" className={` ${isDarkMode ? "invert":""} ml-2 w-5.5 h-5.5 pb-0.5`}/>
        </span>
        <span className="font-bold text-sm">
          <span className = "mr-2">({weather.weather.extra_info.check_uv_rate})</span>
             {weather.weather.extra_info.uv_rate}
        </span>
      </div>
       <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Chance Of Rain
            <img src="/Icon/weather icon/weather/chance_of_rain.svg"
                alt="Rain icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">{weather.weather.extra_info.chance_of_rain}%</span>
      </div>
       <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Clouds Cover
            <img src="/Icon/weather icon/feature/cloud.svg"
                alt="Rain icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">
            <span className = "mr-2">({weather.forecast.hourly[0].clouds_level})</span>
            {weather.forecast.hourly[0].clouds_cover}%
            </span>
      </div>
      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm"> Air Quality
            <img src="/Icon/weather icon/feature/air_quality.svg"
                alt="Air quality icon" className={`${!isDarkMode ? "invert":""} ml-2 w-6.5 h-6.5 scale-120 pb-0.5`}/>
        </span>
        <span className="font-bold text-sm">
          <span className = "mr-2">({weather.weather.extra_info.check_air_quality})</span>
          {weather.weather.extra_info.air_quality}
        </span>
      </div>
       <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm"> Moon Phase
            <img src={moon || "/Icon/weather icon/feature/full_moon.sv"}
                alt="Moon icon" className={`ml-2 w-6.5 h-6.5 scale-120 relative pb-1.5 ${rotateMoon}`}/>
        </span>
        <span className="font-bold text-sm">
          <span className = "mr-2">({weather.forecast.daily[0].mp_level})</span>
          {weather.forecast.daily[0].moon_phase}%
          </span>
      </div>
     <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Dew Point
            <img src="/Icon/weather icon/feature/daymode/temperature_black.svg"
                alt="Dew point icon" className={`${!isDarkMode ? "invert":""} ml-2 w-6.5 h-6.5 scale-120 pb-0.5`}/>
        </span>
        <span className="font-bold text-sm">
          <span className = "mr-2">({weather.forecast.hourly[0].dew_level})</span>
           {dewPoint}
        </span>
      </div>
       <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Elevation
            <img src="/Icon/weather icon/feature/elevation.svg"
                alt="Dew point icon" className={`${!isDarkMode ? "invert":""} ml-2 w-6.5 h-6.5 scale-95 pb-1`}/>
        </span>
        <span className="font-bold text-sm">
          <span className = "mr-2">({landscape_level})</span>
           {landscape}
        </span>
      </div>
       {((weather.weather.rain_hour && weather.weather.rain_hour !== 0) || (weather.forecast.hourly[0].rain_hour !== 0 && weather.forecast.hourly[0].rain_hour)) && 
        <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Rain
            <img src="/Icon/weather icon/weather/chance_of_rain.svg" alt="Rain Hour icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">
           <span className="mr-2">({weather.forecast.hourly[0].rain_level})</span>
           {weather.weather.rain_hour || weather.forecast.hourly[0].rain_hour}mm/h
        </span>
      </div>}
        { ( (weather.weather.snow_hour && weather.weather.snow_hour !== 0) || (weather.forecast.hourly[0].snow_hour !== 0 && weather.forecast.hourly[0].snow_hour)) && 
        <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Snow
            <img src="/Icon/weather icon/feature/snow_hour.svg" alt="Snow Hour icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">
          <span className="mr-2">({weather.forecast.hourly[0].snow_level})</span>
           {weather.weather.snow_hour || weather.forecast.hourly[0].snow_hour}mm/h
        </span>
      </div>
      }
      <div className="flex flex-col mb-5 relative top-5">
        <span className="font-semibold flex text-sm mb-3">
          Forecast
          <img src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/forecast_white.svg" : "/Icon/weather icon/feature/daymode/forecast_black.svg"} 
            alt="visibility icon" className="ml-2 w-5.5 h-5.5 relative bottom-1"/>
            <div className="flex gap-4 mb-4 border-b border-gray-500/30 pb-2">
              <div onClick={()=>{handleClickCategory()}} className= "absolute flex cursor-pointer w-35 -top-2 left-[65%] items-center justify-center rounded-full bg-gray-600  shadow-inner \
               max-[400px]:scale-85 max-[400px]:left-[55%] max-[600px]:left-[65%] max-[500px]:left-[60%] \
               max-[900px]:left-[75%]">
                  <div className = {`absolute h-8 w-15 rounded-full  from-cyan-400
                    to-blue-500  shadow-md drop-shadow-lg/90 transition-transform duration-500 ease-in-out ${activeTab === "hourly" ? "-translate-x-8 bg-linear-to-r":"translate-x-8 bg-linear-to-l"}`}/>
                  <div className = {`relative left-3 z-10 flex w-0.5  items-center justify-center py-2.5 font-bold transition-colors  ${activeTab !== "daily" ? "text-white":"text-gray-400 text-shadow-gray-900 text-shadow-lg/80"}`}>Hourly</div>
                  <div className={`relative left-6 z-10 flex w-1/2 items-center ml-5 justify-center py-2.5 font-bold transition-colors  ${activeTab === "daily" ? 'text-white' : 'text-gray-400 text-shadow-gray-900 text-shadow-lg/80'}`}>Daily</div>
             </div>    
          </div>
        </span> 
          <Forecast 
          activeTab={activeTab}
            isLocalHour={isLocalHour}
            weather={weather} 
            isDarkMode={isDarkMode}
            isfarh={isfarh}
            isKevin={isKelvin}
            isKm={isKm}
            isMile={isMile}
            isWindySecond={isWindySecond}
          />
      </div>
      <div className={`flex justify-between border-b border-t ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <div className="flex gap-2 absolute bottom-75 z-20 max-[400px]:scale-85">
          <span className="font-bold text-sm text-nowrap relative">{formatWeatherDataTime(weather.datetime.sunrise_dt,weather.datetime.offset)}</span>
          <span className="font-semibold flex text-sm">Sunset
              <img src="/Icon/weather icon/feature/sunset.svg"
                  alt="Sunset icon" className={`${!isDarkMode ? "invert":""} ml-2 w-6.5 h-6.5 pb-0.5 relative bottom-1.5`}/>
            </span>
        </div>
    
        <div className="flex gap-2 absolute bottom-85 z-20 max-[400px]:scale-80">
              <span className="font-bold text-sm text-nowrap relative">{formatWeatherDataTime(weather.datetime.sunset_dt,weather.datetime.offset)}</span>
              <span className="font-semibold flex text-sm">Sunrise
                  <img src="/Icon/weather icon/feature/sunrise.svg"
                      alt="Sunrise icon" className={`${!isDarkMode ? "invert":""} ml-2 w-6.5 h-6.5 relative bottom-1.5 pb-0.5`}/>
              </span>
        </div>
        <div className="flex gap-2 absolute bottom-95 right-0 z-20 max-[900px]:bottom-85 max-[400px]:scale-80 max-[900px]:right-5">
              <span className="font-bold text-sm text-nowrap relative">{formatWeatherDataTime(weather.forecast.daily[0].moonrise_dt,weather.datetime.offset)}</span>
              <span className="font-semibold flex text-sm">Moonrise
                  <img src="/Icon/weather icon/feature/moonrise.svg"
                      alt="Moonrise icon" className={`${!isDarkMode ? "invert":""} ml-2 w-6.5 h-6.5 relative bottom-1.5 pb-0.5`}/>
              </span>        
        </div>
         <div className="flex gap-2 absolute bottom-85 right-0 z-20 max-[900px]:bottom-75 max-[400px]:scale-80 max-[900px]:right-5">
              <span className="font-bold text-sm text-nowrap relative">{formatWeatherDataTime(weather.forecast.daily[0].moonset_dt,weather.datetime.offset)}</span>
              <span className="font-semibold flex text-sm">Moonset
                  <img src="/Icon/weather icon/feature/moonset.svg"
                      alt="Moonset icon" className={`${!isDarkMode ? "invert":""} ml-2 w-6.5 h-6.5 relative bottom-1.5 pb-0.5`}/>
              </span>
        </div>
        <div className = "relative left-12.5 scale-90  \
         max-[900px]:mb-25 max-[900px]:left-30 max-[600px]:left-15 max-[500px]:left-10 max-[400px]:left-0">
            <SunArcGraph sunrise={weather.datetime.sunrise_dt} moonset={weather.forecast.daily[0].moonset_dt} moonrise ={weather.forecast.daily[0].moonrise_dt} sunset={weather.datetime.sunset_dt} dt={weather.datetime.dt}/> 
        </div>
        
      </div>
      
 
      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm max-[400px]:text-[0.8rem] max-[500px]:scale-95 relative max-[500px]:bottom-1.5">Wind Direction From
            <img src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/direction_white.svg":"/Icon/weather icon/feature/daymode/direction_black.svg"} 
            alt="Feels Like icon"
            className="ml-2 w-5.5 h-5.5  relative max-[400px]:scale-95 max-[400px]:right-1 max-[400px]:pb-0.5"/>
        </span>
        <span className="font-bold text-sm max-w-xl absolute text-right left-72 
         
          max-[900px]:left-100
          max-[700px]:left-100 
          max-[600px]:left-72
          max-[500px]:left-55 max-[500px]:scale-90
          max-[400px]:left-42.5 max-[400px]:text-[0.8rem]">({weather.weather.wind.direction}) {weather.weather.wind.deg}°</span>
       <div className= "relative \
       max-[900px]:left-10 max-[900px]:scale-110 scale-130 \
       max-[800px]:left-10 max-[800px]:-top-3 \
       max-[500px]:left-10 max-[500px]:-top-2 max-[500px]:scale-110 \
       max-[400px]:scale-20  max-[400px]:-left-10 max-[400px]:top-2">
          <img
          alt ="Compass Icon" 
          src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/compass_white.svg":"/Icon/weather icon/feature/daymode/compass_black.svg"}
          className="w-30 h-50 mt-10 relative drop-shadow-lg/30 right-30 scale-130
          max-[900px]:scale-160 max-[900px]:right-55 max-[800px]:scale-170 max-[800px]:right-55
          max-[600px]:scale-180 max-[600px]:right-35 
          max-[400px]:scale-900 max-[400px]:right-40"/>
            <img
            alt="Arrow Icon"
            style={{
                transform: `rotate(${weather.forecast.hourly[0].wind_deg}deg)`,
                transition: "transform 1.2s ease-in-out"
              }}
            src="/Icon/weather icon/feature/arrow_pointer.svg"
            className= {`w-10 h-10 top-30  drop-shadow-lg/30 absolute rotate-180 right-40 scale-130
          max-[900px]:right-65 max-[600px]:right-45
          max-[400px]:scale-750 max-[400px]:right-45`}/>
         </div>
      </div>
    </div>
  );
};
export default WeatherStats;