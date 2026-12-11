# InkSpace — Full-featured editorial blog

InkSpace is a Next.js 16 + TypeScript + Tailwind CSS + Supabase blogging platform. It includes a responsive editorial homepage, article listing and detail pages, search, category and tag taxonomy, Supabase Auth, contributor dashboard, draft/submission workflow, registered-user comments with moderation, newsletter subscriptions, and protected editorial dashboard.

## 1. Requirements
- Node.js 20.9+ (Node 22 LTS recommended)
- npm
- Supabase project

## 2. Install
```bash
npm install
cp .env.example .env.local
```
Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`. The Supabase publishable key (or legacy anon key) is safe for browser use when RLS is correctly configured. Never put a service-role key in a `NEXT_PUBLIC_` variable or commit `.env.local`.

## 3. Database
Open Supabase → SQL Editor and run `supabase/migrations/0001_initial_schema.sql` once in your new project. This creates tables, indexes, triggers, RLS policies and starter categories.

## 4. Run locally
```bash
npm run dev
```
Open http://localhost:3000.

## 5. First administrator
New signups receive the `contributor` role only. Do not expose role assignment in the public UI. After registering your own account, use the Supabase SQL Editor to promote that account by its Auth user UUID:
```sql
insert into public.user_roles (user_id, role)
values ('YOUR_AUTH_USER_UUID', 'admin')
on conflict do nothing;
```
Find the UUID in Supabase → Authentication → Users. Keep administrator provisioning restricted to the project owner.

## 6. Deploy to Vercel
1. Push this project to a private or public GitHub repository.
2. Import that repository at https://vercel.com/new.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` in Vercel project environment variables.
4. Set `NEXT_PUBLIC_SITE_URL` to the deployed HTTPS domain.
5. Deploy. In Supabase → Authentication → URL Configuration, set the Site URL to the deployed domain and add both local and production callback URLs as appropriate.

## Feature notes
- Article creation supports draft and pending editorial-review states. Only editors/admins should publish pending content.
- Comments are created by authenticated users and remain hidden until approved by an editor/admin.
- Newsletter emails are stored in Supabase; an email delivery provider is not configured in this starter.
- Search currently searches published article title and excerpt.
- Article body uses plain text paragraphs.
- Upload storage policies and an in-app moderation/publishing action are not enabled by default; configure them before using the platform with public contributors.

## Commands
`npm run dev` — local development
`npm run build` — production build
`npm run start` — production server
`npm run lint` — lint source files
