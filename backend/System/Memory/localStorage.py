import os, json,time
from typing import Optional
from pathlib import Path
from dotenv import load_dotenv
import redis.asyncio as redis

# ---------- Load env ----------
root_dir = Path(__file__).resolve().parent
env_path = root_dir / "DevOp" / ".env.service"
load_dotenv(dotenv_path=env_path)

# ប្រើ container URL បើរត់ក្នុង Docker, បើមិន → localhost
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

redis_client: redis.Redis = redis.from_url(REDIS_URL, decode_responses=True)


async def cache_get(key: str) -> Optional[dict]:
    try:
        raw = await redis_client.get(key)
        if not raw:
            return None
        return json.loads(raw)
    except Exception as e:
        print(f"[cache_get] {e}")
        return None
    
async def cache_set(key: str, value: dict, ttl: int = 600) -> None:
    try:
        await redis_client.setex(key, ttl, json.dumps(value))
    except Exception as e:
        print(f"[cache_set] {e}")


async def cache_delete(key: str) -> None:
    try:
        await redis_client.delete(key)
    except Exception as e:
        print(f"[cache_delete] {e}")


async def cache_exists(key: str) -> bool:
    try:
        return await redis_client.exists(key) == 1
    except Exception as e:
        print(f"[cache_exists] {e}")
        return False
    
    



CHAT_RATE_LIMIT = 15       
CHAT_RATE_WINDOW = 60       

async def is_chat_rate_limited(user_id: str, account_type: str) -> bool:
    key = f"chat_rl:{user_id}:{account_type.lower()}"
    now = time.time()
    window_start = now - CHAT_RATE_WINDOW

    pipe = redis_client.pipeline()
    pipe.zremrangebyscore(key, 0, window_start)  # លុបសារចាស់ចេញពី Window
    pipe.zcard(key)                              # រាប់សារក្នុង Window
    _, count = await pipe.execute()

    if count >= CHAT_RATE_LIMIT:
        return True   # លើសកំណត់ → បដិសេធ

    # បន្ថែម Timestamp ថ្មី
    await redis_client.zadd(key, {str(now): now})
    await redis_client.expire(key, CHAT_RATE_WINDOW)
    return False