import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [rankings, setRankings] = useState([]);
  const [transcriptions, setTranscriptions] = useState([]);
  
  const mediaRecorderRef = useRef(null);
  const websocketRef = useRef(null);
  const clientId = useRef(`client_${Date.now()}`);

  // Connect to WebSocket
  useEffect(() => {
    const ws = new WebSocket(`ws://localhost:8000/ws/${clientId.current}`);
    
    ws.onopen = () => {
      setIsConnected(true);
    };
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'rankings') {
        setRankings(data.speakers);
      } else if (data.type === 'transcription') {
        setTranscriptions(prev => [...prev, data]);
      }
    };
    
    ws.onclose = () => {
      setIsConnected(false);
    };
    
    websocketRef.current = ws;
    
    return () => ws.close();
  }, []);

  // Start recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { sampleRate: 16000, channelCount: 1 } 
      });
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorder.ondataavailable = async (event) => {
        if (event.data.size > 0 && websocketRef.current?.readyState === WebSocket.OPEN) {
          const arrayBuffer = await event.data.arrayBuffer();
          const base64Audio = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
          
          websocketRef.current.send(JSON.stringify({
            type: 'audio',
            audio: base64Audio
          }));
        }
      };
      
      mediaRecorder.start(30); // 30ms chunks
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      
    } catch (error) {
      console.error('Error starting recording:', error);
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  return (
    <div className="App">
      <h1>🎤 Audio Dashboard</h1>
      
      {/* Connection Status */}
      <div className="status">
        Status: {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
      </div>
      
      {/* Recording Controls */}
      <div className="controls">
        <button 
          onClick={startRecording} 
          disabled={isRecording || !isConnected}
          className="btn start"
        >
          Start Recording
        </button>
        <button 
          onClick={stopRecording} 
          disabled={!isRecording}
          className="btn stop"
        >
          Stop Recording
        </button>
      </div>
      
      {/* Speaker Rankings */}
      <div className="rankings">
        <h2>🏆 Speaker Rankings (Closest → Farthest)</h2>
        {rankings.length > 0 ? (
          <div className="speakers">
            {rankings.map((speaker, index) => (
              <div key={speaker.id} className={`speaker ${index === 0 ? 'top' : ''}`}>
                <span className="rank">#{index + 1}</span>
                <span className="id">{speaker.id === clientId.current ? 'You' : speaker.id}</span>
                <span className="db">{speaker.db.toFixed(1)} dB</span>
                <span className="status">{speaker.speaking ? '🗣️ Speaking' : '🤐 Silent'}</span>
              </div>
            ))}
          </div>
        ) : (
          <p>No active speakers</p>
        )}
      </div>
      
      {/* Transcriptions */}
      <div className="transcriptions">
        <h2>📝 Transcriptions</h2>
        {transcriptions.length > 0 ? (
          <div className="transcript-list">
            {transcriptions.map((transcript, index) => (
              <div key={index} className={`transcript ${transcript.rank === 1 ? 'top' : ''}`}>
                <div className="transcript-header">
                  <span className="speaker">{transcript.client_id === clientId.current ? 'You' : transcript.client_id}</span>
                  <span className="rank">Rank #{transcript.rank}</span>
                  <span className="db">{transcript.db.toFixed(1)} dB</span>
                </div>
                <div className="text">{transcript.text}</div>
              </div>
            ))}
          </div>
        ) : (
          <p>No transcriptions yet</p>
        )}
      </div>
    </div>
  );
}

export default App;
