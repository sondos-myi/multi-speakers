# 🎤 Audio Stream Dashboard

Simple real-time audio streaming system that ranks speakers by intensity and transcribes the closest speaker.

## How It Works

1. **Audio Capture**: Multiple clients record audio via microphone
2. **VAD Detection**: Backend detects speech activity using WebRTC VAD
3. **Speaker Ranking**: Ranks speakers by audio intensity (loudest = closest)
4. **Transcription**: Only top-ranked speaker gets transcribed via OpenAI Whisper
5. **Real-time Updates**: Frontend shows live rankings and transcriptions

## Quick Start

### Backend
```bash
cd backend
pip install -r ../requirements.txt
export OPENAI_API_KEY="your-key-here"  # Optional
python main.py
```

### Frontend
```bash
cd frontend
npm install
npm start
```

### Usage
1. Open multiple browser tabs to `http://localhost:3000`
2. Grant microphone permissions
3. Click "Start Recording" on each client
4. Speak - system will rank and transcribe automatically

## Files

- `backend/main.py` - FastAPI server with VAD, ranking, transcription
- `frontend/src/App.js` - React app with audio streaming and dashboard
- `frontend/src/App.css` - Simple styling
- `requirements.txt` - Python dependencies
- `frontend/package.json` - Node.js dependencies

## Requirements

- Python 3.8+
- Node.js 16+
- OpenAI API key (optional, for transcription)

