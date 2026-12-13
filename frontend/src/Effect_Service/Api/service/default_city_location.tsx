const BASE_URL = "https://weather-application-backend-5fb0.onrender.com";

export interface DefaultLocationResponse {
  location: {
    lat: number;
    lon: number;
    city: string;
    country: string;
    region: string;
  };
}

export interface BrowserLocation {
  city: string;
  lat: number;
  lon: number;
  country: string;
  country_code: string;
  offset: number;
  utc: string;
}

const LOCATION_CACHE_KEY = "user_location_cache";
const LOCATION_CACHE_TTL = 24 * 60 * 60 * 1000; // 24h



async function lookupLocationFromBrowser(): Promise<BrowserLocation | null> {
  // 1) Try native geolocation + reverse geocode
  if (typeof navigator !== "undefined" && navigator.geolocation) {
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 8000,
          maximumAge: 600000,
          enableHighAccuracy: false,
        });
      });
      const { latitude, longitude } = pos.coords;
      const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
      );
      if (res.ok) {
        const d = await res.json();
        return {
          city: d.city || d.locality || "Unknown",
          lat: latitude,
          lon: longitude,
          country: d.countryName || "Unknown",
          country_code: d.countryCode || "",
          offset: 0,
          utc: "",
        };
      }
    } catch {
      // fall through to IP lookup
    }
  }

  // 2) Try ipwho.is from browser (per-user quota)
  try {
    const res = await fetch("https://ipwho.is/");
    if (!res.ok) return null;
    const d = await res.json();
    if (!d.success) return null;
    return {
      city: d.city || "Unknown",
      lat: d.latitude || 0,
      lon: d.longitude || 0,
      country: d.country || "Unknown",
      country_code: d.country_code || "",
      offset: d.timezone?.offset || 0,
      utc: d.timezone?.utc || "",
    };
  } catch {
    return null;
  }
}

/* ---------- POST to backend ---------- */
export interface SaveLocationPayload {
  gmail: string;
  account_type: string;
  city: string;
  lat: number;
  lon: number;
  country: string;
  country_code: string;
  offset: number;
  utc: string;
}

export async function saveDefaultLocation(
  payload: SaveLocationPayload
): Promise<DefaultLocationResponse> {
  const res = await fetch(`${BASE_URL}/default_location`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.detail ?? `Request failed (${res.status})`);
  }
  return data as DefaultLocationResponse;
}

/* ---------- Full flow (cache → lookup → save) ---------- */
export async function fetchDefaultLocation(
  gmail: string,
  account_type: string
): Promise<DefaultLocationResponse> {
  // 1) Cache check
  try {
    const cached = localStorage.getItem(LOCATION_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (
        parsed.gmail === gmail &&
        parsed.account_type === account_type &&
        Date.now() - parsed.timestamp < LOCATION_CACHE_TTL
      ) {
        return parsed.data as DefaultLocationResponse;
      }
    }
  } catch {
    // ignore corrupt cache
  }

  // 2) Browser lookup
  const browserLoc = await lookupLocationFromBrowser();
  if (!browserLoc) {
    throw new Error("Could not determine your location. Please allow location access.");
  }

  // 3) Persist to backend
  const result = await saveDefaultLocation({
    gmail,
    account_type,
    ...browserLoc,
  });

  // 4) Cache
  try {
    localStorage.setItem(
      LOCATION_CACHE_KEY,
      JSON.stringify({
        gmail,
        account_type,
        timestamp: Date.now(),
        data: result,
      })
    );
  } catch {
    // ignore quota errors
  }

  return result;
}