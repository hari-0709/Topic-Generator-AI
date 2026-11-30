
import os

from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
model_name = os.getenv("GEMINI_MODEL")

if not api_key:
    print("Error: Gemini API key is missing.")
    raise SystemExit(1)

client = genai.Client(api_key=api_key)

try:
    response = client.models.generate_content(
        model=model_name,
        contents="Generate 3 creative blog topics about AI."
    )

    print("SUCCESS! Gemini API is working.")
    print()
    print(response.text)

except Exception as error:
    print("Connection failed.")
    print(type(error).__name__)
    print(str(error))

finally:
    client.close()
