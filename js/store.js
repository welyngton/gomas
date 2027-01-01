// Progresso salvo no próprio aparelho.
const KEY = 'gomas1';
const base = { next: 1, stars: {}, best: {}, inv: { colher: 3, fue: 3, pudim: 2, cafe: 3 }, cfg: { music: true, sfx: true, vib: true }, seen: {} };
let data = structuredClone(base);
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) data = { ...data, ...s, inv: { ...base.inv, ...s.inv }, cfg: { ...base.cfg, ...s.cfg } }; } catch { /* sem armazenamento: joga sem salvar */ }
export const db = data;
export let frozen = false;
export const freeze = () => { frozen = true; };
export function save() { if (frozen) return; try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* idem */ } }
export function reset() { Object.assign(db, structuredClone(base), { cfg: db.cfg }); save(); }
