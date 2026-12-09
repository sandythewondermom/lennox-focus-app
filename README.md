# Lennox's Focus Program

A simple app for a 12-week home focus program: daily slow-movement exercises (based on Sally Goddard Blythe / INPP reflex work and A. Jean Ayres sensory integration), a sensory diet, a homework routine with a focus timer, and weekly progress tracking.

**It is educational, not a diagnosis.** See "When to get a professional evaluation" inside the app.

## What it does

- **Today:** the right phase for the current week, a guided kid mode (one big card at a time, timers, tap counters, stars, belly breaths at the end), healthy-basics checklist, daily note.
- **Homework:** a visual countdown timer (15 or 20 min work, 4 min movement breaks), a task list, and the step-by-step routine.
- **Senses:** sensory diet ideas for each part of the day, tap to mark done.
- **Progress:** weekly check-in (1 to 5 ratings, sleep, balance, superman hold), automatic count of days done, a chart, and a CSV download to bring to appointments.
- **More:** observation checklist and movement screens (week 0, 4, 8, 12, with comparison), how the program works, when to get help, settings, backup and restore.

Everything is saved only in the browser on the device you use. No account, no server, nothing is sent anywhere. Use **More → Settings → Download backup** now and then.

## Put it online for free (GitHub Pages)

1. In this repository on GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and press **Save**.
3. Wait a minute or two. The page shows the link, like `https://YOUR-NAME.github.io/lennox-focus-app/`.
4. Open that link on the phone or tablet you will use. To get an app icon: on iPhone/iPad tap **Share → Add to Home Screen**; on Android tap the **⋮ menu → Add to Home screen** (or **Install app**).

## Change the exercises or text

All content lives in `data.js`. Edit it on GitHub (pencil icon), commit, and the site updates in a minute.

## Files

- `index.html`, `styles.css`, `app.js`: the app
- `data.js`: the program content
- `sw.js`, `manifest.webmanifest`, `icon.svg`: let it work offline and be added to a home screen
