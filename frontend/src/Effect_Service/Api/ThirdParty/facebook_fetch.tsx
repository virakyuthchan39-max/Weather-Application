import { fetchWithAuth,getToken } from "../service/fetch";

const BASE_URL = ""https://weather-application-backend-5fb0.onrender.com";
const FACEBOOK_APP_ID = "1435360588551170";
const FB_SDK_VERSION = "v26.0";

declare global {
  interface Window {
    FB?: any;
  }
}

export interface FacebookUserInfo {
  id: number;
  full_name: string;
  gmail: string;
  role: string;
  is_active: boolean;
  profile: string;
  country: string;
  account_type: string;
  create_at: string;
}

export interface FacebookAuthResponse {
  detail: string;
  access_token: string;
  token_type: string;
  refresh_token: string;
  user_info: FacebookUserInfo;
}

let isFbSdkInitialized = false;

function initFacebookSdk(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!window.FB) {
      reject(new Error("Facebook SDK not loaded yet. Please refresh and try again."));
      return;
    }

    if (!isFbSdkInitialized) {
      window.FB.init({
        appId: FACEBOOK_APP_ID,
        cookie: true,
        xfbml: false,
        version: FB_SDK_VERSION,
      });
      isFbSdkInitialized = true;
    }

    resolve();
  });
}

export async function requestFacebookToken(): Promise<string> {
  await initFacebookSdk();

  return new Promise((resolve, reject) => {
    window.FB.login(
      (response: any) => {
        const authResponse = response?.authResponse;
        const token = authResponse?.accessToken;

        if (!token) {
          reject(new Error("Facebook login cancelled or failed"));
          return;
        }

        const grantedScopes = String(authResponse?.grantedScopes || "").toLowerCase();
        if (grantedScopes && !grantedScopes.includes("email")) {
          reject(
            new Error(
              "Email permission was not granted on Facebook. Please allow email access to continue."
            )
          );
          return;
        }

        resolve(token);
      },
      { scope: "email,public_profile", return_scopes: true }
    );
  });
}

async function postFacebook(path: string, token: string): Promise<FacebookAuthResponse> {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.detail ?? `Request failed (${res.status})`);
    }
    return data as FacebookAuthResponse;
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error("Network error. Please try again.");
  }
}

export const facebookSignIn = (token: string) =>
  postFacebook("/auth/Facebook/Facebook_signin", token);

export const facebookLogin = (token: string) =>
  postFacebook("/auth/Facebook/Facebook_login", token);

export interface DeleteUserRequest {
  gmail: string;
  account_type: string;
}

export async function deleteFacebookAccount(data: DeleteUserRequest): Promise<any> {
  const accessToken = getToken();
  const res = await fetchWithAuth(`${BASE_URL}/delete_facebook`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    let message = "Failed to delete facebook account";
    try {
      const errData = await res.json();
      if (errData?.detail) message = errData.detail;
    } catch {
      // ignore JSON parse error if body is empty
    }
    throw new Error(message);
  }

  return res.json();
}