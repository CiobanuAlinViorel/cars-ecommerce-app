<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Verification

- Run client commands from this directory: `npm run lint`, `npm run typecheck`, `npm run build`, and `npm run test:e2e`.
- Browser tests expect the frontend at `http://localhost:3000` and a running API with vehicle listings. Set `E2E_BASE_URL` to test a different frontend port.
- The Playwright suite reads catalogue data but mocks account creation, authentication, checkout, and inventory/order mutations. A default request guard blocks unmocked browser writes. Do not replace these mocks with real purchases or inventory changes.
- Accessibility tests cover desktop and narrow-screen layouts with axe. They exclude the Next.js development toolbar, not application content.
- Scope alert assertions to the main content: Next.js also renders a route announcer with `role="alert"`. Use visible or role-based locators when navigating, since inactive route content can remain mounted.

## Framework and data notes

- This Next.js version passes `retry` to route error boundaries, not `reset`.
- Tailwind is already processed through the Turbopack loader in `next.config.ts`; a second CSS processing configuration is unnecessary.
- The bundled Manrope font is variable, with a weight range of 200–800.
- `../server/src/data/seed.js` deletes existing users and products before seeding. Never use it to synchronize populated databases. Compare data first and get explicit approval before cloud writes or destructive changes.

## Git layout

- The application root (`..` from this directory) is the only Git repository. Client, server, documentation, and assets are tracked together as ordinary files.
- Do not initialize nested repositories in `client` or `server`.
