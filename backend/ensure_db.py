import asyncio
import os
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from dotenv import load_dotenv

load_dotenv()

async def ensure_db_exists():
    # Get DATABASE_URL from .env
    db_url = os.getenv("DATABASE_URL", "")
    
    if not db_url or "mysql" not in db_url:
        print("Skipping database creation check (not using MySQL or URL not set).")
        return

    # Parse components from URL: mysql+aiomysql://user:pass@host:port/dbname
    try:
        # Remove protocol and split by / to get db name
        parts = db_url.split("/")
        db_name = parts[-1]
        # Base URL is everything before the last /
        base_url = "/".join(parts[:-1]) + "/"
        
        # Ensure we use aiomysql for this script as well
        if "aiomysql" not in base_url:
            if "mysql+pymysql://" in base_url:
                base_url = base_url.replace("mysql+pymysql://", "mysql+aiomysql://")
            elif "mysql://" in base_url:
                base_url = base_url.replace("mysql://", "mysql+aiomysql://")

        print(f"Connecting to MySQL server to ensure '{db_name}' exists...")
        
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
