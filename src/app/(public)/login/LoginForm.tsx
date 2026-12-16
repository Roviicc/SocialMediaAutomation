"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";
import { SubmitButton } from "@/components/client";
import { IconInput, Label } from "@/components/ui";

export function LoginForm({ next }: { next: string }) {
  const [error, action] = useActionState(login, null);
  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="next" value={next} />
      <div>
        <Label htmlFor="password">Password</Label>
        <IconInput
          icon="lock"
          id="password"
          name="password"
          type="password"
          autoFocus
          required
          autoComplete="current-password"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "password-error" : undefined}
        />
        {error && (
          <p id="password-error" role="alert" className="mt-1 text-xs text-danger">
            {error === "Wrong password." ? "Wrong password. Try again." : error}
          </p>
        )}
      </div>
      <SubmitButton className="w-full" pendingText="Checking…">
        Log in
      </SubmitButton>
      <p className="text-xs text-subtle">Single-user tool · you stay signed in for 30 days.</p>
    </form>
  );
}
