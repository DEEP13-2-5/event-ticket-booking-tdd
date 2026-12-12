import 'dotenv/config';
import app from './app';
import { connectToDatabase } from './config/database';

async function startServer(): Promise<void> {
  await connectToDatabase();

  const port = Number(process.env.port ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('port must be a valid TCP port');
  }

  await new Promise<void>((resolve, reject) => {
    const server = app.listen(port, () => resolve());
    server.once('error', reject);
  });
  console.log(`API listening on port ${port}`);
}

startServer().catch((error: unknown) => {
  console.error('Failed to start API:', error);
  process.exitCode = 1;
});
