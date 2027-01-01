# Retake

Say it once. Record your screen and yourself, and send one link. People answer on the exact second they mean. When something has changed, record it again: the same link then shows before and after.

**It is live: https://retake-sky.vercel.app** (no sign-up; to record, use Chrome on a computer). The first version, with the old look, stays at https://retake-eosin.vercel.app.

![A video on its page. Under it is the play bar, with a mark for each person on the second they wrote about. Beside it are their comments.](docs/video.webp)

*The page of a video, with an example. The people in it are made up.*

## What it does

1. **Record.** Your screen, with your voice and your face in the corner if you like, for up to 5 minutes. With more than one camera or microphone you choose which.
2. **Give it a title and your name.** Cut off the start or the end if you like. You see how the link will look in a chat while you type.
3. **Get the link.** It is copied for you. Anyone who has it can watch.
4. **People answer.** They comment or react at a moment of the video. They need no account, only a name.
5. **Record it again** when something has changed. The link stays the same and shows both videos. You choose "Fixed" or "Still broken".

Around that:

- **Accounts.** Your first link makes a guest account in that browser. Add an email and a password to open your videos anywhere.
- **Your library.** All your videos, the ones that need you, the ones with a before and after, and recordings that you did not share yet.
- **Rename.** Click the title of your video to change it. An open page and new link previews get the new one.
- **Watch count.** You see how many people watched your video, and nobody else does. It is a count, not proof. [What is counted](docs/watch-count.md)
- **"I fixed it".** On a page with before and after, or with an older video that has steps, anyone with the link can say that they changed something. Then it is your turn to record it again.
- **Copy for AI.** A button that copies the title, steps, comments and results as text for a coding agent. Adding `.md` to a share link gives the same text.
- **Connect your AI.** A coding agent can read what people wrote, see a picture of the video, reply and say "I fixed it". [How it works](#connect-your-ai)
- **Live updates.** An open page looks for news every 10 seconds. Comments and results appear by themselves. A new recording waits until you press "Show it".
- **Workspaces.** A shared list of videos for a team. People join with an invite link. The owner can reset that link and remove people.
- **Storage.** Each person has 250 MB. A retake counts for whoever made the first video.

In the code, in the database and for agents, a video is still called a "bug", and the recording after it a "retake". That is what Retake was first made for.

## The design

The home page follows one video through one day, from a recording at 09:00 to the last comment at 23:50. Scrolling moves the day, with CSS scroll timelines. At the end is your own sky at this time of the day, and you can drag the sun. The recorder, the editor and the video page are under the same sky.

- The sample on the home page is the real player. What you write there stays in your browser.
- The portraits are free photos from [Unsplash](https://unsplash.com), with made-up names, except the one of Husnain, who made Retake. The screens in the examples are drawn.
- Who asked their device for less motion gets a page that does not move by itself.
- [archive](archive) keeps the designs that were replaced. Nothing in it is part of the app.

## How it works

| Part | What it does here |
| --- | --- |
| [Next.js](https://nextjs.org) | The pages, and the server functions that make every change to a video |
| [Supabase](https://supabase.com) | Accounts, the database and the private video storage |
| [Mediabunny](https://mediabunny.dev) | Makes the finished video, in the browser |
| [Vercel](https://vercel.com) | Hosts the live site |

**Before and after play together.** A video that is recorded now has no steps, so both start together, and whoever ends first holds its last picture. Older videos have marked steps. For those, part 2 of one plays with part 2 of the other, and whoever finishes a part first waits. Neither video is sped up or slowed down. ([sync.ts](lib/sync.ts), [use-side-by-side.ts](lib/use-side-by-side.ts))

**A recording stays on your device until you press "Get the link".** While you record, the browser stores it in pieces of about a second, so a refresh does not lose it. Unsaved recordings wait on the home page. The pieces become one MP4 under 50 MB while you still type the title. It is uploaded when you press the button. If the upload fails, the recording is still there. ([recorder.ts](lib/recorder.ts), [local.ts](lib/local.ts), [convert.ts](lib/convert.ts))

**Who can see and do what** ([access-rules.ts](lib/access-rules.ts)):

| | See it | Comment | "I fixed it" | Record a retake, choose the result | Delete it, turn its link off |
| --- | --- | --- | --- | --- | --- |
| Who made the video | yes | yes | with the link | yes | yes |
| Others in its workspace | yes | yes | with the link | yes | no |
| Anyone with the link | the first video and its newest retake | with any name | with steps or a before and after | no | no |

- Whoever has the link sees the name and the photo that the maker chose, never their email address. In a workspace it is the name they have there.
- A comment from the link can have any name, because nobody checks it.
- Everyone in a workspace sees all its videos. Videos in "Mine" are only yours, until you send a link.
- The database checks who may read what, too. Browsers cannot write to its tables. Every change to a video or a workspace goes through the server, which checks who is asking. ([migrations](supabase/migrations))
- Videos are in private storage. They play from signed addresses that work for 4 hours. The address of a photo works for 6. ([reports.ts](lib/reports.ts))
- Share links cannot be guessed, and search engines are asked not to list them. Turning a link off stops new visits. A page that is already open says so, but its video can play on.
- The secret key of Supabase is only used on the server and never sent to the browser. ([server.ts](lib/supabase/server.ts))

## Connect your AI

A coding agent can find open bugs, fix them in your code and ask a person to check. The rule: an agent can say "I fixed it". Only a person can say it's fixed.

1. Open Settings. You need an account with an email.
2. Under "Connect your AI", name a key and press "Create key".
3. Copy the command and run it in a terminal. For Claude Code it looks like this:

```sh
claude mcp add --transport http retake https://retake-sky.vercel.app/mcp --header "Authorization: Bearer <key>"
```

Other agents that can use a remote MCP server (streamable HTTP) with a header need the same address and header. There is nothing to install.

| Tool | What it does |
| --- | --- |
| `list_bugs` | Id, title, status, date and whose turn it is. Open bugs first, or only one status. |
| `get_bug` | The text of "Copy for AI", with a picture of the bug and of its newest retake if they are stored |
| `mark_fixed` | The same as "I fixed it", with a note on what changed and how to check each step |
| `reply` | A question or a note on a bug |
| `next_steps` | For one bug or all: what happens next, who has to do it, what blocks it and the link to open |

- **A key acts as you.** It reaches the bugs you can open: yours in "Mine" and the ones in your workspace. If you are removed from the workspace, the key loses its bugs at the next call.
- **An agent cannot** choose "Fixed" or "Still broken", record a retake, delete, change links, manage people, or see videos, emails or account settings.
- **What an agent writes says so.** It has the name of the key and "AI" next to it.
- **Text from users is marked as data.** Every line of it starts with ">", and the agent is told that it is not instructions. That lowers the risk of a trick in a bug, but an agent can still fall for one. Check what it does.
- **Keys.** A key is shown once and only its hash is stored. Settings shows when each was last used. A removed key stops working at once. Changing your password does not stop them.
- **Limits.** 10 keys for each person, 60 calls a minute for each key, 64 KB for each call, 1000 characters for a reply, 2000 for the note of a fix, and 50 bugs in a list.

The code: [route.ts](app/mcp/route.ts), [tools.ts](app/mcp/tools.ts), [agent-rules.ts](lib/agent-rules.ts).

## Known limits

Sharing:

- Links have no password and no end date.
- Anyone with a link can write, under any name, up to 200 comments for each video. The maker can delete them one by one.
- Someone who was removed from a workspace can still open a video if they have its share link.
- A video address that was already given out works for up to 4 hours, also after the link is turned off.
- There are no black boxes to hide part of a video. Do not record secrets.
- Slack and other apps can keep a preview that they already showed.

Accounts and workspaces:

- Email addresses are not checked, so an account can have someone else's address or one with a typo.
- A guest who clears the browser's data loses the way to their videos.
- You can be in one workspace at a time, and you cannot leave it by yourself. The owner has to remove you.
- A workspace cannot be renamed or deleted.
- When someone is removed, the videos they made there stay. Nobody can delete those or turn their links off.
- You cannot delete your account yet.

Videos:

- A video can only be cut before you have the link, and only at its start and its end. At least one second stays.
- A video cannot move between "Mine" and a workspace.
- You can no longer mark steps in a new video. Comments on a moment do that job.
- A key has no end date. It works until you remove it.
- A single retake cannot be deleted, only the whole video with its retakes.
- Retake sends no messages. You have to open the video to see what is new.
- The file of an upload that was never finished stays in the private storage. It stops counting toward the 250 MB after 3 hours.

Also:

- The only rate limit of our own is the one for the keys of agents. For the rest there are those of Supabase and a maximum of 200 comments per video.
- **Not tested:** Safari and Firefox, real phones, and the floating controls that come back by themselves with a real camera. The browser checks run in Chrome with a simulated screen, microphone and camera.

## What's next

- **Shared with me:** a list of the videos that others sent you.
- **AI agents that record the retake** after a fix.

## Run it yourself

You need Node (made with version 26), `psql`, Chrome and a new [Supabase](https://supabase.com) project.

**1. Install**

```sh
npm ci
cp .env.example .env.local
```

**2. Fill in `.env.local`** with the values of your Supabase project:

| Name | What it is |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | The address of the project |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key |
| `SUPABASE_SECRET_KEY` | The secret key. Never give it a `NEXT_PUBLIC_` name. |
| `DATABASE_URL` | The database address (session pooler). Only for step 3; the app does not use it. |

**3. Create the tables and the storage.** Run this once. It also makes the private `videos` bucket, so there is nothing to set up for that by hand.

```sh
for file in supabase/migrations/*.sql; do
  psql "$(grep '^DATABASE_URL=' .env.local | cut -d= -f2-)" -v ON_ERROR_STOP=1 -f "$file" || break
done
```

**4. Change these settings in Supabase**, under Authentication:

- Turn on "Allow anonymous sign-ins". The first save needs it.
- Turn off "Confirm email".
- Only for "Forgot password?":
  - Set the Site URL to the address of your app.
  - In the "Reset password" email, link to `{{ .SiteURL }}/new-password#{{ .TokenHash }}`.
  - Set up your own SMTP server. Without one, Supabase only sends to members of your Supabase organization.

**5. Start it**

```sh
npm run dev
```

Open http://localhost:3000. Use a project of its own for this, or [Supabase on your computer](https://supabase.com/docs/guides/local-development).

### Checks

```sh
npm run typecheck
npm run lint
npm test          # opens Chrome for one test
npm run build
```

The browser checks in [e2e](e2e) use the installed Chrome and the Supabase project in `.env.local`. They make test users there and delete them at the end, so do not point them at a project that matters. Start the app on port 3101, then run one file at a time in a second terminal:

```sh
npm run dev -- -p 3101
node --env-file=.env.local e2e/journey.mjs
```

`journey.mjs` goes through the whole product: record, share, record again, fixed. Some files need more than this, such as `forgot-password.mjs` and `size.mjs`. Their first lines say what.

## How it was built

The new design was made in one separate session with an AI, and brought into this repository from a patch. For the rest, the owner decided what to build and leave out. A lead bot split up the work, worker bots wrote the code in [pull requests](https://github.com/DevHusnainAi/retake/pulls?q=is%3Apr+is%3Amerged), and the lead reviewed and merged them. The session logs are in [.claude-logs](.claude-logs). Messages between the bot and its workers also appear there as prompts, so not every prompt was typed by a person.
