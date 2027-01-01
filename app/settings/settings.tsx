import Link from "next/link";
import light from "@/app/light/light.module.css";
import { Panel } from "@/app/light/shell";
import type { AgentKey } from "@/lib/agent-keys";
import { LIMIT, storageText, type Storage } from "@/lib/storage-rules";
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
}: {
  email: string;
  name?: string;
  photo?: string | null;
  storage?: Storage;
  keys: AgentKey[];
  /** Its name, or null without one. */
  workspace?: string | null;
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
        about="Changing it signs you out on your other devices. Keys of your AI keep working."
      >
        <PasswordForm email={email} />
      </OpenRow>
      <OpenRow
        title="Connect your AI"
        says={keys.length === 0 ? "No keys yet" : keys.length === 1 ? "1 key" : `${keys.length} keys`}
        about="A coding agent can read the videos you can open, comment, and say “I changed it”. Only a person can say that it is done."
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
    </Panel>
  </Place>
);

/** For someone without an account: first the one thing that matters. */
export const GuestSettings = ({ storage }: { storage?: Storage }) => (
  <Place title="Settings" account={{ user: {} }}>
    <Panel aria-labelledby="keep" className={styles.keep}>
      <div>
        <h2 id="keep">Keep your videos.</h2>
        <p>They are only in this browser. With an account you can open them on any device.</p>
      </div>
      <div className={styles.ways}>
        <Link href="/sign-in?next=/settings&new=1" className={`${light.solid} ${styles.big}`}>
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
      <p className={styles.about}>
        Deleting a video makes room. Recording a video again counts for whoever made the first one.
      </p>
    </Panel>
  );
}
