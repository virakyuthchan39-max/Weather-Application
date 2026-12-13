from Database.model_account import *
from Database.model_role import *
from Database.model_application import *

from fastapi import FastAPI
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from uvicorn import run

from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler
from Router.OpenWeather.open_weather import limiter

from Database.database import create_table, engine

# Import routers (លុបកន្លែងដែលជាន់គ្នាចោល ទុកតែមួយសំណុំគ្រប់គ្រាន់)
from Router.Account.account_route import router as Account_Router
from Router.Notification.notification_main_route import router as Notification_Router
from Router.OpenWeather.open_weather import router as OpenWeather_Router
from Router.OpenWeather.websocket import router as chat_router
from Router.OpenWeather.chat_user import router as chat_user_router
# Security routers
from Security.ThirdParty.google.google_route import router as Google_Router
from Security.ThirdParty.facebook.facebook_route import router as Facebook_Router
from Security.ThirdParty.github.github_route import router as Github_Router
import os
# Service routers
from Service.service_route import router as Service_Router

@asynccontextmanager
async def lifespan(app: FastAPI):
    try: 
        await create_table()
    except Exception as e:
        print(f"Error: {e}")
        raise e
    try:
        yield
    finally:
        await engine.dispose()

APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
IS_PROD = APP_ENV in ("production", "prod")

app = FastAPI(
    title="Weather Application ~ Organization/Operation",
    lifespan=lifespan,
    # docs_url=None if IS_PROD else "/docs",
    # redoc_url=None if IS_PROD else "/redoc",
    # openapi_url=None if IS_PROD else "/openapi.json",
)
# កំណត់ Domain ដែលត្រូវបានអនុញ្ញាតឱ្យហៅ API (CORS)
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://weather-application-t633.onrender.com",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"], 
    allow_headers=["*"], 
)


app.add_middleware(
    GZipMiddleware, 
    minimum_size=1000
)

# Rate Limiter setup
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Including all routers
app.include_router(Account_Router, tags=["Account Operation"])
app.include_router(OpenWeather_Router, tags=["Open Weather Operation"])
app.include_router(Notification_Router, tags=["Notification Operation"])
app.include_router(Service_Router, tags=["Weather app's Service"])
app.include_router(Google_Router, tags=["Google Auth"])
app.include_router(Facebook_Router, tags=["Facebook Auth"])
app.include_router(Github_Router, tags=["Github Auth"])
app.include_router(chat_router,tags=["Chat Operation"])
app.include_router(chat_user_router,tags=["Chat Operation"])

# prevent the cold start
@app.get("/health", tags=["Health Check"])
async def health_check():
    return {
        "status": "healthy",
        "message": "Server is awake and running smoothly!"
    }
    
from fastapi import Request

@app.get("/debug-headers")
async def debug_headers(request: Request):
    
    xff = request.headers.get("x-forwarded-for")
    cf_ip = request.headers.get("cf-connecting-ip")
    client_ip = (xff.split(",")[0].strip() if xff else None) or cf_ip or (request.client.host if request.client else None)
    return {
        "client_ip": client_ip,
        "x_forwarded_for": xff,
        "cf_connecting_ip": cf_ip,
    }
        
if __name__ == "__main__":
    run(app, host="0.0.0.0", port=8000)