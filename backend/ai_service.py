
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

Return JSON only.
Use double quotes for all JSON keys and string values.
Do not include Markdown.
"""

    # Retry settings
    max_retries = 3

    for attempt in range(max_retries):

        try:
            print(f"Gemini AI Request: Attempt {attempt + 1}/{max_retries}")

            response = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.2
                )
            )

            # Check empty response
            if not response.text:
                raise ValueError("Gemini returned an empty response.")

            # Convert AI response into JSON
            recommendation = json.loads(response.text)

            print("Gemini AI Recommendation Generated Successfully!")

            return recommendation

        except Exception as e:

            error_message = str(e).upper()

            # Retry temporary server errors and rate limits
            temporary_errors = [
                "503",
                "UNAVAILABLE",
                "429",
                "RESOURCE_EXHAUSTED",
                "500",
                "502",
                "504",
                "INTERNAL"
            ]

            is_temporary = any(
                error in error_message
                for error in temporary_errors
            )

            if is_temporary and attempt < max_retries - 1:

                wait_time = 2 ** (attempt + 1)

                print(
                    f"Gemini temporarily unavailable. "
                    f"Retrying in {wait_time} seconds..."
                )

                time.sleep(wait_time)
                continue

            # Stop if the error is permanent or retries are finished
            raise Exception(f"Gemini AI Error: {str(e)}")

    raise Exception("Gemini AI failed after multiple attempts.")
