import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aliases = {
  postgres: 'postgresql',
  postgresql: 'postgresql',
  mysql: 'mysql',
};

const requested = process.argv[2];
const provider = aliases[requested];

if (!provider) {
  console.error('Usage: node scripts/set-provider.mjs <postgresql|mysql>');
  process.exit(1);
}

const scriptDir = dirname(fileURLToPath(import.meta.url));
const schemaPath = resolve(scriptDir, '../prisma/schema.prisma');
const schema = readFileSync(schemaPath, 'utf8');

const updated = schema.replace(
  /(datasource db \{[\s\S]*?provider\s*=\s*)"(?:postgresql|mysql)"/,
  `$1"${provider}"`,
);

if (updated === schema && !schema.includes(`provider = "${provider}"`)) {
  console.error('Could not locate the datasource provider line in prisma/schema.prisma.');
  process.exit(1);
}

writeFileSync(schemaPath, updated);
console.log(`Prisma datasource provider set to "${provider}".`);
if (provider === 'mysql') {
  console.log('Update DATABASE_URL to: mysql://cm:cm@localhost:3306/construction_marketplace');
} else {
  console.log(
    'Update DATABASE_URL to: postgresql://cm:cm@localhost:5432/construction_marketplace?schema=public',
  );
}
