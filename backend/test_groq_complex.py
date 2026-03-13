import asyncio
import os
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

async def test_groq_complex():
    api_key = os.getenv("GROQ_API_KEY")
    model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
    
    client = AsyncOpenAI(api_key=api_key, base_url="https://api.groq.com/openai/v1")
    
    role = "FullStack Development MERN with MongoDB from SmartBridge"
    history_text = "System: Welcome to your AI Mock Interview! I see you are applying for the FullStack Development MERN with MongoDB from SmartBridge position. To start off, could you tell me a little bit about your background and why you're interested in this role?\n\nCandidate: I have worked on a food ordering web app using MERN stack and MongoDB.\n\nInterviewer: You successfully completed the FullStack Development MERN with MongoDB from SmartBridge. Can you walk me through how you implemented the backend RESTful APIs for your Food Ordering Web App, and how you ensured efficient data persistence using MongoDB?\n\nCandidate: I used Express.js for the backend and Mongoose for MongoDB connection. I implemented routes for products and orders."
    
    prompt = f"""You are an expert technical interviewer hiring for a {role} position.
Based on the following conversation history, generate ONE highly relevant, challenging follow-up question.
Do NOT repeat previous questions. Dig deeper into the candidate's last answer. If their answer was poor or lacked depth, press them on it. If they mentioned a specific technology or project from their background, ask them to elaborate on it.
Keep the question conversational but professional.

Conversation History:
{history_text}

Generate only the question text, no introductions or other formatting.
"""

    try:
        response = await client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": "You are a dynamic, expert technical interviewer."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=150
        )
        print("Success!")
        print(f"Response: {response.choices[0].message.content}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(test_groq_complex())
