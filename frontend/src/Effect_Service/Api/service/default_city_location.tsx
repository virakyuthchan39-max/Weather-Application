const BASE_URL= "https://weather-application-backend-5fb0.onrender.com"
export interface DefaultLocationResponse {
  location: {
    lat:number;
    lon:number;
    city: string;
    country: string;
  };
}

/* ---------- Fetch default location ---------- */
export async function fetchDefaultLocation(gmail:string,account_type:string): Promise<DefaultLocationResponse> {
  try {
    const res = await fetch(`${BASE_URL}/default_location?gmail=${gmail}&account_type=${account_type}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    const data = await res.json();
   
    if (!res.ok) {
      throw new Error(data?.detail ?? `Request failed (${res.status})`);
    }
    return data as DefaultLocationResponse;
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error("Network error. Please try again.");
  }
}
