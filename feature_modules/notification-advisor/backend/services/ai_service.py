
import os
import json
from pathlib import Path

from google import genai
from dotenv import load_dotenv


# =====================================
# Load .env file from backend folder
# =====================================

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BASE_DIR / ".env"

load_dotenv(dotenv_path=ENV_FILE, override=True)


# =====================================
# Get Gemini API Key
# =====================================

api_key = os.getenv("GEMINI_API_KEY")

# Initialize Gemini Client
client = genai.Client(api_key=api_key) if api_key else None


# =====================================
# AI Department & Major Recommendation
# =====================================

def get_department_recommendation(student_data: dict):

    """
    Analyze student information and recommend
    a suitable university department and major.
    """

    # Check API Key
    if not api_key or client is None:
        raise ValueError(
            "Gemini API Key is missing. Please check backend/.env file."
        )

    # Prepare AI Prompt
    prompt = f"""
    You are an AI University Department and Major Selection Advisor.

    Analyze the following student's information:

    {json.dumps(student_data, ensure_ascii=False, default=str)}

    Based on the student's academic background, results,
    interests, skills, favorite subjects and career goal,
    recommend the most suitable university department and major.

    Consider the student's strengths and interests carefully.

    Return ONLY valid JSON using this exact format:

    {{
        "recommended_department": "Department name",
        "recommended_major": "Major name",
        "explanation": "Explain why this department and major are suitable.",
        "career_opportunities": [
            "Career option 1",
            "Career option 2",
            "Career option 3"
        ],
        "improvement_suggestions": [
            "Suggestion 1",
            "Suggestion 2",
            "Suggestion 3"
        ]
    }}

    Important instructions:

    - Give personalized recommendations.
    - Explain the reason clearly.
    - Do not invent academic results.
    - Do not guarantee admission or employment.
    - Suggest realistic career opportunities.
    - Return valid JSON only.
    """

    # =====================================
    # Send Request to Gemini AI
    # =====================================

    try:

        response = client.models.generate_content(
            model="gemini-flash-latest",
            contents=prompt,
            config={
                "response_mime_type": "application/json"
            }
        )

        if not response.text:
            raise ValueError(
                "Gemini returned an empty response."
            )

        # Convert JSON response into Python dictionary
        recommendation = json.loads(response.text)

        return recommendation

    except json.JSONDecodeError:

        raise ValueError(
            "Gemini returned an invalid JSON response."
        )

    except Exception as e:

        raise RuntimeError(
            f"Gemini AI Error: {str(e)}"
        )
