-- HuDa launch reset (2027-01-01). Run once in Supabase → SQL Editor, whole file.
--
-- Empties test data. KEEPS: accounts (auth.users), user_sync, reminders
-- (push_subscriptions, reading_reminders), admins, moderators, secrets, settings.
--
-- A copy of every emptied table goes to the schema "backup_launch" first.
-- It is one transaction: if any line fails, nothing changes. Running it a second
-- time fails on purpose, so the backup is never overwritten with empty tables.

begin;

create schema backup_launch;
revoke all on schema backup_launch from public;

create table backup_launch.quran_listens       as table public.quran_listens;
create table backup_launch.quran_presence      as table public.quran_presence;
create table backup_launch.quran_likes         as table public.quran_likes;
create table backup_launch.quran_comments      as table public.quran_comments;
create table backup_launch.quran_comment_likes as table public.quran_comment_likes;
create table backup_launch.quran_ip_viewers    as table public.quran_ip_viewers;
create table backup_launch.feedback            as table public.feedback;
create table backup_launch.support_taps        as table public.support_taps;
create table backup_launch.kofi_gifts          as table public.kofi_gifts;
create table backup_launch.dashboard_snapshots as table public.dashboard_snapshots;

truncate table
  public.quran_comment_likes,
  public.quran_comments,
  public.quran_likes,
  public.quran_listens,
  public.quran_presence,
  public.quran_ip_viewers,
  public.feedback,
  public.support_taps,
  public.kofi_gifts,
  public.dashboard_snapshots
restart identity;

commit;

-- Check: every number should be 0.
select 'comments' as what, count(*) from public.quran_comments
union all select 'likes', count(*) from public.quran_likes
union all select 'listens', count(*) from public.quran_listens
union all select 'feedback', count(*) from public.feedback
union all select 'support taps', count(*) from public.support_taps
union all select 'kofi gifts', count(*) from public.kofi_gifts;

-- Feedback screenshots are files, not rows: Supabase → Storage →
-- feedback-screenshots → select all → Delete.
--
-- After a week or two, when sure: drop schema backup_launch cascade;
