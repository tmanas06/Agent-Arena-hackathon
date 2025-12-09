#!/bin/bash
# Test agent loop - runs tests and reports results

set -e

echo "🧪 Running Agent Tests..."
echo ""

npm test

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ All tests passed!"
    exit 0
else
    echo ""
    echo "❌ Some tests failed"
    exit 1
fi

