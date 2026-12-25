import { WeatherResponse } from "./open_weather";
import { fetchWithAuth,SessionExpiredError } from "./fetch";
const BASE_URL = ""https://weather-application-backend-5fb0.onrender.com"

export interface NotificationData {
  notification_id: string;
  title: string;
  message: string;
  type: string;
  color: string;
  sended_at: string;
  is_read: boolean;
  time_live: number;
  account_type: string;
  gmail: string;
}

export interface NotificationResponse {
  detail: string;
  notifcation_info: NotificationData;
}

export async function fetchWelcomeSignIn(user_id: number, gmail: string, account_type: string,ttl:number): Promise<NotificationResponse> {
  const res = await fetch(`${BASE_URL}/welcome_notification_signin?user_id=${user_id}&gmail=${gmail}&account_type=${account_type}&ttl=${ttl}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch sign in notification");
  return res.json();
}

export async function fetchWelcomeLogin(user_id: number, gmail: string, account_type: string,ttl:number): Promise<NotificationResponse> {
  const res = await fetch(`${BASE_URL}/welcome_notification_login?user_id=${user_id}&gmail=${gmail}&account_type=${account_type}&ttl=${ttl}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch login notification");
  return res.json();
}

export async function deleteNotificationById(notification_id: string, user_id: number, gmail: string, account_type: string,token:string) {
  const res = await fetchWithAuth(`${BASE_URL}/delete/${notification_id}?user_id=${user_id}&gmail=${gmail}&account_type=${account_type}`, {
    method: "DELETE",
    headers: { 
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
  });
if (res.status === 401) {
        // fetchWithAuth បាន retry ម្តងហើយ — 401 ម្តងទៀត = session អស់ពិត
        throw new SessionExpiredError();
      }
  if (!res.ok) throw new Error("Failed to delete notification");
  return res.json();
}

export async function deleteAllNotifications(user_id: number, gmail: string, account_type: string,token:string) {
  const res = await fetchWithAuth(`${BASE_URL}/delete_all?user_id=${user_id}&gmail=${gmail}&account_type=${account_type}`, {
    method: "DELETE",
    headers: { 
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
  });
  if (res.status === 401) {
          // fetchWithAuth បាន retry ម្តងហើយ — 401 ម្តងទៀត = session អស់ពិត
          throw new SessionExpiredError();
        }
  if (!res.ok) throw new Error("Failed to delete all notifications");
  return res.json();
}
export async function fetchReadNotif(notification_id:string,user_id: number, gmail: string, account_type: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE_URL}/notification_read/${notification_id}?user_id=${user_id}&gmail=${gmail}&account_type=${account_type}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch read notification");
  return res.json();
}
export async function fetchReadAllNotif(user_id: number, gmail: string, account_type: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE_URL}/notification_read_all?user_id=${user_id}&gmail=${gmail}&account_type=${account_type}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch read all notification");
  return res.json();
}

export async function fetchNotificationAlert(input:WeatherResponse,user_id: number, gmail: string, account_type: string,ttl:number): Promise<NotificationResponse> {
  const res = await fetch(`${BASE_URL}/weather_notification_alert?user_id=${user_id}&gmail=${gmail}&account_type=${account_type}&ttl=${ttl}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
  if (!res.ok) throw new Error("Failed to fetch login notification");
  return res.json();
}
export async function fetchNotificationUpdate(user_id: number, gmail: string, account_type: string,ttl:number): Promise<NotificationResponse> {
  const res = await fetch(`${BASE_URL}/weather_notification_update?user_id=${user_id}&gmail=${gmail}&account_type=${account_type}&ttl=${ttl}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },

  });
  if (!res.ok) throw new Error("Failed to fetch login notification");
  return res.json();
}

// list of notification
export async function fetchNotificationsList(gmail: string, account_type: string): Promise<any> {
  const res = await fetch(`${BASE_URL}/list_notifications?gmail=${gmail}&account_type=${account_type}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch notifications list");
  return res.json();
}