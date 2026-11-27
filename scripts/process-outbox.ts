/**
 * Traitement manuel de l'outbox (équivalent du cron Vercel).
 * Usage : npm run outbox:process
 */
import { applyRetention, enqueueReplayNotifications, processOutbox } from "@/server/outbox";

(async () => {
  const replayQueued = await enqueueReplayNotifications();
  const report = await processOutbox({ limit: 200 });
  const purged = await applyRetention();
  console.log(JSON.stringify({ replayQueued, report, purged }, null, 2));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
