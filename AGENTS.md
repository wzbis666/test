# Repository Guidelines

## Project Structure & Module Organization

`src/main.tsx` mounts the React application, while `src/App.tsx` coordinates the primary UI. Reusable interface code is grouped by feature under `src/components/`; larger components keep their `.tsx` file beside a `.module.css` stylesheet. Shared state belongs in `src/context/`, reusable hooks in `src/hooks/`, domain types in `src/types/`, and pure helpers in `src/utils/`. Global tokens and resets are in `src/styles/global.css`. Static images and the web manifest live in `public/`.

## Build, Test, and Development Commands

```bash
npm ci          # Install the exact versions in package-lock.json
npm run dev     # Start the Vite development server
npm test        # Run the Vitest unit suite once
npm run lint    # Run oxlint across the project
npm run build   # Type-check with tsc, then create dist/
npm run preview # Serve the production build locally
```

Before submitting changes, run `npm test`, `npm run lint`, and `npm run build`.

## Coding Style & Naming Conventions

Use TypeScript and React functional components. Follow the existing style: two-space indentation, single quotes, semicolons, and explicit type-only imports (`import type { Event } ...`). Name components and their directories in PascalCase (`EventModal/EventModal.tsx`), hooks with a `use` prefix (`useEvents.ts`), and utilities in lowercase camelCase (`recurrence.ts`). Keep component styles in CSS Modules and reuse variables from `global.css`. Prefer small pure helpers for dates, recurrence, parsing, and IDs.

## Testing Guidelines

Vitest covers pure domain utilities. Colocate tests as `*.test.ts` or `*.test.tsx`, and add a regression case for every parsing, date-boundary, or recurrence bug. Manually verify affected day, week, and month views, including event creation/editing, local-storage persistence, responsive layouts, keyboard navigation, and notifications when relevant.

## Commit & Pull Request Guidelines

Recent commits use short conventional prefixes such as `feat:`, `fix:`, and `rename:`. Keep commits imperative and focused, for example `fix: preserve recurring event dates`. Pull requests should summarize user-visible behavior, list validation performed, link the relevant issue or requirement, and include screenshots for UI changes. Do not commit generated `dist/` output or local environment files.
