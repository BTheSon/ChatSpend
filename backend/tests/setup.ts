import path from 'node:path';
import dotenv from 'dotenv';

// Load backend/.env so integration tests can use TEST_DATABASE_URL.
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL is required to run backend tests');
}

// The app pool always reads DATABASE_URL; point it at the dedicated test
// database so tests never touch development data.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.NODE_ENV = 'test';
