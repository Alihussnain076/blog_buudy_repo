@echo off
rem Starts the three BlogBuddy parts in separate windows. Make sure MongoDB and Ollama are running.
start "BlogBuddy AI service" cmd /k "cd /d %~dp0ai-service && .venv\Scripts\activate && uvicorn app.main:app --port 8000"
start "BlogBuddy backend" cmd /k "cd /d %~dp0backend && npm run dev"
start "BlogBuddy frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
echo Open http://localhost:5173
