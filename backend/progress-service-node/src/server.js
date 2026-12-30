const app = require('./app');
const env = require('./config/env');
const { connectDatabase } = require('./config/database');

async function start() {
  await connectDatabase();
  app.listen(env.port, () => {
    console.log(`Progress service listening on http://localhost:${env.port}`);
    console.log(`REST base URL: http://localhost:${env.port}/api/progress`);
  });
}

start().catch((error) => {
  console.error('Unable to start progress service:', error.message);
  process.exitCode = 1;
});
