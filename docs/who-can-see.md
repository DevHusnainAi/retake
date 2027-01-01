# Who can see and do what

| | See it | Comment | "I fixed it" | Record a retake, choose the result | Delete it, turn its link off |
| --- | --- | --- | --- | --- | --- |
| Who made the video | yes | yes | with the link | yes | yes |
| Others in its workspace | yes | yes | with the link | yes | no |
| Anyone with the link | the first video and its newest retake | with any name | with steps or a before and after | no | no |

- Whoever has the link sees the name and the photo that the maker chose, never their email address. In a workspace it is the name they have there.
- A comment from the link can have any name, because nobody checks it.
- Everyone in a workspace sees all its videos. Videos in "Mine" are only yours, until you send a link.
- The database checks who may read what, too. Browsers cannot write to its tables. Every change to a video or a workspace goes through the server, which checks who is asking. ([migrations](../supabase/migrations))
- Videos are in private storage. They play from signed addresses that work for 4 hours. The address of a photo works for 6. ([reports.ts](../lib/reports.ts))
- Share links cannot be guessed, and search engines are asked not to list them. Turning a link off stops new visits. A page that is already open says so, but its video can play on.
- The secret key of Supabase is only used on the server and never sent to the browser. ([server.ts](../lib/supabase/server.ts))
