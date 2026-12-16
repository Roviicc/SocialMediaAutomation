"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";
import { SubmitButton } from "@/components/client";
import { inputClass } from "@/components/ui";

export function LoginForm({ next }: { next: string }) {
  const [error, action] = useActionState(login, null);
  return (
    <form action={action} className="mt-5 space-y-3">
      <input type="hidden" name="next" value={next} />
      <input name="password" type="password" placeholder="Password" autoFocus required className={inputClass} autoComplete="current-password" />
      {error && <p className="text-sm text-danger">{error}</p>}
      <SubmitButton className="w-full" pendingText="Checking…">
        Log in
      </SubmitButton>
    </form>
  );
}
