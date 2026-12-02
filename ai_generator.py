import requests
import json

OLLAMA_URL = "http://127.0.0.1:11434/api/generate"

MODEL = "qwen2.5:1.5b"


def generate_topics(keyword, category, tone, count):

    prompt = f"""
    Generate {count} unique blog topics.

    Keyword: {keyword}
    Category: {category}
    Tone: {tone}

    Return only JSON in this format:

    {{
        "topics": [
            {{
                "title": "Blog title",
                "description": "Short description",
                "keywords": ["keyword1", "keyword2"]
            }}
        ]
    }}
    """

    response = requests.post(
        OLLAMA_URL,
        json={
            "model": MODEL,
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0.8
            }
        },
        timeout=180
    )

    response.raise_for_status()

    result = response.json()

    data = json.loads(result["response"])

    return data["topics"][:count]


if __name__ == "__main__":

    try:

        topics = generate_topics(
            "Artificial Intelligence",
            "Technology",
            "Creative",
            3
        )

        print("AI connected successfully!")

        print(json.dumps(topics, indent=4))

    except Exception as error:

        print("AI connection failed:", error)