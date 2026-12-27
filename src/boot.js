// First thing the page runs: asks for the game and for all its files at the same time.
const game = import('./main.js'); game.catch((e) => { console.error(e); document.body.classList.add('bad'); document.querySelector('#again').onclick = () => location.reload(); });
import('./load.js').then((m) => m.startAll()).catch(() => {});
