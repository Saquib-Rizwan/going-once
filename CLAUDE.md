# Rules for this project

Plain HTML, CSS and JavaScript with no build step. Read README.md first.

- Never run git commit or git push. The owner does that.
- Make the smallest change that works. Do not refactor or restyle other things.
- Never edit js/settings.js.
- Do not change match results, auction prices or AI behaviour unless asked.
- The scripts share one global scope and load in the order in index.html, so new top-level names must be unique across all files.
- Never add, remove or reorder players in js/data.js or js/world.js. Saves use their position.
- Old saves must still load.
- Online, one player is the host and runs the game. Everything must work for the host and for a guest.
- After any change, raise the number in going-once-NN in sw.js.
