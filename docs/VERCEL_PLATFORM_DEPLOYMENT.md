# BugForge platform Vercel configuration

This is the configuration checklist for the main BugForge platform. The main platform is **not deployed by this change**. Local `.env.local` files and localhost values in the development example remain unchanged.

## Practice application URLs

All platform links resolve from `src/lib/workspace/practice-apps.ts`, including the playground, assignment launches, baseline buggy apps, fixed-release launch links, and retest/regression links. A production Next.js build uses these production defaults unless a public URL environment variable overrides them:

| Variable | Production value |
| --- | --- |
| `NEXT_PUBLIC_SHOPFLOW_URL` | `https://shop-flow-delta-self.vercel.app` |
| `NEXT_PUBLIC_TRIPDESK_URL` | `https://trip-desk-lovat.vercel.app` |
| `NEXT_PUBLIC_FINDESK_URL` | `https://fin-desk-livid.vercel.app` |

Set the three values above in the **Production** environment of the main platform's Vercel project. Set them for Preview too if preview deployments should launch these shared practice apps. The variables are public URLs and are safe to include in the browser bundle. Development continues to use `http://localhost:3001`, `:3002`, and `:3003` through `apps/platform/.env.local` or `.env.example`.

## Main platform Vercel environment variables

Configure these in Vercel Project Settings → Environment Variables. Do not paste secret values into this document or source control.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key used by browser and server clients. This is the public key; database access still depends on RLS. |
| `NEXT_PUBLIC_SHOPFLOW_URL` | Recommended | ShopFlow production origin above. |
| `NEXT_PUBLIC_TRIPDESK_URL` | Recommended | TripDesk production origin above. |
| `NEXT_PUBLIC_FINDESK_URL` | Recommended | FinDesk production origin above. |
| `LLM_PROVIDER` | Yes for Groq | Keep `groq` to preserve the working provider selection. |
| `GROQ_API_KEY` | Yes for Groq | Existing server-only Groq credential. Store only in Vercel's encrypted environment settings. |
| `GROQ_MODEL` | Optional | Current configured model is `openai/gpt-oss-20b`; set explicitly to preserve it. |
| `GROQ_TIMEOUT_MS` | Optional | Current configured timeout is `12000`. |
| `GROQ_BACKUP_API_KEY_1` | No | Optional backup remains pending; do not add it until intentionally configured. |

`GROQ_API_KEY` and the optional backup key must not use a `NEXT_PUBLIC_` prefix. The Supabase service role key is not used by the platform runtime configuration inspected here and must not be added to the client environment.

## Practice app Vercel environment variables

Set these separately in each practice app's Vercel project (ShopFlow, TripDesk, and FinDesk):

| Variable | Required | Purpose |
| --- | --- | --- |
| `BUGFORGE_PLATFORM_URL` | Yes for authorized fixed releases | The final HTTPS origin of the deployed main BugForge platform. This value is not known until the main platform deployment has a stable domain. |
| `BUGFORGE_RELEASE_COOKIE_SECRET` | Yes for authorized fixed releases | A unique, cryptographically random secret of at least 32 characters for that app. Generate and store a different value per application; never share or commit it. |

Each practice app's current `.env.example` continues to use `http://localhost:3000` for local development. Keep its existing local secret in `.env.local`; configure the production URL and independently generated cookie secret only in that app's Vercel project. Changing a cookie secret invalidates release cookies signed with the previous value.

## Supabase Auth configuration

After the main platform receives its stable production domain:

1. Set Supabase Auth **Site URL** to the main BugForge HTTPS origin.
2. Add the exact production callback URL, `<main-origin>/auth/callback`, to the allowed redirect URLs.
3. Keep `http://localhost:3000/auth/callback` for local development.
4. If Vercel Preview auth is needed, add only the intended preview origins or a carefully scoped preview pattern. Do not permit arbitrary external redirect destinations.

Registration and password recovery derive their callback origin from the active platform request, so the production origin must be allowed by Supabase. There is no Google OAuth configuration; email/password remains the selected method.

## Cross-origin launch and session notes

- Platform-to-practice launch is a normal top-level HTTPS navigation. The public practice app URLs do not share the BugForge Supabase session.
- Fixed releases use a short-lived, one-use handoff. The practice app exchanges it with BugForge from its server route, then sets its own `HttpOnly`, `Secure` (on HTTPS), `SameSite=Lax` release cookie on its own origin.
- The handoff exchange is server-to-server, so browser CORS is not required for this path. Practice app APIs are same-origin to each app. Do not add permissive CORS headers or expose release-cookie secrets to the browser.
- Browser local storage remains isolated by each application's origin. Supabase auth cookies remain scoped to the platform origin.
- The practice app server must be able to reach the main platform's `/api/release-handoff/exchange` endpoint over HTTPS. Vercel functions provide outbound HTTPS; verify the configured platform domain is reachable before testing fixed-release launches.

## Build and repository deployment notes

The monorepo's root `build`, `lint`, and `typecheck` scripts target `@bugforge/platform`. Configure the Vercel project against the monorepo and ensure its install/build process runs with the root npm workspace lockfile and workspace dependencies available. Practice apps remain separate Vercel projects backed by their existing Git submodules.

Do not deploy the main platform until the stable platform domain is known and the three practice app Vercel projects have the matching `BUGFORGE_PLATFORM_URL` plus separate release-cookie secrets. The implementation and configuration list here do not claim live production auth, Groq, CORS, or release handoff verification.
