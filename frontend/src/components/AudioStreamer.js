import React, { useState, useEffect, useRef, useCallback } from 'react';
import styled from 'styled-components';

const Container = styled.div`
  margin-bottom: 20px;
`;

const Controls = styled.div`
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  flex-wrap: wrap;
`;

const Button = styled.button`
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const StartButton = styled(Button)`
  background: #4CAF50;
  color: white;
  
  &:hover:not(:disabled) {
    background: #45a049;
    transform: translateY(-2px);
  }
`;

const StopButton = styled(Button)`
  background: #f44336;
  color: white;
  
  &:hover:not(:disabled) {
    background: #da190b;
    transform: translateY(-2px);
  }
`;

const Status = styled.div`
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 15px;
  font-weight: 500;
  
  ${props => props.isRecording ? `
    background: #e8f5e8;
    color: #2e7d32;
    border: 1px solid #4caf50;
  ` : `
    background: #f5f5f5;
    color: #666;
    border: 1px solid #ddd;
  `}
`;

const AudioLevel = styled.div`
  margin-top: 15px;
`;

const LevelBar = styled.div`
  width: 100%;
  height: 20px;
  background: #e0e0e0;
  border-radius: 10px;
  overflow: hidden;
  margin-top: 8px;
`;

const LevelFill = styled.div`
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #8BC34A, #FFC107, #FF5722);
  width: ${props => props.level}%;
  transition: width 0.3s ease;
`;

const LevelText = styled.div`
  font-size: 14px;
  color: #666;
  margin-top: 5px;
`;

const ErrorMessage = styled.div`
  background: #ffebee;
  color: #c62828;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid #ffcdd2;
  margin-top: 15px;
`;

const AudioStreamer = ({ 
  clientId, 
  onConnectionChange, 
  onSpeakerRankings, 
  onTranscription, 
  onConnectionStats 
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  
  const mediaRecorderRef = useRef(null);
  const websocketRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);
  const pingIntervalRef = useRef(null);

  // Initialize WebSocket connection
  const connectWebSocket = useCallback(() => {
    try {
      const wsUrl = `ws://localhost:8000/ws/${clientId}`;
      websocketRef.current = new WebSocket(wsUrl);
      
      websocketRef.current.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        onConnectionChange(true);
        
        // Start ping interval to keep connection alive
        pingIntervalRef.current = setInterval(() => {
          if (websocketRef.current?.readyState === WebSocket.OPEN) {
            websocketRef.current.send(JSON.stringify({ type: 'ping' }));
          }
        }, 30000); // Ping every 30 seconds
      };
      
      websocketRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          switch (data.type) {
            case 'speaker_ranking':
              onSpeakerRankings(data.rankings);
              onConnectionStats({
                activeConnections: data.rankings.length,
                timestamp: data.timestamp
              });
              break;
              
            case 'transcription':
              onTranscription(data);
              break;
              
            case 'pong':
              // Connection is alive
              break;
              
            default:
              console.log('Unknown message type:', data.type);
          }
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };
      
      websocketRef.current.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        onConnectionChange(false);
        clearInterval(pingIntervalRef.current);
      };
      
      websocketRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setError('WebSocket connection failed');
        setIsConnected(false);
        onConnectionChange(false);
      };
      
    } catch (err) {
      console.error('Error creating WebSocket:', err);
      setError('Failed to create WebSocket connection');
    }
  }, [clientId, onConnectionChange, onSpeakerRankings, onTranscription, onConnectionStats]);

  // Start audio recording
  const startRecording = async () => {
    try {
      setError('');
      
      // Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true
        } 
      });
      
      // Set up audio context for level monitoring
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      
      source.connect(analyserRef.current);
      
      // Start level monitoring
      const updateAudioLevel = () => {
        if (analyserRef.current && isRecording) {
          const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
          analyserRef.current.getByteFrequencyData(dataArray);
          
          const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
          const level = Math.min(100, (average / 255) * 100);
          setAudioLevel(level);
          
          animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
        }
      };
      
      // Create MediaRecorder for audio capture
      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorderRef.current.ondataavailable = async (event) => {
        if (event.data.size > 0 && websocketRef.current?.readyState === WebSocket.OPEN) {
          try {
            // Convert audio blob to base64
            const arrayBuffer = await event.data.arrayBuffer();
            const base64Audio = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
            
            // Send audio chunk to backend
            websocketRef.current.send(JSON.stringify({
              type: 'audio_chunk',
              audio: base64Audio,
              timestamp: Date.now()
            }));
          } catch (err) {
            console.error('Error processing audio chunk:', err);
          }
        }
      };
      
      // Start recording with 30ms intervals (matching backend VAD frame size)
      mediaRecorderRef.current.start(30);
      setIsRecording(true);
      
      // Start audio level monitoring
      updateAudioLevel();
      
      // Connect WebSocket if not already connected
      if (!isConnected) {
        connectWebSocket();
      }
      
    } catch (err) {
      console.error('Error starting recording:', err);
      setError(`Failed to start recording: ${err.message}`);
    }
  };

  // Stop audio recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    
    if (analyserRef.current) {
      analyserRef.current = null;
    }
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    
    setAudioLevel(0);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRecording();
      if (websocketRef.current) {
        websocketRef.current.close();
      }
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
      }
    };
  }, []);

  // Auto-connect WebSocket when component mounts
  useEffect(() => {
    connectWebSocket();
  }, [connectWebSocket]);

  return (
    <Container>
      <h2>🎤 Audio Stream Control</h2>
      
      <Controls>
        <StartButton
          onClick={startRecording}
          disabled={isRecording}
        >
          {isRecording ? 'Recording...' : 'Start Recording'}
        </StartButton>
        
        <StopButton
          onClick={stopRecording}
          disabled={!isRecording}
        >
          Stop Recording
        </StopButton>
      </Controls>
      
      <Status isRecording={isRecording}>
        {isRecording 
          ? '🎙️ Recording audio and streaming to backend...' 
          : '⏸️ Not recording'
        }
      </Status>
      
      {isRecording && (
        <AudioLevel>
          <div>Audio Level:</div>
          <LevelBar>
            <LevelFill level={audioLevel} />
          </LevelBar>
          <LevelText>{Math.round(audioLevel)}%</LevelText>
        </AudioLevel>
      )}
      
      {error && (
        <ErrorMessage>
          ❌ {error}
        </ErrorMessage>
      )}
      
      <div style={{ marginTop: '15px', fontSize: '14px', color: '#666' }}>
        <strong>Status:</strong> {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
        <br />
        <strong>Client ID:</strong> {clientId}
      </div>
    </Container>
  );
};

export default AudioStreamer;
