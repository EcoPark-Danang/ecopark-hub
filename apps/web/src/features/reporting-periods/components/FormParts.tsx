// Makes the native picker indicator cover the whole field so a click
// anywhere opens the browser date picker, leaving room for the badges.
export const DATE_INPUT_CLASS =
  'relative h-[42px] pr-20 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:size-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0';

export function RequiredMark() {
  return (
    <span aria-hidden="true" className="font-bold text-destructive">
      *
    </span>
  );
}

export function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string | undefined;
}) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs text-destructive">
      {message}
    </p>
  );
}

export function DateBadge({ children }: { children: string }) {
  return (
    <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground">
      {children}
    </span>
  );
}

export function FormError({ message }: { message?: string | undefined }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-md border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
    >
      {message}
    </p>
  );
}
