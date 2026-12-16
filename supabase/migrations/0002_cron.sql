-- Runs the publisher every minute.
-- BEFORE RUNNING: replace YOUR_APP_URL and YOUR_CRON_SECRET with your real values
-- (the same CRON_SECRET you set in Vercel).

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('publish-due-posts')
where exists (select 1 from cron.job where jobname = 'publish-due-posts');

select cron.schedule(
  'publish-due-posts',
  '* * * * *',
  $$
  select net.http_get(
    url := 'https://YOUR_APP_URL/api/cron/publish',
    headers := jsonb_build_object('Authorization', 'Bearer YOUR_CRON_SECRET'),
    timeout_milliseconds := 10000
  );
  $$
);
