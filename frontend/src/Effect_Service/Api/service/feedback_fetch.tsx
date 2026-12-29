

const BASE_URL = "/api"
export interface FeedBackRequest{
  id: number;
  image: string;
  gmail: string;
  account_type: string;
  sended_at: string;
  message: string;
}
export interface FeedBackInfo {
  id: number;
  image: string;
  gmail: string;
  account_type: string;
  message: string;
  sended_at: string;
}

export interface FeedBackResponse {
  detail: string;
  user_info: FeedBackInfo;
}

export async function FeedBack(payload: FeedBackRequest) {
  const res = await fetch(`${BASE_URL}/FeedBack`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
 
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err: any = new Error(data.detail || `Error ${res.status}`);
    err.status = res.status;
    throw err;
  }

  return res.json();
}


