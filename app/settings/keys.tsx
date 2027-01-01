"use client";

import { useState } from "react";
import { LocalTime } from "@/app/local-time";
import { Ask } from "@/app/workspace/ask";
import type { AgentKey } from "@/lib/agent-keys";
import { MAX_KEY_NAME } from "@/lib/agent-rules";
import { useCopy } from "@/lib/use-copy";
import { SettingsForm } from "./form";
import { createKey, removeKey } from "./key-actions";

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
      <SettingsForm name="Connect your AI" action={create} label="Create key" busyLabel="Creating…" done="Key created." empties>
        <label className="font-bold">
          Name of the key
          <input
            name="key-name"
            required
            pattern=".*\S.*"
            maxLength={MAX_KEY_NAME}
            autoComplete="off"
            placeholder="Claude Code on my laptop"
            className="field mt-1.5 block w-full"
          />
        </label>
      </SettingsForm>
      {made && keys.some(({ id }) => id === made.id) && <Command key={made.id} secret={made.key} />}
      {keys.length > 0 && (
        <ul className="mt-6" aria-label="Your keys">
          {keys.map(({ id, name, lastUsedAt }) => (
            <li key={id} className="flex min-h-17 items-center justify-between gap-4 border-t border-line py-3">
              <span className="min-w-0 wrap-anywhere">
                <span className="font-semibold">{name}</span>
                <span className="block text-sm text-muted">
                  {lastUsedAt === null ? "Never used" : <>Last used <LocalTime ms={lastUsedAt} /></>}
                </span>
              </span>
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
function Command({ secret }: { secret: string }) {
  const { state, copy } = useCopy();
  const command = `claude mcp add --transport http retake ${location.origin}/mcp --header "Authorization: Bearer ${secret}"`;
  return (
    <div className="mt-4">
      <p className="font-bold">Run this in a terminal to connect Claude Code</p>
      <code className="mono mt-1.5 block rounded-xl border border-edge p-3.5 text-sm wrap-anywhere select-all">{command}</code>
      <p className="mt-2 text-pretty">You will not see this key again. Whoever has it can act as you.</p>
      <button type="button" className="btn btn-secondary mt-3" onClick={() => copy(command)}>
        <span aria-live="polite">{state === "copied" ? "Copied" : "Copy command"}</span>
      </button>
      {state === "failed" && (
        <p role="alert" className="mt-3 text-pretty">
          Your browser did not let us copy. Select the command and copy it yourself.
        </p>
      )}
    </div>
  );
}
