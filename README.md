<div align="center">

# [![Typing SVG](https://readme-typing-svg.demolab.com?font=Lobster&size=50&duration=2000&pause=1000&center=true&vCenter=true&width=1200&height=200&lines=%E2%98%80%EF%B8%8F+Weather+Application;The+best+weather+app+ever!)](https://git.io/typing-svg)

### [![Typing SVG](https://readme-typing-svg.demolab.com?font=Fira+Code&size=23&duration=2000&pause=1000&repeat=false&width=1200&height=200&lines=+A+Full-Stack+Weather+Platform+with+Authentication%2C+Favorites%2C+Chat%2C+and+Real-Time+Data)](https://git.io/typing-svg)

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)


[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![SQLModel](https://img.shields.io/badge/SQLModel-FF6B6B?style=for-the-badge&logo=python&logoColor=white)](https://sqlmodel.tiangolo.com/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-D71F00?style=for-the-badge&logo=sqlalchemy&logoColor=white)](https://www.sqlalchemy.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://render.com/)


[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Status](https://img.shields.io/badge/Status-Active-success)]()

<img src="frontend/public/Icon/weather icon/feature/weather_logo.svg" alt="Weather App Logo" width="120" />

</div>
---

## 📖 About

**Weather Application** is a full-stack web platform that allows users to check real-time weather conditions, save favorite cities, chat with other users, and manage their personal profiles securely.

This project was built as a deep dive into modern web architecture — covering authentication (Regular, Google, Facebook, GitHub), OTP email verification, JWT token management, real-time chat, and cloud deployment with Docker and Render.

The goal is to demonstrate how a production-ready system is designed: from database modeling and API design to security layers and responsive UI.

## 📸 Screenshots
### Home Page
![Home Page](frontend/public/asset/Homepage.png)
### Weather Dashboard
![Weather Dashboard](frontend/public/asset/WeatherDashBoard.png)
### Chat Application
![Chat](frontend/public/asset/ChatDashboard.png)
### Music Playlist
![Music](frontend/public/asset/MusicDashboard.png)

## ✨ Features

- 🔐 **Secure Authentication** — Regular email/password, Google OAuth, Facebook OAuth, and GitHub OAuth.
- 📧 **OTP Email Verification** — New accounts must verify their email via a 6-digit OTP sent through Brevo API.
- 🔑 **JWT + Refresh Token** — Short-lived access tokens with automatic refresh and Redis blacklist on logout.
- 🌍 **Real-Time Weather Data** — Fetch current weather, temperature, humidity, wind speed, and forecasts.
- ⭐ **Favorite Cities** — Save, view, update, and delete favorite cities per user account.
- 💬 **Real-Time Chat** — Chat with other users.
- 🎵 **Background Music** — Ambient music and sound effects for an immersive experience.
- 🌙 **Dark Mode & Sound Effects** — Toggleable dark mode and audio effects saved per user profile.
- 👤 **Personal Profile** — Edit name, bio, and profile picture; view account creation date and role.
- 🛡️ **Security Layers** — reCAPTCHA v3, rate limiting (SlowAPI), CORS, and token validation.
- 🐳 **Dockerized Deployment** — Runs in Docker containers and deployed on Render with PostgreSQL (Neon).
- 📱 **Responsive UI** — Mobile-friendly interface built with React + TypeScript + Tailwind CSS.

## 🛠 Tech Stack

| Category | Technology |
|----------|------------|
| **Frontend** | React, TypeScript, Tailwind CSS, Vite |
| **Backend** | FastAPI, SQLModel, SQLAlchemy (Async), Pydantic |
| **Database** | PostgreSQL (Neon), Redis (Token Blacklist) |
| **Authentication** | JWT (Access + Refresh), OAuth 2.0 (Google, Facebook, GitHub) |
| **Security** | reCAPTCHA v3, SlowAPI (Rate Limit), CORS, Passlib (Bcrypt) |
| **Email Service** | Brevo API (Transactional Email) |
| **Containerization** | Docker, Docker Compose |
| **Deployment** | Render (Backend), Neon (Database) |
| **External APIs** | OpenWeatherMap, ipwho.is (IP Geolocation) |

## 🚀 Getting Started

### Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 20+ (for Frontend)
- **Python** 3.12+ (for Backend)
- **PostgreSQL** 16+ (or a Neon account)
- **Redis** (for token blacklist)
- **Docker** (optional, for containerized setup)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/virakyuthchan39-max/Weather-Application.git
   cd Weather-Application
   ```
2. **Backend setup**
   ```bash
    cd backend/System
    python -m venv venv
    source venv/bin/activate        # On Linux/macOS
    # On Windows (CMD):        venv\Scripts\activate
    # On Windows (PowerShell): venv\Scripts\Activate.ps1
    python -m pip install -r requirements.txt
    ```
3.  **Environment creation**
    Environment Variables
    Create a .env.secret,.env.api and .env.service file in the backend (backend/DevOp) folder  if doesn't had then create it new and add the required variables (see the next section).
4. **Environment setup**
This project uses **three separate environment files** to keep secrets, API keys, and infrastructure settings organized.
## 🔑 Environment Variables
### 1. `.env.secret` — Security & Email

    Create this file in the backend root:
        ```env
        # Encryption & Security
        SECRET_KEY=your_secret_key_here
        ALGORITHM=HS256
        ACCESS_TOKEN_EXPIRE_MINUTES=30
        REFRESH_TOKEN_EXPIRE_DAYS=7

        # Brevo (Transactional Email)
        BREVO_API_KEY=your_brevo_api_key
        BREVO_FROM_EMAIL=your_verified_email@gmail.com
        BREVO_FROM_NAME=Weather Application
        ```
    Create a `.env.api` file in the backend root with the following variables:
        ```env
        # Google OAuth
        GOOGLE_CLIENT_ID=your_google_client_id
        GOOGLE_CLIENT_SECRET=your_google_client_secret

        # GitHub OAuth
        GITHUB_CLIENT_ID=your_github_client_id
        GITHUB_CLIENT_SECRET=your_github_client_secret

        # Facebook OAuth
        FACEBOOK_CLIENT_ID=your_facebook_client_id
        FACEBOOK_CLIENT_SECRET=your_facebook_client_secret

        # OpenWeather API
        OPEN_WEATHER_API_KEY=your_openweather_api_key
        OPEN_WEATHER_BASE_URL=https://api.openweathermap.org/data/2.5/weather
        WEATHER_CACHE_TTL=600

        # reCAPTCHA
        RECAPTCHA_SECRET_KEY=your_recaptcha_secret_key
        RECAPTCHA_API_KEY=your_recaptcha_api_key
         ```
    if you want run it on docker you should create a `.env.service` with following variable:
        ```env
        # Database
        DATABASE_HOST=127.0.0.1
        DATABASE_CONTAINER_HOST=database
        DATABASE_USERNAME=postgres
        DATABASE_PASSWORD=your_database_password
        DATABASE_NAME=weather_db
        DATABASE_PORT=5432
        DATABASE_CONTAINER_PORT=5432
        DATABASE_CONTAINER_NAME=Postgres_Server

        # Redis
        REDIS_URL=redis://localhost:6379/0
        REDIS_CONTAINER_URL=redis://memory-cache:6379/0
        REDIS_CONTAINER_NAME=Redis_Cache
        REDIS_PORT=6379

        # Frontend
        FRONTEND_PORT=5173
        FRONTEND_CONTAINER_NAME=Frontend_Application

        # Backend
        BACKEND_PORT=8000
        BACKEND_CONTAINER_NAME=Backend_Server

        # Weather API (duplicated for container use)
        OPEN_WEATHER_API_KEY=your_openweather_api_key
         ```
5. **Database Migration**
    ```bash
    # Make sure PostgreSQL is running and DATABASE_URL is set
    python -c "from Database.database import init_db; import asyncio; asyncio.run(init_db())"
     ```
6. **Run the backend server**
   ```bash
   cd backend/System
   python -m uvicorn main:app --reload --port 8000
   python -m fastapi dev main.py (if uvicorn doesn't work)
    ```
7. **Frontend setup**
    ```bash
    cd frontend
    npm install
    npm run dev
     ```
8. **Access the browser**
   Open http://localhost:5173 in your browser.
9. **Docker Setup (Optional)**
    If you prefer to run everything with Docker, create the .env.service file (see below) and run from the repository root:
    ```bash
     docker compose --env-file backend/System/DevOp/.env.service up --build
      ```
## 📚 API Documentation
Once the backend is running, interactive API docs are available at:

Swagger UI: http://localhost:8000/docs

ReDoc: http://localhost:8000/redoc

## 📁 Main Project Structure

    Weather-Application/
    ├── backend/
    │   ├── Database/
    │   ├── Router/
    │   ├── Security/
    │   ├── System/
    │   ├── DevOp/
    │   └── requirements.txt
    |   └── docker.backend
    ├── frontend/
    │   ├── public/
    │   ├── src/
    │   └── package.json
    |   └── docker.frontend
    ├── docker-compose.yml
    └── README.md

## 🤝 Contributing

Contributions are welcome and greatly appreciated! Whether you're fixing a bug, improving documentation, or adding a new feature, your help makes this project better.

### How to Contribute

1. **Fork the repository**

   Click the **Fork** button at the top right of this page to create your own copy.

2. **Clone your fork**

   ```bash
   git clone https://github.com/YOUR_USERNAME/Weather-Application.git
   cd Weather-Application
    ```
3. **Create your new branch**
    ```bash
    git checkout -b feature/your-feature-name
    # or
    git checkout -b fix/your-bug-fix
     ```
4. **Make your change**    
    - Follow the existing code style.
    - Test your changes locally.
    - Update documentation if needed.
5. **Commit your change**
    ```bash
    git commit -m "feat: add weather notification support"
    git commit -m "fix: resolve token refresh bug"
    git commit -m "docs: update environment variables section" 
    ```
6. **Push your code**
    ```bash
   git push origin feature/your-feature-name 
    ```
7. **Open a Pull Request**       
    Go to the original repository and click New Pull Request. Describe your changes clearly and reference any related issues.
### Commit Message Convention

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

| Type | Description |
|------|-------------|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation changes |
| `style` | Code formatting (no logic change) |
| `refactor` | Code restructuring |
| `test` | Adding or updating tests |
| `chore` | Maintenance tasks |

### Reporting Issues

If you find a bug or have a feature request, please open an issue with:

A clear and descriptive title

Steps to reproduce (for bugs)

Expected vs actual behavior

Screenshots or logs if applicable

### Code Style

**Backend (Python)**: Follow PEP 8, use type hints, and keep functions small and focused.

**Frontend (TypeScript/React)**: Use functional components, hooks, and consistent naming.

**Formatting**: Run your formatter before committing.

### Need Help?

If you have questions or need guidance, feel free to reach out:

Open a **GitHub Issue**

Contact the author: **virakyuthchan39@gmail.com**

Thank you for contributing! 🎉


## 👤 Author

    Name: Chan Virakyuth
    GitHub: @virakyuthchan39-max
    Email: virakyuthchan39@gmail.com
    Telegram: https://t.me/virakyuthchan

## 🙏 Acknowledgements

    FastAPI — Modern Python web framework
    React — Frontend library
    SQLModel — SQL databases in Python
    SQLALCHEMY = Query and select database
    PostgresSQL - Standard/Relational Database 
    Brevo — Transactional email API
    OpenWeatherMap — Weather data API
    Render — Cloud deployment platform
    AI Assistants (Gemini, DeepSeek, ChatGPT) — Learning and debugging support

## 🗺 Roadmap

    - [x] User authentication (Regular, OAuth)
    - [x] OTP email verification
    - [x] Weather data fetching
    - [x] Favorite cities management
    - [x] Real-time chat
    - [x] Dark mode & sound effects
    - [x] Weather notifications
    - [ ] Mobile app (React Native)
    - [ ] Multi-language support

## 🎨 Image Credits & Attribution

All character images displayed in this repository are **not** covered by the MIT License. All rights belong to their respective creators and copyright holders. They are used here for decorative, non-commercial purposes only.

| Character | Source / Franchise | Artist / Credit | Original Copyright Holder |
| :--- | :--- | :--- | :--- |
| **Ikuyo Kita** | *Bocchi the Rock!* | [Artist Name / Official Art](https://example.com) | © Aki Hamaji / Houbunsha / Aniplex |
| **Menhera-chan** | *Menhera-chan* | [Artist Name / Official Art](https://example.com) | © Bisuko Ezaki |
| **Emu Otori** | *Project SEKAI: Colorful Stage!* | [Artist Name / Official Art](https://example.com) | © SEGA / © Colorful Palette Inc. |

> *If you are the copyright holder or artist of any image used here and would like it credited differently or removed, please open an issue or contact me.*

---

## 📄 License

The **source code** of this project is licensed under the [MIT License](LICENSE). See the `LICENSE` file for details.
