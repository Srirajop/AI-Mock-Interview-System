# AI Resume Scanner & Interview Bot

## Project Overview
An AI-powered resume scanner and interview preparation platform that:
- Parses resumes (PDF/DOCX) to extract candidate information
- Generates relevant interview questions based on resume content
- Conducts video-based mock interviews with real-time recording
- Analyzes candidate responses and confidence levels
- Generates comprehensive performance reports

## Tech Stack

### Backend (Python FastAPI)
- FastAPI for REST API
- PyPDF2 & python-docx for resume parsing
- GROQ API for question generation and answer analysis
- SQLite for data persistence

### Frontend (React + Vite)
- React 18 with TypeScript
- TailwindCSS for styling
- face-api.js for facial confidence detection
- WebRTC for video capture

## Project Structure
```
/backend          - Python FastAPI server
/frontend         - React Vite application
```

## Development Guidelines
- Use TypeScript for frontend code
- Follow PEP 8 for Python code
- Use async/await for API calls
- Handle errors gracefully with proper user feedback
