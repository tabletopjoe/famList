/** Shown inside the app frame while a page waits on the database (see layout.tsx). Generic rows, since it covers every page. */
export default function Loading() {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading…</span>
      <div aria-hidden className="space-y-3 motion-safe:animate-pulse">
        <div className="h-8 w-40 rounded-md bg-foreground/10" />
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-14 rounded-lg border border-foreground/15 bg-card-background" />
        ))}
      </div>
    </div>
  );
}
