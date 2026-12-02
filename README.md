# 🚀 TopicGenerator AI

TopicGenerator AI is an AI-powered web application that generates blog topics, descriptions and SEO keywords using Qwen AI and Ollama.

## ✨ Features

- AI-powered topic generation
- Regenerate new topics
- SEO keyword generation
- Save favourite topics
- Generation history
- Supabase database integration
- Responsive user interface

## 🛠️ Technologies Used

- Frontend: HTML, CSS, JavaScript
- Backend: Python, Flask
- AI Model: Qwen 2.5 1.5B
- AI Provider: Ollama
- Database: Supabase
- API Testing: Postman

## 📁 Project Structure

```
TopicGenerator-AI/
├── static/
│   ├── style.css
│   └── script.js
├── templates/
│   └── index.html
├── app.py
├── ai_generator.py
├── database.py
├── schema.sql
├── requirements.txt
├── .gitignore
└── README.md
```

## ⚙️ Installation

Install the required packages:

```
pip install -r requirements.txt
```

Install Ollama and download the AI model:

```
ollama pull qwen2.5:1.5b
```

## 🗄️ Database Configuration

Execute `schema.sql` in Supabase and enable anonymous sign-ins.

Create a `.env` file:

```
SUPABASE_URL=your_project_url
SUPABASE_KEY=your_publishable_key
```

Do not upload `.env` to GitHub.

## ▶️ Run the Project

Ensure Ollama is running, then execute:

```
python app.py
```

Open: http://127.0.0.1:5000

## 🔄 Workflow

User Input → Flask → Qwen AI → Supabase → Website Output

## 🎯 Conclusion

TopicGenerator AI simplifies content creation using local artificial intelligence and cloud database storage.