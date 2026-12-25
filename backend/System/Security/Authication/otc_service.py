import secrets
import httpx
from datetime import datetime, timezone, timedelta
from dotenv import load_dotenv
from pathlib import Path
import os


# ទាញយក Path នៃ Folder បច្ចុប្បន្ន
root_dir = Path(__file__).resolve().parents[2]
env_path = root_dir / "DevOp" / ".env.secret"

# Load តាមរយៈ Path ដែលបានកំណត់ច្បាស់លាស់
load_dotenv(dotenv_path=env_path)

OTP_TTL_MINUTES = 10
BREVO_API_KEY = os.getenv("BREVO_API_KEY")
BREVO_FROM_EMAIL = os.getenv("BREVO_FROM_EMAIL")
BREVO_FROM_NAME = os.getenv("BREVO_FROM_NAME", "Weather Application")


def generate_otp() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def otp_expiry() -> datetime:
    return datetime.now(timezone.utc) + timedelta(minutes=OTP_TTL_MINUTES)


async def send_otp_email(to_email: str, otp: str, purpose: str = "verify"):
    if not BREVO_API_KEY or not BREVO_FROM_EMAIL:
        raise RuntimeError("Brevo credentials are missing in .env.secret")

    subject = "Verify Your Email" if purpose == "verify" else "Reset Your Password"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
      <h2 style="color: #0891b2;">{subject}</h2>
      <p>Your OTP code is:</p>
      <h1 style="letter-spacing: 6px; color: #0891b2;">{otp}</h1>
      <p>This code expires in {OTP_TTL_MINUTES} minutes.</p>
      <p style="color: #666; font-size: 12px;">If you did not request this, please ignore this email.</p>
    </div>
    """

    payload = {
        "sender": {
            "name": BREVO_FROM_NAME,
            "email": BREVO_FROM_EMAIL,
        },
        "to": [
            {"email": to_email}
        ],
        "subject": subject,
        "htmlContent": html,
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        res = await client.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={
                "api-key": BREVO_API_KEY,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            json=payload,
        )

    if res.status_code >= 400:
        raise RuntimeError(f"Brevo error {res.status_code}: {res.text}")

    return res.json()