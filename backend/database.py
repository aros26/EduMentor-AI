
import os
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL")
DATABASE_NAME = os.getenv("DATABASE_NAME", "edumentor_ai")

client = MongoClient(
    MONGODB_URL,
    serverSelectionTimeoutMS=10000
)

db = client[DATABASE_NAME]

try:
    client.admin.command("ping")
    print("MongoDB Connected Successfully!")
except Exception as e:
    print("MongoDB Connection Failed:", e)


# Database Collections
notifications_collection = db["notifications"]
advisor_history_collection = db["advisor_history"]

print("EduMentor AI Collections Ready!")
