const BASE_URL = ""https://weather-application-backend-5fb0.onrender.com"

export interface WindySchemes{
  gust: number;
  deg: number;
  speed: number;
  direction: string;
}
export interface WeatherExtraInfo{
  air_quality:number
  uv_rate:number
  chance_of_rain: number
  check_air_quality: string;
  check_uv_rate: string;
}


export interface ForecastResponseSchema{
     lat: number;
     lon: number;
     timezone: string;
     hourly: HourlyForecast[]
     daily: DailyForecast[]
}


/* ---------- Types ---------- */
export interface WeatherInfo {
  daytime: string;
  snow_hour: number;
  rain_hour: number;
  climate: string;
  extra_info: WeatherExtraInfo
  wind:WindySchemes;
}

export interface Temperature {
  celsius: number;
  kelvin: number;
  fahrenheit: number;
  feel_like_celsius:number;
  feel_like_kelvin: number;
  feel_like_farhrenheit: number;
  feel_like_level:string;
  humidity: number;
  visibility: number;
  pressure: number;
}

export interface LocationInfo {
  country: string;
  city: string;
  lat: number;
  lon: number;
  country_code: string;
  territory: string;
  landscape_level: string;
  landscape: number;

}

export interface DateTimeInfo {
  current_time: string;
  local_time: string;
  offset:number;
  full_date: string;
  dt: number;
  hour: number
  sunrise:string;
  sunset:string
  sunset_dt: number
  sunrise_dt: number
}

export interface WeatherResponse {
  weather: WeatherInfo;
  temperature: Temperature;
  forecast: ForecastResponseSchema;
  level: string;
  location: LocationInfo;
  datetime: DateTimeInfo;
}

// forecast interface
export interface HourlyForecast {
  dt: number;
  temp: number;
  pop: number;
  wind_speed: number;
  wind_deg: number;
  time: string;
  local_time: string;
  clouds_cover: number;
  dew_point_celsius: number;
  dew_point_kelvin: number;
  dew_point_farhrenheit: number;
  dew_level:string;
  snow_hour?: number;
  rain_hour?: number;
  snow_level?: string;
  rain_level?: string;
  clouds_level: string;
  wind_level: string
  pressure_level: string;
  weather: { description: string; icon: string; main: string; }[];
}

export interface DailyForecast {
  dt: number;
  temp: { day: number; min: number; max: number; };
  pop: number;
  wind_speed: number;
  wind_deg: number;
  clouds_cover: number;
  dew_point_celsius: number;
  dew_point_kelvin: number;
  dew_level:string;
  snow_hour?: number;
  rain_hour?: number;
  dew_point_farhrenheit: number;
  snow_level?: string;
  rain_level?: string;
  moonrise: string;
  moonset: string;
  moon_phase: number;
  moonset_dt: number;
  moonrise_dt: number;
  mp_level: string;
  wind_level: string;
  pressure_level: string;
  clouds_level: string;
  weather: { description: string; icon: string; main: string; }[];
}

/* ---------- Fetch weather by city ---------- */
export async function fetchWeather(city: string,country_code:string,lat:number,lon:number): Promise<WeatherResponse> {
  try {
    const url = `${BASE_URL}/weather?city=${encodeURIComponent(city)}&country_code=${encodeURIComponent(country_code)}&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`;
    const res = await fetch(url, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    const data = await res.json();
    
    if (!res.ok) {
      throw new Error(data?.detail ?? `Request failed (${res.status})`);
    }
    return data as WeatherResponse;
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error("Network error. Please try again.");
  }
}


export async function fetchElevation(lat: number, lon: number): Promise<number> {
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`
    );
    if (!res.ok) throw new Error(`Elevation HTTP ${res.status}`);
    const data = await res.json();
    return data.elevation?.[0] ?? 0;
  } catch (err) {
    console.warn("Elevation fetch failed, defaulting to 0", err);
    return 0;
  }
}