"""
Analysis Routes - Handle report generation and retrieval
"""

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db, Interview
from app.routes.auth import get_current_user
from app.services import AnalysisService

router = APIRouter()


@router.post("/generate/{session_id}")
async def generate_analysis(
    session_id: str, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Generate analysis report for completed interview"""
    result = await db.execute(
        select(Interview).where(
            Interview.session_id == session_id,
            Interview.user_id == current_user.id
        )
    )
    interview = result.scalar_one_or_none()
    
    if not interview:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if interview.status != "completed":
        raise HTTPException(
            status_code=400, 
            detail="Interview must be completed before generating analysis"
        )
    
    # Check if report already exists
    if interview.analysis_report:
        return {
            "success": True,
            "session_id": session_id,
            "report": interview.analysis_report,
            "cached": True
        }
    
    try:
        # Generate the analysis report
        report = await AnalysisService.generate_report(
            resume_data=interview.resume_data or {},
            questions=interview.questions or [],
            answers=interview.answers or [],
            confidence_scores=interview.confidence_scores or [],
            overall_confidence=interview.overall_confidence or 50.0
        )
        
        # Save the report
        interview.analysis_report = report
        await db.commit()
        
        return {
            "success": True,
            "session_id": session_id,
            "report": report,
            "cached": False
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500, 
            detail=f"Error generating analysis: {str(e)}"
        )


@router.get("/report/{session_id}")
async def get_report(
    session_id: str, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get existing analysis report"""
    result = await db.execute(
        select(Interview).where(
            Interview.session_id == session_id,
            Interview.user_id == current_user.id
        )
    )
    interview = result.scalar_one_or_none()
    
    if not interview:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if not interview.analysis_report:
        raise HTTPException(
            status_code=404, 
            detail="Analysis report not found. Please generate it first."
        )
    
    return {
        "success": True,
        "session_id": session_id,
        "report": interview.analysis_report
    }


@router.get("/summary/{session_id}")
async def get_summary(
    session_id: str, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get a quick summary of interview performance"""
    result = await db.execute(
        select(Interview).where(
            Interview.session_id == session_id,
            Interview.user_id == current_user.id
        )
    )
    interview = result.scalar_one_or_none()
    
    if not interview:
        raise HTTPException(status_code=404, detail="Session not found")
    
    report = interview.analysis_report
    
    if not report:
        # Return basic summary without full analysis
        return {
            "session_id": session_id,
            "candidate_name": interview.candidate_name,
            "status": interview.status,
            "questions_answered": len(interview.answers) if interview.answers else 0,
            "total_questions": len(interview.questions) if interview.questions else 0,
            "overall_confidence": interview.overall_confidence,
            "analysis_available": False
        }
    
    return {
        "session_id": session_id,
        "candidate_name": interview.candidate_name,
        "status": interview.status,
        "scores": report.get("scores", {}),
        "recommendation": report.get("recommendation", {}),
        "strengths": report.get("strengths", [])[:3],
        "areas_for_improvement": report.get("areas_for_improvement", [])[:3],
        "analysis_available": True
    }
