# API Documentation

## Base URL

- **HTTP**: `http://localhost:3000`
- **WebSocket**: `ws://localhost:8080`

## Endpoints

### Health Check

```
GET /health
```

Returns server status.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Incidents

#### Create Incident

```
POST /api/incidents
Content-Type: application/json
```

**Request Body:**
```json
{
  "type": "overheating",
  "severity": "high",
  "location": "rack-3",
  "description": "Red LED detected on rack"
}
```

**Response:**
```json
{
  "incident_id": "incident-1234567890-abc123",
  "status": "created"
}
```

#### Get Incident

```
GET /api/incidents/:id
```

**Response:**
```json
{
  "id": "incident-1234567890-abc123",
  "type": "overheating",
  "severity": "high",
  "status": "open",
  "location": "rack-3",
  "description": "Red LED detected on rack",
  "created_at": "2024-01-01T00:00:00.000Z",
  "agent_plan": "...",
  "remediation_action": "reset_cooling",
  "confidence_score": 0.95
}
```

#### Trigger Investigation

```
POST /api/incidents/:id/investigate
```

Starts autonomous agent investigation.

**Response:**
```json
{
  "status": "investigation_started",
  "incident_id": "incident-1234567890-abc123"
}
```

#### Get Executions

```
GET /api/incidents/:id/executions
```

Returns timeline of agent actions.

**Response:**
```json
[
  {
    "id": "exec-1234567890-xyz",
    "incident_id": "incident-1234567890-abc123",
    "stage": "planning",
    "action": "Created investigation plan",
    "result": "...",
    "confidence": 0.8,
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
]
```

### Robot Status

#### Get Robot Status

```
GET /api/robot/status
```

**Response:**
```json
{
  "id": "robot-1",
  "position": { "x": 0, "y": 0, "z": 0 },
  "rotation": { "x": 0, "y": 0, "z": 0 },
  "battery_level": 85.5,
  "current_zone": "Zone A",
  "status": "idle",
  "sensor_health": {
    "camera": true,
    "depth": true,
    "lidar": true
  },
  "last_update": "2024-01-01T00:00:00.000Z"
}
```

#### Get Robot Position

```
GET /api/robot/position
```

**Response:**
```json
{
  "position": { "x": 0, "y": 0, "z": 0 },
  "rotation": { "x": 0, "y": 0, "z": 0 }
}
```

#### Get Battery Level

```
GET /api/robot/battery
```

**Response:**
```json
{
  "battery_level": 85.5
}
```

#### Charge Battery

```
POST /api/robot/charge
```

**Response:**
```json
{
  "success": true,
  "message": "Charging initiated"
}
```

### Visualization

#### Get Camera Feed

```
GET /api/visualization/camera
```

**Response:**
```json
{
  "image": "data:image/png;base64,...",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "width": 1280,
  "height": 720
}
```

#### Get Scene State

```
GET /api/visualization/scene
```

**Response:**
```json
{
  "racks": [
    {
      "id": "rack-1",
      "zone": "zone-a",
      "position": { "x": -5, "y": 0, "z": -3 },
      "led_color": "green",
      "temperature": 25,
      "memory_usage": 45,
      "service_status": "online",
      "network_latency": 50
    }
  ],
  "active_incidents": [],
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### Get Recognized Objects

```
GET /api/visualization/objects
```

**Response:**
```json
{
  "objects": [
    {
      "type": "led",
      "position": { "x": 640, "y": 360 },
      "confidence": 0.9,
      "metadata": {
        "color": "red",
        "status": "on"
      }
    }
  ],
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## WebSocket API

### Connection

Connect to `ws://localhost:8080`

### Messages

#### Server → Client (Updates)

```json
{
  "type": "update",
  "robot": {
    "position": { "x": 0, "y": 0, "z": 0 },
    "battery_level": 85.5,
    "status": "idle"
  },
  "active_incidents": 1,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

Sent every 1 second with current robot state and incident count.

## Error Responses

All endpoints may return errors:

```json
{
  "error": "Error message"
}
```

**Status Codes:**
- `200`: Success
- `400`: Bad Request
- `404`: Not Found
- `500`: Internal Server Error

## Rate Limiting

Currently no rate limiting. For production, implement:
- Per-IP rate limits
- Per-endpoint limits
- WebSocket connection limits

