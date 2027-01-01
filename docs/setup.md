# Run it yourself, and go live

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

The browser checks in [e2e](../e2e) use the installed Chrome and the Supabase project in `.env.local`. They make test users there and delete them at the end, so do not point them at a project that matters. Start the app on port 3101, then run one file at a time in a second terminal:

```sh
npm run dev -- -p 3101
node --env-file=.env.local e2e/journey.mjs
```

`journey.mjs` goes through the whole product: record, share, record again, fixed. Some files need more than this, such as `forgot-password.mjs` and `size.mjs`. Their first lines say what.
