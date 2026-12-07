
from fastapi import FastAPI
from routers.notifications import router as notification_router
from routers.advisor import router as advisor_router

app = FastAPI(
    title="EduMentor AI API",
    description="AI-Powered Academic Mentorship Platform",
    version="1.0.0"
)

# Register Routers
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
    return {
        "status": "healthy"
    }
