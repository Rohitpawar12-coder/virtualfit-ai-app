# VirtualFit AI
Virtual try-on app for Android: Expo (React Native, TypeScript) app and FastAPI server.

## Features
- Login and registration; garments, favorites and saved looks are per account
- Catalog with Men, Women and Unisex filters and categories
- Live preview: MediaPipe body tracking with a 2D garment overlay
- AI try-on (IDM-VTON on Hugging Face), tops only
- Save and share looks

## Layout
- Repository root: server (`main.py`, `auth.py`, `catalog.py`, `tryon.py`, ...)
- `mobile/`: the app (`app/` screens, `src/` code)
- `docs/`: API, architecture, model setup, privacy template

## Server
    pip install -r requirements.txt
    uvicorn main:app --host 0.0.0.0 --port 8000
Environment: `DATABASE_URL` (PostgreSQL; SQLite if unset), `HF_TOKEN` (free try-on) or `FASHN_API_KEY` (paid).
Deployed on Render with a Neon database.

## App
    cd mobile
    npm install
    npx eas-cli@latest build -p android --profile preview
The server address is `EXPO_PUBLIC_API_URL` in `mobile/eas.json`.

## Limits
- IDM-VTON is licensed for non-commercial use (CC BY-NC-SA 4.0); the free GPU quota is small.
- Photos are sent to Hugging Face for processing.
- Free Render servers sleep, so the first request is slow.
- Not included: iOS build, password reset on the free server, self-hosted models.
