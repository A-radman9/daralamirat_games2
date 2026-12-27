import * as THREE from 'three/webgpu';
import { image, forget } from './load.js';
import { small } from './env.js';
const late = []; const into = async (t, u) => { t.image = await image(u); t.userData.sized = small; t.needsUpdate = true; return t; };
/** A picture that will be there later: usable in materials at once, waited for by settled(). */
export function picture(u) { const t = new THREE.Texture(); const p = into(t, u); p.catch(() => {}); late.push(p); return t; }
export const loadTexture = (u) => into(new THREE.Texture(), u);
export const settled = async () => { await Promise.all(late); forget(); };
