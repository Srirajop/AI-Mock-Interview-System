"""
Analysis Service - Analyzes interview responses and generates performance reports
"""

import os
from openai import AsyncOpenAI
from typing import List, Dict, Any, Optional
from datetime import datetime

# Initialize clients
_openai_key = os.getenv("OPENAI_API_KEY")
_groq_key = os.getenv("GROQ_API_KEY")
_provider = os.getenv("AI_PROVIDER", "openai").lower()

if _provider == "groq" and _groq_key:
    client = AsyncOpenAI(api_key=_groq_key, base_url="https://api.groq.com/openai/v1")
    MODEL_NAME = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
else:
    client = AsyncOpenAI(api_key=_openai_key) if _openai_key else None
    MODEL_NAME = os.getenv("MODEL_NAME", "gpt-4-turbo-preview")


class AnalysisService:
    """Analyze interview responses and generate comprehensive reports"""

    @staticmethod
    async def generate_follow_up_question(role: str, chat_history: List[Dict[str, str]], resume_data: Optional[Dict[str, Any]] = None) -> str:
        """Generate a dynamic follow-up question based on the conversation history and resume context"""
        if not client:
            return "Could you provide more details about your experience in this area?"
            
        # Format history for the LLM
        history_text = ""
        for msg in chat_history:
            history_text += f"{msg['role'].capitalize()}: {msg['content']}\n\n"
        # Format resume context if available
        resume_context = ""
        if resume_data:
            skills = ", ".join(resume_data.get("skills", []))
            experience = "\n".join(resume_data.get("experience", [])[:3])
            if skills or experience:
                resume_context = f"\nCandidate Background Context:\n- Skills: {skills}\n- Experience Highlights: {experience}\n"
                
        prompt = f"""You are an expert technical interviewer hiring for a {role} position.{resume_context}
Based on the following conversation history, generate ONE highly relevant, challenging follow-up question.
Do NOT repeat previous questions. Dig deeper into the candidate's last answer. If their answer was poor or lacked depth, press them on it. If they mentioned a specific technology or project from their background, ask them to elaborate on it.
Keep the question conversational but professional.

Conversation History:
{history_text}

Generate only the question text, no introductions or other formatting.
"""
        try:
            response = await client.chat.completions.create(
                model=MODEL_NAME,
                messages=[
                    {"role": "system", "content": "You are a dynamic, expert technical interviewer."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=150
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            import traceback
            traceback.print_exc()
            print(f"LLM Error in follow-up generation: {e}")
            return "Interesting. Can you elaborate further on your technical approach there?"

    @staticmethod
    async def analyze_response(question: str, answer: str, skill_area: str) -> Dict[str, Any]:
        """Analyze a single interview response"""
        
        # Return default analysis if no API key
        if not client:
            return {
                "relevance_score": 70,
                "clarity_score": 70,
                "depth_score": 70,
                "strengths": ["Provided a response"],
                "areas_for_improvement": ["Could provide more detail"],
                "feedback": "Thank you for your response."
            }
        
        prompt = f"""You are a brutally strict, enterprise-level technical and behavioral interview evaluator.
Your job is to analyze the following interview response and rip it apart if the candidate is faking it, dodging the question, providing irrelevant nonsense, or giving an excessively short answer.

Question: {question}
Skill Area: {skill_area}
Candidate's Answer: {answer}

**EVALUATION RULES:**
1. If the answer is clearly fake, gibberish, "I don't know", or completely unrelated to the question, you MUST give a relevance_score and depth_score between 0 and 20.
2. If the answer lacks technical depth and just provides buzzwords, give a depth_score below 40.
3. Be EXTREMELY harsh. Do not give polite sympathy points.

Provide analysis in the following JSON format ONLY:
{{
    "relevance_score": <0-100>,
    "clarity_score": <0-100>,
    "depth_score": <0-100>,
    "strengths": ["strength1", "strength2"],
    "areas_for_improvement": ["area1", "area2"],
    "feedback": "Strict, direct feedback without sugarcoating."
}}

Only return the JSON, no Markdown formatting or additional text."""

        try:
            response = await client.chat.completions.create(
                model=MODEL_NAME,
                messages=[
                    {"role": "system", "content": "You are an expert interview coach who provides constructive feedback on interview responses."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.5,
                max_tokens=500
            )
            
            import json
            analysis_text = response.choices[0].message.content.strip()
            
            # Clean up the response
            if analysis_text.startswith("```"):
                analysis_text = analysis_text.split("```")[1]
                if analysis_text.startswith("json"):
                    analysis_text = analysis_text[4:]
            
            return json.loads(analysis_text)
            
        except Exception as e:
            return {
                "relevance_score": 70,
                "clarity_score": 70,
                "depth_score": 70,
                "strengths": ["Provided a response"],
                "areas_for_improvement": ["Could provide more detail"],
                "feedback": "Thank you for your response."
            }

    @staticmethod
    async def generate_report(
        resume_data: Dict[str, Any],
        questions: List[Dict[str, str]],
        answers: List[Dict[str, str]],
        confidence_scores: List[float],
        overall_confidence: float
    ) -> Dict[str, Any]:
        """Generate comprehensive analysis report"""
        
        # Analyze each response
        response_analyses = []
        for i, (q, a) in enumerate(zip(questions, answers)):
            analysis = await AnalysisService.analyze_response(
                q.get("question", ""),
                a.get("answer", ""),
                q.get("skill_area", "general")
            )
            analysis["question_id"] = q.get("id", i + 1)
            analysis["confidence_score"] = confidence_scores[i] if i < len(confidence_scores) else 50
            response_analyses.append(analysis)
        
        # Calculate overall scores
        avg_relevance = sum(r["relevance_score"] for r in response_analyses) / len(response_analyses) if response_analyses else 0
        avg_clarity = sum(r["clarity_score"] for r in response_analyses) / len(response_analyses) if response_analyses else 0
        avg_depth = sum(r["depth_score"] for r in response_analyses) / len(response_analyses) if response_analyses else 0
        
        # Calculate answer quality score (how good the answers are)
        answer_quality = (avg_relevance + avg_clarity + avg_depth) / 3
        
        # Recalculate confidence: 50% speech confidence + 50% answer quality
        # This ensures bad answers result in lower confidence even if speech was clear
        speech_confidence = overall_confidence  # From frontend (volume, pace, pauses)
        combined_confidence = (speech_confidence * 0.5) + (answer_quality * 0.5)
        
        # Also recalculate per-question confidence with answer quality
        adjusted_confidence_scores = []
        for i, analysis in enumerate(response_analyses):
            speech_conf = confidence_scores[i] if i < len(confidence_scores) else 50
            answer_qual = (analysis["relevance_score"] + analysis["clarity_score"] + analysis["depth_score"]) / 3
            adjusted_conf = (speech_conf * 0.5) + (answer_qual * 0.5)
            adjusted_confidence_scores.append(round(adjusted_conf, 1))
            analysis["confidence_score"] = round(adjusted_conf, 1)
            analysis["speech_confidence"] = round(speech_conf, 1)
            analysis["answer_quality"] = round(answer_qual, 1)
        
        # Determine confidence level category using combined confidence
        confidence_category = AnalysisService._get_confidence_category(combined_confidence)
        
        # Calculate overall performance score
        overall_score = (avg_relevance + avg_clarity + avg_depth + combined_confidence) / 4
        
        # Generate overall recommendation
        recommendation = await AnalysisService._generate_recommendation(
            overall_score, combined_confidence, response_analyses
        )
        
        report = {
            "generated_at": datetime.utcnow().isoformat(),
            "candidate_info": {
                "name": resume_data.get("name", "Candidate"),
                "email": resume_data.get("email", ""),
                "skills": resume_data.get("skills", []),
                "role": resume_data.get("role", "Software Engineer")
            },
            "interview_summary": {
                "total_questions": len(questions),
                "questions_answered": len(answers),
                "duration": "N/A"
            },
            "scores": {
                "overall_score": round(overall_score, 1),
                "relevance_score": round(avg_relevance, 1),
                "clarity_score": round(avg_clarity, 1),
                "depth_score": round(avg_depth, 1),
                "confidence_score": round(combined_confidence, 1),
                "confidence_category": confidence_category
            },
            "detailed_analysis": response_analyses,
            "strengths": AnalysisService._aggregate_strengths(response_analyses),
            "areas_for_improvement": AnalysisService._aggregate_improvements(response_analyses),
            "recommendation": recommendation,
            "confidence_analysis": {
                "overall_confidence": round(combined_confidence, 1),
                "speech_confidence": round(speech_confidence, 1),
                "answer_quality": round(answer_quality, 1),
                "category": confidence_category,
                "interpretation": AnalysisService._get_confidence_interpretation(combined_confidence),
                "per_question_confidence": adjusted_confidence_scores
            }
        }
        
        return report

    @staticmethod
    def _get_confidence_category(score: float) -> str:
        """Categorize confidence score"""
        if score >= 80:
            return "Highly Confident"
        elif score >= 60:
            return "Confident"
        elif score >= 40:
            return "Moderately Confident"
        elif score >= 20:
            return "Somewhat Nervous"
        else:
            return "Needs Improvement"

    @staticmethod
    def _get_confidence_interpretation(score: float) -> str:
        """Provide interpretation of confidence score based on speech analysis"""
        if score >= 80:
            return "The candidate spoke with excellent clarity, steady pace, and strong volume throughout the interview. Speech patterns indicated comfort and confidence with the questions."
        elif score >= 60:
            return "The candidate showed good vocal confidence. Minor hesitations or variations in speech pace were present but did not significantly impact delivery."
        elif score >= 40:
            return "The candidate displayed moderate speech confidence. Some pauses or uneven pacing were apparent, which may have slightly affected response delivery."
        elif score >= 20:
            return "The candidate appeared nervous based on speech patterns - frequent pauses, low volume, or rushed speech. Consider practicing more mock interviews to build verbal confidence."
        else:
            return "The candidate showed significant signs of speech nervousness - very low volume, excessive pauses, or irregular pace. Interview preparation and vocal practice are recommended."

    @staticmethod
    def _aggregate_strengths(analyses: List[Dict[str, Any]]) -> List[str]:
        """Aggregate unique strengths from all responses"""
        all_strengths = []
        for analysis in analyses:
            all_strengths.extend(analysis.get("strengths", []))
        # Return unique strengths, max 5
        return list(set(all_strengths))[:5]

    @staticmethod
    def _aggregate_improvements(analyses: List[Dict[str, Any]]) -> List[str]:
        """Aggregate unique areas for improvement"""
        all_improvements = []
        for analysis in analyses:
            all_improvements.extend(analysis.get("areas_for_improvement", []))
        return list(set(all_improvements))[:5]

    @staticmethod
    async def _generate_recommendation(
        overall_score: float,
        confidence: float,
        analyses: List[Dict[str, Any]]
    ) -> Dict[str, str]:
        """Generate overall recommendation"""
        
        if overall_score >= 80:
            verdict = "Strong Candidate"
            summary = "Excellent interview performance with strong responses and high confidence."
        elif overall_score >= 60:
            verdict = "Good Candidate"
            summary = "Solid interview performance with room for minor improvements."
        elif overall_score >= 40:
            verdict = "Potential Candidate"
            summary = "Average performance. Additional assessment may be needed."
        else:
            verdict = "Needs Development"
            summary = "Performance indicates need for further skill development and interview practice."
        
        return {
            "verdict": verdict,
            "summary": summary,
            "score": round(overall_score, 1)
        }
