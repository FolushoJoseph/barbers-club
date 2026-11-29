import app from '../server/index.js';

// Wait 500ms for server socket to be active then import and run tests
setTimeout(async () => {
  try {
    await import('./test-system.js');
    setTimeout(() => {
      process.exit(0);
    }, 1000);
  } catch (err) {
    console.error('Failed to run test script:', err);
    process.exit(1);
  }
}, 500);
