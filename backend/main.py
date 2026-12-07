
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers.notifications import router as notification_router
from routers.advisor import router as advisor_router

app = FastAPI(
    title="EduMentor AI API",
    description="AI-Powered Academic Mentorship Platform",
    version="1.0.0"
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(notification_router)
app.include_router(advisor_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to EduMentor AI Backend!",
        "status": "Running Successfully"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}
