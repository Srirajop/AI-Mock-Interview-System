import asyncio
import os
import aiohttp
from dotenv import load_dotenv

load_dotenv()

async def test_sarvam():
    api_key = os.getenv("SARVAM_API_KEY")
    print(f"API Key present: {bool(api_key)}")
    
    url = "https://api.sarvam.ai/text-to-speech"
    headers = {
        "api-subscription-key": api_key,
        "Content-Type": "application/json"
    }
    
    payload = {
        "inputs": ["Hello, how are you doing today?"],
        "target_language_code": "hi-IN",
        "speaker": "meera",
        "pace": 1.15,
        "speech_sample_rate": 8000,
        "enable_preprocessing": True,
        "model": "bulbul:v3"
    }

    # Test with shubh
    payload["speaker"] = "shubh" 
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.post(url, json=payload, headers=headers) as response:
                print(f"Status: {response.status}")
                data = await response.json()
                import json
                with open("error.json", "w") as f:
                    json.dump(data, f)
                print(f"Response written to error.json")
    except Exception as e:
        print(f"Error: {e}")

asyncio.run(test_sarvam())
