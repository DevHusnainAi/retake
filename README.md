# Retake

Say it once. Record a problem and send one link. When it is fixed, record it again: the same link then shows before and after, side by side, so everyone can see that it is fixed.

**It is live: https://retake-sky.vercel.app** (no sign-up; to record, use Chrome on a computer). The first version, with the old look, stays at https://retake-eosin.vercel.app.

![The page behind a link. The video shows a ticket page before, pale and small, and after, with a large price and button. A line between the two can be moved. Beside it are three comments.](docs/video.webp)

*Before and after on the same link. This is an example, and the people in it are made up.*

## What it is

1. **Record** your screen, with your voice and your face if you like, for up to 5 minutes. Nothing leaves your device until you press "Get the link".
2. **Send the link.** Anyone who has it can watch, and comment on the exact second they mean. They need no account.
3. **Record it again.** Both videos play together, with a line between them that you can move. Then you say that it is done, or record once more.

Also: a library of your videos, workspaces for a team, live updates, and a way for a [coding agent](docs/connect-your-ai.md) to read the comments, reply and say "I fixed it". Only a person can say that it is done.

## Try it

Open **https://retake-sky.vercel.app**. The sample on the home page needs nothing at all. To record, use Chrome on a computer.

## Run it

Node (made with version 26), Chrome and a Supabase project, which can be [on your computer](https://supabase.com/docs/guides/local-development).

```sh
npm ci
cp .env.example .env.local   # then fill it in
npm run dev
```

The tables, the Supabase settings, going live and the browser checks: [docs/setup.md](docs/setup.md).

## How it works

[Next.js](https://nextjs.org) serves the pages and makes every change to a video on the server. [Supabase](https://supabase.com) keeps accounts, data and the private video storage. [Mediabunny](https://mediabunny.dev) makes the finished video in the browser. [Vercel](https://vercel.com) hosts it.

- A recording is stored in the browser in pieces while you record, so a refresh does not lose it.
- Before and after play together, and neither is sped up or slowed down. ([sync.ts](lib/sync.ts))
- Videos are private and play from signed addresses. Browsers cannot write to the database. [Who can see and do what](docs/who-can-see.md)

## Honest limits

- Links have no password and no end date, and anyone with a link can comment under any name.
- Email addresses are not checked. A guest who clears the browser's data loses the way to their videos.
- A video can only be cut before you have the link, and only at its start and end.
- No notifications: you have to open the video to see what is new.
- Safari, Firefox and real phones are not tested.

[All known limits](docs/limits.md)

## What's next

- **Shared with me:** a list of the videos that others sent you.
- **AI agents that record the retake** after a fix.

## The design

The home page follows one video through one day, and scrolling moves the day. The portraits are free photos from [Unsplash](https://unsplash.com), with made-up names, except the one of Husnain, who made Retake. The screens in the examples are drawn. The designs that were replaced are kept in the git tag `old-designs`.

## How it was built

The new design was made in one separate session with an AI, and brought into this repository from a patch. For the rest, the owner decided what to build and leave out. A lead bot split up the work, and worker bots wrote the code: first in [pull requests](https://github.com/DevHusnainAi/retake/pulls?q=is%3Apr+is%3Amerged) that the lead reviewed and merged, and for the last changes in local branches that a worker joined. The session logs are in [.claude-logs](.claude-logs). Private details, such as keys, emails, private links and names, were removed from them and replaced with [removed]. Messages between the bot and its workers also appear there as prompts, so not every prompt was typed by a person.
