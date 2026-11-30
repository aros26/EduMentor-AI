import os
from google import genai


def _get_client_and_model():
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        return None, None
    model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
    return genai.Client(api_key=api_key), model


def generate_answer(question: str, context: str = "") -> str:
    client, model = _get_client_and_model()
    if not client:
        raise RuntimeError("GEMINI_API_KEY is missing from your .env file")

    prompt = f"""You are EduMentor-AI, a professional academic assistant for a modern university learning and skill development platform.

Help with:
- Course concepts, notices, and assignment planning
- Project architecture, milestones, and debugging guidance
- Technical & professional skill development roadmaps
- Thesis writing & research methodology
- Study tips, summaries, and academic advice

Use clear, professional language. Never invent facts.
If context is insufficient, clearly say so.

USER WORKSPACE CONTEXT:
{context if context else "No saved context available."}

USER QUESTION:
{question}
"""

    interaction = client.models.generate_content(
        model=model,
        contents=prompt
    )
    answer = getattr(interaction, "text", None)
    if not answer:
        candidates = getattr(interaction, "candidates", [])
        if candidates:
            parts = getattr(candidates[0].content, "parts", [])
            answer = "".join(getattr(p, "text", "") for p in parts)
    if not answer:
        raise RuntimeError("Gemini returned an empty answer")
    return answer.strip()


def generate_specialized_ai(prompt: str, fallback_text: str) -> tuple[str, str]:
    """Run a specialized Gemini AI prompt, returning (text, mode).
    Falls back gracefully to structured guidance if GEMINI_API_KEY is not configured."""
    client, model = _get_client_and_model()
    if not client:
        return fallback_text, "smart-fallback"

    try:
        interaction = client.models.generate_content(model=model, contents=prompt)
        answer = getattr(interaction, "text", None)
        if not answer:
            candidates = getattr(interaction, "candidates", [])
            if candidates:
                parts = getattr(candidates[0].content, "parts", [])
                answer = "".join(getattr(p, "text", "") for p in parts)
        if answer and answer.strip():
            return answer.strip(), "gemini-generative"
    except Exception as ex:
        print("Gemini specialized AI error:", str(ex))

    return fallback_text, "smart-fallback"
