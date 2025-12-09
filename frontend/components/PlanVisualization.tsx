import React from 'react';

interface Execution {
  id: string;
  stage: string;
  action: string;
  result: string;
  confidence: number;
  timestamp: string;
}

interface PlanVisualizationProps {
  incidentId: string;
  executions: Execution[];
}

const PlanVisualization: React.FC<PlanVisualizationProps> = ({ executions }) => {
  const stages = ['planning', 'perception', 'decision', 'execution', 'verification'];

  const getStageStatus = (stage: string) => {
    const stageExecutions = executions.filter(e => e.stage === stage);
    if (stageExecutions.length === 0) return 'pending';
    const latest = stageExecutions[stageExecutions.length - 1];
    return latest.result.includes('error') || latest.result.includes('fail') ? 'failed' : 'completed';
  };

  const getStageColor = (status: string) => {
    switch (status) {
      case 'completed': return '#00ff88';
      case 'failed': return '#ff4444';
      case 'in_progress': return '#00d4ff';
      default: return '#666';
    }
  };

  return (
    <div style={{
      background: '#1a1a2e',
      padding: '20px',
      borderRadius: '8px',
      border: '1px solid #00d4ff',
      marginBottom: '20px'
    }}>
      <h3 style={{ color: '#00ff88', marginBottom: '20px' }}>Agent Execution Plan</h3>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px', position: 'relative' }}>
        {stages.map((stage, index) => {
          const status = getStageStatus(stage);
          const isActive = index <= stages.findIndex(s => getStageStatus(s) === 'completed');

          return (
            <div key={stage} style={{ flex: 1, textAlign: 'center', position: 'relative' }}>
              <div style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                background: getStageColor(status),
                margin: '0 auto 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                color: status === 'completed' ? '#000' : '#fff',
                border: `3px solid ${getStageColor(status)}`,
                boxShadow: isActive ? `0 0 20px ${getStageColor(status)}` : 'none'
              }}>
                {index + 1}
              </div>
              <p style={{
                margin: 0,
                color: isActive ? '#00d4ff' : '#666',
                fontWeight: isActive ? 'bold' : 'normal',
                textTransform: 'capitalize'
              }}>
                {stage}
              </p>
              {index < stages.length - 1 && (
                <div style={{
                  position: 'absolute',
                  top: '25px',
                  left: 'calc(50% + 25px)',
                  width: 'calc(100% - 50px)',
                  height: '3px',
                  background: isActive ? '#00d4ff' : '#333',
                  zIndex: -1
                }} />
              )}
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: '30px' }}>
        <h4 style={{ color: '#00ff88', marginBottom: '15px' }}>Execution Details</h4>
        {executions.length === 0 ? (
          <p style={{ color: '#888' }}>No executions yet. Agent is preparing...</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '400px', overflowY: 'auto' }}>
            {executions.map(exec => (
              <div
                key={exec.id}
                style={{
                  background: '#2a2a3e',
                  padding: '15px',
                  borderRadius: '5px',
                  borderLeft: `4px solid ${getStageColor(getStageStatus(exec.stage))}`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: 'bold', color: '#00d4ff', textTransform: 'uppercase' }}>
                      {exec.stage}
                    </p>
                    <p style={{ margin: '5px 0', color: '#fff' }}>{exec.action}</p>
                    <p style={{ margin: '5px 0', fontSize: '13px', color: '#aaa' }}>{exec.result}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ margin: 0, color: '#888', fontSize: '12px' }}>
                      {(exec.confidence * 100).toFixed(0)}%
                    </p>
                    <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '11px' }}>
                      {new Date(exec.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PlanVisualization;

