#!/bin/bash

echo "=========================================="
echo "Email Scheduler Debug Test"
echo "=========================================="
echo ""

echo "1. Checking if backend is running..."
if curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
    echo "   ✅ Backend is running"
else
    echo "   ❌ Backend is not running!"
    echo "   Please start the backend first: cd src/backend && npm run dev"
    exit 1
fi

echo ""
echo "2. Getting scheduler debug info..."
curl -s http://localhost:3000/api/scheduler/debug | node -e "
const data = JSON.parse(require('fs').readFileSync(0, 'utf-8'));
console.log('   Current Time:', data.currentTime.formatted);
console.log('   Email Service:', data.emailService.status);
console.log('   Email User:', data.emailService.user);
console.log('   Password Configured:', data.emailService.passwordConfigured);
console.log('   Scheduler Running:', data.scheduler.isRunning);
"

echo ""
echo "3. Checking scheduler status..."
curl -s http://localhost:3000/api/scheduler/status | node -e "
const data = JSON.parse(require('fs').readFileSync(0, 'utf-8'));
console.log('   Running:', data.isRunning);
console.log('   Cron Expression:', data.cronExpression);
console.log('   Description:', data.description);
console.log('   Next Run:', data.nextRun);
"

echo ""
echo "4. Starting scheduler (if not running)..."
curl -s -X POST http://localhost:3000/api/scheduler/start | node -e "
const data = JSON.parse(require('fs').readFileSync(0, 'utf-8'));
console.log('   Result:', data.message);
console.log('   Status:', data.status.isRunning ? 'Running' : 'Stopped');
"

echo ""
echo "=========================================="
echo "✅ Setup complete! Scheduler is now active."
echo "=========================================="
echo ""
echo "To monitor logs, watch your backend console."
echo "It will check every minute for emails to send."
