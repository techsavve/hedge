import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./button";

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" aria-hidden /> {label}
    </div>
  );
}

/** Says what's missing and, when there is one, the next step. No decorative icon. */
export function EmptyState({ title, body, action }: { title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string | null; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <p className="text-sm font-medium text-critical-text">Couldn’t load this</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{message ?? "Something went wrong."}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Picks loading / error / empty / content from a loadable's status. */
export function Loaded({
  status,
  error,
  empty,
  onRetry,
  emptyState,
  children,
}: {
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  empty: boolean;
  onRetry?: () => void;
  emptyState: ReactNode;
  children: ReactNode;
}) {
  if ((status === "loading" || status === "idle") && empty) return <LoadingState />;
  if (status === "error" && empty) return <ErrorState message={error} onRetry={onRetry} />;
  if (empty) return <>{emptyState}</>;
  return <>{children}</>;
}
