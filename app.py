import os
import uuid
import requests

from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from supabase import create_client
from ai_generator import generate_topics

load_dotenv(override=True)

app = Flask(__name__)

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "").strip()


# Supabase connection

def get_supabase(token=None):

    client = create_client(
        SUPABASE_URL,
        SUPABASE_KEY
    )

    if token:
        client.postgrest.auth(token)

    return client


# Guest authentication

def get_user():

    token = request.headers.get("Authorization", "")
    token = token.removeprefix("Bearer ").strip()

    if not token:
        raise ValueError("Guest session missing")

    client = get_supabase(token)

    user = client.auth.get_user(token).user

    if user is None:
        raise ValueError("Invalid guest session")

    return client, str(user.id)


# Home page

@app.route("/")
def home():

    return render_template("index.html")


# Automatic guest authentication

@app.post("/api/guest")
def guest():

    try:

        client = get_supabase()

        data = request.get_json(silent=True) or {}

        refresh_token = data.get("refresh_token")

        if refresh_token:

            result = client.auth.refresh_session(
                refresh_token
            )

        else:

            result = client.auth.sign_in_anonymously()

        return jsonify({

            "token": result.session.access_token,

            "refresh_token": result.session.refresh_token

        })

    except Exception:

        app.logger.exception("Guest connection failed")

        return jsonify({

            "error": "Unable to connect guest session."

        }), 401


# Check AI connection

@app.get("/api/ai-status")
def ai_status():

    try:

        response = requests.get(
            "http://127.0.0.1:11434/api/tags",
            timeout=10
        )

        response.raise_for_status()

        models = response.json().get("models", [])

        available = any(
            model.get("name") == "qwen2.5:1.5b"
            for model in models
        )

        return jsonify({

            "connected": available,

            "provider": "Ollama",

            "model": "qwen2.5:1.5b"

        }), 200 if available else 503

    except Exception:

        return jsonify({

            "connected": False,

            "error": "Ollama is not running."

        }), 503


# Generate topics using actual AI

@app.post("/api/generate")
def generate():

    try:

        client, user_id = get_user()

    except Exception:

        app.logger.exception("Authentication failed")

        return jsonify({

            "error": "Guest session expired. Refresh the page."

        }), 401

    data = request.get_json(silent=True) or {}

    keyword = str(data.get("keyword", "")).strip()

    category = str(data.get("category", "Technology"))

    tone = str(data.get("tone", "Creative"))

    count = data.get("count", 5)


    # Validate inputs

    if not keyword or len(keyword) > 120:

        return jsonify({

            "error": "Enter a valid keyword."

        }), 400

    if type(count) is not int or count not in [3, 5, 10]:

        return jsonify({

            "error": "Invalid topic count."

        }), 400


    # Generate topics using Qwen AI

    try:

        print("Generating topics using Qwen AI...")

        ai_topics = generate_topics(
            keyword,
            category,
            tone,
            count
        )

        if not isinstance(ai_topics, list) or not ai_topics:

            raise ValueError("AI returned no topics.")

        generation_id = str(uuid.uuid4())

        records = []

        seen_titles = set()

        for topic in ai_topics:

            if not isinstance(topic, dict):
                continue

            title = topic.get("title", "")

            description = topic.get("description", "")

            keywords = topic.get("keywords", [])

            if not isinstance(title, str):
                continue

            if not isinstance(description, str):
                continue

            title = title.strip()
            description = description.strip()

            if not title or not description:
                continue

            if title.lower() in seen_titles:
                continue

            seen_titles.add(title.lower())

            if not isinstance(keywords, list):

                keywords = [str(keywords)]

            keywords = [
                item.strip()
                for item in keywords
                if isinstance(item, str) and item.strip()
            ]

            records.append({

                "user_id": user_id,

                "generation_id": generation_id,

                "keyword": keyword,

                "category": category,

                "tone": tone,

                "title": title,

                "description": description,

                "keywords": keywords,

                "is_favorite": False,

                "history_hidden": False

            })

            if len(records) == count:
                break

        if not records:

            raise ValueError("No valid topics generated.")

        print("AI topics generated successfully!")

    except requests.exceptions.ConnectionError:

        return jsonify({

            "error": "Ollama is not running. Start Ollama."

        }), 503

    except requests.exceptions.Timeout:

        return jsonify({

            "error": "AI generation timed out. Try fewer topics."

        }), 504

    except Exception:

        app.logger.exception("AI generation failed")

        return jsonify({

            "error": "AI generation failed. Check VS Code terminal."

        }), 500


    # Save AI-generated topics to Supabase

    try:

        response = client.table("topics").insert(
            records
        ).execute()

        print("Topics saved to Supabase successfully!")

        return jsonify({

            "topics": response.data,

            "model": "qwen2.5:1.5b",

            "provider": "Ollama",

            "generated_count": len(response.data)

        })

    except Exception:

        app.logger.exception("Database save failed")

        return jsonify({

            "error": "AI generated topics, but database save failed."

        }), 500


# Get generation history

@app.get("/api/history")
def history():

    try:

        client, user_id = get_user()

        response = client.table("topics").select(
            "*"
        ).eq(
            "user_id", user_id
        ).eq(
            "history_hidden", False
        ).order(
            "created_at", desc=True
        ).execute()

        return jsonify({

            "topics": response.data

        })

    except Exception:

        app.logger.exception("History loading failed")

        return jsonify({

            "error": "Unable to load history."

        }), 500


# Get favorite topics

@app.get("/api/favorites")
def favorites():

    try:

        client, user_id = get_user()

        response = client.table("topics").select(
            "*"
        ).eq(
            "user_id", user_id
        ).eq(
            "is_favorite", True
        ).order(
            "created_at", desc=True
        ).execute()

        return jsonify({

            "topics": response.data

        })

    except Exception:

        app.logger.exception("Favorites loading failed")

        return jsonify({

            "error": "Unable to load favorites."

        }), 500


# Update favorite status

@app.post("/api/favorite")
def favorite():

    try:

        client, user_id = get_user()

        data = request.get_json(silent=True) or {}

        topic_id = str(uuid.UUID(str(data.get("id"))))

        status = data.get("status")

        if type(status) is not bool:

            return jsonify({

                "error": "Invalid status"

            }), 400

        client.table("topics").update({

            "is_favorite": status

        }).eq(

            "id", topic_id

        ).eq(

            "user_id", user_id

        ).execute()

        return jsonify({

            "success": True

        })

    except Exception:

        app.logger.exception("Favorite update failed")

        return jsonify({

            "error": "Unable to update favorite."

        }), 500


# Delete individual history entry

@app.delete("/api/history/<generation_id>")
def delete_history(generation_id):

    try:

        client, user_id = get_user()

        client.table("topics").update({

            "history_hidden": True

        }).eq(

            "generation_id", generation_id

        ).eq(

            "user_id", user_id

        ).execute()

        return jsonify({

            "success": True

        })

    except Exception:

        app.logger.exception("History deletion failed")

        return jsonify({

            "error": "Unable to delete history."

        }), 500


# Clear generation history

@app.delete("/api/history")
def clear_history():

    try:

        client, user_id = get_user()

        client.table("topics").update({

            "history_hidden": True

        }).eq(

            "user_id", user_id

        ).execute()

        return jsonify({

            "success": True

        })

    except Exception:

        app.logger.exception("History clearing failed")

        return jsonify({

            "error": "Unable to clear history."

        }), 500


# Run application

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )