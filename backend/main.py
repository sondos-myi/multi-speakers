import json
import logging
import numpy as np
import webrtcvad
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import openai
import base64
import os
from datetime import datetime

# Setup
logging.basicConfig(level=logging.INFO)
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# Initialize VAD
vad = webrtcvad.Vad(2)

# Store active connections
connections = {}
speaker_data = {}

class AudioProcessor:
    def __init__(self):
        self.sample_rate = 16000
        self.frame_duration = 30
        self.frame_size = int(self.sample_rate * self.frame_duration / 1000)
    
    def detect_speech(self, audio_chunk):
        """Detect if audio contains speech"""
        try:
            if len(audio_chunk) == self.frame_size * 2:
                return vad.is_speech(audio_chunk, self.sample_rate)
            return False
        except:
            return False
    
    def calculate_db(self, audio_chunk):
        """Calculate RMS and convert to dB"""
        try:
            audio_array = np.frombuffer(audio_chunk, dtype=np.int16)
            rms = np.sqrt(np.mean(audio_array.astype(np.float64) ** 2))
            if rms > 0:
                return 20 * np.log10(rms / 32767.0)
            return -100.0
        except:
            return -100.0

processor = AudioProcessor()

@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    await websocket.accept()
    connections[client_id] = websocket
    speaker_data[client_id] = {"db": -100, "speaking": False}
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message["type"] == "audio":
                # Process audio chunk
                audio_data = base64.b64decode(message["audio"])
                
                # Detect speech and calculate dB
                is_speaking = processor.detect_speech(audio_data)
                db_level = processor.calculate_db(audio_data)
                
                # Update speaker data
                speaker_data[client_id] = {
                    "db": db_level,
                    "speaking": is_speaking,
                    "timestamp": datetime.now().isoformat()
                }
                
                # Rank speakers by dB level (loudest = closest)
                active_speakers = [
                    {"id": k, "db": v["db"], "speaking": v["speaking"]}
                    for k, v in speaker_data.items()
                    if v["db"] > -80
                ]
                active_speakers.sort(key=lambda x: x["db"], reverse=True)
                
                # Send rankings to all clients
                ranking_message = {
                    "type": "rankings",
                    "speakers": active_speakers
                }
                for conn in connections.values():
                    await conn.send_text(json.dumps(ranking_message))
                
                # Transcribe top speaker if they're speaking
                if active_speakers and active_speakers[0]["speaking"]:
                    top_speaker = active_speakers[0]
                    if top_speaker["id"] == client_id:
                        await transcribe_audio(audio_data, client_id, top_speaker)
                        
    except WebSocketDisconnect:
        del connections[client_id]
        del speaker_data[client_id]

async def transcribe_audio(audio_chunk, client_id, speaker_info):
    """Transcribe audio using OpenAI Whisper"""
    try:
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            return
        
        client = openai.OpenAI(api_key=api_key)
        
        # Convert audio to base64 for API
        audio_b64 = base64.b64encode(audio_chunk).decode('utf-8')
        
        # Call Whisper API
        response = client.audio.transcriptions.create(
            model="whisper-1",
            file=audio_b64,
            response_format="text"
        )
        
        transcription = response.strip()
        if transcription:
            # Send transcription to all clients
            message = {
                "type": "transcription",
                "client_id": client_id,
                "text": transcription,
                "rank": 1,
                "db": speaker_info["db"]
            }
            for conn in connections.values():
                await conn.send_text(json.dumps(message))
                
    except Exception as e:
        logging.error(f"Transcription error: {e}")

@app.get("/")
async def root():
    return {"status": "running", "connections": len(connections)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
