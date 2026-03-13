# AI Resume Scanner & Interview Bot

An AI-powered resume scanner and interview preparation platform that helps candidates practice mock interviews with real-time confidence analysis.

## Features

- **Resume Upload & Parsing**: Upload PDF or DOCX resumes for automatic skill extraction
- **AI Question Generation**: Get relevant interview questions based on your resume content
- **Video Interview**: Practice with video recording and real-time facial analysis
- **Confidence Scoring**: AI analyzes your facial expressions to assess confidence levels
- **Comprehensive Reports**: Detailed analysis of your interview performance

## Tech Stack

### Backend
- Python 3.9+
- FastAPI
- SQLite
- OpenAI API
- PyPDF2 & python-docx for resume parsing

### Frontend
- React 18 with TypeScript
- Vite
- TailwindCSS
- face-api.js for facial analysis
- React Router

## Project Structure

```
├── backend/
│   ├── main.py              # FastAPI application entry point
│   ├── requirements.txt     # Python dependencies
│   └── app/
│       ├── database.py      # Database models and configuration
│       ├── routes/          # API endpoints
│       │   ├── resume.py    # Resume upload and parsing
│       │   ├── interview.py # Interview session management
│       │   └── analysis.py  # Report generation
│       └── services/        # Business logic
│           ├── resume_parser.py
│           ├── question_generator.py
│           └── analysis_service.py
│
├── frontend/
│   ├── src/
│   │   ├── pages/           # React page components
│   │   ├── services/        # API client
│   │   └── context/         # React context for state
│   ├── public/
│   │   └── models/          # face-api.js models (optional)
│   └── package.json
```

## Getting Started

### Prerequisites

- Python 3.9 or higher
- Node.js 18 or higher
- Groq API key (free) OR Ollama installed locally

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```

5. Configure your AI provider in `.env`:

   **Option A: Groq (Recommended - Free tier available)**
   ```
   AI_PROVIDER=groq
   GROQ_API_KEY=your_groq_api_key_here
   ```
   Get your free API key at: https://console.groq.com

   **Option B: Ollama (Local - No API key needed)**
   ```
   AI_PROVIDER=ollama
   OLLAMA_BASE_URL=http://localhost:11434/v1
   OLLAMA_MODEL=llama3.1
   ```
   Install Ollama from: https://ollama.ai

6. Start the server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open http://localhost:5173 in your browser

### Face API Models (Optional)

For facial confidence analysis, download the face-api.js models:

1. Download models from: https://github.com/justadudewhohacks/face-api.js/tree/master/weights
2. Place the following files in `frontend/public/models/`:
   - tiny_face_detector_model-weights_manifest.json
   - tiny_face_detector_model-shard1
   - face_expression_model-weights_manifest.json
   - face_expression_model-shard1

Note: The app will work without these models but will use simulated confidence scores.

## Usage

1. **Upload Resume**: Start by uploading your PDF or DOCX resume
2. **Review Questions**: The AI will generate relevant interview questions
3. **Start Interview**: Enable your camera and begin the mock interview
4. **Answer Questions**: Type your answers while the system tracks your confidence
5. **View Report**: Get a comprehensive analysis of your performance

## API Endpoints

### Resume
- `POST /api/resume/upload` - Upload and parse resume
- `GET /api/resume/session/{session_id}` - Get session details

### Interview
- `POST /api/interview/start/{session_id}` - Start interview
- `POST /api/interview/submit/{session_id}` - Submit answer
- `POST /api/interview/complete/{session_id}` - Complete interview
- `GET /api/interview/status/{session_id}` - Get interview status

### Analysis
- `POST /api/analysis/generate/{session_id}` - Generate report
- `GET /api/analysis/report/{session_id}` - Get report
- `GET /api/analysis/summary/{session_id}` - Get summary

## Environment Variables

### Backend (.env)
```
# AI Provider: 'groq' or 'ollama'
AI_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=llama-3.1-8b-instant

# For Ollama (local):
# AI_PROVIDER=ollama
# OLLAMA_BASE_URL=http://localhost:11434/v1
# OLLAMA_MODEL=llama3.1

DATABASE_URL=sqlite:///./interview_bot.db
CORS_ORIGINS=http://localhost:5173
```

## License

MIT License
