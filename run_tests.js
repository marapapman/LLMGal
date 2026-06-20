const { execSync } = require('child_process');
try {
  const output = execSync('npm test -- --run tests/rgss/window/', { 
    cwd: '/home/dingli/LLMGal',
    encoding: 'utf8',
    timeout: 30000
  });
  console.log(output);
} catch (error) {
  console.log(error.stdout);
  console.log(error.stderr);
}