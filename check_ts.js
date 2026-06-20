const { execSync } = require('child_process');
try {
  const result = execSync('npx tsc --noEmit', {
    cwd: '/home/dingli/LLMGal',
    encoding: 'utf8',
    timeout: 30000
  });
  console.log('TypeScript check passed');
  console.log(result);
} catch (error) {
  console.log('TypeScript check failed:');
  console.log(error.stdout);
  console.log(error.stderr);
}