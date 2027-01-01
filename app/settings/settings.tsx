import Link from "next/link";
import light from "@/app/light/light.module.css";
import { Panel } from "@/app/light/shell";
import type { AgentKey } from "@/lib/agent-keys";
import type { Contents } from "@/lib/delete-account";
import { LIMIT, storageText, type Storage } from "@/lib/storage-rules";
import { DeleteAccount, type Own } from "./delete-account";
import { Connect, KeyList } from "./keys";
import { PasswordForm } from "./password";
import { Place } from "./place";
import { Profile } from "./profile";
import { OpenRow, RowWords } from "./row";
import rows from "./row.module.css";
import styles from "./settings.module.css";
import { SignOutRow } from "./sign-out";

/** `storage` and `workspace` are missing while they are on their way. */
export const Settings = ({
  email,
  name,
  photo,
  storage,
  keys,
  workspace,
  contents,
  own,
}: {
  email: string;
  name?: string;
  photo?: string | null;
  storage?: Storage;
  keys: AgentKey[];
  /** Its name, or null without one. */
  workspace?: string | null;
  /** What goes with the account. */
  contents?: Contents;
  /** The workspace that they own. */
  own?: Own;
}) => (
  <Place title="Settings" account={{ user: { email }, name, photo }}>
    <Panel aria-label="Profile">
      <Profile email={email} name={name} photo={photo} />
    </Panel>
    <StoragePanel storage={storage} />
    <Panel aria-label="Account" className={rows.rows}>
      <OpenRow
        title="Password"
        says="Change it"
      >
        <PasswordForm email={email} />
      </OpenRow>
      <OpenRow
        title="Connect your AI"
        says={keys.length === 0 ? "No keys yet" : keys.length === 1 ? "1 key" : `${keys.length} keys`}
        about="A coding agent can read every video you can open, and comment."
        below={keys.length > 0 && <KeyList keys={keys} />}
      >
        <Connect keys={keys} />
      </OpenRow>
      <Link href="/workspace" className={rows.row}>
        <RowWords
          title={workspace === null ? "Create a workspace" : "Workspace"}
          says={workspace === null ? "For a team" : (workspace ?? "")}
        />
      </Link>
      <SignOutRow />
      <OpenRow title="Delete account" says="" about="Your videos and your sign-in, for good.">
        {contents && <DeleteAccount {...contents} own={own} />}
      </OpenRow>
    </Panel>
  </Place>
);

/** For someone without an account: first the one thing that matters. */
export const GuestSettings = ({ storage }: { storage?: Storage }) => (
  <Place title="Settings" account={{ user: {} }}>
    <Panel aria-labelledby="keep" className={styles.keep}>
      <div>
        <h2 id="keep">Keep your videos.</h2>
        <p>They are only in this browser.</p>
      </div>
      <div className={styles.ways}>
        <Link href="/sign-up?next=/settings" className={`${light.solid} ${styles.big}`}>
          Create an account
        </Link>
        <Link href="/sign-in?next=/settings" className={`${light.quiet} ${styles.big}`}>
          Sign in
        </Link>
      </div>
    </Panel>
    <StoragePanel storage={storage} />
  </Place>
);

function StoragePanel({ storage }: { storage?: Storage }) {
  const [used, more] = storage ? storageText(storage) : ["", ""];
  return (
    <Panel aria-labelledby="storage" className={styles.storage}>
      <h2 id="storage">Storage</h2>
      <div className={styles.used}>
        <p>{used}</p>
        <p>{more}</p>
      </div>
      <progress
        aria-labelledby="storage"
        value={Math.min(storage?.used ?? 0, LIMIT)}
        max={LIMIT}
        className={styles.bar}
        data-full={(storage && storage.used >= LIMIT * 0.95) || undefined}
      />
    </Panel>
  );
}
