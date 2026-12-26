import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/dal";
import { logout } from "@/app/actions/auth";
import { AppSidebar, MobileNav, BuildTag } from "@/components/AppNav";
import { PageTitle } from "@/components/PageTitle";
import { TopBarSlotProvider, TopBarSlotOutlet } from "@/components/TopBarSlot";

async function UserName() {
  const user = await getCurrentUser();
  return <>{user.name}</>;
}

/**
 * Must not await anything itself: the database can take a second or so to
 * wake when idle, and awaiting it here would hold back the whole page,
 * loading.tsx included. So this is NOT an auth check. proxy.ts screens
 * signed-out visitors, and every page and action verifies the session
 * itself (see src/lib/auth/dal.ts).
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <AppSidebar />
      <TopBarSlotProvider>
        <div className="flex min-w-0 flex-1 flex-col">
          <header
            style={{ height: "var(--chrome-size)" }}
            className="flex items-center gap-3 overflow-hidden border-b border-foreground/15 px-4 text-sm"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="shrink-0">
                <MobileNav />
              </div>
              {/* min-w-0 above lets PageTitle's `truncate` actually engage
                  when the row is too narrow, instead of pushing the row wider
                  than the viewport. */}
              <PageTitle />
              {/* Pages can drop page-specific actions here — e.g. Contacts'
                  export button — via useTopBarSlot, even though this header
                  lives above them in the layout. */}
              <div className="shrink-0">
                <TopBarSlotOutlet />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="max-w-[8rem] truncate text-foreground/60">
                <Suspense fallback={null}>
                  <UserName />
                </Suspense>
              </span>
              <form action={logout}>
                <button
                  type="submit"
                  aria-label="Log out"
                  title="Log out"
                  className="flex size-8 items-center justify-center rounded-md text-foreground/60 transition-colors hover:bg-foreground/10 hover:text-foreground active:bg-foreground/20"
                >
                  <LogOut className="size-4" strokeWidth={1.75} />
                </button>
              </form>
            </div>
          </header>
          <main className="flex-1 px-6 py-8 md:border-l md:border-foreground/15">
            <div className="mx-auto w-full max-w-4xl">{children}</div>
          </main>
        </div>
        {/* The sidebar (which carries its own BuildTag) is desktop-only, so
            mirror the stamp into a corner on mobile for deploy checks. */}
        <BuildTag className="pointer-events-none fixed bottom-1 left-2 z-50 md:hidden" />
      </TopBarSlotProvider>
    </div>
  );
}
