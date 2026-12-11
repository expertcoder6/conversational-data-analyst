import { createApp } from './app';
import { env } from './config/env';
import { ensureDatabaseReady } from './database';

const counts = ensureDatabaseReady();
console.log(
  `Database ready (${counts.total} records: ${counts.branches} branches, ${counts.customers} customers, ${counts.onboarding_applications} applications, ${counts.transactions} transactions)`,
);

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
