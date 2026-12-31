# EqubOS (core version)
1. `npm install`
2. Create a project at supabase.com.
3. Copy `.env.example` to `.env`; add the project URL and anon key (never the service role key).
4. In the Supabase SQL Editor, run `supabase/migrations/001_init.sql`, then `002_hardening_payouts.sql` (only 002 if you already ran 001).
5. Demo data: register in the app, confirm the email, edit the email in `supabase/seed.sql`, run it.
6. `npm run dev`

Demo members: register extra accounts, then add them by email as organizer.

## Change report
Fixed: organizers could directly write, alter or delete payouts; officers could set contribution date and status; database functions were not restricted from anonymous callers; payouts created no transaction.
Added: payout rotation (join order) and mark-as-paid, dashboard with chart and transactions, profile with language setting, updated_at triggers.
Tested: TypeScript and production build; both migrations and a permission scenario on local PostgreSQL 16 with a stand-in for Supabase auth.
Not tested: real Supabase, sign-up emails, the screens in a browser.

## Remaining
Notifications, announcements, separate settings page, password reset, removing members or changing roles, editing/deleting groups and records, filtering/sorting/pagination, member-specific dashboard, Zod/React Hook Form/Zustand, code splitting (bundle is over 500 kB). Organizers can learn whether an email is registered by trying to add it.
