import { useState, useEffect } from "react";
import { fetchDefaultLocation } from "../../../Effect_Service/Api/service/default_city_location";
import { fetchWeather, type WeatherResponse } from "../../../Effect_Service/Api/service/open_weather";
import { fetchNotificationAlert} from "../../../Effect_Service/Api/service/notification_fetch";

export const useWeatherService = (user_id:number, email:string,account_type:string, onAlertSent?: ()=>void) => {
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [city, setCity] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchCoord,setSearchCoord] = useState({lat:0,lon:0})
  const [daytime, setDaytime] = useState("");
  const [cloneCity, setClone] = useState("");
  const [Coord,setCoord] = useState({lat:0,lon:0})
  const [locationUser,SetUserLocation] = useState({city:"",country:""})

  
  // ១. កែឱ្យ country ក្លាយជា Optional (មាន ឬគ្មានក៏បាន)
    const fetchCityWeather = async (
    targetCity: string, 
    country: string = "", 
    lat: number =0, 
    lon: number =0,
    suggestionTerritory: string = "",
    suggestionCountry: string = "",    
    suggestionCountryCode: string = "" 
  ) => {
    if (!targetCity) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetchWeather(targetCity, country, lat, lon);
      if (res.datetime && res.datetime.hour === undefined) {
            // គណនាម៉ោងពី offset ឬ local_time
            const date = new Date();
            const utcTime = date.getTime() + (date.getTimezoneOffset() * 60000);
            const cityTime = new Date(utcTime + (res.datetime.offset * 1000));
            res.datetime.hour = cityTime.getHours();
          }
   
      if (res && res.location) {
        let territory = res.location.territory; 
        
        // ✅ បើ API មិនបញ្ជូនខេត្តមក (ឬ N/A) តែយើងមានឈ្មោះខេត្តពី Suggestion យើងយកវាមកប្រើជំនួស
        if ((!territory || territory.toUpperCase() === "N/A" || territory.trim() === "") && suggestionTerritory) {
          territory = suggestionTerritory;
          res.location.territory = suggestionTerritory; // រក្សាទុកក្នុង Object ដើម្បីងាយស្រួលពេល Save Favorite
        }
      // if lat and lon aren't None
        if (res.location.lat !== undefined && res.location.lon !== undefined){setCoord({lat:res.location.lat,lon:res.location.lon})}
        // បញ្ចូលឈ្មោះខេត្តទៅក្នុងឈ្មោះទីក្រុង
        if (territory && territory.trim() !== "" && territory.toUpperCase() !== "N/A" && territory.toLowerCase() !== targetCity.toLowerCase()) {
          res.location.city = `${targetCity.toLowerCase().trim().split(/\s+/).map((word)=>word.charAt(0).toUpperCase() + word.slice(1)).join(" ")}${territory.includes(targetCity) ? "" : `, ${territory}`}`;
        } else {
          res.location.city = targetCity.toLowerCase().trim().split(/\s+/).map((word)=>word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
        }
        if (!res.location.country_code || res.location.country_code === "N/A" || res.location.country_code === "") {
          res.location.country_code = suggestionCountryCode;
        }
        if (!res.location.country || res.location.country === "N/A" || res.location.country === ""){res.location.country = suggestionCountry;}
           try {
                const notifRes = await fetchNotificationAlert(res, user_id, email, account_type, 7);
                if (notifRes && notifRes.notifcation_info) {
                  localStorage.setItem("user_notification", JSON.stringify(notifRes.notifcation_info));
                  if (onAlertSent) onAlertSent(); // ✅ ប្រាប់ឱ្យ Weather.tsx ដឹង
                }
              
       }catch (notifErr) {
        console.warn("Failed to send weather alert:", notifErr);
      }
        setClone(targetCity);
      }
   
      setWeather(res);
      setSearchCoord({lat:res.location.lat,lon:res.location.lon})
      setDaytime(res.weather.daytime);
    
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  if (!email || !account_type) return; 

  let cancelled = false;
  const loadDefault = async () => {
    try {
      const res = await fetchDefaultLocation(email, account_type);
      if (cancelled) return;

      setCity(res.location.city);
      setCoord({ lat: res.location.lat, lon: res.location.lon });
      SetUserLocation({
        city: res.location.city,
        country: res.location.country,
      });
      fetchCityWeather(
        res.location.city,
        res.location.country || "",
        res.location.lat,
        res.location.lon
      );
    } catch (err) {
      if (cancelled) return;
      setError(
        err instanceof Error ? err.message : "Failed to load default location"
      );
    }
  };
  loadDefault();

  return () => {
    cancelled = true;
  };
}, [email, account_type]);


  const handleSearch = (e: React.SubmitEvent,lat:number =0,lon:number =0) => {
    e.preventDefault();
    const parts = city.split(",");
    const cityName = parts[0].trim();
    const countryOrTerritory = parts.length > 1 ? parts[1].trim() : "";
    setSearchCoord({lat:0,lon:0})
    fetchCityWeather(cityName,"",  lat,   lon, countryOrTerritory);
  };

  return {
    Coord,
    cloneCity,
    weather,
    city,
    searchCoord,
    daytime,
    setCity,
    setLoading,
    error,
    setSearchCoord,
    setError,
    locationUser,
    loading,
    handleSearch,
    fetchCityWeather, 
  };
};