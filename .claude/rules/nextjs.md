---
paths:
  - "src/**/*.ts"
  - "src/**/*.tsx"
---

# Next.js Code

## Imports

- Import from other folders with the `@/` alias (`@/` = `src/`), never `../`. Use `./` only for files in the same folder.

## Server and Client Components

- Server Components by default. Use `"use client"` only when really needed: state, effects, event handlers, browser APIs, or a library that requires it.
- Put `"use client"` on the smallest interactive leaf, never on a page or layout. Pass server-rendered content in as `children`.
- Pass Client Components only the fields they use, not whole API responses.
- `pulsoicon-react` has no `"use client"`: importing it directly in a Server Component breaks the build. Re-export icons from a client file.

## Data fetching

- Fetch in Server Components. Route Handlers are for calls from the browser; never `fetch` your own Route Handler from the server, call the shared function instead.
- Start independent requests together with `Promise.all`.
- Modules that use secrets or call external APIs import `server-only`. Never put a secret in a `NEXT_PUBLIC_` variable.

## Caching (`cacheComponents` is on)

- Cache shared data with `"use cache"` plus an explicit `cacheLife`. In a Route Handler, put it in a helper function, not in the handler body.
- Put request-time data (`params`, `searchParams`, `cookies()`, uncached fetches) under `<Suspense>`, as low in the tree as possible, with a fallback that keeps the layout size.
- Do not silence a blocking-route error with `export const instant = false`. Cache or stream instead.
- After a mutation: `updateTag(tag)` in a Server Action when the user must see the change at once, otherwise `revalidateTag(tag, "max")`.

## Routing

- Type props with the global `PageProps<"/route">`, `LayoutProps<"/route">` and `RouteContext<"/route">`. `params` and `searchParams` are promises: `await` them.
- Navigate with `<Link>`. Use `useRouter` only for navigation that does not come from a link.
- Use `proxy.ts`; `middleware.ts` is deprecated.

## Pages stay alive after navigation (`cacheComponents` is on)

Next.js hides the last 3 pages with `<Activity>` instead of unmounting them. State and DOM stay, effects are cleaned up, and everything measures 0.

- Reset state that must not survive leaving the page in a `useLayoutEffect` cleanup. Pause videos there too, or the sound goes on.
- In a `ResizeObserver`, ignore a size of 0. Otherwise the page changes height while hidden, and Back lands in the wrong place.
- No fixed `id` for `aria-labelledby` and similar: a hidden page can have the same one. Use `useId` or `aria-label`.
- Data that a list needs after Back must stay in TanStack Query: set `gcTime: Infinity`, because the default drops it after 5 minutes.

## Server Actions and Route Handlers

- Both are public endpoints: validate input and check permissions inside each one.

## Images, errors and metadata

- Use `next/image` with a size or aspect ratio. For the main above-the-fold image use `preload`; `priority` is deprecated.
- Call `notFound()` for missing data. Use `error.tsx` for route-level failures.
- Every page exports `metadata` or `generateMetadata`.
