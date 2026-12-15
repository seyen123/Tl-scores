# Team Liquid scores

A live score widget for Team Liquid, set up to run on its own. Nothing here depends on anyone's Claude account or computer.

- **`public/index.html`** is the widget: the current match or a rotation of recent results, TL crest and horse, win celebrations, optional sound, voice and browser notifications. It reads `feed.json` from the same site every minute.
- **`scripts/update.mjs`** builds `feed.json` from the Liquipedia API (all TL rosters: Dota 2, CS2, LoL, VALORANT, R6, MLBB, Rocket League, Overwatch, Apex, Honor of Kings) and posts big moments to Slack. Node 18+, no dependencies.
- **`mobile/ios/`** is the iPhone home screen and lock screen widget, a script for the free Scriptable app.
- **`mobile/android/`** is a native Android app with a home screen widget that rotates through recent results.
- **`public/install.html`** is the page staff use to put the widget on their phone.
- **`.github/workflows/update.yml`** runs the updater every 10 minutes and publishes the site, the feed and both phone widgets to GitHub Pages.
- **`.github/workflows/android.yml`** builds the Android app whenever `mobile/android` changes and attaches it to the `android-latest` release, where the site picks it up.

## Set it up (about 10 minutes)

1. **Get a Liquipedia API key.** Request one from Liquipedia's API team (LPDB v3). The updater sends it as `Authorization: Apikey <key>`.
2. **Create a GitHub repo** in the company org and push this folder to its `main` branch.
3. **Add secrets** under *Settings → Secrets and variables → Actions*:
   - `LIQUIPEDIA_API_KEY` (required)
   - `SLACK_WEBHOOK_URL` (optional): an incoming webhook for the channel that should get win alerts, e.g. `#tl-results`.
   - `LIQUIPEDIA_ICS_URL` (optional, recommended): the subscription link of your Liquipedia calendar export (liquipedia.net/calendar, the same feed behind the "Team Liquid Multi-Game Calendar"). It fills "Up next" with every TL match, including player games like StarCraft II and chess, with stream and Liquipedia links.
   - `YOUTUBE_API_KEY` (optional, recommended): a YouTube Data API key from Google Cloud. The updater uses it to find a highlights video and a full-match video for each new result.
4. **Turn on Pages**: *Settings → Pages → Source: GitHub Actions*.
5. **Build the Android app once**: *Actions → Build Android widget → Run workflow*.
6. **Publish the site**: *Actions → Update Team Liquid scores → Run workflow*. The page appears at the URL shown on the run (for example `https://<org>.github.io/<repo>/`).
7. **Share** `https://<org>.github.io/<repo>/install.html` company-wide. It walks iPhone and Android users through adding the widget.

After that it runs by itself every 10 minutes.

## Phone widgets

**iPhone** (iOS 16+): staff install the free Scriptable app, copy the widget script from the install page, paste it in, and add a Scriptable widget in any size, or on the lock screen. Small shows the current or latest match; medium adds the last 3 results; large adds the last 6. It sends a notification when TL win or go live. iOS decides how often widgets refresh, usually every 15 to 30 minutes. The script is generated on each deploy from `mobile/ios/TL Scores.template.js`, with this site's feed URL filled in.

**Android** (8+): staff download `tl-scores.apk` from the install page and sideload it, or push it with your MDM. The app has an "Add widget to home screen" button, asks for notification permission, refreshes about every 15 minutes, and rotates through recent results when nothing is live. The feed URL is baked in at build time: `https://<owner>.github.io/<repo>/feed.json`, or set the `FEED_URL` variable if you use a custom domain, then rebuild.

**Windows and Mac:** the scoreboard installs as a desktop app. Open the site in Chrome or Edge and choose **Install** (the icon at the right of the address bar, or the menu → *Install Team Liquid scores*). On a Mac with Safari, use **File → Add to Dock**. It opens in its own window and keeps the celebrations, sounds and notifications from the bell menu.

The app is signed with `mobile/android/shared.keystore` (password `android`) so each new build installs over the last. That key is a convenience for internal sideloading, not a secret. For Google Play or Managed Play, sign with your own key.

## Optional settings

Under *Settings → Secrets and variables → Actions → Variables*:

| Variable | What it does |
|---|---|
| `TEAM_NAMES` | Comma list of Liquipedia team names to follow. Default: `Team Liquid,Team Liquid PH,Team Liquid Brazil,Team Liquid Alienware` |
| `FEED_URL` | Feed URL baked into the Android app, if the site is not at the default GitHub Pages address |
| `USER_AGENT` | How the updater identifies itself to Liquipedia, e.g. `TLScores/1.0 (you@teamliquid.com)` |
| `TL_YT_CHANNELS` | YouTube channel IDs (`UC…`, comma-separated) whose newest uploads play on the office TVs. Default: the main Team Liquid channel |
| `YT_DAILY_CAP` | YouTube quota units the updater may use per day. Default `8000` of Google's 10,000, so a busy match day can't exhaust the key |
| `SELF_SCHEDULE` | Set to `off` to stop runs from queuing the next one (see Freshness below) |

## Alerts

- **On the page:** a full-screen celebration for series wins and titles, and a banner when a match goes live. The bell menu adds a sound, a spoken announcement and browser notifications (these work while a tab is open, even in the background).
- **In Slack:** every series win, every title, and playoff or final series going live are posted to the webhook channel, with a link back to the page.

## Per-game look

Every title has its own colour field, background pattern, crest tint and a large game name behind the score, so you can tell at a glance which game a result is from. To use the official game logos, drop PNG files into `public/logos/` named `dota2.png`, `cs2.png`, `lol.png`, `val.png`, `r6.png` and so on (see the README in that folder). Each logo then appears behind that game's matches; games without a file keep the drawn pattern.

## VODs and highlights

Each finished match shows a **Full VOD** and a **Highlights** button. Links come from Liquipedia (VODs editors attach to the match) and, with `YOUTUBE_API_KEY`, from a YouTube search run for each new result (up to 4 tries over 3 days, about 6 searches per run, well inside YouTube's free daily quota). When nothing is found the widget says so plainly ("No full VOD found", "No highlights found on YouTube") and lists the best places to check: the broadcast channel's Twitch VODs, the Liquipedia match page and a ready-made YouTube search.

## Office TVs

There's a full-screen board for office TVs at `/tv/` on the same site: https://seyen123.github.io/Tl-scores/tv/. It's made to be read from across the room: one big headline at a time (live now, we won, next up with a countdown), the next three matches and last five results, highlights and new Team Liquid uploads in the corner, a "This week" page, a Monday recap, a quiet screen for nights and weekends, watch-party banners before finals, and office announcements from a sheet comms fill in (TV only). Live games play full screen automatically, and anyone can pick a game with the TV remote and watch its highlights or VOD. To put it on Samsung TVs, see [tv/README.md](tv/README.md).

## Things to know

- **Freshness:** GitHub's scheduler treats "every 10 minutes" loosely and on busy days starts the run only every 60 to 100 minutes. So each scheduled or manual run waits about 10 minutes and then starts the next one itself; only the newest run keeps this going, so runs never pile up. Runner time is free for public repositories. Set the variable `SELF_SCHEDULE` to `off` to go back to GitHub's own timing. For tighter live scores, run `node scripts/update.mjs` from any server cron (every 1 to 2 minutes, mind your Liquipedia rate limit) and serve the `public` folder from any static host.
- **Until the Liquipedia key arrives,** scores come from the hourly Claude check, which writes them to a link-shared Google Sheet; the updater picks that copy up within about 10 minutes and keeps whichever copy is newest.
- **If nothing can be read** (network trouble), the updater leaves the published feed as it is instead of publishing an empty one. Every request has a 20-second timeout, so one slow service can't stall a run.
- **If Liquipedia fails** (bad key, outage), the updater keeps publishing the last good feed. The page then says the last update is old.
- **Titles** are detected when TL wins a match whose bracket label reads "Grand final" or "Final". Check the first few events and adjust the pattern in `toMatch()` if a tournament labels its final differently.
- **Field mapping** follows the LPDB v3 match schema (`match2opponents`, `match2games`, `match2bracketdata`) and was tested against `scripts/sample-lpdb.json`, not the live API. After your first real run, check the workflow log line `Feed: … from N Liquipedia records`.
- **Visibility:** GitHub Pages on a public repo is public. To limit it to employees, use GitHub Enterprise Cloud private Pages, or host `public/` behind your SSO.
- **Inactivity:** GitHub pauses scheduled workflows in public repos after 60 days with no commits. Push any small change, or re-enable it from the Actions tab.

## Local testing

```
npm test                                   # runs the updater on the sample data, no network, no Slack
LIQUIPEDIA_API_KEY=... node scripts/update.mjs --dry   # real data, writes public/feed.json, no Slack
npm run serve                              # open http://localhost:8080
```
