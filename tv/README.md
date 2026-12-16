# Office TVs

The TV board lives at **https://seyen123.github.io/Tl-scores/tv/**.

It's built to be read in two seconds by someone walking past, with a liquid-glass look: translucent panels with light catching their edges, floating over a slow cyan and purple glow.

- **The headline** across the top shows one thing at a time, in big letters: what's live, what we just won, what's next (with a countdown), office announcements and the next big event. It changes every 10 seconds, and the most important one (live, a fresh win, a match within 3 hours) comes back every other turn. A thin line under it shows when it will change. In the last 15 minutes before a match it stays on that match.
- **Coming up** lists the next three matches in plain words ("TOMORROW 08:00 · IN 20H"). **Results** lists the last five. Colour means the result: gold only for titles, cyan for wins, coral for losses. The game's colour is just the thin edge and the logo.
- **The corner video** plays each video to the end (very long ones move on after 20 minutes): fresh highlights, Team Liquid YouTube uploads from the last 7 days (never Shorts), then older highlights. It remembers where each video was, so a short break or the TV's 6-hourly reload carries on from the same spot instead of starting over. YouTube can put an ad at the start of a video; switching less often means fewer of them.
- **The bottom line** shows one headline at a time: results, win streaks, upcoming matches, new videos. It changes 5 seconds after the headline, so only one thing on screen changes at a time.
- Flip tiles are used for numbers only (the clock, scores, countdowns).

**The board is the landing page.** It stays up for 5 minutes, then takes a short break of at most two pages (about 25 seconds) and comes back. Breaks alternate between **This week** (every match in the next 7 days, in the TV's time zone) plus one game, and two games; the games rotate newest first, so a regular sees each one a couple of times an hour without repeats. **Last week in TL** (series won and lost, titles, biggest moments) takes the This week slot on Monday and Tuesday mornings. Ten seconds before a break, an "Up next" pill at the bottom says what's coming.

The rhythm adapts: within an hour of a match the board stays up for 8 minutes and only shows This week, with no breaks at all in the last 15 minutes; after a result it shows that game first; on quiet days it breaks every 4 minutes. A celebration counts as the break. This follows signage research: passers-by look for about 2–5 seconds, so they should almost always land on the board.

**Nights and weekends** (8 pm to 7 am, and Saturday and Sunday, in the TV's time) the TV switches to a quiet screen when nothing is live and no match starts within 90 minutes: a line drawing of the crest with light tracing it, a big clock, the next match, and the last 30 results as small bars. It moves a little every 5 minutes so nothing burns in. It switches back on its own 90 minutes before a match.

**Big moments are sized to match.** A major title (a Major, Worlds, TI, Champions…) takes over the whole screen for 25 seconds. A weekly cup or a playoff win gets a shorter "We won" screen. Other wins show as a banner over the headline. When a match goes live, the screen runs a short "Going live" sequence before the stream takes over. Fifteen minutes before a final or playoff, a **watch party** banner appears with a countdown.

**When a game is live, the stream plays full screen automatically.** The live score, game-by-game results, live updates, upcoming games and past results scroll down a panel on the right, and news runs across the bottom. The stream starts muted; press **OK** for sound. A big scoreboard runs under the stream, so it never covers the broadcast's own overlay.

The board needs a stream link for the live game. Streams come from the match calendar and Liquipedia. Until the Liquipedia key is set up, the board switches to the stream at the scheduled start time. With the key, it switches as soon as Liquipedia marks the match live, and the scores update every 10 minutes.

## Using the remote

| Where | Keys |
|---|---|
| Anywhere | Any key stops the loop and shows the remote hints at the bottom (they stay hidden otherwise). If nobody presses anything for 90 seconds, the board takes back over; a "Back to the board in 10 s" pill counts down first. |
| Live stream | **OK** sound on or off · any other key goes to the board (the stream comes back after 90 seconds without a key press) |
| Board | **▲ ▼** choose a match · **OK** open it · **▶** move to the corner video · **BACK** restart the loop |
| Match page | **◀ ▶** choose Highlights, Full VOD or a single game (G3, G4…) · **OK** play · **▲ ▼** next or previous match · **BACK** return to the board |
| Video | **OK** or **⏯** pause · **◀ ▶** skip 10 s · **⏪ ⏩** skip 30 s · **BACK** close |

**How people know they can watch.** Every result with a video has a round ▶ button, and the Results header says "Press OK or tap a game to watch" ("Tap a game to watch it" once a mouse or pointer is used). The first remote press jumps to the newest game that has a video. The selected row, or the row under the pointer, shows a "OK ▶ WATCH" label ("OK DETAILS" when there is no video yet). When the loop shows a game page, a pill at the bottom says "Press OK or tap to watch here", and the loop picks games that have a video. On a match page the selected button carries an OK badge. Tapping the big headline opens that game, and tapping the video picture on a game page starts it.

When a video isn't available, the match page says so and shows where to look instead. When an uploader blocks a video from playing outside YouTube, the TV shows a QR code so people can watch it on their phone, and it skips that video for a day.

## Settings

Add these to the end of the URL, for example `.../tv/?games=dota2&tz=America/Chicago`.

| Setting | What it does | Default |
|---|---|---|
| `games=dota2,cs2` | Only these teams (handy for a team room) | all |
| `tz=America/Chicago` | Time zone for match times | the TV's own |
| `clocks=Utrecht:Europe/Amsterdam,LA:America/Los_Angeles` | Extra clocks under the main one | none |
| `home=300` | Seconds on the board between short breaks (setting it turns off the automatic 8 / 5 / 4 minute rhythm) | 5 min, adaptive |
| `slide=10` | Seconds per game page in a break | 10 |
| `idle=90` | Seconds without a key press before the board takes back over | 90 |
| `n=8` | How many recent games to cycle through | 8 |
| `sound=1` | Chime on wins | off |
| `pip=0` | Thumbnails instead of the corner video (for slow TVs) | video on |
| `autolive=0` | Don't switch to live streams automatically | on |
| `livesound=1` | Start live streams with sound (works in the TV app; browsers usually block it) | muted |
| `standby=0` | Never switch to the quiet night and weekend screen (`standby=1` shows it now, to preview) | on |
| `night=20-7` | Hours that count as night for the quiet screen | 20-7 |
| `weekend=0` | Keep weekends on the normal board | quiet on weekends |
| `week=0` | Skip the "This week" page | shown |
| `recap=always` | Show "Last week in TL" every loop (`recap=0` never) | Mondays and Tuesdays |
| `party=Lounge` | Where watch parties happen; the banner says "Join us in the Lounge" | "Watch it right here" |
| `notes=<sheet ID>` | Office announcements and drop countdowns from a Google Sheet (see below) | off |
| `demo=title` | Preview a big moment: `title` (major title), `cup` (weekly cup), `win` (playoff win), `banner` (other win), `party` (watch party), `arm` (going live) | – |

## Office announcements (TV only)

Announcements, welcomes and merch-drop countdowns come from a Google Sheet that comms fill in, **TL office TV notes**. The TV reads it directly, so nothing in it goes on the public site or into this repo. Each row has a **Show** tick box, a type (drop, news, welcome, party, event, shout-out), a short headline, optional details, an end date, an optional countdown time and an optional link (shown as a QR code). Ticked rows join the headline rotation and the bottom line within 5 minutes; a row disappears after its end date.

To switch it on: share the sheet as **Anyone with the link can view** (the TVs can't sign in), then add `notes=<the sheet's ID>` to each TV's URL. The ID is the long part of the sheet's link between `/d/` and `/edit`. Anyone who has that link could read the sheet, so only put in things that are fine for everyone in the office to see.

## Putting it on the TVs

**1. Try it today (about 2 minutes, nothing to install).** Open the TV's **Internet** app and go to the URL. Then open the browser settings and choose **Set as homepage → Current page**. In the browser the remote moves an on-screen pointer, so you click rows instead of using the arrow keys. The TV won't open the board by itself when it powers on.

**2. Recommended for regular Samsung TVs, including the office QN85: install the TL Match Center app (`tv/tizen`).** This is a one-time setup of about 10 minutes per TV. You need a laptop on the same network.

1. On the laptop, install Tizen Studio with the **Samsung TV Extension** and **Samsung Certificate Extension**. You also need a Samsung account.
2. On the TV, open **Apps** and press **1 2 3 4 5** on the remote. Turn **Developer mode** on, enter the laptop's IP address, and restart the TV.
3. In Tizen Studio, open **Device Manager** and connect to the TV by its IP address.
4. Open **Certificate Manager** and create a **Samsung** certificate profile. When it asks, add the TV's DUID; Device Manager shows it once the TV is connected. One profile can cover all the office TVs.
5. Build and install the app. The commands below use the Tizen command line; Studio's **Run As → Tizen Web Application** does the same thing.
   ```sh
   tizen package -t wgt -s <your-profile> -- tv/tizen
   tizen install -n "TL Match Center.wgt" -t <tv-name>
   ```
6. On the TV, open **Settings → All Settings → General** (on some models **Advanced Features**) → **Start Screen Options**, and turn on **Autorun Last App**. Some models also need **Autorun Smart Hub** on. Leave the app open and it comes back when the TV powers on.
7. Turn off **Auto Power Off** under **Settings → General → Power and Energy Saving**. Otherwise the TV switches itself off after a few hours with no remote press.

The app only opens the hosted board, so changes pushed to GitHub reach every TV without reinstalling. To give one TV different settings, add them to `TV_URL` in `tv/tizen/index.html` before installing.

**3. Samsung business displays** (model numbers starting QM, QB, QH, PM and so on). These have **URL Launcher**, which boots straight into a hosted web app with no laptop. That route needs an app package hosted next to the board. It isn't set up yet, so check the model numbers first.

**4. The no-fuss alternative.** Plug a Google TV or Fire TV stick into each TV and run a kiosk-browser app pointed at the URL. It costs more per screen, but the stick reboots into the board and handles the remote well.

### Why not USB?

Regular Samsung TVs can't run apps from a USB stick; they can only play video files from it. With USB you'd lose the live board, the alerts and picking games with the remote. Copying YouTube or Twitch VODs onto a stick also breaks those sites' terms unless the footage is Team Liquid's own. USB is only worth it for a looping reel of TL-owned video, such as exports from the content team.

## Official game logos

Put PNG files in `public/logos/` in the repo, named after the game: `dota2.png`, `cs2.png`, `lol.png`, `val.png`, `r6.png`, `mlbb.png`, `rl.png`, `ow.png`, `apex.png`, `hok.png`, `sc2.png`, `chess.png`. Use a transparent background, about 512 px square. On GitHub, open `public/logos`, choose **Add file → Upload files**, drop the files in and commit. The site republishes within a few minutes.

Each logo appears next to that game's rows on the board, on its match page (large, in the background), in the corner video caption and on the live panel. Games without a logo keep the drawn pattern.

## Where the videos come from

- **Team Liquid's YouTube channels:** the main channel plus the official team and region channels (LoL, CS2, VALORANT, Dota, Rainbow Six, Chess, MMO, Apex, PH, ID, VALORANT BR). Uploads from the last 7 days that allow embedding play in the corner after fresh highlights, at most two per channel and never Shorts, vertical clips or live streams. Set `TL_YT_MAX_AGE_DAYS` to change the window, or the repo variable `TL_YT_CHANNELS` (channel IDs or @handles, comma separated) to change the list. When nothing new has been posted, the corner sticks to match highlights. Set the repo variable `TL_YT_CHANNELS` to a comma list of channel IDs (`UC…`) to add team channels; the default is the main Team Liquid channel.

- **Liquipedia:** VOD links for whole series and single games. These fill in automatically once `LIQUIPEDIA_API_KEY` is set.
- **YouTube Data API** (`YOUTUBE_API_KEY`): searches for highlights and full matches. It only keeps videos that allow embedding, so they play on the TV.
- **The hourly Claude task:** fills in links too, while it's running.
- **Twitch:** live streams play in the corner and full screen. Past broadcasts expire after a while, so the board prefers YouTube.
  Twitch only starts a player on its own when it can see it clearly: nothing on top of it, even a see-through layer, and not shrunk. So the board plays Twitch in its own layer at the very top of the page, at real size, lined up over the video spot (live view, full screen or the corner). Remote keys and clicks still go to the board. If Twitch ever doesn't start, or something pauses it, the board starts it again within a couple of seconds. In the live view **OK** (or a click on the video) starts it if it's stopped, then turns the sound on and off. Full screen, **OK** pauses and plays it, and **◀ ▶** skips 10 s in past broadcasts. Banners that would cover a live Twitch video go into the rail's "Live updates" list instead. While a match is live, the corner video on the board shows a live card instead of a second stream: Twitch's preview picture, refreshed every minute, with "Press OK or tap to watch live". A second live video made TV browsers freeze. While Twitch plays big, the corner's YouTube player is unloaded, so only one video plays at a time. Twitch quality is capped at 720p (`twq=480` lowers it for a slow TV). If it won't start, the board retries after 1.5, 3, 6 seconds and so on, then leaves it to OK.
- **Light on the TV's graphics chip:** the background glow stays still (`fx=full` makes it move again on a strong screen), and effects that only run now and then (the swoosh, banners, announcements) are taken out of the page while idle instead of sitting there invisible. That cut the board's graphics memory from about 61 MB to 24 MB on the home screen, and from 37 MB to 21 MB in the live view, before the video. Twitch plays at 720p and 30 fps at most (`twq`, `twfps`), only one video plays at a time, a new Twitch player starts at most once every 8 seconds, and after 2 hours of Twitch the board refreshes itself at a quiet moment. `twitch=0` turns Twitch off for one screen: the live view then shows Twitch's preview picture and a code to watch on a phone.
- **No live video in the corner, ever:** on 16 Dec 2026 the TVs froze when the corner played a "highlight" that was really a YouTube live stream, and later its 2-hour recording. Now the updater checks every highlight link with the YouTube API and moves live streams, stream recordings and anything over 90 minutes to the Full VOD slot. The corner shows any live stream as a picture card, never a player, and skips anything that turns out to be live or over 90 minutes once it starts. Each corner video gets a new player (switching videos inside one player made the decoder change format mid-stream), and the full-screen player is removed when it closes. YouTube live streams are off in the live view unless `ytlive=1`; the live view shows a code to watch on a phone instead.
- **Stall guard:** if the board notices it stopped running for over a minute while on screen, it notes the time (`tltv:stalls` in the browser's storage) and reloads itself, at most once every 30 minutes.
