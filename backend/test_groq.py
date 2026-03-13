import asyncio
import os
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

async def test_groq():
    api_key = os.getenv("GROQ_API_KEY")
    model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
    print(f"API Key: {api_key[:10]}...")
    print(f"Model: {model}")
    
    client = AsyncOpenAI(api_key=api_key, base_url="https://api.groq.com/openai/v1")
    
    try:
        response = await client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": "You are a test."},
                {"role": "user", "content": "Hello!"}
            ],
            max_tokens=10
        )
        print("Success!")
        print(f"Response: {response.choices[0].message.content}")
    except Exception as e:
        print(f"Error Type: {type(e)}")
        print(f"Error Message: {e}")

if __name__ == "__main__":
    asyncio.run(test_groq())
