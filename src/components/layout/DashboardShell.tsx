import { Sidebar } from "./Sidebar";

export function DashboardShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex h-screen overflow-hidden bg-ifwyd-surface">
      <Sidebar />
      {/* Pages fill this area and scroll their own lists/forms; if a page is ever taller
          than the window (small screens, long content), the whole area scrolls instead of
          cutting it off. */}
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden px-[clamp(0.75rem,1.5vw,1rem)] py-[clamp(0.5rem,1vh,0.75rem)]">
        {children}
      </main>
    </div>
  );
}
