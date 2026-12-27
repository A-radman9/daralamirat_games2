// What this device can do, decided once and shared by the loader and the game.
export const Q = new URLSearchParams(location.search);
export let adapter = null; try { adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); } catch {}
export const phone = matchMedia('(pointer:coarse)').matches;
const weak = !adapter || phone || /intel/i.test(adapter.info?.vendor || '');
export const tier = Q.has('low') ? 0 : Q.has('high') ? 1 : weak ? 0 : 1;
export const small = phone && !tier; // phones get half-size pictures
/** Phones play lying down. Where the browser cannot turn the screen, index.html turns the page: these give positions as the game sees them. */
const upright = matchMedia('(pointer:coarse) and (orientation:portrait)');
export const view = () => (upright.matches ? [innerHeight, innerWidth] : [innerWidth, innerHeight]);
export const at = (e) => (upright.matches ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);
export const corner = (el) => { const r = el.getBoundingClientRect(); return upright.matches ? [r.top, innerWidth - r.right] : [r.left, r.top]; };
/** Full screen lying down; needs a tap. Android does it, iPhone refuses and keeps the turned page. */
export async function lieDown() { if (!phone) return; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch {} }
