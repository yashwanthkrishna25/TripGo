# 20-Point Application Security Checklist (`SECURITY.md`)

1. **Keep secret API keys out of Git** — Runtime keys live only in gitignored `.env.local`; `.env.example` holds empty placeholders.
2. **Keep `.env` files private** — `.gitignore` ignores `*.local`.
3. **No hardcoded secrets in source code** — Services read strictly from `import.meta.env.VITE_*`.
4. **Rotate exposed keys cleanly** — Key values are isolated from committed code for immediate rotation.
5. **Authorize every request** — Protected Admin & Customer actions verify active user session and role.
6. **Verify IDs, roles & prices server-side / in Firestore rules** — `firestore.rules` enforces `userId == request.auth.uid` and `isAdmin()`.
7. **Keep each user's data separate** — Customer trips, chats, and bookings are scoped to `customerId` / `userId`.
8. **Lock down database & storage** — `users`, `AITrips`, `hotels`, and `bookings` enforce role-based read/write rules.
9. **Protect Admin actions** — Admin routes (`/admin`) and hotel mutations check `user.role === 'admin'`.
10. **Test login, logout & password reset** — Firebase Auth handles Google Sign-In, Email/Password, and Password Reset.
11. **Rate-limit login & AI requests** — Client-side rate limiter guards against brute-force logins (6 attempts / 60s).
12. **Cap AI usage & token budgets** — Requests bound `max_tokens` and trim chat history windows.
13. **Validate all user inputs** — Origin, destination, days (`1–14`), positive budget, phone, and email validated prior to execution.
14. **Use parameterized Firestore queries** — All reads use `where()` / `doc()` references (zero raw query interpolation).
15. **Escape / sanitize user content** — React JSX renders escaped text without `dangerouslySetInnerHTML`.
16. **Restrict upload types & sizes** — Avatar & Vision AI image uploads strictly allow `image/jpeg`, `image/png`, `image/webp` under 5 MB.
17. **Verify payments & settlement states** — YouPI PG flow distinguishes `OBSERVED_SUCCESS` (`NOT_RECONCILED`) from `RECONCILED` with SHA-256 verification digest.
18. **Redact secrets in logs** — Console warnings never print API keys or user passwords.
19. **Resilient backup persistence** — Local fallback ledger prevents data loss during transient Firestore permission/network errors.
20. **Cross-user & anonymous access isolation** — Unauthenticated visitors cannot mutate trips, bookings, or Admin settings.
