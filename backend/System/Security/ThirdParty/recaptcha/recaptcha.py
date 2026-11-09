import os
import json
import urllib.request
import urllib.parse
from dotenv import load_dotenv
from pathlib import Path

root_dir = Path(__file__).resolve().parents[3]
env_path = root_dir / "DevOp" / ".env.api"
load_dotenv(dotenv_path=env_path)


def verify_recaptcha(token: str) -> dict:
    secret_key = os.getenv("RECAPCHA_SECRET_KEY") or os.getenv("RECAPCHA_API_KEY")
    url = "https://www.google.com/recaptcha/api/siteverify"
    
    payload = urllib.parse.urlencode({
        "secret": secret_key,
        "response": token
    }).encode("utf-8")
    
    req = urllib.request.Request(url, data=payload, method="POST")
    
    try:
        with urllib.request.urlopen(req) as response:
            result = json.loads(response.read().decode("utf-8"))
            return result
    except Exception as e:
        return {"success": False, "error-codes": [str(e)]}