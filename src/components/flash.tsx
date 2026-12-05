import { ERRORS, NOTICES } from "@/lib/notices";

export function Flash({ notice, error, extra }: { notice?: string; error?: string; extra?: string }) {
  const errorText = error ? (ERRORS[error] ?? null) : null;
  const noticeText = notice ? (NOTICES[notice] ?? null) : null;
  if (!errorText && !noticeText && !extra) return null;
  return (
    <div className="stack">
      {errorText ? (
        <p className="banner banner-danger" role="alert">
          {errorText}
        </p>
      ) : null}
      {noticeText ? (
        <p className="banner banner-ok" role="status">
          {noticeText}
        </p>
      ) : null}
      {extra ? (
        <p className="banner" role="status">
          {extra}
        </p>
      ) : null}
    </div>
  );
}
