import { fetchWithAuth, getToken } from "./fetch";

const BASE_URL = "https://weather-application-backend-5fb0.onrender.com"

export interface ChatUser {
  user_id: string;
  user_name: string;
  profile?: string;
  is_online?: boolean;
  gmail:string;
  account_type:string;
  added_at?: string;
  region:string
  is_add: boolean;
  is_mute: string;
}

export interface UserOnline{
  online_counted: number;
}
// Get list of users you have chatted with (or all online users)
export async function fetchChatUsers(userId: string): Promise<ChatUser[]> {
  const res = await fetch(`${BASE_URL}/chat/users?user_id=${userId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch chat users");
  return res.json();
}

export async function searchChatUsers(
  query: string,
  userGmail?: string,
  userAccountType?: string
): Promise<ChatUser[]> {
  const res = await fetch(`${BASE_URL}/chat/search?query=${encodeURIComponent(query)}&gmail=${userGmail}&account_type=${userAccountType}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to search users");
  return res.json();
}


export async function searchChatFriends(
  query: string,
  userId: string
): Promise<ChatUser[]> {
  const res = await fetch(
    `${BASE_URL}/chat/search_friend?query=${encodeURIComponent(query)}&user_id=${encodeURIComponent(userId)}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );
  if (!res.ok) throw new Error("Failed to search friends");
  return res.json();
}

export async function muteChatUser(userId: string, targetId: string, mute: boolean) {
  const res = await fetch(`${BASE_URL}/chat/mute`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId, target_id: targetId, mute }),
  });
  if (!res.ok) throw new Error("Failed to mute");
  return res.json();
}

export async function clearPrivateHistory(userId: string, targetId: string) {
  const res = await fetch(`${BASE_URL}/chat/clear_history`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId, target_id: targetId }),
  });
  if (!res.ok) throw new Error("Failed to clear history");
  return res.json();
}

export async function deletePrivateChat(userId: string, targetId: string,account_type:string) {
  const res = await fetchWithAuth(`${BASE_URL}/chat/delete_private`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId, target_id: targetId,account_type:account_type }),
  });
  if (!res.ok) throw new Error("Failed to delete private chat");
  return res.json();
}

// Add a user to your chat list
export async function addChatUser(userId: string, targetId: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/chat/add`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId, target_id: targetId.toString() }),
  });
  if (!res.ok) throw new Error("Failed to add user");
}

// Delete a user from your chat list
export async function deleteChatUser(userId: string, targetId: string): Promise<void> {
  const token = getToken()
  const res = await fetchWithAuth(`${BASE_URL}/chat/delete`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${ token || ""}`},
    body: JSON.stringify({ user_id: userId, target_id: targetId }),
  });
  if (!res.ok) throw new Error("Failed to delete user");
}
export async function onlineUser(): Promise<UserOnline> {
  const res = await fetch(
    `${BASE_URL}/chat/online_user`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );
  
  if (!res.ok) throw new Error("Failed to fetch online user counted!");
  const data = res.json()
  return data
}

// Fetch private chat history between two users
export async function fetchPrivateHistory(
  userA: string,
  userB: string
): Promise<any[]> {
  const res = await fetch(
    `${BASE_URL}/chat/history?user_a=${userA}&user_b=${userB}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );
  if (!res.ok) throw new Error("Failed to fetch history");
  return res.json();
}

// Fetch public chat history
export async function fetchPublicHistory(): Promise<any[]> {
  const res = await fetch(`${BASE_URL}/chat/public_history`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch public history");
  return res.json();
}

//mute the public chat
export async function fetchPublicMute(userId: string): Promise<{ public_muted: boolean }> {
  const res = await fetch(`${BASE_URL}/chat/public_mute?user_id=${encodeURIComponent(userId)}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch public mute");
  return res.json();
}

export async function setPublicMute(userId: string, mute: boolean) {
  const res = await fetch(`${BASE_URL}/chat/public_mute`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId, mute }),
  });
  if (!res.ok) throw new Error("Failed to set public mute");
  return res.json();
}

export interface ChatUserInfo {
  user_id: string;
  user_name: string;
  gmail: string;
  account_type: string;
  profile: string;
  bio: string;
  region: string;
  create_at: string;
  is_add: boolean;
}

export async function fetchChatUserInfo(userId: string): Promise<ChatUserInfo> {
  const res = await fetch(`${BASE_URL}/chat/user_info?user_id=${encodeURIComponent(userId)}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch user info");
  return res.json();
}