import React, { useEffect ,useState} from 'react';
import { WeatherResponse } from '../../Effect_Service/Api/service/open_weather';
import WeatherStats from '../WeatherState';
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { OPEN_WEATHER_API_KEY} from './secret';
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { playAnimeClick } from '../../Effect_Service/sound_effect';

// ✅ Fix default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface WeatherMapProps {
  isLocalHour: boolean;
  isDarkMode: boolean;
  isfarh: boolean;
  isWindySecond: boolean;
  isKm: boolean;
  isMile: boolean;
  isCelsius: boolean;
  isKelvin: boolean;
  lat: number;
  lon: number;
  cityName: string;
  weather: WeatherResponse | null;
}

// ✅ Update map center ពេល lat/lon ប្តូរ
const MapUpdater: React.FC<{ lat: number; lon: number; isDarkMode: boolean }> = ({ lat, lon, isDarkMode }) => {
  
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lon], map.getZoom());
  }, [lat, lon, map]);

  // ✅ Force re-render tile layer ពេល dark mode ប្តូរ
  useEffect(() => {
    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        layer.redraw();
      }
    });
  }, [isDarkMode, map]);

  return null;
};

const WeatherMap: React.FC<WeatherMapProps> = ({
  isLocalHour, isDarkMode, lat, lon, cityName, weather,
  isWindySecond, isfarh, isKelvin, isMile, isKm
}) => {
  const [isRain,setIsRain] = useState<boolean>(false)
  const [isSnow,setIsSnow] = useState<boolean>(false)
  const [isAll,setIsAll] = useState<boolean>(false)
  const handleSwitchWeather = () => {
  playAnimeClick();
  if (isAll) {
    setIsAll(false);
    setIsRain(true);
    setIsSnow(false);
  } else if (isRain) {
    setIsAll(false);
    setIsRain(false);
    setIsSnow(true);
  } else {
    setIsAll(true);
    setIsRain(false);
    setIsSnow(false);
  }
};
  const API_KEY = OPEN_WEATHER_API_KEY || import.meta.env.OPEN_WEATHER_API_KEY;
  const baseMapUrl =  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
  // ✅ Overlay — precipitation + clouds តែប៉ុណ្ណោះ
 
  const rainUrl = `https://tile.openweathermap.org/map/rain_new/{z}/{x}/{y}.png?appid=${API_KEY}`;
   const snowUrl = `https://tile.openweathermap.org/map/snow_new/{z}/{x}/{y}.png?appid=${API_KEY}`;



  return (
    <>
      {(weather?.location.city !== undefined) ? (
        <div className="text-nowrap grid grid-cols-auto  justify-items-end max-[700px]:justify-around max-[700px]:items-start">
          <span className={`relative  block justify-start right-90 top-20  items-start text-xl w-22 h-full text-shadow-lg/20
            max-[900px]:right-75 max-[800px]:right-100 max-[700px]:right-80 max-[600px]:right-85
            max-[500px]:right-75 max-[400px]:right-35
            ${!isDarkMode ? "text-white" : "text-black"}`}>
            Location:
            
             <div  onClick = {handleSwitchWeather} className="relative text-md  right-6 top-2 flex py-3 cursor-pointer w-50 scale-80  items-center justify-between  rounded-full bg-gray-600 shadow-inner">
                <div className={`absolute h-9 w-16 rounded-full from-cyan-400 to-blue-500 drop-shadow-lg/90 shadow-md transition-transform duration-500 ease-in-out 
                  ${isAll ? "translate-x-2 bg-linear-to-r" : isRain ? "translate-x-16 bg-linear-to-r" : "translate-x-32 bg-linear-to-r"}`} />
                <div className={`relative z-10 left-4 w-10 text-center font-bold transition-colors ${isAll ? "text-white" : "text-gray-400 text-shadow-lg/80"}`}>All</div>            
                <div className={`relative z-10 w-10 text-center font-bold transition-colors ${isRain ? "text-white" : "text-gray-400 text-shadow-lg/80"}`}>Rain</div>
                <div className={`relative z-10 w-10 right-6 text-center font-bold transition-colors ${isSnow ? "text-white" : "text-gray-400 text-shadow-lg/80"}`}>Snow</div>
            </div>
          </span>
        
          {/* ✅ Leaflet Map */}
          <div className="w-110 h-50 absolute right-6 top-45 opacity-80 rounded-2xl overflow-hidden
            max-[900px]:w-90 max-[900px]:h-60
            max-[800px]:w-90 max-[800px]:h-50 max-[800px]:right-25
            max-[700px]:right-15 max-[700px]:w-100
            max-[600px]:w-100 max-[600px]:h-50 max-[600px]:right-10
            max-[500px]:w-95 max-[500px]:h-50 max-[500px]:right-8
            max-[400px]:w-75 max-[400px]:h-50 max-[400px]:left-3">
            <MapContainer
              center={[lat, lon]}
              zoom={8}
              style={{ width: "100%", height: "100%" }}
              scrollWheelZoom={true}
              attributionControl={false}
            >
              {/* ✅ Base map — light / dark តាម isDarkMode */}
              <TileLayer
   
                url={baseMapUrl}
                 crossOrigin={true} 
                attribution='&copy; <a href="https://carto.com/">CARTO</a>'
              />

              {/* ✅ Clouds overlay (ក្រោម precipitation) */}
              {isRain && <TileLayer
    
                url={rainUrl}
                attribution='&copy; <a href="https://openweathermap.org/">OpenWeatherMap</a>'
              />}

              {/* ✅ Precipitation overlay (លើ clouds) */}
              {isAll && 
                  <>
                  <TileLayer
        
                    url={rainUrl}
                    attribution='&copy; <a href="https://openweathermap.org/">OpenWeatherMap</a>'
                  />
                  <TileLayer
                    url={snowUrl}
                    attribution='&copy; <a href="https://openweathermap.org/">OpenWeatherMap</a>'
                  />
              </> }
             {isSnow && <TileLayer
                url={snowUrl}
                attribution='&copy; <a href="https://openweathermap.org/">OpenWeatherMap</a>'
              />}
              {/* ✅ Marker */}
              <Marker position={[lat, lon]}>
                <Popup>{cityName}</Popup>
              </Marker>

              {/* ✅ Update center + redraw tiles */}
              <MapUpdater lat={lat} lon={lon} isDarkMode={isDarkMode} />
            </MapContainer>
          </div>

          <div className="w-full h-auto relative top-85 right-3
            max-[900px]:top-95 max-[700px]:top-75 max-[500px]:top-70">
            <WeatherStats
              isLocalHour={isLocalHour}
              isWindySecond={isWindySecond}
              isKm={isKm}
              isMile={isMile}
              isKelvin={isKelvin}
              isfarh={isfarh}
              weather={weather}
              isDarkMode={isDarkMode}
            />
          </div>

          {/* credits */}
          <div className="mr-10 relative
            max-[500px]:left-10 max-[600px]:top-10
            max-[800px]:-left-15 max-[700px]:left-5 max-[900px]:left-10">
            <span className={`text-xl relative text-shadow-lg/30 my-1 top-100 right-40 flex
              ${!isDarkMode ? "text-white" : 'text-black'}
              max-[600px]:text-xl max-[600px]:block max-[500px]:right-20`}>
              Weather Data Power By:
            </span>
            <span className={`text-xl relative text-shadow-lg/30 my-3 top-100 right-40 flex text-slate-200/80
              max-[500px]:right-20`}>
              Open Weather
              <img
                loading="lazy"
                src="/Icon/weather icon/feature/openweather-logo.svg"
                className={`w-20 h-20 relative flex -top-6 ml-3
                  ${!isDarkMode ? "drop-shadow-white drop-shadow-lg/30" : "drop-shadow-black drop-shadow-lg/80"}
                  max-[600px]:w-18 max-[600px]:h-18 max-[600px]:left-0 max-[600px]:my-0
                  max-[400px]:left-0 max-[400px]:-top-6`}
                alt="OpenWeather"
              />
            </span>

            <span className={`text-xl relative text-shadow-lg/30 top-88 right-40 flex
              ${!isDarkMode ? "text-white" : 'text-black'}
              max-[600px]:text-xl max-[600px]:block max-[500px]:right-20`}>
              Location Data Power By:
            </span>
            <span className={`text-xl relative text-shadow-lg/30 mt-3 mb-100 flex top-88 right-40 text-slate-200/80
              max-[500px]:right-20`}>
              OpenStreetMap
              <img
                loading="lazy"
                src="/Icon/weather icon/feature/openstreetmap.svg"
                className={`w-6 h-6 relative flex top-1.5 ml-3
                  ${!isDarkMode ? "drop-shadow-white drop-shadow-lg/30" : "drop-shadow-black drop-shadow-lg/80"}
                  max-[600px]:w-7 max-[600px]:h-7 max-[600px]:left-0 max-[600px]:-my-1
                  max-[400px]:w-6 max-[400px]:h-6 max-[400px]:left-0 max-[400px]:top-0`}
                alt="OpenStreetMap"
              />
            </span>
          </div>
        </div>
      ) : (
        <span className={`px-50 py-80 rounded-md relative top-25 ${!isDarkMode ? "bg-gray-300/10" : "bg-black/20"} max-[700px]:left-0`}>
          <span className={`animate-pulse duration-400 transition-all rounded-md p-30 absolute left-20 top-75 ${!isDarkMode ? "bg-gray-300" : "bg-black"}`} />
          <span className={`animate-pulse duration-400 transition-all ${!isDarkMode ? "bg-gray-300" : "bg-black"} rounded-md px-30 mb-50 py-5 absolute left-20 top-145`} />
        </span>
      )}
    </>
  );
};

export default WeatherMap;