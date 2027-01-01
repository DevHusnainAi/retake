"use client";

import { useState } from "react";
import { AnswerForm } from "@/app/account-pages/answer-form";
import { TextField } from "@/app/account-pages/fields";
import light from "@/app/light/light.module.css";
import { LocalTime } from "@/app/local-time";
import { Ask } from "@/app/workspace/ask";
import type { AgentKey } from "@/lib/agent-keys";
import { MAX_KEY_NAME } from "@/lib/agent-rules";
import { useCopy } from "@/lib/use-copy";
import { createKey, removeKey } from "./key-actions";
import styles from "./keys.module.css";

/** Makes keys for coding agents, and removes them. A new one is only in the state of this page. */
export function Keys({ keys }: { keys: AgentKey[] }) {
  const [made, setMade] = useState<{ id: string; key: string } | null>(null);

  async function create(form: FormData) {
    const answer = await createKey(form);
    if ("error" in answer) return answer;
    setMade(answer);
    return { saved: true as const };
  }

  return (
    <>
      <AnswerForm name="Connect your AI" action={create} label="Create key" busyLabel="Creating…" done="Key created." empties>
        <TextField
          label="Name of the key"
          name="key-name"
          pattern=".*\S.*"
          maxLength={MAX_KEY_NAME}
          autoComplete="off"
          placeholder="Claude Code on my laptop"
        />
      </AnswerForm>
      {made && keys.some(({ id }) => id === made.id) && <NewKey key={made.id} secret={made.key} />}
      {keys.length > 0 && (
        <ul className={styles.keys} aria-label="Your keys">
          {keys.map(({ id, name, lastUsedAt }) => (
            <li key={id}>
              <div>
                <p dir="auto">{name}</p>
                <p>{lastUsedAt === null ? "Never used" : <>Last used <LocalTime ms={lastUsedAt} /></>}</p>
              </div>
              <Ask
                label="Remove"
                name={`Remove ${name}`}
                title={`Remove ${name}?`}
                text="An agent with this key is locked out at once. What it wrote stays."
                yes="Remove key"
                busyText="Removing…"
                onYes={() => removeKey(id)}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Only shown after a press, so there is a browser to ask for the address. */
const NewKey = ({ secret }: { secret: string }) => (
  <section aria-label="Your new key" className={styles.made}>
    <p className={styles.once}>Copy it now. You will not see this key again.</p>
    <Copied
      title="To connect Claude Code, run this in a terminal"
      text={`claude mcp add --transport http retake ${location.origin}/mcp --header "Authorization: Bearer ${secret}"`}
      label="Copy command"
      look={light.solid}
    />
    <Copied title="Or only the key, for another agent" text={secret} label="Copy key" look={light.quiet} />
    <p className={styles.quiet}>Whoever has it can act as you.</p>
  </section>
);

function Copied({ title, text, label, look }: { title: string; text: string; label: string; look: string }) {
  const { state, copy } = useCopy();
  return (
    <div>
      <p className={styles.title}>{title}</p>
      <code>{text}</code>
      <button type="button" className={look} onClick={() => copy(text)}>
        <span aria-live="polite">{state === "copied" ? "Copied" : label}</span>
      </button>
      {state === "failed" && <p role="alert">Your browser did not let us copy. Select the text and copy it yourself.</p>}
    </div>
  );
}
