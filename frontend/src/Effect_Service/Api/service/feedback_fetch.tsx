
const BASE_URL = "https://weather-application-backend-5fb0.onrender.com"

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

export async function FeedBack(data: FeedBackRequest): Promise<FeedBackResponse> {
  const res = await fetch(`${BASE_URL}/FeedBack`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save personal account");
  return res.json();
}

