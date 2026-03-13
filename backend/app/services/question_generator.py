"""
AI Question Generator - Generates interview questions based on resume content
"""

import os
from openai import AsyncOpenAI
from typing import List, Dict, Any, Optional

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


class QuestionGenerator:
    """Generate interview questions based on resume content using AI"""

    @staticmethod
    async def generate_questions(resume_data: Dict[str, Any], num_questions: int = 5) -> List[Dict[str, str]]:
        """Generate interview questions based on resume content or target role"""
        
        # Build context from resume
        skills_list = resume_data.get("skills", [])
        exp_list = resume_data.get("experience", [])
        summary = resume_data.get("summary", "")
        raw_text = resume_data.get("raw_text", "")[:3000]
        name = resume_data.get("name", "the candidate")
        role = resume_data.get("role", "a relevant position")
        
        # Determine if we have real resume content
        has_resume = any([skills_list, exp_list, summary, raw_text])

        if has_resume:
            skills = ", ".join(skills_list)
            experience = "\n".join(exp_list[:5])
            education = "\n".join(resume_data.get("education", [])[:3])
            
            prompt = f"""Based on the following resume, generate {num_questions} personalized interview questions for the role of {role}.
    
            IMPORTANT: Each question MUST directly reference specific details from the resume such as:
            - Specific skills mentioned (e.g., "I see you have experience with Python and Django...")
            - Specific companies or projects they worked on
            - Specific achievements or responsibilities
            
            Resume Information:
            - Candidate Name: {name}
            - Target Role: {role}
            - Skills: {skills}
            - Summary: {summary}
            - Experience: {experience}
            - Education: {education}
            
            Full Resume Text:
            {raw_text}
            
            Generate {num_questions} PERSONALIZED interview questions. Return in JSON format:
            [
                {{"id": 1, "question": "...", "type": "technical/behavioral/situational", "skill_area": "..."}},
                ...
            ]"""
        else:
            # Role-only prompt
            prompt = f"""You are an expert technical interviewer. Generate {num_questions} high-quality, professional interview questions for a {role} position.
            
            Since we don't have the candidate's specific resume yet, focus on:
            1. Core technical skills required for a {role}
            2. Behavioral attributes of successful people in this role
            3. Problem-solving scenarios common in this domain
            
            The first question should be a warm but professional icebreaker asking about their background in relation to {role}.
            The subsequent questions should be rigorous and technically relevant to {role}.
            
            Generate {num_questions} questions. Return in JSON format:
            [
                {{"id": 1, "question": "...", "type": "technical/behavioral/situational", "skill_area": "..."}},
                ...
            ]"""

        # If no API key, return fallback questions
        if not client:
            return QuestionGenerator._get_fallback_questions(resume_data, num_questions)
        
        try:
            response = await client.chat.completions.create(
                model=MODEL_NAME,
                messages=[
                    {"role": "system", "content": "You are an expert interviewer who creates highly personalized interview questions based on candidate resumes. You always reference specific details from the resume in your questions to show you've thoroughly reviewed the candidate's background."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=2000
            )
            
            import json
            questions_text = response.choices[0].message.content.strip()
            
            # Clean up the response in case it has markdown code blocks
            if questions_text.startswith("```"):
                questions_text = questions_text.split("```")[1]
                if questions_text.startswith("json"):
                    questions_text = questions_text[4:]
            
            questions = json.loads(questions_text)
            return questions
            
        except Exception as e:
            # Fallback questions if AI fails
            return QuestionGenerator._get_fallback_questions(resume_data, num_questions)

    @staticmethod
    def _get_fallback_questions(resume_data: Dict[str, Any], num_questions: int) -> List[Dict[str, str]]:
        """Generate fallback questions if AI is unavailable - still personalized based on resume"""
        skills = resume_data.get("skills", [])
        experience = resume_data.get("experience", [])
        name = resume_data.get("name", "")
        
        questions = []
        question_id = 1
        
        # Personalized intro question
        if name:
            questions.append({
                "id": question_id, 
                "question": f"Hi {name}, thank you for joining us today. Can you start by telling me about yourself and what drew you to your current career path?", 
                "type": "behavioral", 
                "skill_area": "introduction"
            })
        else:
            questions.append({
                "id": question_id, 
                "question": "Tell me about yourself and your professional journey so far.", 
                "type": "behavioral", 
                "skill_area": "introduction"
            })
        question_id += 1
        
        # Skill-specific questions
        for i, skill in enumerate(skills[:3]):  # Top 3 skills
            if question_id > num_questions:
                break
            questions.append({
                "id": question_id, 
                "question": f"I noticed you have experience with {skill}. Can you describe a specific project where you applied this skill and what the outcome was?", 
                "type": "technical", 
                "skill_area": skill
            })
            question_id += 1
        
        # Experience-based question
        if experience and question_id <= num_questions:
            exp_text = experience[0][:100] if experience else "your previous role"
            questions.append({
                "id": question_id, 
                "question": f"Looking at your experience, can you walk me through your responsibilities and key achievements in your most recent position?", 
                "type": "behavioral", 
                "skill_area": "experience"
            })
            question_id += 1
        
        # Problem-solving question with skill context
        if skills and question_id <= num_questions:
            primary_skill = skills[0] if skills else "your technical skills"
            questions.append({
                "id": question_id, 
                "question": f"Describe a challenging problem you encountered while working with {primary_skill}. How did you approach solving it?", 
                "type": "situational", 
                "skill_area": "problem-solving"
            })
            question_id += 1
        
        # Fill remaining with general but relevant questions
        additional_questions = [
            {"question": "What project from your resume are you most proud of and why?", "type": "behavioral", "skill_area": "achievement"},
            {"question": "How do you stay updated with the latest developments in your field?", "type": "behavioral", "skill_area": "learning"},
            {"question": "Where do you see yourself professionally in the next 3-5 years?", "type": "behavioral", "skill_area": "career goals"},
            {"question": "Describe a time when you had to learn a new technology or skill quickly. How did you approach it?", "type": "situational", "skill_area": "adaptability"},
        ]
        
        for q in additional_questions:
            if question_id > num_questions:
                break
            questions.append({
                "id": question_id,
                "question": q["question"],
                "type": q["type"],
                "skill_area": q["skill_area"]
            })
            question_id += 1
        
        return questions[:num_questions]
