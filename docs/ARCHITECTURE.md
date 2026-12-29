# Architecture
    Android app --HTTPS--> FastAPI on Render --> Hugging Face IDM-VTON
                                |--> Neon PostgreSQL
- Live preview runs on the phone (MediaPipe in a WebView).
- Saved looks are stored on the phone, in a folder per account.
- Results are held in server memory, so run one instance.
