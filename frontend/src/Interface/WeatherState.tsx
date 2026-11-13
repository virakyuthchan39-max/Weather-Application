import React, { useEffect, useState } from 'react';
import { WeatherResponse } from '../Effect_Service/Api/service/open_weather';



interface SunArcGraphProps {
  dt: number;        // ម៉ោងបច្ចុប្បន្ន (Unix Timestamp)
  sunrise: number;   // ម៉ោងថ្ងៃរះ (Unix Timestamp)
  sunset: number;    // ម៉ោងថ្ងៃលិច (Unix Timestamp)
}

export const SunArcGraph: React.FC<SunArcGraphProps> = ({ dt, sunrise, sunset }) => {
  // 1. គណនាភាគរយវឌ្ឍនភាពនៃព្រះអាទិត្យ (ពី 0.0 ដល់ 1.0)
  let progress = (dt - sunrise) / (sunset - sunrise);
  
  // កំណត់ព្រំដែនកុំឱ្យវាហួសរង្វង់ (0% ទៅ 100%)
  if (progress < 0) progress = 0;
  if (progress > 1) progress = 1;

  // 2. កំណត់ទំហំ SVG Canvas
  const width = 300;
  const height = 150;

  const centerX = 150;
  const centerY = 140;

  // កាំអ័ក្ស X (ទទឹងខ្សែកោង) និង កាំអ័ក្ស Y (កម្ពស់/ភាពស្រួច)
  const radiusX = 60;
  const radiusY = 120; // 💡 កាន់តែតូច (ឧ. 70 ឬ 60) ខ្សែកោងកាន់តែខ្ពស់ស្រួច

  // 3. បំប្លែង Progress ទៅជាមុំ (Angle) ពី 180 ដឺក្រេ (ឆ្វេង/Sunrise) ទៅ 0 ដឺក្រេ (ស្តាំ/Sunset)
  const angle = Math.PI * (1 - progress);

  // គណនាកូអរដោនេ X និង Y របស់ព្រះអាទិត្យឱ្យត្រូវគ្នាជាមួយ Ellipse
  const sunX = centerX + (radiusX * Math.cos(angle));
  const sunY = centerY - (radiusY * Math.sin(angle));

  // 2. ប្រើប្រាស់ SVG Elliptical Arc Path ដែលស៊ីសង្វាក់គ្នាល្អឥតខ្ចោះ
  const pathD = `M ${centerX - radiusX} ${centerY} A ${radiusX} ${radiusY} 0 0 1 ${centerX + radiusX} ${centerY}`;
  return (
    <div className="relative w-full max-w-75 h-40 drop-shadow-lg/80 flex  flex-col items-center">
      <svg width={width} height={height} className="overflow-visible ">
        {/* ខ្សែកោងផ្ទៃខាងក្រោយ (Background Track) */}
        <path
          d={pathD}
          fill="none"
          stroke="rgba(255, 255, 255, 0.2)"

          strokeWidth="4"
          strokeDasharray="4 4" // បើចង់បានបន្ទាត់ខ្សែកោងដាច់ៗ
        />

        {/* ខ្សែកោងបង្ហាញដំណើរការដែលបានដើររួច (Active Track) */}
        <path
          d={pathD}
          fill="none"
          stroke="gray"
          strokeWidth="3.5"
        
          
          // អ្នកអាចប្រើ strokeDashoffset ដើម្បីធ្វើ Animation បន្ថែមបើចង់បាន
        />

        {/* រូបតំណាងព្រះអាទិត្យ (Sun Icon / Circle) ដែលរំកិលតាម dt */}
        <circle
          cx={sunX}
          cy={sunY}
          r="8"
          fill="yellow"
          className="drop-shadow-lg transition-all drop-shadow-lg/100 drop-shadow-yellow-400 duration-500 "
        />
        {/* ពន្លឺជុំវិញព្រះអាទិត្យ (Glow effect) */}
        <circle
          cx={sunX}
          cy={sunY}
          r="14"
          fill="yellow"
          opacity="0.2"
          className="transition-all duration-500 drop-shadow-lg/100  drop-shadow-yellow-400  animate-pulse"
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
  
  useEffect(() => {
    if (!weather) return;
    // ចំណាំ៖ ត្រូវប្រាកដថា weather.temperature.feel_like_level មានពិត
    const level = weather.temperature.feel_like_level?.toLowerCase() || "";
    const modePath = isDarkMode ? "daymode" : "darkmode";
    if (level === "hot" || level === "extremely hot") {
      setFeelLike("/Icon/weather icon/feature/hot.svg");
    } else if (level === "cold" || level === "extremely cold") {
      setFeelLike("/Icon/weather icon/feature/cold.svg");
    } else if (level === "average") {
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

  let windySpeed = "";
  if(isMile){ windySpeed = `${(weather.weather.wind.speed/1609.344).toFixed(4)} mi`; }
  else if (isKm){ windySpeed = `${(weather.weather.wind.speed/1000).toFixed(4)} km`; }
  else { windySpeed = `${weather.weather.wind.speed.toFixed(2)} m`; }
   
  let visibility = "";
  if(isMile){ visibility = `${(weather.temperature.visibility/1609.344).toFixed(2)} mile`; }
  else if (isKm){ visibility = `${(weather.temperature.visibility/1000)} km`; }
  else { visibility = `${weather.temperature.visibility} m`; }

  let windySpeedPeriod = "";
  if (!isWindySecond && isKm){ windySpeedPeriod = `${((weather.weather.wind.speed * 3600)/1000).toFixed(2)} km/h`; }
  else if (!isWindySecond && isMile){ windySpeedPeriod = `${((weather.weather.wind.speed * 3600)/1609.344).toFixed(2)} mi/h`; }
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

  return (
    <div className={`p-4 rounded-xl relative bottom-0 mt-2 flex flex-col gap-2 w-full ${!isDarkMode ? "text-white":"text-black"}
    max-[800px]:-bottom-10
    max-[600px]:w-md
    max-[500px]:w-sm
    max-[400px]:w-xs`}>
      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Wind Speed 
                <img src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/wind_white.svg" : "/Icon/weather icon/feature/daymode/wind_black.svg"} 
                alt="wind icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">{windySpeedPeriod}</span>
      </div>

      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Pressure
                <img src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/pressure_white.svg" : "/Icon/weather icon/feature/daymode/pressure_black.svg"} 
                alt="pressure icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">{weather.temperature.pressure} hPa</span>
      </div>

      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Visibility
               <img src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/visible_white.svg" : "/Icon/weather icon/feature/daymode/visible_black.svg"} 
                alt="visibility icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">{visibility}</span>
      </div>

      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Feels Like
            <img src={feelLikeIcon} alt="Feels Like icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">{feelLike}</span>
      </div>

      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Humidity
            <img src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/humidity_white.svg" : "/Icon/weather icon/feature/daymode/humidity_black.svg"} 
                alt="humidity icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">{weather.temperature.humidity}%</span>
      </div>

       <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Update Weather Time 
               <img src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/time_white.svg" : "/Icon/weather icon/feature/daymode/time_black.svg"} 
                alt="visibility icon" className="ml-2 w-5.5 h-5.5"/>
        </span>

        <span className="font-bold flex  text-sm"> 
          <span className="mx-10 relative flex -right-8
          max-[500px]:-right-4">
              <img
                  src={weather.location.country_code !== "" ? `https://flagcdn.com/w80/${weather.location.country_code.toLowerCase()}.png` : "/Icon/weather icon/feature/antartica_flag.svg"}
                  alt="Country Flag"
                  className="w-7 h-7 drop-shadow-lg/20 bottom-1 ml-2 object-contain rounded-sm relative
                  max-[500px]:w-9 max-[500px]:h-9 max-[500px]:bottom-2
                  max-[400px]:mx-2.5 max-[400px]:bottom-2 max-[400px]:right-2"/>
          </span>
          {formatWeatherDataTime(weather.datetime.dt, weather.datetime.offset)}
        </span>
      </div>

      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">UV Rate
            <img src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/uv_white.svg" : "/Icon/weather icon/feature/daymode/uv_black.svg"} 
                alt="UV rate icon" className="ml-2 w-5.5 h-5.5 pb-0.5"/>
        </span>
        <span className="font-bold text-sm">({weather.weather.extra_info.check_uv_rate}) {weather.weather.extra_info.uv_rate}</span>
      </div>

       <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm">Chance Of Rain
            <img src="/Icon/weather icon/weather/chance_of_rain.svg"
                alt="Rain icon" className="ml-2 w-5.5 h-5.5"/>
        </span>
        <span className="font-bold text-sm">{weather.weather.extra_info.chance_of_rain}%</span>
      </div>

      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm"> Air Quality
            <img src="/Icon/weather icon/feature/air_quality.svg"
                alt="Air quality icon" className={`${!isDarkMode ? "invert":""} ml-2 w-6.5 h-6.5 scale-120 pb-0.5`}/>
        </span>
        <span className="font-bold text-sm">({weather.weather.extra_info.check_air_quality}) {weather.weather.extra_info.air_quality}</span>
      </div>

       <div className={`flex justify-between mb-50  ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
          <span className="font-semibold flex text-sm">Forecast Hours
                <img src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/visible_white.svg" : "/Icon/weather icon/feature/daymode/visible_black.svg"} 
                  alt="visibility icon" className="ml-2 w-5.5 h-5.5"/>
          </span>
          <span className="font-bold text-sm"></span>
      </div>

      <div className={`flex justify-between border-b border-t ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <div className="flex gap-2 absolute bottom-70 z-20">
          <span className="font-bold text-sm text-nowrap relative ">{weather.datetime.sunrise}</span>
          <span className="font-semibold flex text-sm">Sunset
              <img src="/Icon/weather icon/feature/sunset.svg"
                  alt="Sunset icon" className={`${!isDarkMode ? "invert":""} ml-2 w-6.5 h-6.5 pb-0.5 relative bottom-1.5`}/>
            </span>
         
            
        </div>
        <div className="flex gap-2 absolute bottom-85 z-20">
              <span className="font-bold text-sm text-nowrap relative">{weather.datetime.sunset}</span>
              <span className="font-semibold flex text-sm">Sunrise
                  <img src="/Icon/weather icon/feature/sunrise.svg"
                      alt="Sunrise icon" className={`${!isDarkMode ? "invert":""} ml-2 w-6.5 h-6.5 relative bottom-1.5 pb-0.5`}/>
              </span>
           
        </div>
        <div className = "relative left-20">
            <SunArcGraph sunrise={weather.datetime.sunrise_dt} sunset={weather.datetime.sunset_dt} dt={weather.datetime.dt}/> 
        </div>
      </div>
      
 
      <div className={`flex justify-between border-b ${!isDarkMode ? "border-gray-200":"border-gray-900"} pb-1`}>
        <span className="font-semibold flex text-sm max-[400px]:text-[0.8rem]">Wind Direction To
            <img src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/direction_white.svg":"/Icon/weather icon/feature/daymode/direction_black.svg"} 
            alt="Feels Like icon"
            className="ml-2 w-5.5 h-5.5 relative max-[400px]:scale-95 max-[400px]:right-1 max-[400px]:pb-0.5"/>
        </span>
        <span className="font-bold text-sm pl-10 absolute text-right left-80 
          max-[2000px]:left-72.5
          max-[900px]:left-55
          max-[800px]:left-84 
          max-[700px]:left-51 
          max-[600px]:left-72
          max-[500px]:left-55 
          max-[400px]:left-42.5 max-[400px]:text-[0.8rem]">({weather.weather.wind.direction}) {weather.weather.wind.deg}°</span>
       <div className= "relative \
       max-[900px]:left-10 max-[900px]:scale-110 scale-130 \
       max-[800px]:left-10 max-[800px]:-top-3 \
       max-[500px]:left-10 max-[500px]:-top-2 max-[500px]:scale-110 \
       max-[400px]:scale-20  max-[400px]:-left-10 max-[400px]:top-2">
          <img
            src={!isDarkMode ? "/Icon/weather icon/feature/darkmode/compass_white.svg":"/Icon/weather icon/feature/daymode/compass_black.svg"}
          className="w-30 h-50 mt-10 relative drop-shadow-lg/30 right-30 scale-130
          max-[900px]:scale-160 max-[900px]:right-35 max-[800px]:scale-170 max-[800px]:right-35
          max-[500px]:scale-180 max-[500px]:right-35 
          max-[400px]:scale-900 max-[400px]:right-40"/>
            <img
            style={{
                transform: `rotate(${weather.weather.wind.deg}deg)`,
                transition: "transform 1.2s ease-in-out"
              }}
            src="/Icon/weather icon/feature/arrow_pointer.svg"
          className= {`w-10 h-10 top-30  drop-shadow-lg/30 rotate-180 absolute  right-40 scale-130
          max-[900px]:right-45
          max-[400px]:scale-750 max-[400px]:right-40`}/>
         </div>
      </div>
    
    

    </div>
  );
};
export default WeatherStats;