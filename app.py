
import os
import json

from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai
from google.genai import types

# Load API key from .env file
load_dotenv()

# Create Flask application
app = Flask(__name__)

# Available blog categories
CATEGORIES = [
    "Technology",
    "Education",
    "Business",
    "Health & Wellness",
    "Travel",
    "Food",
    "Lifestyle",
    "Science",
    "Gaming",
    "Environment"
]

# Available writing tones
TONES = [
    "Professional",
    "Creative",
    "Casual",
    "Informative",
    "Inspirational"
]


# Home page
@app.route("/")
def home():
    return render_template("index.html")


# Generate AI blog topics
@app.route("/api/generate", methods=["POST"])
def generate_topics():

    # Get user input from JavaScript
    data = request.get_json(silent=True) or {}

    keyword = str(data.get("keyword", "")).strip()
    category = data.get("category", "Technology")
    tone = data.get("tone", "Creative")
    count = data.get("count", 5)

    # Validate keyword
    if not keyword or len(keyword) > 120:
        return jsonify({
            "error": "Enter a keyword between 1 and 120 characters."
        }), 400

    # Validate options
    if (
        category not in CATEGORIES
        or tone not in TONES
        or type(count) is not int
        or count not in [3, 5, 10]
    ):
        return jsonify({
            "error": "Please select valid options."
        }), 400

    # Read Gemini API key
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        return jsonify({
            "error": "Gemini API key is missing from .env"
        }), 503

    # Read selected Gemini model
    model_name = os.getenv(
        "GEMINI_MODEL",
        "gemini-3.5-flash-lite"
    )

    # Prepare AI prompt
    prompt = f"""
    You are a professional blog topic generator.

    Generate exactly {count} unique blog topic ideas.

    User requirements:

    Keyword: {keyword}
    Category: {category}
    Writing Tone: {tone}

    For each topic, provide:

    1. A creative blog title
    2. A short description
    3. Three to five SEO keywords

    Avoid duplicate topics.

    Return a JSON object with this structure:

    {{
        "topics": [
            {{
                "title": "Blog title",
                "description": "Short description",
                "keywords": [
                    "keyword one",
                    "keyword two",
                    "keyword three"
                ]
            }}
        ]
    }}
    """

    try:

        # Connect to Google Gemini
        with genai.Client(api_key=api_key) as client:

            # Generate content
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    temperature=0.8,
                    response_mime_type="application/json"
                )
            )

        # Check AI response
        if not response.text:
            raise ValueError("Empty response from Gemini")

        # Convert JSON text into Python dictionary
        result = json.loads(response.text)

        topics = result.get("topics", [])

        if not isinstance(topics, list):
            raise ValueError("Invalid topics format")

        cleaned_topics = []

        # Validate generated topics
        for topic in topics[:count]:

            if not isinstance(topic, dict):
                continue

            title = str(
                topic.get("title", "")
            ).strip()

            description = str(
                topic.get("description", "")
            ).strip()

            keywords = topic.get("keywords", [])

            if not title:
                continue

            if not isinstance(keywords, list):
                keywords = []

            cleaned_topics.append({
                "title": title[:120],
                "description": description[:500],
                "keywords": [
                    str(word)[:60]
                    for word in keywords[:5]
                ]
            })

        # Check generated results
        if not cleaned_topics:
            raise ValueError("No valid topics generated")

        # Send topics to JavaScript
        return jsonify({
            "topics": cleaned_topics
        })

    except Exception as error:

        # Log error in terminal
        app.logger.exception(
            "Gemini topic generation failed"
        )

        error_code = getattr(error, "code", None)

        if error_code == 429:
            message = (
                "API request limit reached. "
                "Please try again later."
            )

        elif error_code == 503:
            message = (
                "Gemini is experiencing high demand. "
                "Please try again later."
            )

        elif error_code == 404:
            message = (
                "Selected Gemini model is unavailable. "
                "Check your .env file."
            )

        else:
            message = (
                "Unable to generate topics. "
                "Check the VS Code terminal."
            )

        return jsonify({
            "error": message
        }), 502


# Run Flask server
if __name__ == "__main__":
    app.run(debug=True)
