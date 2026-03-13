"""
Resume Routes - Handle resume upload and parsing
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import uuid

from app.database import get_db, Interview
from app.routes.auth import get_current_user
from app.services import ResumeParser, QuestionGenerator

router = APIRouter()


@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...),
    num_questions: int = Form(5),
    role: str = Form(None),
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Upload and parse a resume file, then generate interview questions
    """
    # Validate file type
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")
    
    allowed_extensions = ['.pdf', '.docx']
    file_ext = '.' + file.filename.split('.')[-1].lower()
    
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400, 
            detail="Invalid file type. Please upload PDF or DOCX file."
        )
    
    # Read file content
    content = await file.read()
    
    if len(content) > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(status_code=400, detail="File too large. Maximum size is 10MB.")
    
    try:
        # Parse resume
        parsed_data = await ResumeParser.parse_file(content, file.filename)
        
        if role:
            parsed_data["role"] = role
        parsed_data["num_questions"] = num_questions
        
        # Generate 1 initial question based on resume to start the conversation
        questions = await QuestionGenerator.generate_questions(parsed_data, 1)
        
        # Create interview session
        session_id = str(uuid.uuid4())
        
        interview = Interview(
            session_id=session_id,
            user_id=current_user.id,
            candidate_name=current_user.full_name,
            email=current_user.email,
            resume_text=parsed_data.get("raw_text", ""),
            resume_data=parsed_data,
            questions=questions,
            answers=[],
            confidence_scores=[],
            status="pending"
        )
        
        db.add(interview)
        await db.commit()
        await db.refresh(interview)
        
        return {
            "success": True,
            "session_id": session_id,
            "candidate_name": parsed_data.get("name", ""),
            "parsed_data": {
                "name": parsed_data.get("name", ""),
                "email": parsed_data.get("email", ""),
                "phone": parsed_data.get("phone", ""),
                "skills": parsed_data.get("skills", []),
                "summary": parsed_data.get("summary", "")
            },
            "questions": questions,
            "total_questions": num_questions
        }
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing resume: {str(e)}")


@router.get("/session/{session_id}")
async def get_session(
    session_id: str, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get interview session details"""
    result = await db.execute(
        select(Interview).where(
            Interview.session_id == session_id,
            Interview.user_id == current_user.id
        )
    )
    interview = result.scalar_one_or_none()
    
    if not interview:
        raise HTTPException(status_code=404, detail="Session not found")
    
    return {
        "session_id": interview.session_id,
        "candidate_name": interview.candidate_name,
        "email": interview.email,
        "resume_data": interview.resume_data,
        "questions": interview.questions,
        "status": interview.status,
        "created_at": interview.created_at.isoformat() if interview.created_at else None
    }
