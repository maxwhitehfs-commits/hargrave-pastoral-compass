import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ClassChartsProvider } from "@/context/ClassChartsContext";
import { DetentionsProvider } from "@/context/DetentionsContext";
import { TopNavBar } from "@/components/classcharts/TopNavBar";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">The page you're looking for doesn't exist or has been moved.</p>
        <div className="mt-6"><Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Go home</Link></div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end. You can try refreshing or head back home.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button onClick={() => { router.invalidate(); reset(); }} className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Try again</button>
          <a href="/" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent">Go home</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Hargrave Secondary School Staff Portal" },
      { name: "description", content: "Pastoral seating plans, live behaviour tracking, and whole-school analytics for Hargrave Secondary School." },
      { property: "og:title", content: "Hargrave Secondary School Staff Portal" },
      { property: "og:description", content: "Pastoral seating plans, live behaviour tracking, and whole-school analytics for Hargrave Secondary School." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300;0,400;0,600;0,700;1,300;1,400&display=swap" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="en"><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function AppFrame() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { currentStaff, authLoading } = useAuth();
  const isPublicAccountPage = pathname === "/" || pathname === "/auth" || pathname === "/reset-password";
  const isMyConcernPage = pathname.startsWith("/myconcern");
  const showNavigation = !isPublicAccountPage && !isMyConcernPage && Boolean(currentStaff);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {showNavigation && <TopNavBar />}
      <div className="flex-1">
        {!isPublicAccountPage && authLoading ? (
          <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted-foreground">Loading your staff account…</div>
        ) : (
          <Outlet />
        )}
      </div>
      <Toaster position="bottom-right" />
    </div>
  );
}

  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { currentStaff, authLoading } = useAuth();
  const isPublicAccountPage = pathname === "/" || pathname === "/auth" || pathname === "/reset-password";
  const showNavigation = !isPublicAccountPage && Boolean(currentStaff);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {showNavigation && <TopNavBar />}
      <div className="flex-1">
        {!isPublicAccountPage && authLoading ? (
          <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted-foreground">Loading your staff account…</div>
        ) : (
          <Outlet />
        )}
      </div>
      <Toaster position="bottom-right" />
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ClassChartsProvider>
          <DetentionsProvider><AppFrame /></DetentionsProvider>
        </ClassChartsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
