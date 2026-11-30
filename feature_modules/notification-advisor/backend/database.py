
import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv(
    "MONGO_URI",
    "mongodb://localhost:27017"
)

client = MongoClient(MONGO_URI)

db = client["EduMentorDB"]

# Database Collections
notifications_collection = db["notifications"]

advisor_history_collection = db["advisor_history"]


def test_connection():
    try:
        client.admin.command("ping")
        print("MongoDB Connected Successfully!")
        return True

    except Exception as e:
        print("MongoDB Connection Failed:", e)
        return False
