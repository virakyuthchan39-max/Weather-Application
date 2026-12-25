

const BASE_URL = ""https://weather-application-backend-5fb0.onrender.com"

/* ---------- Request / Response types ---------- */
export interface CreateUserRequest {
  first_name: string;   // 3–20
  last_name: string;    // 3–20
  gmail: string;
  password: string;     // 8–400
  recaptcha_token: string
}

export interface LoginUserRequest {
  gmail: string;
  password: string;     // 8–400
}

export interface UserInfo {
  id: number;
  full_name: string;
  gmail: string;
  is_active: boolean;
  role: string;
  create_at?: string;
  account_type: string;
  country:string;
  login_at?: string;
}
export interface CreateAccountResponse {
  detail: string;
  email: string;
}


export interface AuthResponse {
  detail: string;
  access_token: string;
  token_type: string;
  refresh_token:string;
  user_info: UserInfo;
}



/* ---------- Core request helper ---------- */
async function request<T>(path: string, body: unknown): Promise<T> {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) {
      // FastAPI returns { detail: "..." } on errors
      throw new Error(data?.detail ?? `Request failed (${res.status})`);
    }
    return data as T;
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error("Network error. Please try again.");
  }
}

/* ---------- API calls ---------- */
export const createAccount = (payload: CreateUserRequest): Promise<CreateAccountResponse> =>
  request<CreateAccountResponse>("/createAccount", payload);
export const loginAccount = (payload: LoginUserRequest): Promise<AuthResponse> =>
  request<AuthResponse>("/loginAccount", payload);

// logout
export interface LogoutUserRequest {
  gmail: string;

}

export interface LogoutSchema {
  id: number;
  full_name: string;
  gmail: string;
  logout_at: string;
  is_active: boolean;
  role: string;
}

export interface LogoutResponse {
  detail: string;
  user_info: LogoutSchema;
}

export async function logoutAccount(payload: LogoutUserRequest): Promise<LogoutResponse> {
  try {
    const token = getToken();
    
    const res = await fetchWithAuth(`${BASE_URL}/logoutAccount`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(payload),
    });
    if (res.status === 401) {
        // fetchWithAuth បាន retry ម្តងហើយ — 401 ម្តងទៀត = session អស់ពិត
        throw new SessionExpiredError();
      }
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data?.detail ?? `Request failed (${res.status})`);
    }
    return data as LogoutResponse;
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error("Network error. Please try again.");
  }
}


/* ---------- Token helpers ---------- */
export const saveToken = (token: string) => localStorage.setItem("access_token", token);
export const getToken = () => localStorage.getItem("access_token");
export const clearToken = () => localStorage.removeItem("access_token");



export async function logoutGoogle(payload: LogoutUserRequest): Promise<LogoutResponse> {
  try {
    const token = getToken()
    const res = await fetchWithAuth(`${BASE_URL}/logout_google`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}` // ✅ ត្រូវការ Token តាម Backend
      },
      body: JSON.stringify(payload),
    });
    if (res.status === 401) {
        // fetchWithAuth បាន retry ម្តងហើយ — 401 ម្តងទៀត = session អស់ពិត
        throw new SessionExpiredError();
      }    
    const data = await res.json();
    if (!res.ok) throw new Error(data?.detail ?? `Request failed (${res.status})`);
    return data as LogoutResponse;
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error("Network error. Please try again.");
  }
}

export async function logoutGithub(payload: LogoutUserRequest): Promise<LogoutResponse> {
  try {
   const token = getToken()
    const res = await fetchWithAuth(`${BASE_URL}/logout_github`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}` 
      },
      body: JSON.stringify(payload),
    });
    if (res.status === 401) {
        // fetchWithAuth បាន retry ម្តងហើយ — 401 ម្តងទៀត = session អស់ពិត
        throw new SessionExpiredError();
      }    
    const data = await res.json();
    if (!res.ok) throw new Error(data?.detail ?? `Request failed (${res.status})`);
    return data as LogoutResponse;
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error("Network error. Please try again.");
  }
}

export async function logoutFacebook(payload: LogoutUserRequest): Promise<LogoutResponse> {
  try {
   const token = getToken()
    const res = await fetchWithAuth(`${BASE_URL}/logout_facebook`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(payload),
    });
  if (res.status === 401) {
      // fetchWithAuth បាន retry ម្តងហើយ — 401 ម្តងទៀត = session អស់ពិត
      throw new SessionExpiredError();
    }    
    const data = await res.json();
    if (!res.ok) throw new Error(data?.detail ?? `Request failed (${res.status})`);
    return data as LogoutResponse;
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error("Network error. Please try again.");
  }
}
export const saveUserInfo = (user: UserInfo) => localStorage.setItem("user_info", JSON.stringify(user));
export const getUserInfo = (): UserInfo | null => {
  const data = localStorage.getItem("user_info");
  return data ? JSON.parse(data) : null;
};
export const clearUserInfo = () => localStorage.removeItem("user_info");



export interface DeleteAccountRequest {
  gmail: string;
  account_type: string;
}

export async function deleteAccount(data: DeleteAccountRequest): Promise<any> {
  const res = await fetchWithAuth(`${BASE_URL}/deleteAccount`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${localStorage.getItem("access_token") || ""}`,
    },
    body: JSON.stringify(data),
  });
  if (res.status === 401) {
      // fetchWithAuth បាន retry ម្តងហើយ — 401 ម្តងទៀត = session អស់ពិត
      throw new SessionExpiredError();
    }  
  if (!res.ok) throw new Error("Failed to delete account");
  return res.json();
}

export class SessionExpiredError extends Error {
  constructor() {
    super("Session expired. Please login again.");
    this.name = "SessionExpiredError";
  }
}

let isRefreshing = false;
let refreshSubscribers: {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}[] = [];

function subscribeRefresh(
  resolve: (token: string) => void,
  reject: (err: unknown) => void
) {
  refreshSubscribers.push({ resolve, reject });
}

function resolveAll(token: string) {
  const subs = refreshSubscribers;
  refreshSubscribers = [];
  subs.forEach(({ resolve }) => {
    try { resolve(token); } catch {}
  });
}

function rejectAll(err: unknown) {
  const subs = refreshSubscribers;
  refreshSubscribers = [];
  subs.forEach(({ reject }) => {
    try { reject(err); } catch {}
  });
}

function hardLogout() {
  clearToken();
  clearRefreshToken();
  clearUserInfo();
  localStorage.removeItem("weather_user");
}

function buildHeaders(token: string | null, extra?: HeadersInit): HeadersInit {
  const base: Record<string, string> = {
    "Content-Type": "application/json",
    ...(extra as Record<string, string> | undefined),
  };
  if (token) base["Authorization"] = `Bearer ${token}`;
  return base;
}

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  // ប្រសិនបើមាន refresh កំពុងដំណើរការ → រង់ចាំវា
  if (refreshPromise) return refreshPromise;
  
  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) throw new SessionExpiredError();

    const res = await fetch(`${BASE_URL}/refreshToken`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!res.ok) throw new SessionExpiredError();

    const data = await res.json();
    saveToken(data.access_token);
    if (data.refresh_token) saveRefreshToken(data.refresh_token);
    return data.access_token as string;
  })();
  
  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export async function fetchWithAuth(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  // ── first attempt ──
  let token = getToken();
  let res = await fetch(url, { ...options, headers: buildHeaders(token, options.headers) });
  if (res.status !== 401) return res;
  try {
    if (isRefreshing) {
      // another request is already refreshing — wait for its result
      token = await new Promise<string>((resolve, reject) =>
        subscribeRefresh(resolve, reject)
      );
    } else {
      isRefreshing = true;
      try {
        token = await refreshAccessToken();
        resolveAll(token);
      } catch (err) {
        rejectAll(err);
        hardLogout();
        throw err;
      } finally {
        isRefreshing = false;
      }
    }
  } catch (err) {
    hardLogout();
    throw err instanceof SessionExpiredError ? err : new SessionExpiredError();
  }

  // ── retry the SAME request with the new token ──
  const retried = await fetch(url, {
    ...options,
    headers: buildHeaders(token, options.headers),
  });

  if (retried.status === 401) {
    hardLogout();
    throw new SessionExpiredError();
  }

  return retried;
}
// save refresh token
export function saveRefreshToken(token: string) {
  localStorage.setItem("refresh_token", token);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem("refresh_token");
}

export function clearRefreshToken() {
  localStorage.removeItem("refresh_token");
}


// បន្ថែមនៅចុងបញ្ចប់នៃ fetch.ts

/**
 * ធានាថា access_token នៅតែមានសុពលភាព
 * - ប្រសិនបើ token អស់អាយុ ឬជិតអស់ → refresh ស្វ័យប្រវត្តិ
 * - ប្រសិនបើ refresh បរាជ័យ → throw SessionExpiredError
 */
export async function ensureFreshToken(): Promise<string> {
  const token = getToken();
  const refreshToken = getRefreshToken();
  
  // ប្រសិនបើគ្មាន token ទាល់តែសោះ
  if (!token) {
    if (!refreshToken) throw new SessionExpiredError();
    // សាកល្បង refresh
    const newToken = await refreshAccessToken();
    return newToken;
  }
  
  // ពិនិត្យថា token អស់អាយុឬអត់
  if (isTokenExpired(token)) {
    if (!refreshToken) throw new SessionExpiredError();
    try {
      const newToken = await refreshAccessToken();
      return newToken;
    } catch (err) {
      hardLogout();
      throw new SessionExpiredError();
    }
  }
  
  return token;
}

/**
 * ពិនិត្យថា JWT token អស់អាយុឬអត់
 * ត្រឡប់ true ប្រសិនបើអស់អាយុ ឬជិតអស់ (ក្នុងរយៈពេល 30 វិនាទី)
 */
function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return true;
    
    // Decode payload (base64url)
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    
    if (!payload.exp) return false;   // គ្មាន exp → សន្មតថាមិនអស់អាយុ
    
    const now = Math.floor(Date.now() / 1000);
    const buffer = 30;   // 30 វិនាទីមុនពេលអស់អាយុ
    
    return payload.exp - buffer < now;
  } catch {
    return true;   // parse បរាជ័យ → សន្មតថាអស់អាយុ
  }
}


// otp verify
export interface VerifyOtpRequest {
  gmail: string;
  otp: string;
}

export interface VerifyOtpResponse {
  detail: string;
  access_token: string;
  refresh_token: string;
  token_type: string;
  user_info: UserInfo;
}

export interface ResendOtpRequest {
  gmail: string;
  purpose?: "verify" | "reset";
}

export interface BasicResponse {
  detail: string;
}

// Verify OTP after Sign Up
export const verifyOtp = (payload: VerifyOtpRequest): Promise<VerifyOtpResponse> =>
  request<VerifyOtpResponse>("/verify-otp", payload);

// Resend OTP
export const resendOtp = (payload: ResendOtpRequest): Promise<BasicResponse> =>
  request<BasicResponse>("/resend-otp", payload);



//forget password request
/* ---------- Forgot Password Types & API ---------- */
export interface ForgotPasswordRequest {
  gmail: string;
}

export interface ResetPasswordRequest {
  gmail: string;
  otp: string;
  new_password: string;
}

// ស្នើសុំ OTP ទៅ Email (ប្រើ /forgot-password)
export const forgotPassword = (payload: ForgotPasswordRequest): Promise<BasicResponse> =>
  request<BasicResponse>("/forgot-password", payload);

// បញ្ជាក់ OTP និងប្តូរ Password ថ្មី (ប្រើ /reset-password)
export const resetPassword = (payload: ResetPasswordRequest): Promise<BasicResponse> =>
  request<BasicResponse>("/reset-password", payload);

// Resend OTP សម្រាប់ Reset (ប្រើ /resend-otp ជាមួយ purpose="reset")
export const resendResetOtp = (payload: ResendOtpRequest): Promise<BasicResponse> =>
  request<BasicResponse>("/resend-otp", payload);