# Contributing

Thanks for helping. Bug reports and small, focused pull requests are welcome.

## Run it

```sh
npm install
npm run dev
```

## Before you open a pull request

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

- Keep the counting rules in `src/lib/` pure and covered by tests in `src/lib/*.test.ts`.
- UI lives in `src/components/`. Keep fields labelled and everything usable by keyboard.
- The tool must stay fully in the browser: no network calls, analytics or cookies.

Open the pull request against `main` with a short note on what changed and why.
