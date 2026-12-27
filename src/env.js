// What this device can do, decided once and shared by the loader and the game.
export const Q = new URLSearchParams(location.search);
export let adapter = null; try { adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); } catch {}
export const phone = matchMedia('(pointer:coarse)').matches;
const weak = !adapter || phone || /intel/i.test(adapter.info?.vendor || '');
export const tier = Q.has('low') ? 0 : Q.has('high') ? 1 : weak ? 0 : 1;
export const small = phone && !tier; // phones get half-size pictures
