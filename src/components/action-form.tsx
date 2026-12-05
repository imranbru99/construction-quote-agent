"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/notices";

export function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {state.error ? (
        <p className="banner banner-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="banner banner-ok" role="status">
          {state.ok}
        </p>
      ) : null}
      {children}
    </form>
  );
}
