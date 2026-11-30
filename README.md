# TopicGenerator AI

A responsive blog idea generator using Flask, JavaScript, and the OpenAI API.

## Setup (Windows PowerShell)

```powershell
cd TopicGenerator-AI
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` and set your own `OPENAI_API_KEY`. Never put the API key in JavaScript or commit `.env` to GitHub.

Start the website:

```powershell
python app.py
```

Open http://127.0.0.1:5000 in your browser.

## Features

- Generate 3, 5, or 10 blog topics using a real AI model
- Select category and writing tone
- Display descriptions and SEO keyword suggestions
- Copy, favorite, export, and browse generation history
- Browser-local persistence of favorites and history
- Responsive dark UI

## Notes

An internet connection, an API key, and available API credits are needed for AI generation. API usage may incur charges. The Flask debug server is for local development only. Favorites and history are stored in this browser, not on a server.
