
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.notification_routes import router as notification_router
from routes.advisor_routes import router as advisor_router

app = FastAPI(
    title="EduMentor AI API",
    description="Smart Notification and AI Department Advisor",
    version="1.0.0"
)

# Frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routes
app.include_router(notification_router)
app.include_router(advisor_router)


@app.get("/")
def home():
    return {
        "message": "EduMentor AI Backend is Running!"
    }


@app.get("/health")
def health_check():
    return {
        "status": "OK"
    }
