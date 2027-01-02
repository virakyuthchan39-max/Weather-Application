import React, { useEffect, useRef} from 'react';
import { SimilarSchemes } from '../../../Effect_Service/Api/service/similar_city_fetch'; 

interface SimilarCityProps {
  error: string;
  results: SimilarSchemes[];
  isDarkMode: boolean;
  count: number;
  onSelect: (item: SimilarSchemes) => void;
  onClose: () => void;
}

const SimilarCity: React.FC<SimilarCityProps> = ({ results,count, isDarkMode, onSelect, error, onClose }) => {
  const dropdownRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      event.stopPropagation();
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  if (results.length === 0 && !error) return null;

  return (
    <div
      ref={dropdownRef} // ✅ ភ្ជាប់ Ref ទៅកាន់ Container
      className={`absolute top-full left-0 truncate w-full z-50 mt-2 max-h-60 overflow-y-auto hide-scrollbar rounded-xl shadow-lg border animate-slide-down ${
        !isDarkMode
          ? "bg-black/80 border-white/20 text-white backdrop-blur-md"
          : "bg-white/90 border-black/20 text-black backdrop-blur-md"
      }`}
    >
      {(error && !error.toLowerCase().includes("refresh"))&& (
        
        <p className="text-center p-4 font-bold text-red-500 overflow-x-auto custom-scrollbar-error max-[600px]:text-xs max-[500px]:scale-90 relative ">
          {error.toLowerCase().includes("weather service unreachable:") 
            ?
             "Failed the connection! Please check your network" 
            :
             (error.toLowerCase().includes("429") ? `Too much request! Please wait for a minute ${count <= 1? `${count} second`:`${count} seconds`}`:error)}
        </p>
      )} 
    
      {/* ✅ បង្ហាញ List ពេលមាន Results (ទោះមាន Error ឬអត់) */}
      {results.length > 0 && (
        <ul className="flex flex-col py-2">
          {results.map((item, index) => (
            <li key={index}>
              <button
                type="button"
                onClick={() => onSelect(item)}
                className={`w-full text-left px-4 py-2 relative hover:bg-cyan-500/20 transition-colors max-2xl:px-10 max-[900px]:px-4
                max-[600px]:right-6
                  ${!isDarkMode ? "text-gray-200" : "text-gray-800"}`}
              >
                <span className="font-bold max-[500px]:text-sm  relative">
                  {item.city}
              
                  <span>{item.type.toUpperCase() === "N/A" ? "":`, ${item.type}` }</span>
                  
                  {item.lat !== undefined && item.lon !== undefined && (
                    <span className="absolute text-nowrap left-74 text-sm opacity-60
                    max-[700px]:left-0  max-[700px]:top-12">
                      {item.lat.toFixed(2)}, {item.lon.toFixed(2)}
                    </span>
                  )}
                  
                  <span className="text-xs text-nowrap flex w-full items-end max-[700px]:mb-8">
                    ({item.country ? item.country.toLocaleUpperCase() : "UNKNOWN"})
                    
                    {item.country_code && (
                      <img 
                        src={item.country.toLowerCase() !== "antarctica" 
                          ? `https://flagcdn.com/w80/${item.country_code.toLowerCase()}.png`
                          : "/Icon/weather icon/feature/antartica_flag.png"} // កែពី .svg ទៅ .png បើចាំបាច់
                        className="w-8 h-5 ml-3 relative top-0 scale-80" 
                        alt="flag"
                      />
                    )}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default SimilarCity;