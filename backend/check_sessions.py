import asyncio
import os
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from dotenv import load_dotenv

load_dotenv()

async def check_sessions():
    db_url = os.getenv("DATABASE_URL")
    print(f"DATABASE_URL: {db_url}")
    
    try:
        engine = create_async_engine(db_url)
        async with engine.connect() as conn:
            result = await conn.execute(text("SELECT session_id, candidate_name, status, created_at FROM interviews ORDER BY created_at DESC LIMIT 5"))
            sessions = result.fetchall()
            print(f"Found {len(sessions)} recent sessions:")
            for s in sessions:
                print(f"ID: {s[0]} | Name: {s[1]} | Status: {s[2]} | Created: {s[3]}")
    except Exception as e:
        print(f"Error checking sessions: {e}")

if __name__ == "__main__":
    asyncio.run(check_sessions())
