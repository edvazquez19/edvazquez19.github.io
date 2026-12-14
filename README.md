# edgarsteuerwald.com

My personal site. Plain HTML and CSS, hosted free on GitHub Pages.

## How to change things

Open any file on github.com, click the pencil icon, make the change, then click **Commit changes**. The live site updates in about a minute.

| I want to change... | Edit this file | Look for |
|---|---|---|
| Words on a page | That tab's `index.html` (for example `about/index.html`) | The sentence you want to change |
| My email | `index.html` and `contact/index.html` | `edavs19@gmail.com` (change every place it appears) |
| My headshot | `photos/headshot.jpg` | Upload a new photo with the same name |
| Family photos (Life tab) | `photos/family-1.jpg` to `family-3.jpg` | Upload new photos with the same names |
| Photo captions | `life/index.html` | `figcaption`, for example "The crew." |
| Colors | `assets/css/site.css` | The list at the very top |
| What "Ed says" during chess | `assets/js/play.js` | `LINES` near the top |
| The chess engine's rating | `assets/js/play.js` | `const ELO = 2100` |

**To swap a photo:** open the `photos` folder on GitHub, click **Add file**, then **Upload files**, drag in your photo with the same file name (for example `family-1.jpg`), and commit. Before uploading, turn off location data on phone photos so they don't show where they were taken.

## What's inside

Each tab is its own folder with an `index.html` inside:

- `index.html`: Home
- `about/`: About (the bio)
- `experience/`: Experience (expertise, career, licenses and designations)
- `construction/`: Construction
- `life/`: Life (running, family photos, side builds)
- `play/`: Play Ed (the chess game)
- `contact/`: Contact
- `404.html`: the "page not found" page
- `CNAME`: tells GitHub the site lives at edgarsteuerwald.com (don't delete it)
- `assets/`: styles, scripts, fonts, icon
- `photos/`: headshot and family photos
- `vendor/`: free open-source code the chess page uses

## Credits

- Chess engine: [Stockfish](https://stockfishchess.org/) via [stockfish.js](https://github.com/nmrugg/stockfish.js), GPL-3.0 (license in `vendor/stockfish/Copying.txt`)
- Board: [cm-chessboard](https://github.com/shaack/cm-chessboard), MIT
- Chess rules: [chess.js](https://github.com/jhlywa/chess.js), BSD-2-Clause
- Fonts: Fraunces and Inter, both under the SIL Open Font License

This website was vibe coded, yes.

**Adding a tab:** the tab bar is copied at the top of every page. To add one, copy a page's folder, then add the new link to the tab bar on every page.
