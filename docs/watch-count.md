# The watch count

"3 people watched" is shown to whoever made a video, on its page and on its card. Nobody else sees it.

It is a count, not proof:

- A browser counts once for each video, when it really plays it. Someone with two browsers counts twice, and two
  people at one computer count once.
- The owner does not count while they are signed in.
- Whoever has the link could send made-up numbers. A video stops counting at 1000, shown as "1000+".
- Link previews and AI agents do not play the video, so they do not count.

What is stored is the video and a random number that the browser makes for this one video. No IP address, account,
name, browser or time.

## The database

`supabase/migrations/20270101180000_watches.sql` adds one table, one trigger on it and two functions. It changes
nothing that exists. Without it the app works and shows no count.

To undo it, run this. Only the counts are lost:

```sql
begin;
drop function public.watch_counts();
drop table public.watches;
drop function private.limit_watches();
commit;
```

If the migration was recorded, also run
`supabase migration repair --status reverted 20270101180000`.
