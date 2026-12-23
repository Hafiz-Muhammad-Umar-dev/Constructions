import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createNestApplication } from './bootstrap';

async function bootstrap(): Promise<void> {
  const app = await createNestApplication();
  const config = app.get(ConfigService);
  const port = config.get<number>('API_PORT', 4000);

  await app.listen(port);
  Logger.log(`API listening on http://localhost:${port}`, 'Bootstrap');
}

void bootstrap();
