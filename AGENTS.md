<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Base44 dev environment

This is a frontend-only TanStack Start app (Vite + React 19, SSR via nitro) managed with
Bun. No backend, database, or external services — no secrets required to boot.

- Run: `docker compose -f docker-compose.base44.yml up -d` (uses `oven/bun:1.2`, bind-mounts
  the source, runs `bun install && bun run dev`). The preview is on host port 3000.
- `vite.config.ts` sets `vite.server.allowedHosts = true` so the Base44 preview's external
  hostname (which changes whenever the environment is recreated) is accepted by Vite.
- The `@lovable.dev/vite-tanstack-config` `defineConfig` only forces host/port 8080 when it
  detects Lovable sandbox mode (`LOVABLE_SANDBOX=1` / `DEV_SERVER__PROJECT_PATH`), which is
  NOT set here — so the CLI `--host 0.0.0.0 --port 3000` in the compose command wins.
- Verify: `curl -sf -H "Host: external-preview.example.com" http://localhost:3000/` must
  return the app HTML (HTTP 200), not a 403 "Blocked request".
