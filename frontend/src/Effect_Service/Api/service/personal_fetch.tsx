
import { getToken,fetchWithAuth,SessionExpiredError, ensureFreshToken } from "./fetch";

const BASE_URL = ""https://weather-application-backend-5fb0.onrender.com"
export interface PersonalRequest {
  id: number;
  full_name: string;
  gmail: string;
  account_type: string;
  bio: string;
  profile: string;
  region: string;
  country_code: string;
  effect_on: boolean;
  utc:string;
  darkmode: boolean;
  created_at:string
}

export interface PersonalUserInfo {
  id: number;
  full_name: string;
  gmail: string;
  account_type: string;
  change_at: string;
  bio: string;
  profile: string;
  region: string;
  country_code: string;
  utc:string;
  effect_on: boolean;
  created_at: string;
  darkmode: boolean
  profile_ok: boolean
}

export interface PersonalResponse {
  detail: string;
  user_info: PersonalUserInfo;
}

export async function savePersonalAccount(data: PersonalRequest): Promise<PersonalResponse> {
  const token = await  ensureFreshToken();
  const res = await fetchWithAuth(`${BASE_URL}/PersonalAccount`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${ token || ""}`,
    },
    body: JSON.stringify(data),
  });
if (res.status === 401) {
        throw new SessionExpiredError();
      }
  if (!res.ok) throw new Error("Failed to save personal account");
  return res.json();
}

export async function getPersonalAccount(
  gmail: string,
  account_type: string,
  user_id: number
): Promise<PersonalResponse> {
  const token = getToken()
  const params = new URLSearchParams({
    gmail,
    account_type,
    user_id: String(user_id),
  });

  const res = await fetchWithAuth(`${BASE_URL}/PersonalInfo?${params.toString()}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
       "Authorization": `Bearer ${token}`
    },
  });

  if (!res.ok) throw new Error("Failed to fetch personal info");
  const data = res.json();
  return data
}


export interface PersonalSongRequest {
  id: number;
  song: string;
  gmail: string;
  account_type: string;
}

export interface PersonalSongInfo {
  id: number;
  song: string;
  gmail: string;
  account_type: string;
  change_at: string;
 
}
export interface PersonalSongResponse {
  detail: string;
  user_info: PersonalSongInfo;
}

export async function savePersonalSong(data: PersonalSongRequest): Promise<PersonalSongResponse> {
  const res = await fetch(`${BASE_URL}/personal_song_change`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save personal account");
  return res.json();
}

export async function getPersonalSong(
  user_id: number,
  gmail: string,
  account_type: string,
): Promise<PersonalSongResponse> {
  const params = new URLSearchParams({
    gmail,
    account_type,
    user_id: String(user_id),
  });

  const res = await fetch(`${BASE_URL}/PersonalSong?${params.toString()}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) throw new Error("Failed to fetch personal info");
  return res.json();
}
