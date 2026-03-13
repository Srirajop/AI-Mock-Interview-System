"""
TTS Service - Generates Voice audio from text using Sarvam API (Shubh M Voice)
"""

import os
import aiohttp
import hashlib
from typing import Optional, Dict, Any
from pathlib import Path

class TTSService:
    @staticmethod
    async def generate_speech(text: str) -> Optional[bytes]:
        """Generate speech from text using Sarvam API (Shubh voice)"""
        api_key = os.getenv("SARVAM_API_KEY")
        if not api_key:
            return None

        # Check cache
        cache_dir = Path("app/cache/tts")
        cache_dir.mkdir(parents=True, exist_ok=True)
        
        text_hash = hashlib.md5(text.encode()).hexdigest()
        cache_path = cache_dir / f"{text_hash}.wav"
        
        if cache_path.exists():
            print(f"TTS Cache Hit: {text_hash}")
            return cache_path.read_bytes()

        url = "https://api.sarvam.ai/text-to-speech"
        
        headers = {
            "api-subscription-key": api_key,
            "Content-Type": "application/json"
        }
        
        payload = {
            "inputs": [text],
            "target_language_code": "en-IN",
            "speaker": "shubh",
            "pace": 1.15,
            "speech_sample_rate": 16000,
            "enable_preprocessing": True,
            "model": "bulbul:v3"
        }

        # Override speaker based on requirements
        payload["speaker"] = "shubh" 
        
        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(url, json=payload, headers=headers) as response:
                    if response.status == 200:
                        data = await response.json()
                        # Sarvam returns base64 audio in the audios array
                        if data and "audios" in data and len(data["audios"]) > 0:
                            import base64
                            audio_b64 = data["audios"][0]
                            audio_bytes = base64.b64decode(audio_b64)
                            
                            # Save to cache
                            try:
                                cache_path.write_bytes(audio_bytes)
                                print(f"TTS Cached: {text_hash}")
                            except Exception as e:
                                print(f"Error saving TTS to cache: {e}")
                                
                            return audio_bytes
                    else:
                        print(f"Sarvam TTS Error: {response.status}")
                        print(await response.text())
        except Exception as e:
            print(f"Error calling Sarvam TTS API: {e}")
            
        return None
