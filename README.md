# AI Marketing Assistant (Nuxt 3)

> **Goal (10 weeks):** Reach **20 paying users @ $29/mo = $580 MRR** → **$500+ profit** to pass the semester.  
> **Rule:** Ship the MVP fast (AI captions → calendar → export pack → simple analytics) and sell immediately.

---

## 🔭 Product Vision
An **AI-powered marketing co‑pilot** for small businesses that:
- **Generates** on-brand captions, images ideas, and hashtags.
- **Plans** a weekly/monthly **content calendar** (drag & drop).
- **Exports** a ready-to-post pack (**ZIP/CSV/ICS reminders**) or (later) **auto-posts** via provider APIs.
- Gives **simple analytics** (posts created, clicks, basic best-times heuristics).
- Charges **$29/mo (Basic)**, **$49/mo (Pro)** with **7-day trial**.

**MVP scope (v1):**
- AI caption & hashtag generator (5 niche templates: gym, restaurant, real estate, salon, ecommerce).
- Calendar view + drag & drop.
- Export pack: ZIP (txt + images), CSV (schedule), ICS (reminders).
- Simple dashboard: posts/week, clicks (via short links).
- Stripe Checkout + Billing (trial, subscription, portal).

**Defer (v1.5+):**
- Auto-posting (Buffer / Meta Graph / LinkedIn APIs).
- Advanced analytics, multi-language, team seats.

---

## 🧱 Tech Stack
- **Frontend:** Nuxt 3 (Vue 3 + Vite), TypeScript, Pinia, VueUse, Tailwind CSS.
- **Backend:** Nuxt server routes (Nitro) on Vercel.
- **Database & Auth:** Supabase (Postgres + Auth).
- **Payments:** Stripe Billing (Checkout + webhooks).
- **AI:** LLM API for text (captions/hashtags/image ideas). Optional image API.
- **File storage:** Supabase Storage (export packs) or object storage (S3).
- **Jobs/Cron:** Vercel Cron or Supabase cron.
- **Email:** Resend/SendGrid (welcome, trial nudges, weekly digest).
- **Analytics:** Plausible (site) + app events (DB).
- **Monitoring:** Sentry.

---

## 🗂️ Monorepo Structure (proposed)
```
/apps/web              # Nuxt 3 app (frontend + server routes)
/packages/ui           # Shared UI components (Tailwind + HeadlessUI)
/packages/core         # Core services (LLM, stripe, storage, short-links)
/packages/schemas      # Zod schemas & types
```

> Start simple if you prefer: **single Nuxt app** in `/apps/web` and add packages later.

---

## 🚀 Getting Started (Local)

### 1) Prereqs
- Node 18+ (LTS)
- pnpm (recommended) or npm
- Accounts: Supabase, Stripe, Sentry, Plausible (optional), Resend/SendGrid

### 2) Create Nuxt app
```bash
pnpm dlx nuxi@latest init apps/web
cd apps/web
pnpm install
pnpm add -D typescript @types/node eslint prettier eslint-plugin-vue @nuxtjs/tailwindcss
pnpm add @supabase/supabase-js @stripe/stripe-js stripe zod nanoid dayjs
pnpm add @sentry/vue @sentry/tracing @sentry/browser
pnpm add @pinia/nuxt @vueuse/nuxt
```

Enable modules in `nuxt.config.ts`:
```ts
export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss', '@pinia/nuxt', '@vueuse/nuxt'],
  runtimeConfig: {
    stripeSecret: '',
    supabaseServiceRole: '',
    aiApiKey: '',
    public: {
      siteUrl: '',
      supabaseUrl: '',
      supabaseAnonKey: '',
      stripePublic: '',
      plausibleDomain: ''
    }
  }
})
```

### 3) Tailwind setup
```bash
pnpm dlx tailwindcss init -p
```
Add Tailwind to `assets/css/tailwind.css` and import in `app.vue`.

### 4) Env Vars
Create `.env` (local) and **Vercel project env** later.

```
# Public
NUXT_PUBLIC_SITE_URL=http://localhost:3000
NUXT_PUBLIC_SUPABASE_URL=...
NUXT_PUBLIC_SUPABASE_ANON_KEY=...
NUXT_PUBLIC_STRIPE_PUBLIC=pk_test_...
NUXT_PUBLIC_PLAUSIBLE_DOMAIN=ai-marketing.local

# Private (server runtime)
NUXT_STRIPE_SECRET=sk_test_...
NUXT_SUPABASE_SERVICE_ROLE=...
NUXT_AI_API_KEY=...
RESEND_API_KEY=...          # or SENDGRID_API_KEY
SENTRY_DSN=...
```

### 5) Supabase
- Create project → get `url`, `anon`, `service_role`.
- SQL tables (first pass):
```sql
create table orgs(
  id uuid primary key default gen_random_uuid(),
  name text,
  plan text default 'trial',
  created_at timestamptz default now()
);

create table users(
  id uuid primary key,
  email text unique,
  org_id uuid references orgs(id),
  created_at timestamptz default now()
);

create table templates(
  id uuid primary key default gen_random_uuid(),
  org_id uuid references orgs(id),
  niche text, tone text, prompt text, variables jsonb,
  created_at timestamptz default now()
);

create table posts(
  id uuid primary key default gen_random_uuid(),
  org_id uuid references orgs(id),
  channel text, title text, caption text, media_url text,
  status text, scheduled_at timestamptz, published_at timestamptz,
  created_at timestamptz default now()
);

create table short_links(
  id uuid primary key default gen_random_uuid(),
  org_id uuid references orgs(id),
  slug text unique, destination_url text, clicks int default 0,
  created_at timestamptz default now()
);

create table subscriptions(
  org_id uuid primary key references orgs(id),
  stripe_customer_id text, stripe_sub_id text,
  plan text, status text, current_period_end timestamptz
);

create table events(
  id uuid primary key default gen_random_uuid(),
  org_id uuid references orgs(id),
  user_id uuid, type text, meta jsonb,
  created_at timestamptz default now()
);
```

### 6) Stripe (Billing)
- Create **Products/Prices**: `basic_monthly` ($29), `pro_monthly` ($49).
- Server route: `POST /api/checkout` → creates Checkout session.
- Webhook: `/api/stripe/webhook` → upsert `subscriptions` by `customer/sub id`.
- Billing portal: link in `/account`.

### 7) AI (LLM) service
Create a composable/service `packages/core/ai.ts`:
- `generateCaptions({ niche, tone, audience, offer, platform, language })`
- `generateHashtags({ niche, location, language, limit })`
- `generateWeeklyPlan({ niche, offers, platforms })`

Return **5 caption options**, **10 hashtags**, **3 image ideas** per request.

### 8) Calendar & Export
- UI: weekly/month view, drag & drop (use a light Vue calendar lib or build simple grid).
- Export pack: server route zips:
  - `/YYYY-MM-DD_channel_caption.txt` (plain text)
  - `/images/…` (optional)
  - `schedule.csv` (date, time, channel, caption, media)
  - `reminders.ics` (VEVENT entries)
- Short links: `/go/:slug` route increments `clicks` and redirects.

### 9) Emails
- Resend/SendGrid transactional templates:
  - Welcome, trial D5 nudge, trial D7 convert, weekly digest.

### 10) Deploy
```bash
pnpm dev    # local
pnpm build
pnpm start
```
Connect GitHub → Vercel → automatic deploys on `main`.

---

## 🧭 Week-by-Week Roadmap (high level)
- **W1:** Repo, Nuxt, Tailwind, Supabase, Stripe products, landing + waitlist.
- **W2:** AI generator UI + save posts.
- **W3:** Calendar + export ZIP/CSV/ICS + short links.
- **W4:** Billing + webhooks + onboarding emails. **Private beta (5 testers).**
- **W5–6:** First paid users (close 5–10) + testimonials.
- **W7–8:** QoL + Pro plan + outreach (20/wk).
- **W9:** Optional auto-posting (Buffer/Meta/LinkedIn).
- **W10:** $500+ profit & final report.

---

## ✅ Definition of Done (MVP)
- User signs up → creates first AI post in < 5 minutes.
- Can build a **7-day content plan** and **export** it.
- Can pay and manage subscription.
- Dashboard shows activity and link clicks.

---

## 🧪 QA Checklist
- [ ] First post in under 5 min (empty state → demo data).
- [ ] Export pack downloads and opens.
- [ ] Stripe trial → active → cancel → portal works.
- [ ] Short links count clicks.
- [ ] Error boundaries + Sentry capture.

---

## 🔐 Compliance & Safety
- Clear Privacy & Terms pages.
- Users own/publish their content; we provide tooling.
- OAuth for socials (when added). No storing user passwords.
- Data deletion on request.

---

## 🧰 Scripts
```bash
pnpm dev     # local dev
pnpm build   # build
pnpm start   # run production
pnpm lint    # eslint
```

---

## 🤝 Contributing (Team of One style)
- Work in small PRs; merge daily.
- Protect the MVP scope; say “no” often.
- Every feature must help hit **20 users @ $29** in 10 weeks.

---

## 📜 License
Copyright © 2025 Carlos Hernández. All rights reserved.
