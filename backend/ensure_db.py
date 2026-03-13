import asyncio
import os
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from dotenv import load_dotenv

load_dotenv()

async def ensure_db_exists():
    # Use a connection string without the database name to create the database if it doesn't exist
    base_url = "mysql+aiomysql://root:@localhost/"
    db_name = "interview_bot"
    
    print(f"Connecting to {base_url} to ensure '{db_name}' exists...")
    
    try:
        engine = create_async_engine(base_url)
        async with engine.connect() as conn:
            await conn.execute(text(f"CREATE DATABASE IF NOT EXISTS {db_name}"))
            await conn.commit()
            print(f"Database '{db_name}' is ready.")
        await engine.dispose()
    except Exception as e:
        print(f"Error ensuring database exists: {e}")

if __name__ == "__main__":
    asyncio.run(ensure_db_exists())
