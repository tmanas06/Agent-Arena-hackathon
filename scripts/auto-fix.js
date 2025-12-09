// Auto-fix script - identifies and fixes common issues automatically
// Runs tests, identifies failures, attempts fixes, and re-runs in loop

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const logFile = path.join(process.cwd(), 'build-validation.log');
let logContent = `Build Validation Log - ${new Date().toISOString()}\n\n`;

function log(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}\n`;
  logContent += logMessage;
  console.log(logMessage.trim());
}

function runCommand(command, description) {
  log(`Running: ${description}`);
  try {
    const output = execSync(command, { encoding: 'utf-8', stdio: 'pipe' });
    log(`✅ ${description} succeeded`);
    return { success: true, output };
  } catch (error) {
    log(`❌ ${description} failed: ${error.message}`);
    return { success: false, error: error.message, output: error.stdout || error.stderr };
  }
}

function fixCommonIssues() {
  log('🔧 Attempting to fix common issues...');
  
  // Fix 1: Ensure data directory exists
  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    log('✅ Created data directory');
  }

  // Fix 2: Ensure reports directory exists
  const reportsDir = path.join(process.cwd(), 'data', 'reports');
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
    log('✅ Created reports directory');
  }

  // Fix 3: Check for missing node_modules
  const nodeModules = path.join(process.cwd(), 'node_modules');
  if (!fs.existsSync(nodeModules)) {
    log('⚠️  node_modules not found, running npm install...');
    runCommand('npm install', 'npm install');
  }
}

async function main() {
  log('🚀 Starting auto-fix validation loop...\n');

  fixCommonIssues();

  let iteration = 0;
  const maxIterations = 5;
  let allTestsPassed = false;

  while (iteration < maxIterations && !allTestsPassed) {
    iteration++;
    log(`\n--- Iteration ${iteration} ---\n`);

    // Step 1: Build
    const buildResult = runCommand('npm run build', 'TypeScript build');
    if (!buildResult.success) {
      log('Build failed, checking for fixable issues...');
      // Could add more specific fixes here
      continue;
    }

    // Step 2: Run tests
    const testResult = runCommand('npm test', 'Test suite');
    if (testResult.success) {
      allTestsPassed = true;
      log('\n🎉 All tests passed!');
      break;
    } else {
      log('Tests failed, analyzing errors...');
      // Could add error analysis and specific fixes here
    }

    if (iteration < maxIterations) {
      log('Waiting before retry...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  if (!allTestsPassed) {
    log('\n⚠️  Some issues remain after auto-fix attempts');
    log('Please review the errors above and fix manually');
  }

  // Write log file
  fs.writeFileSync(logFile, logContent);
  log(`\n📝 Log written to: ${logFile}`);

  process.exit(allTestsPassed ? 0 : 1);
}

main().catch(error => {
  log(`Fatal error: ${error.message}`);
  fs.writeFileSync(logFile, logContent);
  process.exit(1);
});

