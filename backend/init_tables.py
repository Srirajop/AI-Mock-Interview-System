import asyncio
import os
from dotenv import load_dotenv

# Set CWD to backend to ensure relative imports work or use absolute path style
import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import init_db

async def run_init():
    print("Initializing database tables...")
    try:
        await init_db()
        print("Tables initialized successfully.")
    except Exception as e:
        print(f"Error initializing tables: {e}")

if __name__ == "__main__":
    load_dotenv()
    asyncio.run(run_init())
