# Office TVs

The TV board lives at **https://seyen123.github.io/Tl-scores/tv/**.

It looks like an airport departures board. **Departures** lists the next matches and **Arrivals** lists recent results. A highlights video plays in the corner. The screen stays on the board for 30 seconds, then shows each recent game full screen. After the last game it returns to the board and starts again.

When a match goes live or Team Liquid win, the whole screen takes over. A win gets confetti.

## Using the remote

| Where | Keys |
|---|---|
| Anywhere | Any key stops the loop. If nobody presses anything for 90 seconds, the loop starts again. |
| Board | **▲ ▼** choose a match · **OK** open it · **▶** move to the corner video · **BACK** restart the loop |
| Match page | **◀ ▶** choose Highlights, Full VOD or a single game (G3, G4…) · **OK** play · **▲ ▼** next or previous match · **BACK** return to the board |
| Video | **OK** or **⏯** pause · **◀ ▶** skip 10 s · **⏪ ⏩** skip 30 s · **BACK** close |

When a video isn't available, the match page says so and shows where to look instead. When an uploader blocks a video from playing outside YouTube, the TV shows a QR code so people can watch it on their phone, and it skips that video for a day.

## Settings

Add these to the end of the URL, for example `.../tv/?games=dota2&tz=America/Chicago`.

| Setting | What it does | Default |
|---|---|---|
| `games=dota2,cs2` | Only these teams (handy for a team room) | all |
| `tz=America/Chicago` | Time zone for match times | the TV's own |
| `clocks=Utrecht:Europe/Amsterdam,LA:America/Los_Angeles` | Extra clocks under the main one | none |
| `home=30` | Seconds on the board before cycling | 30 |
| `slide=12` | Seconds per game | 12 |
| `n=8` | How many recent games to cycle through | 8 |
| `sound=1` | Chime on wins | off |
| `pip=0` | Thumbnails instead of the corner video (for slow TVs) | video on |
| `demo=win` | Preview the win screen (`title` and `live` also work) | – |

## Putting it on the TVs

**1. Try it today (about 2 minutes, nothing to install).** Open the TV's **Internet** app and go to the URL. Then open the browser settings and choose **Set as homepage → Current page**. In the browser the remote moves an on-screen pointer, so you click rows instead of using the arrow keys. The TV won't open the board by itself when it powers on.

**2. Recommended for regular Samsung TVs: install the TL Match Center app (`tv/tizen`).** This is a one-time setup of about 10 minutes per TV. You need a laptop on the same network.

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

## Where the videos come from

- **Liquipedia:** VOD links for whole series and single games. These fill in automatically once `LIQUIPEDIA_API_KEY` is set.
- **YouTube Data API** (`YOUTUBE_API_KEY`): searches for highlights and full matches. It only keeps videos that allow embedding, so they play on the TV.
- **The hourly Claude task:** fills in links too, while it's running.
- **Twitch:** live streams play in the corner and full screen. Past broadcasts expire after a while, so the board prefers YouTube.
