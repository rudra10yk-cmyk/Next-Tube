# NextTube setup

1. **Install Node.js** (the LTS version) from nodejs.org. It runs the app on your computer.
2. **Create a Supabase project** at supabase.com. This is your database, login system and video storage.
3. **Build the database.** Open SQL Editor, paste all of `schema.sql`, press Run (once).
4. **Connect the app.** Copy `.env.example` to `.env`. Paste your Project URL and anon/publishable key from the project's API settings. Never use the secret/service_role key.
5. **Login settings.** In Authentication, turn off "Confirm email" while testing. Before public launch, add your own email sender (SMTP) and turn it back on.
6. **Run it.** In this folder type `npm install`, then `npm run dev`, and open the link shown.
7. **Make yourself admin.** Sign up in the app, then run in SQL Editor (with your email):
   `update profiles set is_admin=true where id=(select id from auth.users where email='you@example.com');`
8. **Test.** Upload a short MP4, then like, comment, subscribe and report it from a second account.
9. **Put it online.** Push the folder to GitHub, import it into Vercel or Netlify, add the two `.env` values there, and deploy. Then set that web address as the Site URL in Supabase Authentication.

## Free-tier limits
50 MB per video, 1 GB of video storage, limited monthly downloads, and projects pause after a week without activity. When you grow, move videos to a streaming service (such as Cloudflare Stream, Mux or Bunny Stream), which adjusts quality to each viewer's connection.

## Before a real public launch
Add password reset, terms of use, a privacy policy, a copyright complaint process and spam protection (CAPTCHA). Hidden videos disappear from the site, but anyone with the direct file link can still open it: use Delete for illegal or harmful content.
