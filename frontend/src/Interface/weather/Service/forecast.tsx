import React, { useRef } from 'react';
import { WeatherResponse } from '../../../Effect_Service/Api/service/open_weather';
import "./weather.css"

interface ForecastProps {
  weather: WeatherResponse | null;
  isDarkMode: boolean;
  isfarh: boolean;
  isKevin: boolean;
  isLocalHour: boolean;
  isKm: boolean;
  isMile: boolean;
  isWindySecond: boolean;
  activeTab: string
}
// dt:number,offset:number
const Forecast: React.FC<ForecastProps> = ({
  weather, isDarkMode, isfarh,activeTab, isKevin, isLocalHour, isKm, isMile, isWindySecond
}) => {

  const scrollRef = useRef<HTMLDivElement>(null);

  if (!weather) return null;

  const dataList = (activeTab === 'hourly' ? weather.forecast?.hourly : weather.forecast?.daily) || [];

  

  // Wind Speed & Direction logic
  const getWind = (speed: number, deg: number) => {
    let spd = "";
    if (!isWindySecond) {
      if (isKm) spd = `${((speed * 3600) / 1000).toFixed(0)} km/h`;
      else if (isMile) spd = `${((speed * 3600) / 1609.344).toFixed(0)} mph`;
      else spd = `${(speed * 3600).toFixed(0)} m/h`;
    } else {
      if (isKm) spd = `${(speed / 1000).toFixed(3)} km/s`;
      else if (isMile) spd = `${(speed / 1609.344).toFixed(3)} mi/s`;
      else spd = `${speed.toFixed(1)} m/s`;
    }
    return { speed: spd, deg: deg };
  };
  const getIconPath = (lowers: string, iconCode: string) => {


    const lower = (lowers || "").toLowerCase()
    const lower_daytime = (iconCode || "").includes('d');

    // Simple mapper, you can expand this based on your exact files
     if ((lower.includes("rain") || lower.includes("drizzle")) && lower_daytime) {
      return "/Icon/weather icon/weather/rainy_day.svg";
  } else if (lower.includes("thunder") || lower.includes("storm")) {
    return "/Icon/weather icon/weather/storm.svg";
  } 
  else if ((lower.includes("mist") || lower.includes("fog") || lower.includes("haze")) && !lower_daytime) {
    return "/Icon/weather icon/weather/night_mist.svg";
  }
  else if ((lower.includes("mist") || lower.includes("fog") || lower.includes("haze"))  && lower_daytime) {
    return "/Icon/weather icon/weather/mist.svg";
  } else if ((lower.includes("cloud") || lower.includes("overcast")) && lower_daytime) {
    return "/Icon/weather icon/weather/cloudy.svg";
  } else if (lower.includes("wind") || lower.includes("breeze")) {
    return "/Icon/weather icon/weather/wind.svg";
  } else if (lower.includes("rain") && !lower_daytime) {
    return "/Icon/weather icon/weather/rainy_night.svg";
  } else if (lower.includes("clear") && lower_daytime) {
    return "/Icon/weather icon/weather/clear.svg";
  } else if (lower.includes("cloud") && !lower_daytime) {
    return "/Icon/weather icon/weather/night_cloudy.svg";
  } else if (lower.includes("clear") && !lower_daytime) {
    return "/Icon/weather icon/weather/night_clear.svg";
  } else if (lower.includes("snow") && lower_daytime) {
    return "/Icon/weather icon/weather/snow_day.svg";
  }
  else if (lower.includes("snow") && !lower_daytime) {
    return "/Icon/weather icon/weather/snow_night.svg";
  }
  
  // Default Icon បើគ្មានអ្វីត្រូវគ្នា
  return "/Icon/weather icon/weather/clear_sky.svg"; 
  };
  return (
    <div className={`w-full  relative max-w-100  mx-auto
        max-[900px]:max-w-135  max-[900px]:right-5 
        max-[500px]:max-w-85
        max-[400px]:max-w-100 max-[400px]:-right-1`}>
      {/* Carousel Container */}
      <div className="relative  w-full">
    
       
        {/* Scrollable List */}
        <div
          ref={scrollRef}
          className="flex gap-3 pl-4 overflow-x-auto custom-scrollbar scroll-smooth snap-x snap-mandatory py-8"
        >
          {dataList && dataList.map((item: any, index: number) => {
            if (!item) return null; 
            const partial_date = item.date?.split(',')[0] || "";
            const last_part_date = item.date?.split(",")[1] || "";
            const isActive = index === 0;
            const tempStr = activeTab === 'hourly' 
              ? (isfarh ? `${item.fahrenheit.toFixed(1)}°F` : isKevin ? `${(item.celsius + 273.15).toFixed(1)}°K` : `${item.celsius.toFixed(1)}°C`)
               : (isfarh ? `${item.fahrenheit.toFixed(1)}°F` : isKevin ? `${(item.temp_day + 273.15).toFixed(1)}°K` : `${item.temp_day.toFixed(1)}°C`);
            const timeStr = activeTab === 'hourly' ? (!isLocalHour ? (item.local_time.startsWith("0") ? item.local_time.slice(1):item.local_time)
             :item.time)
              : 
              <div className ="block mb-5">
              <span  className ="block mb-1">{partial_date}</span>
               <span className="absolute left-6.5 opacity-60">{last_part_date}</span>
              </div>
            // Wind Speed (Backend ផ្តល់ wind_speed មកស្រាប់)
            const windSpeed = item.wind_speed || 0;
            const windDeg = item.wind_deg || 0;
            
                 // បើអ្នកចង់បង្ហាញល្បឿនខ្យល់ធម្មតា
            let windStr = getWind(windSpeed,windDeg) 
              

            return (
             <div
                    key={index}
                    className={`flex flex-col items-center justify-between p-3 rounded-xl min-w-22.5 snap-center transition-all duration-300
                        ${isActive 
                        ? (!isDarkMode ? "bg-cyan-500/80 drop-shadow-cyan-500/50 text-black scale-105 drop-shadow-lg/80 border border-blue-600/50" : "bg-cyan-500/80 text-white scale-105 drop-shadow-xl/50 drop-shadow-blue-500/50 border border-cyan-400/50") 
                        : (!isDarkMode ? "bg-cyan-400/20 text-white scale-100 hover:bg-cyan-400/50" : "bg-blue-400/30 text-black scale-100 hover:bg-blue-600/30")}
                    `}
                    >
                    {/* Time / Day */}
                    <span className="font-bold text-sm text-nowrap">
                        {timeStr}
                    </span>

                    {/* Icon */}
                    <img
                        src={getIconPath(item.weather_main, item.weather_icon)}
                        alt="Weather Icon"
                        className="w-8 h-8 my-2 object-contain drop-shadow-md"
                    />

                    {/* Temperature */}
                    <span className="font-bold text-lg">
                        {tempStr}
                    </span>

                    {/* Wind Speed & Direction */}
                    <div className="flex items-center gap-1 mt-2 pl-7 mr-2.5">
                        <div className = "flex">
                        <img
                        src="/Icon/weather icon/feature/arrow_pointer.svg"
                        alt="Direction"
                        className={`w-3 h-3 scale-150 rotate-180`}
                        style={{ transform: `rotate(${windDeg}deg)` }}
                        />

                    <span className="text-xs ml-2 font-semibold">{windStr.speed}</span>
                    <div className = "flex mt-8 pl-0 relative right-[60%]">
                        <img
                        src="/Icon/weather icon/feature/darkmode/humidity_white.svg"
                        alt="Humidity Icon"
                        className={`w-3 h-3 mr-2 scale-150 ${ !isActive ? (isDarkMode ? "invert":""):(!isDarkMode ? "invert":"")}`}
                        />
                          <span className="text-xs font-semibold ">{item.humidity}%</span>
                        </div>
                        </div>
                    </div>
                    </div>
                );
          })}
        </div>
      </div>
    </div>
  );
};

export default Forecast;