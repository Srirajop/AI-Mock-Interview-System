"""
Interview Routes - Handle interview session and answer submission
FIXED:
- submit_answer: correct is_completed logic (check AFTER potential new question)
- submit_answer: don't generate a new question if answer is an update (re-submission)
- submit_answer: atomic question list mutation
- complete_interview: idempotent (already-completed returns 200 with current state)
- get_interview_status: always returns safe defaults
"""

from fastapi import APIRouter, HTTPException, Depends, Response
from pydantic import BaseModel
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from app.database import get_db, Interview
from app.routes.auth import get_current_user
from app.services import TTSService, AnalysisService, QuestionGenerator
import uuid

router = APIRouter()


class SessionHistory(BaseModel):
    session_id: str
    candidate_name: str
    status: str
    overall_confidence: Optional[float]
    created_at: datetime
    completed_at: Optional[datetime]
    total_questions: int
    answers_count: int


class AnswerSubmission(BaseModel):
    question_id: int
    answer: str
    confidence_score: float  # From facial/speech analysis (0-100)


class InterviewUpdate(BaseModel):
    answers: List[AnswerSubmission]
    overall_confidence: Optional[float] = None


class RoleStartRequest(BaseModel):
    role: str
    num_questions: int = 5


@router.post("/start-role")
async def start_role_interview(
    request: RoleStartRequest, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Start a dynamic conversational role-based interview"""
    session_id = str(uuid.uuid4())

    # Generate 1 initial question based on role to start the conversation
    resume_data = {"role": request.role, "num_questions": request.num_questions}
    questions = await QuestionGenerator.generate_questions(resume_data, 1)

    interview = Interview(
        session_id=session_id,
        user_id=current_user.id,
        candidate_name=current_user.full_name,
        email=current_user.email,
        resume_data=resume_data,
        questions=questions,
        answers=[],
        confidence_scores=[],
        status="in_progress"
    )

    db.add(interview)
    await db.commit()

    return {
        "success": True,
        "session_id": session_id,
        "status": "in_progress",
        "questions": questions,
        "total_questions": request.num_questions
    }


@router.post("/start/{session_id}")
async def start_interview(
    session_id: str, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Start an interview session"""
    result = await db.execute(
        select(Interview).where(
            Interview.session_id == session_id,
            Interview.user_id == current_user.id
        )
    )
    interview = result.scalar_one_or_none()

    if not interview:
        raise HTTPException(status_code=404, detail="Session not found")

    if interview.status == "completed":
        # Idempotent — just return current state
        return {
            "success": True,
            "session_id": session_id,
            "status": "completed",
            "questions": interview.questions or [],
            "total_questions": len(interview.questions) if interview.questions else 0
        }

    interview.status = "in_progress"
    await db.commit()

    return {
        "success": True,
        "session_id": session_id,
        "status": "in_progress",
        "questions": interview.questions or [],
        "total_questions": len(interview.questions) if interview.questions else 0
    }


@router.post("/submit/{session_id}")
async def submit_answer(
    session_id: str,
    submission: AnswerSubmission,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Submit an answer for a specific question.
    """
    result = await db.execute(
        select(Interview).where(
            Interview.session_id == session_id,
            Interview.user_id == current_user.id
        )
    )
    interview = result.scalar_one_or_none()

    if not interview:
        raise HTTPException(status_code=404, detail="Session not found")

    if interview.status == "completed":
        # Idempotent — return current state so frontend can redirect to report
        return {
            "success": True,
            "question_id": submission.question_id,
            "answers_submitted": len(interview.answers) if interview.answers else 0,
            "total_questions": len(interview.questions) if interview.questions else 0,
            "is_completed": True,
            "questions": interview.questions or []
        }

    # ── 1. Mutate answers & confidence_scores lists ──────────────────────────
    answers: list = list(interview.answers or [])
    confidence_scores: list = list(interview.confidence_scores or [])

    answer_index = next(
        (i for i, a in enumerate(answers) if a.get("question_id") == submission.question_id),
        None
    )

    new_answer_entry = {
        "question_id": submission.question_id,
        "answer": submission.answer,
        "submitted_at": datetime.utcnow().isoformat()
    }

    is_new_answer = answer_index is None

    if answer_index is not None:
        # Update existing answer in-place
        answers[answer_index] = new_answer_entry
        confidence_scores[answer_index] = submission.confidence_score
    else:
        answers.append(new_answer_entry)
        confidence_scores.append(submission.confidence_score)

    interview.answers = answers
    interview.confidence_scores = confidence_scores

    # ── 2. Determine completion ───────────────────────────────────────────────
    max_questions: int = (
        interview.resume_data.get("num_questions", 5)
        if interview.resume_data
        else 5
    )

    answered_ids = {a["question_id"] for a in answers if a.get("answer", "").strip()}
    is_completed = len(answered_ids) >= max_questions

    questions_list: list = list(interview.questions or [])

    if is_completed:
        interview.status = "completed"
        interview.completed_at = datetime.utcnow()
        if interview.confidence_scores:
            interview.overall_confidence = sum(interview.confidence_scores) / len(interview.confidence_scores)
    elif is_new_answer:
        # ── 3. Generate the next question only for genuinely new answers ──────
        role = (
            interview.resume_data.get("role", "Software Engineer")
            if interview.resume_data
            else "Software Engineer"
        )

        # Build chat history: interleave question/answer pairs in order
        chat_history = []
        for q in questions_list:
            q_id = q["id"]
            chat_history.append({"role": "system", "content": q["question"]})
            matched = next((a["answer"] for a in answers if a["question_id"] == q_id), "")
            if matched:
                chat_history.append({"role": "user", "content": matched})

        next_question_text = await AnalysisService.generate_follow_up_question(
            role, chat_history, interview.resume_data
        )

        new_q_id = len(questions_list) + 1
        questions_list.append({
            "id": new_q_id,
            "question": next_question_text,
            "type": "technical",
            "skill_area": "follow-up"
        })
        interview.questions = questions_list

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Database commit failed: {str(e)}")

    return {
        "success": True,
        "question_id": submission.question_id,
        "answers_submitted": len(answers),
        "total_questions": len(interview.questions) if interview.questions else 0,
        "is_completed": is_completed,
        "questions": interview.questions or []
    }


@router.post("/complete/{session_id}")
async def complete_interview(
    session_id: str,
    overall_confidence: Optional[float] = None,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Mark interview as complete"""
    result = await db.execute(
        select(Interview).where(
            Interview.session_id == session_id,
            Interview.user_id == current_user.id
        )
    )
    interview = result.scalar_one_or_none()

    if not interview:
        raise HTTPException(status_code=404, detail="Session not found")

    if interview.status == "completed":
        # Idempotent
        return {
            "success": True,
            "session_id": session_id,
            "status": "completed",
            "overall_confidence": interview.overall_confidence,
            "answers_submitted": len(interview.answers) if interview.answers else 0
        }

    if overall_confidence is None and interview.confidence_scores:
        overall_confidence = sum(interview.confidence_scores) / len(interview.confidence_scores)

    interview.overall_confidence = overall_confidence or 50.0
    interview.status = "completed"
    interview.completed_at = datetime.utcnow()

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to complete interview: {str(e)}")

    return {
        "success": True,
        "session_id": session_id,
        "status": "completed",
        "overall_confidence": interview.overall_confidence,
        "answers_submitted": len(interview.answers) if interview.answers else 0
    }


@router.get("/status/{session_id}")
async def get_interview_status(
    session_id: str, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get current interview status"""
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
        "session_id": session_id,
        "status": interview.status,
        "answers_submitted": len(interview.answers) if interview.answers else 0,
        "total_questions": len(interview.questions) if interview.questions else 0,
        "overall_confidence": interview.overall_confidence,
        "created_at": interview.created_at.isoformat() if interview.created_at else None,
        "completed_at": interview.completed_at.isoformat() if interview.completed_at else None
    }


@router.get("/history", response_model=List[SessionHistory])
async def get_interview_history(
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get list of all interview sessions for current user"""
    result = await db.execute(
        select(Interview)
        .where(Interview.user_id == current_user.id)
        .order_by(Interview.created_at.desc())
    )
    interviews = result.scalars().all()

    history = []
    for interview in interviews:
        history.append({
            "session_id": interview.session_id,
            "candidate_name": interview.candidate_name or "Candidate",
            "status": interview.status,
            "overall_confidence": interview.overall_confidence,
            "created_at": interview.created_at,
            "completed_at": interview.completed_at,
            "total_questions": len(interview.questions) if interview.questions else 0,
            "answers_count": len(interview.answers) if interview.answers else 0
        })

    return history


@router.get("/tts/{session_id}/{question_id}")
async def get_question_tts(
    session_id: str, 
    question_id: int, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get synthesized audio for a specific question using Sarvam API"""
    result = await db.execute(
        select(Interview).where(
            Interview.session_id == session_id,
            Interview.user_id == current_user.id
        )
    )
    interview = result.scalar_one_or_none()

    if not interview:
        raise HTTPException(status_code=404, detail="Session not found")

    question_text = next(
        (q["question"] for q in (interview.questions or []) if q.get("id") == question_id),
        None
    )

    if not question_text:
        raise HTTPException(status_code=404, detail="Question not found")

    try:
        audio_bytes = await TTSService.generate_speech(question_text)
        if not audio_bytes:
            raise HTTPException(status_code=500, detail="Failed to synthesize speech via Sarvam")
        return Response(content=audio_bytes, media_type="audio/wav")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
