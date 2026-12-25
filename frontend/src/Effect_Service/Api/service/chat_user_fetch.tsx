import { ensureFreshToken, fetchWithAuth,SessionExpiredError} from "./fetch";

const BASE_URL = ""https://weather-application-backend-5fb0.onrender.com"

export interface ChatUser {
  user_id: string;
  user_name: string;
  profile:string;
  is_online: boolean;
  gmail:string;
  account_type:string;
  added_at?: string;
  region:string
  is_add: boolean;
  is_mute: string;
  is_block: boolean;
  country_code:string
  offset:number;
  utc: string;
  is_blocked_by: boolean;

}

const token =  await  ensureFreshToken();

// Get list of users you have chatted with (or all online users)
export async function fetchChatUsers(userId: string,gmail:string,account_type:string): Promise<ChatUser[]> {
  const res = await fetchWithAuth(`${BASE_URL}/chat/users?user_id=${userId}&gmail=${gmail}&account_type=${account_type}`, {
    method: "GET",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch chat users");
  
  const data=  await res.json();
  return data 
}

export async function searchChatUsers(
  query: string,
  userId: string,
  userGmail: string,
  userAccountType: string
): Promise<ChatUser[]> {
  const res = await fetch(`${BASE_URL}/chat/search?query=${encodeURIComponent(query)}&gmail=${encodeURIComponent(userGmail)}&account_type=${encodeURIComponent(userAccountType)}&user_id=${encodeURIComponent(userId)}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to search users");
  return res.json();
}

interface MuteChatParams {
  user_id: string,
  target_id: string,
  mute: boolean
  account_type_a:string
  account_type_b: string
}
interface MuteChat{
  is_mute:boolean
}
export async function MuteChat(
  data:MuteChatParams
): Promise<MuteChat> {
  const res = await fetch(`${BASE_URL}/chat/mute`, {
    method: "PATCH" ,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to search users");
  return res.json()
}


export async function searchChatFriends(
  query: string,
  userId: string
): Promise<ChatUser[]> {
  const res = await fetch(
    `${BASE_URL}/chat/search_friend?query=${encodeURIComponent(query)}&user_id=${encodeURIComponent(userId)}`,
    {
      method: "GET",
      headers: { 
        "Content-Type": "application/json",
         "Authorization": `Bearer ${token}`
       },
    }
  );
  if (!res.ok) throw new Error("Failed to search friends");
  return res.json();
}

export async function clearPrivateHistory(userId: string, targetId: string,account_type_a:string,account_type_b:string) {
  const res = await fetchWithAuth(`${BASE_URL}/chat/clear_history`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    body: JSON.stringify({ user_id: userId, target_id: targetId,account_type_a:account_type_a,account_type_b:account_type_b }),
  });
  if (!res.ok) throw new Error("Failed to clear history");
  return res.json();
}

export async function deletePrivateChat(userId: string, targetId: string,account_type_a:string,account_type_b:string) {
  const res = await fetchWithAuth(`${BASE_URL}/chat/delete_private`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" , "Authorization": `Bearer ${token}`},
    body: JSON.stringify({ user_id: userId, target_id: targetId,account_type_a:account_type_a,account_type_b:account_type_b}),
  });
  if (res.status === 401) {

          throw new SessionExpiredError();
        }
  if (!res.ok) throw new Error("Failed to delete private chat");
  return res.json();
}

export interface BlockUserResponse {
  is_block: boolean;
  user_block_by: string;
  ok: boolean;
}

export async function BlockUserChat(
  user_a: string,
  gmail_a: string,
  target_id: string,
  gmail_b: string,
  account_type_b: string,
  is_block: boolean,
  account_type_a?: string,
): Promise<BlockUserResponse> {
  const token = ensureFreshToken();
  const res = await fetchWithAuth(
    `${BASE_URL}/chat/block_user?user_a=${encodeURIComponent(user_a)}&gmail_b=${encodeURIComponent(gmail_b)}&gmail_a=${encodeURIComponent(gmail_a)}&target_id=${encodeURIComponent(target_id)}&account_type_a=${encodeURIComponent(account_type_a || "")}&account_type_b=${encodeURIComponent(account_type_b)}&is_block=${is_block}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
    }
  );
  if (!res.ok) throw new Error("Failed to block/unblock user");
  return res.json();
}

// Add a user to your chat list
export async function addChatUser(userId: string, targetId: string,account_type_a:string,account_type_b:string): Promise<void> {
  const res = await fetchWithAuth(`${BASE_URL}/chat/add`, {
    method: "POST",
    headers: { "Content-Type": "application/json" , "Authorization": `Bearer ${token}`},
    body: JSON.stringify({ user_id: userId, target_id: targetId.toString(),owner_account_type:account_type_a,friend_account_type:account_type_b}),
  });
  if (!res.ok) throw new Error("Failed to add user");
}

export interface EachUserOnline {
  user_id: string;
  gmail: string;
  account_type: string;
  is_online: boolean;
}

export interface UserOnline {
  online_counted: number;
  each_user_online: EachUserOnline[];
    online_users: EachUserOnline[]; 
}

export async function onlineUser(
  gmail: string,
  account_type: string
): Promise<UserOnline> {
  const res = await fetch(
    `${BASE_URL}/chat/online_user?gmail=${encodeURIComponent(gmail)}&account_type=${encodeURIComponent(account_type)}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );

  if (!res.ok) throw new Error("Failed to fetch online user counted!");
  const data = await res.json();   
  return data;
}

export async function toggleOnline(
  gmail: string,
  account_type: string,
  is_online: boolean,
  user_id: string,
): Promise<{ ok: boolean; is_online: boolean }> {
  const res = await fetch(`${BASE_URL}/chat/toggle_online?gmail=${encodeURIComponent(gmail)}&account_type=${encodeURIComponent(account_type)}&user_id=${encodeURIComponent(encodeURIComponent(user_id))}&is_online=${encodeURIComponent(is_online)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    
  });

  if (!res.ok) throw new Error("Failed to toggle online!");
  return res.json();
}

export async function fetchPrivateHistory(
  userA: string,
  userB: string,
  account_type_a:string,
  account_type_b: string,
  gmail_a:string,
  gmail_b:string,
  readerId: string, 
  readerAccountType:string
): Promise<any[]> {
  const res = await fetchWithAuth(
    `${BASE_URL}/chat/history?user_a=${encodeURIComponent(userA)}&user_b=${encodeURIComponent(userB)}&account_type_a=${encodeURIComponent(account_type_a)}&account_type_b=${encodeURIComponent(account_type_b)}&gmail_a=${encodeURIComponent(gmail_a)}&gmail_b=${encodeURIComponent(gmail_b)}&reader_id=${readerId}&reader_account_type=${encodeURIComponent(readerAccountType)}`,
    {
      method: "GET",
     headers: {
        "Content-Type": "application/json",
         "Authorization": `Bearer ${token}`,
        ...(account_type_a ? { "X-Account-Type": account_type_a } : {"X-Account-Type": account_type_b}),
        ...(gmail_a ? { "X-Gmail": gmail_a } : {"X-Gmail":gmail_b}),
      },
    }
  );
  if (!res.ok) throw new Error("Failed to fetch history");
  return res.json();
}

// Fetch public chat history
export async function fetchPublicHistory(reader_id:string,reader_account_type:string): Promise<any[]> {
  const res = await fetchWithAuth(`${BASE_URL}/chat/public_history?reader_id=${encodeURIComponent(reader_id)}&reader_account_type=${encodeURIComponent(reader_account_type)}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" , "Authorization": `Bearer ${token}`},
  });
  if (!res.ok) throw new Error("Failed to fetch public history");
  return res.json();
}

//mute the public chat
export async function fetchPublicMute(userId: string,account_type:string): Promise<{ public_muted: boolean }> {
  const res = await fetch(`${BASE_URL}/chat/public_mute?user_id=${encodeURIComponent(userId)}&account_type=${account_type}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch public mute");
  return res.json();
}

export async function setPublicMute(userId: string, mute: boolean,account_type:string) {
  const res = await fetch(`${BASE_URL}/chat/public_mute`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId, mute,account_type:account_type}),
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
  country_code: string;
  create_at: string;
  create_at_iso:string;
  is_add: boolean;
  offset: number;
  utc: string;
}
export async function fetchChatUserInfo(userId: string,user_account_type:string,gmail:string,account_type:string): Promise<ChatUserInfo> {

  const res = await fetchWithAuth(`${BASE_URL}/chat/user_info?user_id=${encodeURIComponent(userId)}&user_account_type=${encodeURIComponent(user_account_type)}&account_type=${encodeURIComponent(account_type)}&gmail=${encodeURIComponent(gmail)}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" , "Authorization": `Bearer ${token}`},
  });
  if (!res.ok) throw new Error("Failed to fetch user info");
  return res.json();
}

export interface LastChatUser {
  last_message: string;
  last_message_at: string;
  last_sender_id: string;
  last_sender_account_type:string;
  offset: number;
  utc:string
  is_read: boolean
}

export async function fetchLastChatUser(user_a: string, user_b: string,account_type_a:string,account_type_b:string): Promise<LastChatUser> {
  const res = await fetch(`${BASE_URL}/chat/last_message?user_a=${encodeURIComponent(user_a)}&user_b=${encodeURIComponent(user_b)}&account_type_a=${encodeURIComponent(account_type_a)}&account_type_b=${encodeURIComponent(account_type_b)}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch last chat user");
  return res.json();
}

export interface LastPublic {
  last_message: string;
  last_message_at: string;
  last_sender_id: string;
  last_sender_name:string;
  last_sender_account_type:string;
  offset: number;
  utc:string
  is_read: boolean;
}

export async function fetchLastPublic(userId: string,account_type:string): Promise<LastPublic> {
  const res = await fetch(`${BASE_URL}/chat/last_public?user_id=${encodeURIComponent(userId)}&account_type=${encodeURIComponent(account_type)}`);
  if (!res.ok) throw new Error("Failed to fetch last public");
  return res.json();
}

export interface PublicUnread {
  count: number;
}

export async function fetchPublicUnread(
  reader_id: string,
  reader_account_type: string
): Promise<PublicUnread> {
  const params = new URLSearchParams({ reader_id, reader_account_type });
  const res = await fetch(`${BASE_URL}/chat/public_unread?${params.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch public unread");
  return res.json();
}

export interface PrivateUnread {
  counts: Record<string, number>;
}

export async function fetchPrivateUnread(
  reader_id: string,
  reader_account_type: string
): Promise<PrivateUnread> {
  const params = new URLSearchParams({ reader_id, reader_account_type });
  const res = await fetch(`${BASE_URL}/chat/private_unread?${params.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch private unread");
  return res.json();
}