import { MAX_PASSWORD, MIN_PASSWORD } from "./password-rules";

export function NewPassword({ shown }: { shown: boolean }) {
  return (
    <label className="font-bold">
      New password
      <input
        name="new"
        type={shown ? "text" : "password"}
        required
        minLength={MIN_PASSWORD}
        maxLength={MAX_PASSWORD}
        autoComplete="new-password"
        className="field mt-1.5 block w-full"
      />
      <span className="mt-1.5 block text-sm font-normal text-muted">At least {MIN_PASSWORD} characters.</span>
    </label>
  );
}

/** Against typos in a new password. */
export function ShowPasswords({
  label,
  shown,
  onChange,
}: {
  label: string;
  shown: boolean;
  onChange(shown: boolean): void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        checked={shown}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 accent-ink"
      />
      {label}
    </label>
  );
}
