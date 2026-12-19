/**
 * Background worker scaffold.
 *
 * BullMQ queues for notifications, meeting expiry and webhook retries are
 * added in Phase 3 (Communication) along with Redis wiring.
 */
import { DEFAULT_TIMEZONE, PLATFORM_DISCLAIMER } from '@cm/shared';

function main(): void {
  console.log('[worker] scaffold ready');
  console.log(`[worker] timezone=${DEFAULT_TIMEZONE}`);
  console.log(`[worker] ${PLATFORM_DISCLAIMER}`);
}

main();
