export function ApiError({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border border-destructive/30 bg-danger-soft p-4 text-sm text-danger-soft-foreground">
      {message}
    </div>
  );
}
