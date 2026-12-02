# BURSHTYN AWARDS

Starter website connected to the Supabase project URL and public publishable key supplied in the chat.

## Important
- The `sb_publishable_...` key is intended for browser use with Row Level Security enabled.
- Never put an `sb_secret_...` or service-role key in frontend code or share it.
- Before testing votes, run `supabase-fix.sql` in Supabase SQL Editor.
- Email provider must be enabled in Supabase Authentication.
- Email confirmation may be enabled; users may need to confirm their email before signing in.
- This starter currently supports account signup/login and one vote per account per category.
- It does not yet include nominee photos, public vote totals, admin editing, or a deployed public URL.

## Run locally
1. Install Node.js on a computer.
2. Extract this ZIP.
3. Open a terminal in the extracted folder.
4. Run `npm install`
5. Run `npm run dev`
6. Open the local URL printed by Vite.

## Publish
Upload the project to a GitHub repository, then import that repository into Vercel. Use the Vite framework preset and deploy. After deployment, set the resulting HTTPS URL as the Supabase Site URL and add it to Authentication > URL Configuration > Redirect URLs.

A phone-only workflow is possible but easier with a computer. Do not share account passwords or secret keys.
