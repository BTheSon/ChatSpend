import { createApp } from './app';
import { getEnv } from './config/env';
import { closePool } from './db/pool';

const env = getEnv();
const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`ChatSpend API đang chạy tại http://localhost:${env.port}`);
});

/** Đóng HTTP server và pool kết nối khi nhận tín hiệu dừng. */
async function shutdown(signal: string): Promise<void> {
  console.log(`Nhận ${signal}, đang dừng server...`);
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
