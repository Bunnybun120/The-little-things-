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
import { AuthProvider } from "../lib/auth";
import { Shell } from "../components/app/Shell";
import { Toaster } from "../components/ui/sonner";
import { useSiteTheme } from "../lib/theme";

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
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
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
      {
        rel: "stylesheet",
        href: appCss,
      },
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
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var raw=localStorage.getItem("little-things-theme-cache");if(!raw)return;var d=JSON.parse(raw);var p=location.pathname;var key=p.indexOf("/romantic")===0?"romantic":p.indexOf("/friendship")===0?"friendship":p.indexOf("/jar")===0?"jar":p.indexOf("/bonus-game")===0?"bonus":"home";var c=(d.pagePalettes&&d.pagePalettes[key])||d.palette;if(!c)return;var r=document.documentElement.style;var set=function(k,v){if(typeof v==="string")r.setProperty(k,v)};set("--background",c.paper);set("--foreground",c.ink);set("--primary",c.rose);set("--primary-foreground",c.paper);set("--rose",c.rose);set("--berry",c.berry);set("--gold",c.gold);set("--card","color-mix(in srgb, "+c.paper+" 94%, "+c.rose+")");set("--card-foreground",c.ink);set("--popover","color-mix(in srgb, "+c.paper+" 96%, "+c.rose+")");set("--popover-foreground",c.ink);set("--secondary","color-mix(in srgb, "+c.paper+" 82%, "+c.rose+")");set("--secondary-foreground",c.berry);set("--muted","color-mix(in srgb, "+c.paper+" 90%, "+c.ink+")");set("--muted-foreground","color-mix(in srgb, "+c.ink+" 70%, "+c.paper+")");set("--accent","color-mix(in srgb, "+c.paper+" 82%, "+c.gold+")");set("--accent-foreground",c.berry);set("--border","color-mix(in srgb, "+c.paper+" 76%, "+c.ink+")");set("--input","color-mix(in srgb, "+c.paper+" 72%, "+c.ink+")");set("--ring",c.rose);set("--sidebar","color-mix(in srgb, "+c.paper+" 88%, "+c.rose+")");set("--sidebar-foreground",c.ink);set("--sidebar-primary",c.rose);set("--sidebar-primary-foreground",c.paper);set("--sidebar-accent","color-mix(in srgb, "+c.paper+" 92%, "+c.gold+")");set("--sidebar-accent-foreground",c.berry);set("--sidebar-border","color-mix(in srgb, "+c.paper+" 76%, "+c.ink+")");set("--sidebar-ring",c.rose);set("--blush","color-mix(in srgb, "+c.paper+" 84%, "+c.rose+")");set("--rosewater","color-mix(in srgb, "+c.paper+" 78%, "+c.rose+")");set("--petal","color-mix(in srgb, "+c.paper+" 70%, "+c.rose+")");set("--lavender","color-mix(in srgb, "+c.paper+" 84%, "+c.berry+")");set("--mauve",c.berry);set("--peach","color-mix(in srgb, "+c.paper+" 80%, "+c.gold+")");set("--champagne","color-mix(in srgb, "+c.paper+" 78%, "+c.gold+")");set("--champagne-ink",c.berry);set("--sage","color-mix(in srgb, "+c.paper+" 84%, "+c.ink+")");set("--sage-ink",c.ink);set("--lace","color-mix(in srgb, "+c.paper+" 90%, "+c.gold+")");set("--dot","color-mix(in srgb, "+c.paper+" 82%, "+c.rose+")");set("--shadow-soft","0 14px 36px -12px color-mix(in srgb, "+c.berry+" 22%, transparent), 0 2px 0 color-mix(in srgb, "+c.gold+" 12%, transparent)");var map={surface:["--surface","--card"],surfaceAlt:["--surface-alt","--secondary"],surfaceRaised:["--surface-raised","--popover"],border:["--theme-border","--border"],muted:["--theme-muted","--muted"],mutedInk:["--theme-muted-ink","--muted-foreground"],accent:["--theme-accent","--accent"],accentInk:["--theme-accent-ink","--accent-foreground"],button:["--theme-button","--primary"],buttonInk:["--theme-button-ink","--primary-foreground"],link:["--theme-link"],input:["--theme-input","--input"],inputInk:["--theme-input-ink"],romanticBubble:["--theme-romantic-bubble"],friendshipBubble:["--theme-friendship-bubble"],replyBubble:["--theme-reply-bubble"],decorative:["--theme-decorative","--gold"],overlay:["--theme-overlay"],shadow:["--theme-shadow"]};Object.keys(map).forEach(function(k){var v=d.themeTokens&&d.themeTokens[k];if(/^#[0-9a-f]{6}$/i.test(v||""))map[k].forEach(function(name){set(name,v)})});document.documentElement.dataset.themeReady="true"}catch(e){}})();` }} />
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
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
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
