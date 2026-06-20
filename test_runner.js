const { execSync } = require('child_process');
const path = require('path');

console.log('Running tests for window system...');
try {
  const result = execSync('npx vitest run tests/rgss/window/', {
    cwd: '/home/dingli/LLMGal',
    encoding: 'utf8',
    timeout: 60000,
    stdio: 'pipe'
  });
  console.log('Test output:');
  console.log(result);
} catch (error) {
  console.log('Test failed (expected - RED phase):');
  console.log(error.stdout);
  if (error.stderr) {
    console.log('Stderr:', error.stderr);
  }
}