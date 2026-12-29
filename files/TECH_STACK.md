# Tech Stack

| Area | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Design System & UI | Tailwind CSS v4 (60% Warm Ivory / 30% Carbon Charcoal / 10% Burnt Vermilion `#D94E1F` OKLCH tokens), `Syne` + `DM Sans` + `JetBrains Mono` + `Hind Siliguri`, Lucide icons, Sonner toasts, GSAP + ScrollTrigger + Lenis |
| Charts | Recharts (Admin Business Analytics) |
| Languages | next-intl v4 (English & Bangla) |
| Maps & Routing | Leaflet + OpenStreetMap (Nominatim search/reverse, OSRM polylines) |
| Database | PostgreSQL 18 + Drizzle ORM (`pg`) |
| Cache & Rate Limit | Redis (`ioredis`) with graceful fallback |
| Validation | Zod |
| Auth | Phone OTP + session cookie |
| SMS | Local SMS provider |
| Payments | Stripe Checkout & Webhooks (`stripe` SDK) + Demo Mobile Wallets (bKash/Nagad/Rocket) |
| Files | S3-compatible private storage |
| Testing | Vitest, Playwright |

## Hosting
**Now (demo):** Vercel Hobby or Render free. Vercel Hobby is non-commercial only and limits cron frequency; Render free sleeps when idle. Use a paid or commercial-friendly plan once you take real bookings.

**Later (cPanel):** confirm Node.js app support, a compatible Node version, PostgreSQL access (local or managed e.g. Neon/Supabase over port 5432), cron jobs and enough memory. Build with `output: "standalone"` and upload the build, including `public` and `.next/static`.

## Environment variables
`DATABASE_URL`, `REDIS_URL`, `SESSION_SECRET`, `APP_URL`, `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `SMS_API_KEY`, `STORAGE_ENDPOINT`, `STORAGE_KEY`, `STORAGE_SECRET`, `STORAGE_BUCKET`, `CRON_SECRET`
