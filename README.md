# Lennox's Focus Program

A simple app for a 12-week home focus program: daily slow-movement exercises (based on Sally Goddard Blythe / INPP reflex work and A. Jean Ayres sensory integration), a sensory diet, a homework routine with a focus timer, and weekly progress tracking.

**It is educational, not a diagnosis.** See "When to get a professional evaluation" inside the app.

## What it does

- **Today:** the right phase for the current week, a guided kid mode (one big card at a time, timers, tap counters, stars, belly breaths at the end), healthy-basics checklist, daily note.
- **Homework:** a visual countdown timer (15 or 20 min work, 4 min movement breaks), a task list, and the step-by-step routine.
- **Senses:** sensory diet ideas for each part of the day, tap to mark done.
- **Progress:** weekly check-in (1 to 5 ratings, sleep, balance, superman hold), automatic count of days done, a chart, and a CSV download to bring to appointments.
- **More:** observation checklist and movement screens (week 0, 4, 8, 12, with comparison), how the program works, when to get help, settings, backup and restore.

By default everything is saved only in the browser on the device you use. Cloud sync with Supabase is optional (see below). Use **More → Settings → Download backup** now and then.

## Put it online for free (GitHub Pages)

1. In this repository on GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and press **Save**.
3. Wait a minute or two. The page shows the link, like `https://YOUR-NAME.github.io/lennox-focus-app/`.
4. Open that link on the phone or tablet you will use. To get an app icon: on iPhone/iPad tap **Share → Add to Home Screen**; on Android tap the **⋮ menu → Add to Home screen** (or **Install app**).

## Cloud sync with Supabase (optional)

Without this, progress is saved only on the device. With it, a parent signs in and progress is stored in a private Supabase database that can hold several children and several apps.

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), and press **Run**.
3. Open **Authentication → URL Configuration** and set **Site URL** to the app's GitHub Pages link.
4. Open **Project Settings → API Keys**. Copy the **Project URL** and the **publishable** (or **anon**) key into `config.js`. Never use the **secret / service_role** key.
5. In the app: **More → Settings → Create account**, confirm the email, then sign in.
6. Optional, once your account exists: **Authentication → Sign In / Providers → turn off "Allow new users to sign up"**, so nobody else can create accounts.

The publishable key is meant to be public. Row Level Security in `schema.sql` makes sure each signed-in parent can only read or change their own children's data.

Tables: `children` (one row per child), `app_state` (each app's saved data per child), `activity_log` (history rows such as `session_complete` and `weekly_checkin`), plus a `weekly_checkins` view for reports. A new app only needs its own `app` name in `config.js`.

## Change the exercises or text

All content lives in `data.js`. Edit it on GitHub (pencil icon), commit, and the site updates in a minute.

## Files

- `index.html`, `styles.css`, `app.js`: the app
- `data.js`: the program content
- `sw.js`, `manifest.webmanifest`, `icon.svg`: let it work offline and be added to a home screen
- `config.js`, `cloud.js`, `supabase/schema.sql`: optional Supabase sign-in and sync
