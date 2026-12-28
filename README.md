# Going Once

A T20 franchise game for the browser: live auction, ball by ball season, and a career that runs for years. Play alone or in an online room of up to ten.

Play it: https://saquib-rizwan.github.io/going-once/

Plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## Run it on your laptop

1. Open this folder in VS Code and install the two extensions it recommends, Live Server and Prettier.
2. Right-click `index.html` and choose **Open with Live Server**.
3. The page reloads every time you save a file.

Do not open `index.html` by double-clicking it. Online rooms and sign-in need the Live Server address.

`settings.js` points at the real database. Use a test account while you work, not your own career.

## Where things are

| File | What it does |
| --- | --- |
| `index.html` | The page. Loads the scripts below in order |
| `style.css` | All colours, sizes and layouts |
| `settings.js` | Supabase address and public key, and the online relay |
| `data.js` | Player list, teams and squads |
| `world.js` | Player skills, squads, prices and loyalties |
| `engine.js` | The match itself: every ball, bowling choices, impact player |
| `art.js` | Drawn faces and figures, photos, and all sounds |
| `auction.js` | Retention, bidding, rival owners, right to match |
| `season.js` | Fixtures, live match screen, tables, awards |
| `career.js` | Off-season, growth, retirements, jobs |
| `app.js` | Home screen, menus, clicks, saving, adding photos |
| `net.js` | Online rooms |
| `cloud.js` | Sign-in and saving to an account |
| `sw.js` | Lets the site open without a connection |
| `setup.sql` | The database. Run once in Supabase |

The scripts share one set of names, so do not use a name that another file already uses at the top level.

## Making a change

`main` is the live site, so never work on it directly.

```bash
git switch main
git pull
git switch -c louder-horn
```

Edit, test in Live Server, then:

```bash
git add .
git commit -m "Make the horn louder"
git push -u origin louder-horn
```

Open the link that git prints and create a pull request. When it is merged, the site updates in a minute or two.

## Test before every pull request

- The home screen opens and the browser console (F12) shows no red errors
- An auction starts and you can bid
- One live match plays to the end
- If you touched `net.js`: a room works between a normal and an incognito window
- If you touched `cloud.js`: sign in, sign out and sign in again

## Rules that keep saves working

- Never add, delete or reorder players in `data.js` or `world.js`. Saves store a player's position in the list, so any change there scrambles existing careers. Changing a player's numbers is fine.
- To bring in a new player, add a line to `YOUNG` in `career.js`. He can enter the auction from 2028 in careers started after your change.
- When you add a file, list it in `index.html` and in `sw.js`.
- Everyone in an online room needs the same version. After an update, close the room and reload.
- Never commit player photos or a Supabase secret key. This repo is public.
