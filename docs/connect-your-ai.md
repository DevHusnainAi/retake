# Connect your AI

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

The code: [route.ts](../app/mcp/route.ts), [tools.ts](../app/mcp/tools.ts), [agent-rules.ts](../lib/agent-rules.ts).
