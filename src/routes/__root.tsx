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
import { type ReactNode } from "react";

import appCss from "../styles.css?url";
import signedInThemeCss from "../styles/signed-in-theme.css?url";
import { AuthProvider } from "../lib/auth";
import { Shell } from "../components/app/Shell";
import { Toaster } from "../components/ui/sonner";
import { useSiteTheme } from "../lib/theme";

const themeBootstrap = `
(function () {
  try {
    var raw = localStorage.getItem("ltbu:theme-snapshot:v1");
    if (!raw) return;
    var snapshot = JSON.parse(raw);
    if (!snapshot || snapshot.version !== 1) return;
    var root = document.documentElement;
    if (snapshot.theme === "rosewater" || !snapshot.theme) root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", snapshot.theme);
    var styles = snapshot.styles || {};
    Object.keys(styles).forEach(function (key) {
      if (key.indexOf("--") === 0 && typeof styles[key] === "string") root.style.setProperty(key, styles[key]);
    });
    var data = snapshot.data || {};
    Object.keys(data).forEach(function (key) {
      if (/^(ornaments|motion|studioFont|studioAnimations|studioHover|studioReveal|studioCardShadow|studioCardBorder|studioPage|hideOrnamentsDesktop|hideOrnamentsTablet|hideOrnamentsMobile)$/.test(key)) {
        root.dataset[key] = data[key];
      }
    });
  } catch (_) {
    // A missing or blocked local cache must never prevent the application from starting.
  }
})();
`;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Each content route sets its own page-specific metadata.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "The Little Things Between Us" },
      { name: "description", content: "A romantic and friendship application told as a conversation, with prerecorded replies." },
      { property: "og:title", content: "The Little Things Between Us" },
      { property: "og:description", content: "A romantic and friendship application told as a conversation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: signedInThemeCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "alternate icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display:ital@0;1&family=Patrick+Hand&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeApplier />
      <AuthProvider>
        <Shell>
          <Outlet />
        </Shell>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function ThemeApplier() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useSiteTheme(pathname);
  return null;
}
