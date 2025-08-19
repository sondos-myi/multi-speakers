import React, { useState, useEffect } from 'react';
import styled from 'styled-components';

const Container = styled.div`
  height: 100%;
`;

const Tabs = styled.div`
  display: flex;
  border-bottom: 2px solid #e0e0e0;
  margin-bottom: 20px;
`;

const Tab = styled.button`
  padding: 12px 24px;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 16px;
  font-weight: 600;
  color: ${props => props.active ? '#667eea' : '#666'};
  border-bottom: 3px solid ${props => props.active ? '#667eea' : 'transparent'};
  transition: all 0.3s ease;
  
  &:hover {
    color: #667eea;
  }
`;

const TabContent = styled.div`
  display: ${props => props.active ? 'block' : 'none'};
`;

const SpeakerList = styled.div`
  max-height: 400px;
  overflow-y: auto;
`;

const SpeakerCard = styled.div`
  background: ${props => props.isTopSpeaker ? '#e8f5e8' : '#f8f9fa'};
  border: 2px solid ${props => props.isTopSpeaker ? '#4CAF50' : '#e0e0e0'};
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 15px;
  transition: all 0.3s ease;
  
  ${props => props.isTopSpeaker && `
    box-shadow: 0 4px 20px rgba(76, 175, 80, 0.3);
    transform: scale(1.02);
  `}
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 25px rgba(0, 0, 0, 0.1);
  }
`;

const SpeakerHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
`;

const SpeakerInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const RankBadge = styled.div`
  background: ${props => props.rank === 1 ? '#4CAF50' : props.rank === 2 ? '#FF9800' : '#2196F3'};
  color: white;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 14px;
`;

const SpeakerName = styled.div`
  font-weight: 600;
  font-size: 18px;
  color: #333;
`;

const StatusIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
`;

const SpeakingDot = styled.div`
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: ${props => props.isSpeaking ? '#4CAF50' : '#ccc'};
  animation: ${props => props.isSpeaking ? 'pulse 1.5s infinite' : 'none'};
  
  @keyframes pulse {
    0% { opacity: 1; }
    50% { opacity: 0.5; }
    100% { opacity: 1; }
  }
`;

const AudioLevel = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const DbLevel = styled.span`
  font-weight: 600;
  color: ${props => {
    if (props.level > -20) return '#4CAF50';
    if (props.level > -40) return '#FF9800';
    return '#666';
  }};
`;

const TranscriptionList = styled.div`
  max-height: 400px;
  overflow-y: auto;
`;

const TranscriptionItem = styled.div`
  background: ${props => props.isTopSpeaker ? '#e8f5e8' : '#f8f9fa'};
  border-left: 4px solid ${props => props.isTopSpeaker ? '#4CAF50' : '#667eea'};
  padding: 15px;
  margin-bottom: 12px;
  border-radius: 8px;
  
  ${props => props.isTopSpeaker && `
    box-shadow: 0 2px 10px rgba(76, 175, 80, 0.2);
  `}
`;

const TranscriptionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
  color: #666;
`;

const TranscriptionText = styled.div`
  font-size: 16px;
  line-height: 1.5;
  color: #333;
  font-weight: ${props => props.isTopSpeaker ? '600' : '400'};
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #666;
  font-size: 16px;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 15px;
  margin-bottom: 20px;
`;

const StatCard = styled.div`
  background: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  text-align: center;
  border: 1px solid #e0e0e0;
`;

const StatValue = styled.div`
  font-size: 24px;
  font-weight: bold;
  color: #667eea;
  margin-bottom: 5px;
`;

const StatLabel = styled.div`
  font-size: 14px;
  color: #666;
`;

const SpeakerDashboard = ({ speakerRankings, transcriptions, currentClientId }) => {
  const [activeTab, setActiveTab] = useState('rankings');

  // Get current user's ranking
  const currentUserRanking = speakerRankings.find(s => s.client_id === currentClientId);
  const currentUserRank = currentUserRanking ? speakerRankings.indexOf(currentUserRanking) + 1 : null;

  // Get top speaker info
  const topSpeaker = speakerRankings[0];

  return (
    <Container>
      <h2>📊 Live Dashboard</h2>
      
      {/* Stats Overview */}
      <StatsGrid>
        <StatCard>
          <StatValue>{speakerRankings.length}</StatValue>
          <StatLabel>Active Speakers</StatLabel>
        </StatCard>
        <StatCard>
          <StatValue>{transcriptions.length}</StatValue>
          <StatLabel>Total Transcriptions</StatLabel>
        </StatCard>
        <StatCard>
          <StatValue>{currentUserRank || 'N/A'}</StatValue>
          <StatLabel>Your Rank</StatLabel>
        </StatCard>
        <StatCard>
          <StatValue>{topSpeaker ? `${topSpeaker.db_level.toFixed(1)} dB` : 'N/A'}</StatValue>
          <StatLabel>Top Speaker Level</StatLabel>
        </StatCard>
      </StatsGrid>

      {/* Tabs */}
      <Tabs>
        <Tab 
          active={activeTab === 'rankings'} 
          onClick={() => setActiveTab('rankings')}
        >
          🏆 Speaker Rankings ({speakerRankings.length})
        </Tab>
        <Tab 
          active={activeTab === 'transcriptions'} 
          onClick={() => setActiveTab('transcriptions')}
        >
          📝 Transcriptions ({transcriptions.length})
        </Tab>
      </Tabs>

      {/* Rankings Tab */}
      <TabContent active={activeTab === 'rankings'}>
        {speakerRankings.length > 0 ? (
          <SpeakerList>
            {speakerRankings.map((speaker, index) => (
              <SpeakerCard 
                key={speaker.client_id}
                isTopSpeaker={index === 0}
              >
                <SpeakerHeader>
                  <SpeakerInfo>
                    <RankBadge rank={index + 1}>
                      {index + 1}
                    </RankBadge>
                    <div>
                      <SpeakerName>
                        {speaker.client_id === currentClientId ? 'You' : `Speaker ${index + 1}`}
                        {speaker.client_id === currentClientId && ' (You)'}
                      </SpeakerName>
                      <div style={{ fontSize: '12px', color: '#666' }}>
                        ID: {speaker.client_id.slice(-8)}
                      </div>
                    </div>
                  </SpeakerInfo>
                  
                  <StatusIndicator>
                    <SpeakingDot isSpeaking={speaker.is_speaking} />
                    <span>{speaker.is_speaking ? 'Speaking' : 'Silent'}</span>
                  </StatusIndicator>
                </SpeakerHeader>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AudioLevel>
                    <span>Audio Level:</span>
                    <DbLevel level={speaker.db_level}>
                      {speaker.db_level.toFixed(1)} dB
                    </DbLevel>
                  </AudioLevel>
                  
                  <div style={{ fontSize: '12px', color: '#666' }}>
                    Last: {new Date(speaker.last_activity).toLocaleTimeString()}
                  </div>
                </div>
                
                {index === 0 && (
                  <div style={{ 
                    marginTop: '10px', 
                    padding: '8px 12px', 
                    background: '#4CAF50', 
                    color: 'white', 
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontWeight: '600'
                  }}>
                    🎯 Closest Speaker - Audio being transcribed
                  </div>
                )}
              </SpeakerCard>
            ))}
          </SpeakerList>
        ) : (
          <EmptyState>
            🎤 No active speakers detected
            <br />
            <small>Start recording to see speaker rankings</small>
          </EmptyState>
        )}
      </TabContent>

      {/* Transcriptions Tab */}
      <TabContent active={activeTab === 'transcriptions'}>
        {transcriptions.length > 0 ? (
          <TranscriptionList>
            {transcriptions.map((transcription) => (
              <TranscriptionItem 
                key={transcription.id}
                isTopSpeaker={transcription.speaker_rank === 1}
              >
                <TranscriptionHeader>
                  <div>
                    <strong>
                      {transcription.client_id === currentClientId ? 'You' : 'Speaker'}
                    </strong>
                    {' • '}
                    Rank #{transcription.speaker_rank}
                    {' • '}
                    {transcription.db_level.toFixed(1)} dB
                  </div>
                  <div>{transcription.timestamp}</div>
                </TranscriptionHeader>
                
                <TranscriptionText isTopSpeaker={transcription.speaker_rank === 1}>
                  {transcription.transcription}
                </TranscriptionText>
                
                {transcription.speaker_rank === 1 && (
                  <div style={{ 
                    marginTop: '8px', 
                    fontSize: '12px', 
                    color: '#4CAF50',
                    fontWeight: '600'
                  }}>
                    🎯 Top-ranked speaker transcription
                  </div>
                )}
              </TranscriptionItem>
            ))}
          </TranscriptionList>
        ) : (
          <EmptyState>
            📝 No transcriptions yet
            <br />
            <small>Transcriptions will appear here when speakers are detected</small>
          </EmptyState>
        )}
      </TabContent>
    </Container>
  );
};

export default SpeakerDashboard;
