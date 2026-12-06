# Debate Hub — client integration

This client uses the warm terracotta/charcoal design from Debate Hub 1.1, adapted to the API in the collaborator's current repository. The server and root package files have not been changed.

## Run from the repository root (PowerShell)

```powershell
npm install
npm install --prefix client
npm install --prefix server
Copy-Item client/.env.example client/.env
```

If `client/.env` already exists, keep it and confirm `VITE_API_URL=http://localhost:5000/api` and `VITE_SOCKET_URL=http://localhost:5000`. Configure the existing `server/.env` according to `server/.env.example` (MongoDB Atlas URI, client URL, JWT secrets); never commit it. Existing Atlas credentials can be reused privately. Atlas or a replica set is required for transactions. Do not use the old 1.1 seed command: this server seeds Daily Debates only.

```powershell
npm run seed:daily --prefix server
npm run dev
```

Open http://localhost:5173. Use Register to create an account, then sign in with its email/password. Existing users may work if their records are compatible; this package does not create demo accounts or migrate the old database. For isolation, use a fresh database name on your existing Atlas cluster unless your team already has a shared development database.

## Implemented client flows

- Authentication: in-memory access token, HttpOnly refresh cookie, single-flight refresh, protected routes and logout.
- Dashboard, daily debate/archive, search/filter/sort/pagination, create and scheduled creator-only edit/delete.
- Arena: stance selection, participants, arguments, support/challenge replies, expandable tree and paginated list, sources, ownership and phase controls.
- Helpful/unhelpful voting; one initial and final opinion per phase; results, opinion shifts and best argument.
- Profiles, avatar URL settings, reputation history, leaderboard tabs, daily streaks.
- Argument reports and admin review (review does not delete content).
- Shared Socket.IO connection and REST-backed TanStack Query cache invalidation; periodic phase polling.
- Responsive layout, dark/light mode, loading/error/empty states.

The current backend has no endpoints for generic Reddit posts, bookmarks, media file uploads, following or standalone notifications. These are intentionally not simulated. Avatar URLs and argument source URLs are supported. All application content is rendered as text.

## Local verification checklist

1. `npm run build --prefix client`.
2. Check `http://localhost:5000/api/health` for connected database.
3. Register and sign in; reload to verify session restoration. Sign out and verify protected routes redirect.
4. Create an immediate community debate; join, submit an argument with evidence; use another account to reply and vote. Verify owner/phase restrictions.
5. Create a scheduled debate and test editing/deleting it before it starts.
6. Use short voting/end times in a test debate; submit initial and final opinions; inspect results after completion. At least three decisive votes are needed for a winner.
7. Check profile, reputation and leaderboard after server finalization; open two browsers to test live updates.
8. Report an argument from a different account; review it with an already authorized administrator.
9. Verify both themes and a narrow/mobile viewport.

The creation environment could not reach the npm registry or a MongoDB instance. Source transpilation and unchanged-server comparison were performed, not a live build or end-to-end test.
