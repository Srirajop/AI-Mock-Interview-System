import os
import asyncio
from dotenv import load_dotenv
from sqlalchemy.ext.asyncio import create_async_engine

load_dotenv()
db_url = os.getenv("DATABASE_URL", "sqlite:///../interview_bot.db")
print(f"DATABASE_URL: {db_url}")

async def test_conn():
    if db_url.startswith("mysql"):
        try:
            engine = create_async_engine(db_url)
            async with engine.connect() as conn:
                print("Connection Successful!")
                result = await conn.execute("SELECT 1")
                print(f"Query Result: {result.scalar()}")
        except Exception as e:
            print(f"Connection Failed: {e}")
    else:
        print("Using SQLite")

if __name__ == "__main__":
    try:
        asyncio.run(test_conn())
    except Exception as e:
        print(f"Execution failed: {e}")
