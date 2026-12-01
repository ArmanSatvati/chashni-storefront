"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="commerce-fields">
      <label className="commerce-fields__wide">رمز مدیریت<input name="password" type="password" required maxLength={256} dir="ltr" autoComplete="current-password" /></label>
      {state.error && <p className="commerce-error commerce-fields__wide" role="alert">{state.error}</p>}
      <button type="submit" className="button button--primary commerce-fields__wide" disabled={pending}>{pending ? "در حال ورود…" : "ورود"}</button>
    </form>
  );
}
