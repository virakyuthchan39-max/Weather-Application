import secrets
import smtplib
from email.message import EmailMessage
from datetime import datetime, timezone, timedelta
import os

OTP_TTL_MINUTES = 10
SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", 587))  # ប្តូរទៅ 587
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASS = os.getenv("SMTP_PASS")

def generate_otp() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"

def otp_expiry() -> datetime:
    return datetime.now(timezone.utc) + timedelta(minutes=OTP_TTL_MINUTES)

def send_otp_email(to_email: str, otp: str, purpose: str = "verify"):
    if not SMTP_USER or not SMTP_PASS:
        raise RuntimeError("SMTP credentials are missing in .env.secret")

    subject = "Verify Your Email" if purpose == "verify" else "Reset Your Password"
    body = f"Your OTP code is: {otp}\nIt expires in {OTP_TTL_MINUTES} minutes."
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = SMTP_USER
    msg["To"] = to_email
    msg.set_content(body)

    # ប្រើ SMTP ធម្មតា + starttls() សម្រាប់ Port 587
    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as server:
        server.ehlo()                  # ណែនាំខ្លួន
        server.starttls()              # ប្តូរទៅ TLS
        server.ehlo()                  # ណែនាំខ្លួនម្តងទៀតបន្ទាប់ពី TLS
        server.login(SMTP_USER, SMTP_PASS)
        server.send_message(msg)