# Quick Start Guide

## Installation

```bash
# Clone or navigate to project directory
cd autonomous-field-engineer

# Install dependencies
npm install

# Build the project
npm run build
```

## Running the System

### Option 1: Full Demo (Recommended)

```bash
# Terminal 1: Start the server
npm start

# Terminal 2: Run the demo
npm run demo
```

The demo will:
1. Create an overheating incident
2. Trigger autonomous agent investigation
3. Show real-time progress
4. Display final results

### Option 2: Interactive Dashboard

```bash
# Terminal 1: Start the server
npm start

# Terminal 2: Start frontend (if using webpack-dev-server)
npm run dev

# Open browser: http://localhost:3001
```

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Auto-fix and validate
npm run auto-fix
```

## Project Structure

- `backend/` - Server, agent, simulator
- `frontend/` - React dashboard
- `scripts/` - Build and demo scripts
- `tests/` - Test suite
- `docs/` - Documentation

## Common Commands

```bash
npm start          # Start server
npm run build      # Build TypeScript
npm test           # Run tests
npm run demo       # Run demo scenario
npm run validate   # Build + test
npm run auto-fix   # Auto-fix issues
```

## Troubleshooting

### Port Already in Use

If port 3000 is in use:
```bash
PORT=3001 npm start
```

### Database Errors

Delete and recreate:
```bash
rm -rf data/*.db
npm start
```

### Build Errors

Clean and rebuild:
```bash
rm -rf dist node_modules
npm install
npm run build
```

## Next Steps

1. Read [README.md](README.md) for full documentation
2. Check [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for system design
3. Review [docs/API.md](docs/API.md) for API details
4. See [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) for demo customization

