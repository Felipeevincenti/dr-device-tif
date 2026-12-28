import 'dotenv/config';
import { loadEnvironment } from '../config/environment';
import { createDataSource } from './data-source';
import { seedDevelopment } from './seed-development';

async function main(): Promise<void> {
  const dataSource = createDataSource(loadEnvironment(process.env).database);
  await dataSource.initialize();
  try {
    await seedDevelopment(dataSource);
  } finally {
    await dataSource.destroy();
  }
}

void main().catch(() => {
  process.stderr.write('Development seed failed\n');
  process.exitCode = 1;
});
