
import os
import json
import time

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY is missing in .env file")

client = genai.Client(api_key=GEMINI_API_KEY)


def get_department_recommendation(
    current_department,
    skills,
    interests,
    academic_background,
    career_goal,
    favorite_subjects=None,
    preferred_work_type=None
):

    prompt = f"""
You are an expert AI Academic and Career Advisor.

Student Profile:
Current Department: {current_department}
Skills: {skills}
Interests: {interests}
Academic Background: {academic_background}
Career Goal: {career_goal}
Favorite Subjects: {favorite_subjects}
Preferred Work Type: {preferred_work_type}

Recommend 3 to 5 suitable academic majors.

For each recommendation include:
- rank
- major
- suitability
- reason
- required_skills
- skill_gaps
- learning_roadmap
- career_opportunities
- advantages
- challenges

Return valid JSON using this structure:

{{
  "profile_analysis": "Profile analysis",
  "recommendations": [
    {{
      "rank": 1,
      "major": "Major name",
      "suitability": "High",
      "reason": "Explanation",
      "required_skills": [],
      "skill_gaps": [],
      "learning_roadmap": [],
      "career_opportunities": [],
      "advantages": [],
      "challenges": []
    }}
  ],
  "final_suggestion": "Final suggestion"
}}

Return JSON only. Use double quotes for all JSON keys and string values.
Do not include Markdown.
"""

    try:
        for attempt in range(3):

            try:
                response = client.models.generate_content(
                    model="gemini-3.5-flash-lite",
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.2
                    )
                )

                return json.loads(response.text)

            except Exception as e:
                error_message = str(e)

                if "503" in error_message or "UNAVAILABLE" in error_message:
                    if attempt < 2:
                        time.sleep(3)
                        continue

                raise e

    except Exception as e:
        raise Exception(f"Gemini AI Error: {str(e)}")
