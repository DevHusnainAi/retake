# Retake

Loom shows the problem. Retake proves it's fixed.

You record a bug. When a fix is in, you record the same steps again. Retake plays both videos side by side, matched step by step, so anyone can see whether the bug is gone.

**Try it: https://retake-eosin.vercel.app** (no sign-up; recording needs a computer, use Chrome)

## Why

A bug isn't closed because someone said so. It's closed when a second recording shows it.

## How it works

1. Record your screen, with your microphone and camera if you like.
2. Mark the steps, name them and save.
3. Send the link. The developer watches without an account and presses "I fixed it".
4. Record a retake and mark the same steps.
5. Watch before and after together, then choose "Fixed" or "Still broken". The developer sees the result on the same link.

The technical choices that matter:

- **The faster side waits.** Marked steps pair the two videos. When one side finishes a step first, it waits for the other. Neither video is sped up or slowed down. ([sync.ts](lib/sync.ts))
- **A refresh doesn't lose the recording.** Screen, sound and camera are recorded separately and saved in the browser in one-second pieces. ([recorder.ts](lib/recorder.ts))
- **One conversion, in the browser.** Saving turns those pieces into one MP4 under 50 MB that jumps to the right moment. ([convert.ts](lib/convert.ts))
- **Videos are private.** They play from signed links that last 4 hours. You can turn off a report's share link at any time. ([reports.ts](lib/reports.ts))
- **No sign-up first.** The first save creates an anonymous account. You can add an email and password later to use it on other devices. ([upload.ts](lib/upload.ts))

## Run it yourself

You need Node (tested on 26), `psql` and a new Supabase project. In Supabase, turn anonymous sign-ins on and "Confirm email" off.

```sh
npm ci
cp .env.example .env.local
```

Fill in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` (server only)
- `DATABASE_URL` (only for the next command)

Create the tables and the video storage once, then start the app:

```sh
for file in supabase/migrations/*.sql; do
  psql "$(grep '^DATABASE_URL=' .env.local | cut -d= -f2-)" -v ON_ERROR_STOP=1 -f "$file"
done
npm run dev
```

Reports from before link previews have no pictures. `node --env-file=.env.local scripts/add-stills.mjs` adds them (needs `ffmpeg`).

Checks: `npm run typecheck`, `npm run lint`, `npm test` (needs Chrome) and `npm run build`. The browser checks are in [e2e](e2e).

## Left out on purpose

The goal was one complete flow that feels good, not scale or security features. So there are no:

- **Passwords on links or link expiry.** Links can't be guessed and can be turned off.
- **Black boxes over secrets.** Don't record anything the developer shouldn't see.
- **Rate limits.** They matter with many users, not for a first version.
- **Long security test.** Only the basics were checked: other people can't read or change your reports, and a link that is off stops opening.

## Known limits

- Recordings stop at 5 minutes.
- There is no password reset, and email addresses are not checked.
- If an upload stops halfway, a private file can stay in storage.
- If you turn a link off, a page that is already open can keep playing, and Slack can keep a preview it already showed.

## Not tested

The full flow was tested in Chrome with a simulated screen and microphone. The camera was simulated too, in a separate check. These were not tested:

- A real screen, microphone and camera. One real recording was started, but the logs don't say how it turned out.
- A real phone, Safari, Firefox or a screen reader.
- A full 5-minute upload.
- What happens when signed links run out after 4 hours.
- The floating recording controls on a real tiling desktop, after a fix for them opening too big. That fix was only checked by imitating one.

## How it was built

The owner decided what to build and leave out. A lead bot split up the work, worker bots wrote the code in [pull requests](https://github.com/DevHusnainAi/retake/pulls?q=is%3Apr+is%3Amerged), and the lead reviewed and merged them. The first commit was at 1:02 AM on December 30, 2026. A first version was live about an hour later, and sharing was merged at 2:12 AM.

The session logs are in [.claude-logs](.claude-logs). **Messages between the bot and its workers also appear there as prompts, so not every prompt was typed by a person.**
