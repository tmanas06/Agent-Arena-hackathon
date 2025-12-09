#!/bin/bash
# Build and validate script - compiles TypeScript and runs type checking

set -e

echo "🔨 Building Autonomous Field Engineer..."
echo ""

# Build TypeScript
echo "📦 Compiling TypeScript..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ TypeScript compilation failed"
    exit 1
fi

echo "✅ Build successful!"
echo ""

# Type check
echo "🔍 Running type check..."
npx tsc --noEmit

if [ $? -ne 0 ]; then
    echo "❌ Type checking failed"
    exit 1
fi

echo "✅ Type check passed!"
echo ""
echo "🎉 Build and validation complete!"

