# Architecture Documentation

## System Overview

The Autonomous Field Engineer system consists of several key components working together to provide autonomous incident investigation and remediation.

## Component Architecture

### 1. ADK-TS Agent (`backend/agent/adk-ts-agent.ts`)

The core reasoning engine that orchestrates the multi-stage autonomous workflow.

**Stages:**
- **Planning**: Converts incident alerts to investigation plans
- **Perception**: Analyzes robot camera feeds and sensor data
- **Decision**: Determines root cause and fix strategy
- **Execution**: Commands robot to perform fixes
- **Verification**: Confirms fix worked, generates report

**Key Features:**
- Multi-stage reasoning pipeline
- Error handling and replanning
- Confidence scoring
- Autonomous execution loops

### 2. OM1 Simulator (`backend/simulator/`)

Virtual robot environment that simulates:
- **Physics Engine**: Collision detection, pathfinding (A*)
- **Sensor Simulator**: RGB camera (1280x720), depth sensor, object recognition
- **Scene Manager**: Infrastructure state (racks, equipment, incidents)
- **Robot Control**: Navigation, rotation, image capture, remediation actions

**Zones:**
- Zone A: Racks 1-3
- Zone B: Racks 4-5
- Battery Station: Charging location

### 3. Agent Tools (`backend/agent/tools/`)

Specialized tools the agent uses:

- **OM1RobotControl**: Robot navigation and sensor access
- **MetricsAPI**: Infrastructure metrics (CPU, memory, network, temperature)
- **KBLookup**: Knowledge base for remediation guidance
- **ReportGenerator**: HTML report generation with images

### 4. Database (`backend/db/schema.ts`)

SQLite database storing:
- **Incidents**: Incident records with status and resolution
- **Robot State**: Position, battery, status, sensor health
- **Agent Executions**: Timeline of agent actions and results

### 5. API Layer (`backend/api/`)

REST API endpoints:
- **Incidents**: Create, get, trigger investigation
- **Robot Status**: Position, battery, control
- **Visualization**: Camera feed, scene state, recognized objects

### 6. Frontend (`frontend/`)

React/TypeScript dashboard:
- **Dashboard**: Incident management and triggering
- **Robot View**: Live camera feed and status
- **Reports**: Generated incident reports
- **Components**: Incident panel, camera, plan visualization

## Data Flow

```
Incident Alert
    ↓
Agent Planning Stage
    ↓
Robot Navigation
    ↓
Image/Sensor Capture
    ↓
Agent Analysis
    ↓
Remediation Execution
    ↓
Verification
    ↓
Report Generation
```

## Communication Patterns

1. **REST API**: Frontend ↔ Backend (HTTP)
2. **WebSocket**: Real-time updates (robot status, incidents)
3. **Database**: Persistent state storage
4. **Internal**: Agent ↔ Simulator (direct method calls)

## Incident Scenarios

### 1. Overheating
- **Trigger**: Red LED on rack
- **Investigation**: Image capture, temperature sensor
- **Remediation**: Reset cooling system
- **Verification**: LED turns green, temperature drops

### 2. High Memory
- **Trigger**: Memory > 90%
- **Investigation**: Gauge reading, metrics API
- **Remediation**: Restart service
- **Verification**: Memory usage drops

### 3. Offline Service
- **Trigger**: Service timeout
- **Investigation**: QR code scan, cable check
- **Remediation**: Verify/restore cable connection
- **Verification**: Service comes online

### 4. Battery Low
- **Trigger**: Battery < 20%
- **Investigation**: Battery sensor
- **Remediation**: Navigate to charging station
- **Verification**: Battery level increases

### 5. Network Anomaly
- **Trigger**: Latency > 200ms
- **Investigation**: Switch status, network metrics
- **Remediation**: Reset network switch
- **Verification**: Latency returns to normal

## Error Handling

- **Navigation Failures**: Agent replans route
- **Sensor Errors**: Retry with backoff
- **Remediation Failures**: Log error, attempt alternative
- **Verification Failures**: Re-investigate or escalate

## Performance Considerations

- **Simulator**: Fast enough for real-time operation
- **Database**: SQLite suitable for single-instance deployment
- **Image Processing**: Canvas-based, efficient for simulation
- **WebSocket**: Efficient for real-time updates

## Security Considerations

For production:
- Authentication/authorization
- Input validation
- Rate limiting
- Secure WebSocket (WSS)
- Database encryption

## Scalability

Current design is single-instance. For scale:
- Database: PostgreSQL/MySQL
- Message queue: RabbitMQ/Kafka
- Multiple robot instances
- Load balancing
- Distributed agent coordination

## Future Enhancements

- Actual LLM integration (Claude, GPT-4)
- More sophisticated pathfinding
- Machine learning for image recognition
- Multi-robot coordination
- Predictive maintenance
- Integration with real monitoring systems

