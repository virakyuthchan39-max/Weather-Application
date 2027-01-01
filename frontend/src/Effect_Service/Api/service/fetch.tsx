

const BASE_URL = "/api"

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
       credentials: "include",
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
export async function createAccount(payload: CreateUserRequest):Promise<AuthResponse> {
  const res = await fetch(`${BASE_URL}/createAccount`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

 if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err: any = new Error(data.detail || `Error ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return res.json();
}
export async function loginAccount(payload: LoginUserRequest):Promise<AuthResponse> {
  const res = await fetch(`${BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err: any = new Error(data.detail || `Error ${res.status}`);
    err.status = res.status;        // ✅ បន្ថែម Status ទៅ Error
    err.data = data;                // ✅ បន្ថែម Data ទៅ Error
    throw err;
  }

  return res.json();
}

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

    const res = await fetchWithAuth(`${BASE_URL}/logoutAccount`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
      },
      credentials: "include",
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

export async function logoutGoogle(payload: LogoutUserRequest): Promise<LogoutResponse> {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/logout_google`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
      },
      credentials: "include",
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
    const res = await fetchWithAuth(`${BASE_URL}/logout_github`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
      },
      credentials: "include",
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
    const res = await fetchWithAuth(`${BASE_URL}/logout_facebook`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
      },
      credentials: "include",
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
    },
    credentials: "include",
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



function hardLogout() {
  clearUserInfo();
  localStorage.removeItem("weather_user");
}

function buildHeaders(extra?: HeadersInit): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(extra as Record<string, string> | undefined),
  };
}

export async function refreshAccessToken(): Promise<string> {
  const res = await fetchWithAuth(`${BASE_URL}/refreshToken`, {
    method: "POST",
    credentials: "include",  
  });
  if (!res.ok) throw new SessionExpiredError();
  const data = await res.json()
  const token = data.access_token ?? data.accessToken ?? data.token;
  if (!token) throw new SessionExpiredError();
  return token
}

export async function fetchWithAuth(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const method = (options.method || "GET").toUpperCase();
  const needsCsrf = ["POST", "PUT", "PATCH", "DELETE"].includes(method);

  // ១. ភ្ជាប់ CSRF Token បើចាំបាច់
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (needsCsrf) {
    headers["X-CSRF-Token"] = (await getCsrfToken()).csrf_token;
  }

  // ២. ហៅ API ដំបូង
  let res = await fetch(url, {
    ...options,
    credentials: "include",
    headers: buildHeaders(headers),
  });

  // ៣. បើ 403 (CSRF ខុស/ផុតកំណត់) -> ទាញ Token ថ្មី រួច Retry ម្តង
  if (res.status === 403 && needsCsrf) {
    try {
      headers["X-CSRF-Token"] = (await refreshCsrfToken()).csrf_token;
      res = await fetch(url, {
        ...options,
        credentials: "include",
        headers: buildHeaders(headers),
      });
    } catch {
      // បើទាញ Token ថ្មីមិនបាន -> បង្ហាញ Error
      throw new Error("CSRF token refresh failed");
    }
  }

  // ៤. បើ 401 (JWT ផុតកំណត់) -> Refresh JWT រួច Retry ម្តង
  if (res.status === 401) {
    try {
      await refreshAccessToken();
    } catch {
      hardLogout();
      clearCsrfToken(); // លុប CSRF ដែរ ព្រោះ Session អស់
      throw new SessionExpiredError();
    }

    const retried = await fetch(url, {
      ...options,
      credentials: "include",
      headers: buildHeaders(headers),
    });

    if (retried.status === 401) {
      hardLogout();
      clearCsrfToken();
      throw new SessionExpiredError();
    }
    return retried;
  }

  return res;
}

export async function ensureFreshToken(): Promise<string> {
  let res = await fetch(`${BASE_URL}/chat/ws-token`, {
    method: "GET",
    credentials: "include",
  });


  if (res.status === 401) {
    try {
      const refreshed = await refreshAccessToken();   // ← Refresh
      if (!refreshed) throw new SessionExpiredError();

      res = await fetch(`${BASE_URL}/chat/ws-token`, {
        method: "GET",
        credentials: "include",
      
      });
    } catch (err) {
      throw new SessionExpiredError();
    }
  }

  if (!res.ok) throw new SessionExpiredError();

  const data = await res.json();
  const token = data.access_token ?? data.ws_token ?? data.token;
  if (!token) throw new SessionExpiredError();

  return token;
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




// crsf protect fetch
let csrfToken: string | null = null;

interface csrfToken{
  signed_token: string;
  csrf_token: string;
}
let csrfPromise: Promise<csrfToken> | null = null;

export async function fetchCsrfToken(): Promise<csrfToken> {
  if (csrfPromise) return csrfPromise;   // ✅ បើមាន Promise កំពុងដំណើរការ រង់ចាំវា

  csrfPromise = (async () => {
    try {
      const res = await fetch(`${BASE_URL}/csrf/token`, {
        method: "GET",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch CSRF token");
      const data = await res.json();
      return data as csrfToken;
    } finally {
      csrfPromise = null;
    }
  })();

  return csrfPromise;   // ✅ Return Promise
}


// យក Token ដែលមានស្រាប់ បើគ្មានទេ ទាញថ្មី
export async function getCsrfToken(): Promise<csrfToken> {

  return fetchCsrfToken();
}

// លុប Token ចោល (ពេល Logout)
export function clearCsrfToken(): void {
  csrfToken = null;
}

// បង្ខំឱ្យទាញថ្មី (ពេល 403)
export async function refreshCsrfToken(): Promise<csrfToken> {
  csrfToken = null;
  return fetchCsrfToken();
}