-- Daily selfie cleanup (consent text promises deletion after 30 days).
-- The header secret lives in vault as 'cleanup_selfies_secret' (set outside the repo)
-- and must match the edge function secret CRON_SECRET.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'cleanup-selfies',
  '17 3 * * *',
  $$
  select net.http_post(
    url := 'https://yeqpzzhidbawaperlpzc.supabase.co/functions/v1/cleanup-selfies',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cleanup_selfies_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
