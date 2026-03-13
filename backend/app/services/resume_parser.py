"""
Resume parsing service - Extracts text and information from PDF and DOCX files
"""

import io
from PyPDF2 import PdfReader
from docx import Document
import re
from typing import Dict, Any


class ResumeParser:
    """Parse resume files and extract relevant information"""

    @staticmethod
    async def parse_file(file_content: bytes, filename: str) -> Dict[str, Any]:
        """Parse resume file based on file extension"""
        if filename.lower().endswith('.pdf'):
            text = ResumeParser._parse_pdf(file_content)
        elif filename.lower().endswith('.docx'):
            text = ResumeParser._parse_docx(file_content)
        else:
            raise ValueError("Unsupported file format. Please upload PDF or DOCX.")
        
        # Extract structured data from text
        parsed_data = ResumeParser._extract_information(text)
        parsed_data['raw_text'] = text
        
        return parsed_data

    @staticmethod
    def _parse_pdf(content: bytes) -> str:
        """Extract text from PDF file"""
        try:
            reader = PdfReader(io.BytesIO(content))
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            return text.strip()
        except Exception as e:
            raise ValueError(f"Error parsing PDF: {str(e)}")

    @staticmethod
    def _parse_docx(content: bytes) -> str:
        """Extract text from DOCX file"""
        try:
            doc = Document(io.BytesIO(content))
            text = ""
            for paragraph in doc.paragraphs:
                text += paragraph.text + "\n"
            return text.strip()
        except Exception as e:
            raise ValueError(f"Error parsing DOCX: {str(e)}")

    @staticmethod
    def _extract_information(text: str) -> Dict[str, Any]:
        """Extract structured information from resume text"""
        data = {
            "name": "",
            "email": "",
            "phone": "",
            "skills": [],
            "experience": [],
            "education": [],
            "summary": ""
        }
        
        # Extract email
        email_pattern = r'[\w\.-]+@[\w\.-]+\.\w+'
        emails = re.findall(email_pattern, text)
        if emails:
            data["email"] = emails[0]
        
        # Extract phone
        phone_pattern = r'[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}'
        phones = re.findall(phone_pattern, text)
        if phones:
            data["phone"] = phones[0]
        
        # Extract skills (common skill keywords)
        skill_keywords = [
            'python', 'javascript', 'java', 'c++', 'c#', 'react', 'angular', 'vue',
            'node.js', 'express', 'django', 'flask', 'fastapi', 'sql', 'mongodb',
            'postgresql', 'mysql', 'aws', 'azure', 'gcp', 'docker', 'kubernetes',
            'git', 'agile', 'scrum', 'machine learning', 'deep learning', 'ai',
            'data science', 'analytics', 'excel', 'power bi', 'tableau',
            'html', 'css', 'typescript', 'rest api', 'graphql', 'microservices',
            'linux', 'windows', 'communication', 'leadership', 'teamwork',
            'problem solving', 'project management', 'time management'
        ]
        
        text_lower = text.lower()
        found_skills = []
        for skill in skill_keywords:
            if skill in text_lower:
                found_skills.append(skill.title())
        data["skills"] = list(set(found_skills))
        
        # Extract sections using common headers
        sections = {
            "experience": ["experience", "work experience", "employment", "work history"],
            "education": ["education", "academic", "qualification", "degree"],
            "summary": ["summary", "objective", "profile", "about"]
        }
        
        lines = text.split('\n')
        current_section = None
        section_content = {"experience": [], "education": [], "summary": []}
        
        for line in lines:
            line_lower = line.lower().strip()
            
            # Check if line is a section header
            for section, keywords in sections.items():
                if any(kw in line_lower for kw in keywords) and len(line_lower) < 50:
                    current_section = section
                    break
            else:
                if current_section and line.strip():
                    section_content[current_section].append(line.strip())
        
        data["experience"] = section_content["experience"][:10]  # Limit to first 10 lines
        data["education"] = section_content["education"][:5]
        data["summary"] = " ".join(section_content["summary"][:3])
        
        # Try to extract name (usually first non-empty line)
        for line in lines:
            clean_line = line.strip()
            if clean_line and not any(char.isdigit() for char in clean_line) and '@' not in clean_line:
                if len(clean_line) < 50:  # Reasonable name length
                    data["name"] = clean_line
                    break
        
        return data
