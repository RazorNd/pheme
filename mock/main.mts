import { createMockApp } from './app.mts';

const port = Number(process.env['MOCK_PORT'] ?? 8080);
const host = process.env['MOCK_HOST'] ?? 'localhost';

createMockApp().listen(port, host, () => {
  console.log(`Mock server is listening at http://${host}:${port}/api`);
});
