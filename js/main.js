import { THREE, initGfx, gfx, adapt, candyMaterial } from './gfx.js';
import { SWEETS, sweetGeo, shellGeo } from './sweets.js';
import { Game, S } from './engine.js';
import { getLevel, tier, flowSides, TOTAL } from './levels.js';
import { STATES, PER_STATE, stateOf, posOf, isCapital, CITY_POS } from './states.js';
import { lugarOf } from './lugares.js';
import { Board3D } from './board3d.js';
import { Map3D } from './map3d.js';
import { Audio } from './audio.js';
import { db, save, reset, freeze } from './store.js';

const $ = (s) => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const svg = (id, c = '') => `<svg class="${c}"><use href="#i-${id}"/></svg>`, fmt = (n) => n.toLocaleString('pt-BR');
const canvas = $('#cv'), veil = $('#veil'), audio = new Audio(db.cfg);
let mode = 'map', board, map, game = null, level = null, busy = true, tool = null, idle = 0, W = 0, H = 0, icons = {}, drag = null, cafes = 0;

// ---------- início ----------
function boot() {
  try { initGfx(canvas); } catch { $('#bStart').textContent = 'Este aparelho não tem WebGL'; return; }
  const q = new URLSearchParams(location.search), jump = +q.get('fase'); if (jump >= 1 && jump <= TOTAL) { freeze(); db.next = jump | 0; }
  makeIcons(); board = new Board3D(); map = new Map3D();
  Object.assign(board.hooks, { sound: (n, o) => { audio.play(n, o); if (n === 'bomb' || n === 'color') buzz(35); else if (n === 'line') buzz(18); }, popup, goals: refresh, flow: (f) => { audio.play('flow'); tip('Agora os doces chegam ' + flowSides(f)); }, say, plant: (e) => { $('#moves b').textContent = e.movesLeft ?? game.movesLeft; setScore(e.score ?? game.score); } });
  map.title = true; map.vanN = stateOf(Math.min(db.next, TOTAL)) * PER_STATE + 2;
  addEventListener('resize', resize); window.visualViewport?.addEventListener('resize', resize); resize();
  const b = $('#bStart'); b.disabled = false; b.textContent = db.next > 1 ? 'Continuar viagem' : 'Começar viagem';
  b.onclick = () => { audio.unlock(); audio.play('special'); $('#title').classList.add('off'); setTimeout(() => $('#title').remove(), 400); map.title = false; map.vanN = Math.min(db.next, TOTAL); map.f = map.vanN - 1.8; showMap(); if (!Object.keys(db.stars).length && db.next === 1) openLevel(1); };
  addEventListener('pointerdown', () => audio.unlock(), { capture: true });
  document.addEventListener('visibilitychange', () => audio.sleep(document.hidden));
  requestAnimationFrame(loop);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
const buzz = (n) => { if (db.cfg.vib) navigator.vibrate?.(n); };

function makeIcons() { // miniaturas dos doces para os objetivos
  const r = gfx.renderer, n = 132, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(14, 1, 0.1, 20), m = candyMaterial(); cam.position.set(0, -0.8, 4.5); cam.lookAt(0, 0.02, 0);
  sc.add(new THREE.HemisphereLight('#fff', '#a58a7c', 1.15)); const d = new THREE.DirectionalLight('#fff3df', 2.1); d.position.set(-4, 7, 9); sc.add(d);
  r.setPixelRatio(1); r.setSize(n, n, false); const c = el('canvas'); c.width = c.height = n; const x = c.getContext('2d'), me = new THREE.Mesh(undefined, m), sh = new THREE.Mesh(undefined, candyMaterial({ shell: true })); sc.add(me, sh);
  for (const k in SWEETS) { me.geometry = sweetGeo(k, gfx.low); const g = shellGeo(k); sh.visible = !!g; if (g) sh.geometry = g; r.render(sc, cam); x.clearRect(0, 0, n, n); x.drawImage(r.domElement, 0, 0); icons[k] = c.toDataURL(); }
  r.setPixelRatio(gfx.ratio);
}

function resize() {
  W = innerWidth; H = innerHeight; gfx.renderer.setSize(W, H, false); map.layout(W, H);
  if (mode === 'game') board.layout($('#stage').getBoundingClientRect(), W, H);
}

let prev = 0;
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - prev) / 1000; prev = t; if (document.hidden) return; const dt = Math.min(0.05, raw); adapt(raw);
  if (mode === 'game') {
    board.update(dt); gfx.renderer.render(board.scene, board.cam);
    if (!busy && game && veil.hidden) { idle += dt; if (idle > 6 && !board.hint) { const mv = game.findMoves(); if (mv.length) board.setHint(mv[(Math.random() * mv.length) | 0]); } }
  } else {
    map.step(dt); if (!drag && !map.driving) { map.f += map.vel * dt; map.vel *= Math.exp(-dt * 3.2); } if (!map.title) map.bounds(Math.min(TOTAL + 1, db.next + 60)); map.update(dt, db.next); gfx.renderer.render(map.scene, map.cam); if (!map.title) labels();
  }
}

// ---------- mapa ----------
const pool = [], gates = [];
function labels() {
  const L = $('#labels'), base = Math.max(1, Math.floor(map.f - 6)); let k = 0;
  for (let n = base; n <= Math.min(TOTAL, base + 24); n++) {
    const [x, y, d] = map.nodeScreen(n); if (d < 1 || y < -40 || y > H + 40) continue;
    const e = pool[k] || (pool[k] = L.appendChild(el('div', 'nl', '<i></i><u></u>'))); k++; e.hidden = false;
    const st = db.stars[n] || 0, tag = n + ':' + st + ':' + db.next; if (e.tag !== tag) { e.tag = tag; e.className = 'nl ' + (n < db.next ? 'done' : n === db.next ? 'cur' : 'lock') + (isCapital(n) ? ' cap' : ''); e.firstChild.innerHTML = `<small>${lugarOf(n)}</small>${n}`; e.w = e.firstChild.offsetWidth / 2; e.lastChild.innerHTML = st ? [1, 2, 3].map((q) => svg('star', q <= st ? '' : 'off')).join('') : n > db.next && isCapital(n) ? svg('lock') : ''; }
    const s = Math.min(1.2, 17 / d), m = Math.min(W / 2, e.w * s + 6); e.style.transform = `translate(${d > 30 ? x : Math.max(m, Math.min(W - m, x))}px,${y}px) scale(${s})`; e.style.opacity = d > 33 ? 0 : 1; e.style.zIndex = 99 - (n - base);
  }
  for (; k < pool.length; k++) pool[k].hidden = true;
  const s0 = stateOf(Math.max(1, Math.min(TOTAL, map.f - 4)));
  for (let q = 0; q < 2; q++) { const e = gates[q] || (gates[q] = L.appendChild(el('div', 'gate', '<div></div>'))), s = s0 + q; if (s > 26) { e.hidden = true; continue; } const [x, y, d] = map.gateScreen(s), on = d > 3 && d < 42 && y > -20 && y < H; e.hidden = !on; if (!on) continue; if (e.tag !== s) { e.tag = s; e.firstChild.innerHTML = STATES[s].nome; } e.style.transform = `translate(${x}px,${y}px) scale(${Math.min(1.25, 15 / d)})`; }
  const cs = stateOf(Math.max(1, Math.min(TOTAL, Math.round(map.f + 1.8)))); if (labels.s !== cs) { labels.s = cs; const st = STATES[cs]; $('#placa b').textContent = st.nome; $('#placa span').textContent = `Fases ${cs * PER_STATE + 1} a ${(cs + 1) * PER_STATE}`; }
  $('#bHere').hidden = Math.abs(map.f + 1.8 - db.next) < 7 || db.next > TOTAL;
}

function showMap() {
  if (game) game.aborted = true; game = null; mode = 'map'; $('#game').hidden = true; $('#map').hidden = false; $('#labels').hidden = false; tool = null; labels.s = -1;
  const n = Math.min(db.next, TOTAL); $('#bPlay').innerHTML = db.next > TOTAL ? 'Você chegou ao Chuí!' : `Jogar fase ${n}<small>${isCapital(n) ? 'Desafio de capital: ' : ''}${lugarOf(n)}</small>`; audio.music('mapa');
}
$('#bPlay').onclick = () => { audio.play('click'); openLevel(Math.min(db.next, TOTAL)); };
$('#bHere').onclick = () => { audio.play('click'); map.f = Math.min(db.next, TOTAL) - 1.8; map.vel = 0; };
$('#bSet1').onclick = () => settings(); $('#bStops').onclick = () => stops();

function tapMap(x, y) {
  let best = 0, bd = 75; for (let n = Math.max(1, Math.floor(map.f - 6)); n <= Math.min(TOTAL, map.f + 20); n++) { const [a, b, d] = map.nodeScreen(n, 0.75), r = Math.hypot(a - x, (b - y) * 0.8); if (d > 1 && r < Math.min(bd, Math.max(26, 800 / d))) { bd = r; best = n; } }
  if (!best) return; if (best > db.next) { audio.play('bad'); tip(`Passe pela fase ${db.next} para abrir o caminho`); return; } audio.play('click'); openLevel(best);
}

// ---------- janelas ----------
function card(html, btns = [], cls = '') {
  veil.innerHTML = ''; const c = el('section', 'card ' + cls, html); c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true');
  if (btns.length) { const r = el('div', 'row'); for (const [t, k, fn] of btns) { const b = el('button', k, t); b.onclick = () => { audio.play('click'); fn(); }; r.append(b); } c.append(r); }
  veil.append(c); veil.hidden = false; c.querySelector('.go')?.focus({ preventScroll: true, focusVisible: false }); return c;
}
const close = () => { veil.hidden = true; veil.innerHTML = ''; };
const stars = (n, big) => `<div class="stars ${big ? 'big' : ''}" aria-label="${n} de 3 estrelas">${[1, 2, 3].map((k) => svg('star', k <= n ? 'on' : '')).join('')}</div>`;
const gicon = (L, g) => g.k === 'sweet' ? `<img alt="${SWEETS[L.sweets[g.t]][0]}" src="${icons[L.sweets[g.t]]}">` : g.k === 'coco' ? `<img alt="Coco" src="${icons.coco}">` : g.k === 'score' ? svg('star') : svg({ jelly: 'calda', crate: 'caixa', ant: 'formiga' }[g.k]);
const gtext = (L, g) => ({ sweet: () => 'Junte ' + SWEETS[L.sweets[g.t]][0].toLowerCase(), jelly: () => 'Limpe o leite condensado', crate: () => 'Quebre as caixas', coco: () => 'Leve os cocos até a saída', ant: () => 'Acabe com as formigas', score: () => 'Faça pontos' }[g.k]());

const NEWS = {
  jelly: ['Leite condensado', 'Derramou! Combine doces em cima para limpar. Com borda de doce de leite, precisa de duas vezes.'], U: ['Doces do chão!', 'Nesta fase os doces brotam do chão e sobem. As setas mostram de onde eles vêm.'],
  crate: ['Caixas', 'Faça combinações encostadas nas caixas para quebrar. Caixas com ferro aguentam mais pancadas.'], L: ['Doces pela direita', 'Agora eles entram pela direita e empurram tudo para a esquerda.'], R: ['Doces pela esquerda', 'Agora eles entram pela esquerda e correm para a direita.'],
  lock: ['Doce embrulhado', 'Doce no papel celofane não sai do lugar. Use ele numa combinação para desembrulhar.'], SIDES: ['Dos dois lados', 'Os doces chegam pela esquerda e pela direita e se encontram no meio.'], coco: ['Cocos', 'Tire os doces do caminho para o coco rolar até a saída, marcada com a moldura branca.'],
  SKYGROUND: ['Céu e chão', 'Metade cai de cima, metade sobe do chão.'], ant: ['Formigas na mesa!', 'Combine ao lado das formigas para espantar. Se você não tirar nenhuma na jogada, elas se espalham.'], TURN: ['Mesa que vira', 'A cada 3 lances os doces mudam de direção. Fique de olho nas setas.'],
  ZIPPER: ['Zíper', 'Uma coluna desce e a vizinha sobe.'], PINWHEEL: ['Cata-vento', 'Cada canto empurra para um lado e a mesa inteira gira.'],
};
const FIRST = { 1: ['Como jogar', 'Arraste um doce para trocar com o vizinho. Junte 3 iguais para estourar.'], 2: ['Junte 4', 'Quatro em linha criam o doce com setas, que limpa a linha ou a coluna inteira.'], 3: ['L ou T', 'Em L ou T você ganha o doce com laço, que explode tudo em volta.'], 4: ['Brigadeirão', 'Cinco em linha criam o brigadeirão. Troque com um doce e todos os iguais somem.'], 5: ['Misture especiais', 'Troque um especial com outro para um efeito bem maior.'] };

function openLevel(n) {
  const L = getLevel(n), st = db.stars[n] || 0, nw = FIRST[n] || NEWS[L.intro];
  const flow = L.flow.length > 1 ? `A direção muda a cada ${L.flowEvery} lances` : L.flow[0] === 'D' ? '' : 'Os doces chegam ' + flowSides(L.flow[0]);
  const cap = isCapital(n), T = cap ? '<span class="tierb cap">Desafio de capital</span>' : L.tier > 1 ? `<span class="tierb t${L.tier}">${L.tier === 3 ? 'Super difícil' : 'Difícil'}</span>` : '';
  card(`<h2>${lugarOf(n)}</h2><p class="sub">Fase ${n}, ${STATES[stateOf(n)].nome}</p>${T}${stars(st)}<p>${L.goals.map((g) => gtext(L, g)).join('. ')}.</p><div class="goals">${L.goals.map((g) => `<div class="goal">${gicon(L, g)}${fmt(g.n)}</div>`).join('')}</div>${flow && !nw ? `<p><b>${flow}.</b></p>` : ''}${nw ? `<div class="novo"><b>${nw[0]}</b>${nw[1]}</div>` : ''}<p>${L.moves} lances</p>${cap && !st ? '<p><b>Vença e ganhe uma ajuda de cada.</b></p>' : ''}`,
    [['Voltar', 'alt', close], ['Jogar', 'go', () => { close(); start(n); }]]);
}

function settings() {
  const inGame = mode === 'game', rows = [['music', 'Música'], ['sfx', 'Sons'], ['vib', 'Vibração']];
  const c = card(`<h2>${inGame ? 'Pausa' : 'Ajustes'}</h2>` + rows.map(([k, t]) => `<button class="set" role="switch" data-k="${k}" aria-checked="${db.cfg[k]}">${t}<span></span></button>`).join(''), inGame ? [['Sair da fase', 'alt', () => { close(); showMap(); }], ['Recomeçar', 'alt', () => { close(); start(level.n); }], ['Continuar', 'go', close]] : [['Apagar progresso', 'alt', () => card('<h2>Apagar tudo?</h2><p>Você volta para a fase 1 e perde todas as estrelas. Não dá para desfazer.</p>', [['Apagar', 'alt', () => { reset(); map.vanN = 1; map.f = -0.8; close(); showMap(); }], ['Manter', 'go', close]])], ['Pronto', 'go', close]]);
  c.querySelectorAll('.set').forEach((b) => { b.onclick = () => { const k = b.dataset.k; db.cfg[k] = !db.cfg[k]; b.setAttribute('aria-checked', db.cfg[k]); audio.apply(); audio.play('click'); if (k === 'vib') buzz(30); save(); }; });
}

function stops() {
  const cur = stateOf(Math.min(db.next, TOTAL));
  const c = card(`<h2>Estados</h2><p>Do Oiapoque ao Chuí, ${TOTAL} paradas.</p><ol class="stops">${STATES.map((s, i) => { let t = 0; for (let n = i * PER_STATE + 1; n <= (i + 1) * PER_STATE; n++) t += db.stars[n] || 0; return `<li><button data-i="${i}" class="${i > cur ? 'no' : ''}"><span class="uf">${s.uf}</span><span><b>${s.nome}</b><small>${s.cidades[CITY_POS.indexOf(s.cap)]}, ${s.destaque}</small></span><span class="st">${i > cur ? svg('lock') : t + svg('star')}</span></button></li>`; }).join('')}</ol>`, [['Fechar', 'go', close]]);
  c.querySelectorAll('.stops button').forEach((b) => { b.onclick = () => { const i = +b.dataset.i; if (i > cur) { audio.play('bad'); return; } audio.play('click'); map.f = i * PER_STATE - 0.6; map.vel = 0; close(); }; if (+b.dataset.i === cur) b.scrollIntoView({ block: 'center' }); }); if (!cur) c.scrollTop = 0;
}

// ---------- fase ----------
const TOOLS = { colher: ['colher', 'Colher: toque numa casa para tirar'], fue: ['fue', 'Fuê: mistura a mesa'], pudim: [null, 'Brigadeirão: aparece um na mesa'], cafe: ['cafe', 'Cafezinho: mais 5 lances'] };
function renderTools() {
  const t = $('#tools'); t.innerHTML = '';
  for (const k in TOOLS) { const b = el('button', 'tool' + (tool === k ? ' on' : '') + (db.inv[k] ? '' : ' zero'), (TOOLS[k][0] ? svg(TOOLS[k][0]) : `<img alt="" src="${icons.brigadeirao}">`) + `<span class="n">${db.inv[k]}</span>`); b.setAttribute('aria-label', `${TOOLS[k][1]}. Você tem ${db.inv[k]}`); b.onclick = () => useTool(k); t.append(b); }
  const p = el('button', 'tool pause', svg('pause')); p.setAttribute('aria-label', 'Pausa'); p.onclick = () => { audio.play('click'); settings(); }; t.append(p);
}

function start(n) {
  if (game) game.aborted = true;
  level = getLevel(n); game = new Game(level, (Math.random() * 2 ** 31) | 0); cafes = 0; mode = 'game'; busy = true; idle = 0; tool = null; $('#map').hidden = true; $('#labels').hidden = true; $('#game').hidden = false;
  $('#lv').textContent = 'Fase ' + n; $('#goals').innerHTML = level.goals.map((g) => `<div class="goal">${gicon(level, g)}<span>${fmt(g.n)}</span></div>`).join(''); renderTools(); refresh({ goals: level.goals.map((g) => g.n), score: 0 }); moves();
  board.speed = 1; board.load(game, STATES[stateOf(n)]); resize(); audio.music(level.tier >= 2 ? 'dificil' : 'jogo');
  const g = game; board.intro().then(() => { if (g === game) { busy = false; if (n === 1) board.setHint(game.findMoves()[0]); } });
}
function moves() { $('#moves b').textContent = game.movesLeft; $('#moves').classList.toggle('low', game.movesLeft <= 5 && game.movesLeft > 0 && !game.won()); }
function setScore(s) { $('#score').textContent = fmt(s); const [, a, b] = level.stars, top = b, v = s < a ? 0.33 * 2 * (s / a) : 0.66 + 0.33 * Math.min(1, (s - a) / (top - a)); $('#bar').style.transform = `scaleX(${Math.min(1, v)})`; const em = document.querySelectorAll('.bar em'); em[0].classList.toggle('on', s > 0 && v >= 0.33); em[1].classList.toggle('on', s >= a); em[2].classList.toggle('on', s >= b); }
function refresh(e) {
  if (e.score != null) setScore(e.score); if (!e.goals) return;
  [...$('#goals').children].forEach((x, i) => { const v = e.goals[i], s = x.lastChild, t = v > 0 ? fmt(v) : 'ok'; if (s.textContent !== t) { s.textContent = t; x.classList.toggle('ok', v <= 0); x.classList.remove('hit'); void x.offsetWidth; x.classList.add('hit'); } });
}
let popN = 0;
function popup(i, pts, chain) { if (!game) return; const [x, y] = board.cellScreen(i); if (popN > 12) return; const p = el('div', 'pop', '+' + fmt(pts)); p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.fontSize = Math.min(38, 18 + pts / 60) + 'px'; $('#pops').append(p); popN++; setTimeout(() => { p.remove(); popN--; }, 900); board.speed = 1 + Math.min(0.6, (chain - 1) * 0.1); if (chain === 3) say('Que doçura!'); if (chain === 5) say('Delícia!'); if (chain === 7) say(STATES[stateOf(level.n)].fala); }
function say(t) { const s = $('#say'); s.textContent = t; s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); }
let tipT; function tip(t) { const e = $('#tip'); e.textContent = t; e.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => e.classList.remove('on'), 2400); }

async function run(ev) { const g = game; busy = true; idle = 0; board.setHint(null); board.sel = -1; moves(); await board.play(ev); if (g !== game) return; board.speed = 1; refresh({ goals: g.goals.map((x) => x.left), score: g.score }); moves(); await settle(g); }
async function settle(g) {
  if (g.won()) return win(g);
  if (g.movesLeft <= 0) return lose();
  if (g.movesLeft === 5) { audio.play('low'); tip('Só mais 5 lances!'); } busy = false; idle = 0;
}
async function trySwap(a, b) {
  const ev = game.swap(a, b); board.setHint(null); board.sel = -1;
  if (!ev) { busy = true; const g = game; audio.play('bad'); const movable = game.canMove(a) && game.canMove(b); if (movable) await board.swap(a, b, true); if (g === game) { busy = false; idle = 0; } return; }
  await run(ev);
}

async function useTool(k) {
  if (busy || !game) return; if (!db.inv[k]) { audio.play('bad'); tip('Acabou. Ganhe mais com 3 estrelas ou nas capitais'); return; }
  if (k === 'colher') { tool = tool === 'colher' ? null : 'colher'; audio.play('click'); renderTools(); if (tool) tip('Toque na casa que você quer tirar'); return; }
  tool = null; db.inv[k]--; save(); renderTools();
  if (k === 'cafe') { game.movesLeft += 5; audio.play('special'); moves(); tip('Cafezinho: mais 5 lances'); return; }
  if (k === 'fue') { const ev = []; game.shuffle(ev); return run(ev); }
  if (k === 'pudim') { const e = game.plant(S.COLOR); if (e) return run([e]); }
}

async function win(g) {
  busy = true; board.speed = 1.35; $('#moves').classList.remove('low');
  if (g.movesLeft > 0) { say('Festa do açúcar!'); await board.wait(0.9); if (g !== game) return; const ev = g.party(); await board.play(ev); if (g !== game) return; }
  setScore(g.score); $('#moves b').textContent = 0; const n = level.n, s = g.score >= level.stars[2] ? 3 : g.score >= level.stars[1] ? 2 : 1, old = db.stars[n] || 0, first = n === db.next, gifts = [];
  if (s === 3 && old < 3) { const k = Object.keys(TOOLS)[(Math.random() * 4) | 0]; db.inv[k]++; gifts.push(k); }
  if (first && isCapital(n)) for (const k in TOOLS) { db.inv[k]++; gifts.push(k); }
  db.stars[n] = Math.max(old, s); db.best[n] = Math.max(db.best[n] || 0, g.score); if (first) db.next++; save(); audio.play('win'); buzz([30, 40, 60]);
  const c = card(`<h2>${STATES[stateOf(n)].fala}</h2><p>Fase ${n} completa: ${lugarOf(n)}</p>${stars(0, true)}<p class="big-n">${fmt(g.score)}</p>${gifts.length ? `<div class="novo"><b>Você ganhou</b>${gifts.map((k) => TOOLS[k][1].split(':')[0]).join(', ')}</div>` : ''}`, [['Jogar de novo', 'alt', () => { close(); start(n); }], ['Seguir viagem', 'go', () => { close(); travel(n, first); }]]);
  const sv = c.querySelectorAll('.stars svg'); for (let i = 0; i < s; i++) setTimeout(() => { sv[i].classList.add('on', 'pop'); audio.play('star', { i }); }, 700 + i * 320);
}
function travel(n, first) {
  showMap(); if (!first) { map.f = n - 1.8; return; } map.vanN = n; map.f = n - 1.8;
  if (n === TOTAL) { card('<h2>Você chegou ao Chuí!</h2><p>Foram 999 fases, 27 estados e muito açúcar. Volte a qualquer fase para buscar as estrelas que faltam.</p>', [['Oba!', 'go', close]]); return; }
  audio.play('engine'); map.drive(n + 1, () => { if (mode !== 'map' || !veil.hidden) return; if (posOf(n + 1) === 1) { const s = STATES[stateOf(n + 1)]; audio.play('win'); card(`<h2>${s.fala}</h2><p>Próximo estado:</p><p class="big-n">${s.nome}</p><p>A viagem começa em ${s.inicio}. Aqui a dica é provar ${s.destaque}.</p>`, [['Jogar', 'go', () => openLevel(n + 1)]]); } else openLevel(n + 1); });
}
function lose() {
  busy = true; audio.play('lose'); const left = game.goals.filter((g) => g.left > 0), has = db.inv.cafe > 0 && cafes < 3;
  card(`<h2>Acabaram os lances</h2><p>Faltou pouco:</p><div class="goals">${left.map((g) => `<div class="goal">${gicon(level, g)}${fmt(g.left)}</div>`).join('')}</div>${has ? `<p>Um cafezinho dá mais 5 lances. Você tem ${db.inv.cafe}.</p>` : ''}`, [['Mapa', 'alt', () => { close(); showMap(); }], ...(has ? [['Tentar de novo', 'alt', () => { close(); start(level.n); }], ['Tomar café', 'go', () => { db.inv.cafe--; cafes++; save(); game.movesLeft += 5; close(); moves(); renderTools(); busy = false; idle = 0; }]] : [['Tentar de novo', 'go', () => { close(); start(level.n); }]])]);
}

// ---------- toque e mouse ----------
canvas.addEventListener('pointerdown', (e) => {
  if (!veil.hidden) return; if (drag && drag.id !== e.pointerId) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ }
  if (mode === 'map') { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ly: e.clientY, lt: e.timeStamp, moved: 0 }; map.vel = 0; return; }
  if (busy) return; const i = board.pick(e.clientX, e.clientY); idle = 0; if (i < 0) { board.sel = -1; return; }
  if (tool === 'colher') { const ev = game.spoon(i); if (!ev) { audio.play('bad'); return; } db.inv.colher--; tool = null; save(); renderTools(); run(ev); return; }
  if (board.sel >= 0 && game.nb[board.sel].includes(i)) { trySwap(board.sel, i); return; }
  const same = board.sel === i; if (!game.p[i]) { board.sel = -1; return; } board.sel = i; board.setHint(null); audio.play('tap'); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, i, same };
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  if (mode === 'map') { const dy = e.clientY - drag.ly, k = 0.0125 * (700 / H) * (map.d / 13), dt = Math.max(8, e.timeStamp - drag.lt); drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); map.driving = null; map.f += dy * k; map.vel = map.vel * 0.6 + 0.4 * (dy * k / dt) * 1000; drag.ly = e.clientY; drag.lt = e.timeStamp; return; }
  if (busy || drag.i == null) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, [ax] = board.cellScreen(0), [bx] = board.cellScreen(1), th = Math.abs(bx - ax) * 0.38;
  if (Math.hypot(dx, dy) < th) return; const c = drag.i % game.W, r = (drag.i / game.W) | 0, h = Math.abs(dx) > Math.abs(dy), nc = c + (h ? Math.sign(dx) : 0), nr = r + (h ? 0 : Math.sign(dy)), a = drag.i; drag = null; if (nc < 0 || nr < 0 || nc >= game.W || nr >= game.H) { board.sel = -1; return; } const b = nr * game.W + nc; if (!game.mask[b]) { board.sel = -1; return; } trySwap(a, b);
});
const up = (e) => { if (!drag || drag.id !== e.pointerId) return; if (mode === 'map') { if (drag.moved < 9 && e.type === 'pointerup') tapMap(e.clientX, e.clientY); else if (e.timeStamp - drag.lt > 80) map.vel = 0; } else if (drag.same) board.sel = -1; drag = null; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { if (mode === 'map') { map.driving = null; map.vel -= Math.max(-120, Math.min(120, e.deltaY)) * 0.07; } }, { passive: true });
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (mode === 'game' && veil.hidden) settings(); return; } if (mode === 'map' && veil.hidden) { if (e.key === 'ArrowUp') map.vel += 9; if (e.key === 'ArrowDown') map.vel -= 9; } });
document.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault());

boot();
if (location.hash === '#teste') window.__g = { get game() { return game; }, get busy() { return busy; }, get board() { return board; }, get map() { return map; }, audio, start, trySwap, openLevel, showMap, db, close, travel };
