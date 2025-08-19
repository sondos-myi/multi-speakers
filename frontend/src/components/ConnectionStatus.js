import React from 'react';
import styled from 'styled-components';

const Container = styled.div`
  margin-top: 20px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
`;

const StatusRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  
  &:last-child {
    margin-bottom: 0;
  }
`;

const StatusLabel = styled.span`
  font-weight: 500;
  color: #333;
`;

const StatusValue = styled.span`
  color: #666;
  font-family: 'Courier New', monospace;
`;

const ConnectionIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
`;

const StatusDot = styled.div`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: ${props => props.connected ? '#4CAF50' : '#f44336'};
  animation: ${props => props.connected ? 'pulse 2s infinite' : 'none'};
  
  @keyframes pulse {
    0% { opacity: 1; }
    50% { opacity: 0.7; }
    100% { opacity: 1; }
  }
`;

const ConnectionStatus = ({ isConnected, stats }) => {
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      return new Date(timestamp).toLocaleTimeString();
    } catch {
      return 'Invalid';
    }
  };

  return (
    <Container>
      <h3 style={{ margin: '0 0 15px 0', fontSize: '16px', color: '#333' }}>
        🔌 Connection Status
      </h3>
      
      <StatusRow>
        <StatusLabel>WebSocket Status:</StatusLabel>
        <ConnectionIndicator>
          <StatusDot connected={isConnected} />
          {isConnected ? 'Connected' : 'Disconnected'}
        </ConnectionIndicator>
      </StatusRow>
      
      <StatusRow>
        <StatusLabel>Active Connections:</StatusLabel>
        <StatusValue>{stats.activeConnections || 0}</StatusValue>
      </StatusRow>
      
      <StatusRow>
        <StatusLabel>Last Update:</StatusLabel>
        <StatusValue>{formatTimestamp(stats.timestamp)}</StatusValue>
      </StatusRow>
      
      <StatusRow>
        <StatusLabel>Backend URL:</StatusLabel>
        <StatusValue>ws://localhost:8000</StatusValue>
      </StatusRow>
      
      {!isConnected && (
        <div style={{ 
          marginTop: '10px', 
          padding: '8px 12px', 
          background: '#fff3cd', 
          color: '#856404',
          borderRadius: '6px',
          fontSize: '14px',
          border: '1px solid #ffeaa7'
        }}>
          ⚠️ Not connected to backend. Please check if the server is running.
        </div>
      )}
    </Container>
  );
};

export default ConnectionStatus;
