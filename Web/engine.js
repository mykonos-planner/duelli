/* Duelli — motore condiviso dei minigiochi */
(function () {
  'use strict';

  const TAU = Math.PI * 2;

  const D = (window.DUELLI = {
    games: [],
    W: 768,
    H: 1024,
    H2: 512,
    dpr: 1,
    mode: 'home',
    current: null,
    pendingId: null,
    COL: { p1: '#31e6a8', p2: '#ff5f8f', ink: '#eaf2ff', muted: '#93a7c9' }
  });

  D.TAU = TAU;
  D.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  D.rand = (a, b) => a + Math.random() * (b - a);
  D.lerp = (a, b, t) => a + (b - a) * t;
  D.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  D.pc = (p) => (p === 0 ? D.COL.p1 : D.COL.p2);
  D.register = function (def) {
    D.games.push(def);
  };

  /* ---------------- canvas ---------------- */
  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');
  D.cv = cv;
  D.ctx = ctx;

  function resize() {
    const w = Math.round(cv.clientWidth || window.innerWidth);
    const h = Math.round(cv.clientHeight || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    D.W = w;
    D.H = h;
    D.H2 = h / 2;
    D.dpr = dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 150));
  resize();

  /* ---------------- disegno ---------------- */
  D.rr = function (g, x, y, w, h, r) {
    const q = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    g.beginPath();
    g.moveTo(x + q, y);
    g.lineTo(x + w - q, y);
    g.quadraticCurveTo(x + w, y, x + w, y + q);
    g.lineTo(x + w, y + h - q);
    g.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
    g.lineTo(x + q, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - q);
    g.lineTo(x, y + q);
    g.quadraticCurveTo(x, y, x + q, y);
    g.closePath();
  };

  D.dot = function (g, x, y, r, color, glow) {
    g.save();
    if (glow) {
      g.shadowColor = color;
      g.shadowBlur = glow;
    }
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.restore();
  };

  D.text = function (g, str, x, y, size, color, opts) {
    opts = opts || {};
    g.save();
    g.font = (opts.weight || 700) + ' ' + size + 'px ui-rounded, -apple-system, "SF Pro Rounded", system-ui, sans-serif';
    g.fillStyle = color;
    g.textAlign = opts.align || 'center';
    g.textBaseline = opts.baseline || 'middle';
    if (opts.alpha != null) g.globalAlpha = opts.alpha;
    g.fillText(str, x, y);
    g.restore();
  };

  D.bar = function (g, x, y, w, h, pct, color) {
    pct = D.clamp(pct, 0, 1);
    g.save();
    D.rr(g, x, y, w, h, h / 2);
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.fill();
    if (pct > 0.001) {
      D.rr(g, x, y, Math.max(h, w * pct), h, h / 2);
      g.fillStyle = color;
      g.fill();
    }
    g.restore();
  };

  /* trasforma lo spazio "corte" del giocatore: (0,0) in alto a sinistra
     della sua vista, fino a (W, H/2) */
  D.local = function (g, p) {
    g.save();
    g.translate(p === 1 ? D.W : 0, D.H2);
    if (p === 1) g.rotate(Math.PI);
  };

  D.toField = (p, lx, ly) =>
    p === 0 ? { x: lx, y: D.H2 + ly } : { x: D.W - lx, y: D.H2 - ly };

  D.dir = (p, x, y) => (p === 0 ? { x: x, y: y } : { x: -x, y: -y });

  D.hud = function (g, a, b) {
    for (let p = 0; p < 2; p++) {
      D.local(g, p);
      const v = String(p === 0 ? a : b);
      g.save();
      D.rr(g, D.W - 104, D.H2 - 62, 78, 50, 25);
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.10)';
      g.lineWidth = 1.5;
      g.stroke();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '800 30px ui-rounded, -apple-system, system-ui, sans-serif';
      g.fillStyle = D.pc(p);
      g.fillText(v, D.W - 65, D.H2 - 36);
      g.restore();
      g.restore();
    }
  };

  /* ---------------- controlli ---------------- */
  class Stick {
    constructor(player, x, y, r, opts) {
      this.kind = 'stick';
      this.player = player;
      this.x = x;
      this.y = y;
      this.r = r;
      this.opts = opts || {};
      this.pid = null;
      this.down = false;
      this.jx = 0;
      this.jy = 0;
      this.mag = 0;
      this.kx = 0;
      this.ky = 0;
    }
    hit(t) {
      const grab = this.opts.grab || 1.45;
      return Math.hypot(t.lx - this.x, t.ly - this.y) <= this.r * grab;
    }
    begin(t) {
      this.pid = t.id;
      this.down = true;
      this.track(t);
    }
    move(t) {
      this.track(t);
    }
    track(t) {
      let dx = t.lx - this.x;
      let dy = t.ly - this.y;
      const m = Math.hypot(dx, dy) || 0.0001;
      const k = Math.min(m, this.r) / m;
      this.kx = dx * k;
      this.ky = dy * k;
      this.jx = this.kx / this.r;
      this.jy = this.ky / this.r;
      this.mag = Math.min(m / this.r, 1);
    }
    end() {
      this.pid = null;
      this.down = false;
      this.jx = 0;
      this.jy = 0;
      this.mag = 0;
      this.kx = 0;
      this.ky = 0;
    }
  }

  class Btn {
    constructor(player, x, y, r, opts) {
      this.kind = 'btn';
      this.player = player;
      this.x = x;
      this.y = y;
      this.r = r;
      this.opts = opts || {};
      this.pid = null;
      this.down = false;
      this.pressed = false;
    }
    hit(t) {
      return Math.hypot(t.lx - this.x, t.ly - this.y) <= this.r * 1.2;
    }
    begin(t) {
      this.pid = t.id;
      this.down = true;
      this.pressed = true;
    }
    move() {}
    end() {
      this.pid = null;
      this.down = false;
    }
    take() {
      if (this.pressed) {
        this.pressed = false;
        return true;
      }
      return false;
    }
  }

  class PadSet {
    constructor(player) {
      this.player = player;
      this.items = [];
    }
    stick(x, y, r, opts) {
      const s = new Stick(this.player, x, y, r, opts);
      this.items.push(s);
      return s;
    }
    button(x, y, r, opts) {
      const b = new Btn(this.player, x, y, r, opts);
      this.items.push(b);
      return b;
    }
    start(t) {
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        if (it.pid === null && it.hit(t)) {
          it.begin(t);
          return true;
        }
      }
      return false;
    }
    move(t) {
      for (let i = 0; i < this.items.length; i++) if (this.items[i].pid === t.id) this.items[i].move(t);
    }
    end(t) {
      for (let i = 0; i < this.items.length; i++) if (this.items[i].pid === t.id) this.items[i].end();
    }
    release() {
      for (let i = 0; i < this.items.length; i++) this.items[i].end();
    }
  }

  D.drawStick = function (g, s, color) {
    g.save();
    g.globalAlpha = 0.55;
    g.beginPath();
    g.arc(s.x, s.y, s.r, 0, TAU);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(255,255,255,0.13)';
    g.stroke();
    g.globalAlpha = s.down ? 0.95 : 0.6;
    g.beginPath();
    g.arc(s.x + s.kx, s.y + s.ky, s.r * 0.42, 0, TAU);
    g.fillStyle = color;
    g.shadowColor = color;
    g.shadowBlur = 16;
    g.fill();
    g.restore();
  };

  D.drawBtn = function (g, b, color, label) {
    g.save();
    g.beginPath();
    g.arc(b.x, b.y, b.r, 0, TAU);
    g.fillStyle = b.down ? color : 'rgba(255,255,255,0.07)';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = color;
    g.globalAlpha = b.down ? 0.95 : 0.7;
    g.stroke();
    g.globalAlpha = 1;
    D.text(g, label, b.x, b.y, b.r * 0.4, b.down ? '#06131b' : color, { weight: 800 });
    g.restore();
  };

  /* ---------------- classe base gioco ---------------- */
  D.Game = class Game {
    constructor() {
      this.done = false;
      this.time = 0;
      this.pads = [new PadSet(0), new PadSet(1)];
    }
    update(dt) {
      this.time += dt;
    }
    draw() {}
    onDown(t) {
      return this.pads[t.player].start(t);
    }
    onMove(t) {
      this.pads[t.player].move(t);
    }
    onUp(t) {
      this.pads[t.player].end(t);
    }
    finish(winner, a, b) {
      if (this.done) return;
      this.done = true;
      D.finishGame(winner, a, b);
    }
  };

  /* ---------------- input multi-touch ---------------- */
  const touches = new Map();
  D.touches = touches;

  function localize(t) {
    if (t.player === 1) {
      t.lx = D.W - t.sx;
      t.ly = D.H2 - t.sy;
    } else {
      t.lx = t.sx;
      t.ly = t.sy - D.H2;
    }
  }

  function tDown(id, x, y) {
    if (D.mode !== 'play' || !D.current) return;
    const t = { id: id, sx: x, sy: y, ox: x, oy: y, age: 0, player: y < D.H2 ? 1 : 0 };
    localize(t);
    touches.set(id, t);
    try {
      D.current.game.onDown(t);
    } catch (e) {
      console.error('[duelli] onDown', e);
    }
  }

  function tMove(id, x, y) {
    const t = touches.get(id);
    if (!t) return;
    t.sx = x;
    t.sy = y;
    localize(t);
    if (D.mode === 'play' && D.current) {
      try {
        D.current.game.onMove(t);
      } catch (e) {
        console.error('[duelli] onMove', e);
      }
    }
  }

  function tUp(id) {
    const t = touches.get(id);
    if (!t) return;
    touches.delete(id);
    if (D.mode === 'play' && D.current) {
      try {
        D.current.game.onUp(t);
      } catch (e) {
        console.error('[duelli] onUp', e);
      }
    }
  }

  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (hasTouch) {
    cv.addEventListener('touchstart', function (e) {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const c = e.changedTouches[i];
        tDown('t' + c.identifier, c.clientX, c.clientY);
      }
    }, { passive: false });
    cv.addEventListener('touchmove', function (e) {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const c = e.changedTouches[i];
        tMove('t' + c.identifier, c.clientX, c.clientY);
      }
    }, { passive: false });
    const end = function (e) {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) tUp('t' + e.changedTouches[i].identifier);
    };
    cv.addEventListener('touchend', end, { passive: false });
    cv.addEventListener('touchcancel', end, { passive: false });
  } else {
    cv.addEventListener('mousedown', (e) => tDown('mouse', e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => tMove('mouse', e.clientX, e.clientY));
    window.addEventListener('mouseup', () => tUp('mouse'));
  }

  /* ---------------- ciclo ---------------- */
  let lastTs = 0;
  let rafId = 0;
  let errors = 0;

  function frame(ts) {
    rafId = requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    let dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;

    for (const t of touches.values()) t.age += dt;

    if (D.mode === 'play' && D.current) {
      try {
        D.current.game.update(dt);
        D.current.game.draw(ctx);
      } catch (e) {
        errors++;
        if (errors < 4) console.error('[duelli] frame', e);
      }
    }
  }

  function ambient() {
    const W = D.W;
    const H = D.H;
    const g = ctx;
    g.save();
    g.fillStyle = '#070b16';
    g.fillRect(0, 0, W, H);
    let rad = g.createRadialGradient(W / 2, H * 0.02, 0, W / 2, H * 0.02, H * 0.55);
    rad.addColorStop(0, 'rgba(255,95,143,0.18)');
    rad.addColorStop(1, 'rgba(255,95,143,0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, W, H);
    rad = g.createRadialGradient(W / 2, H * 0.98, 0, W / 2, H * 0.98, H * 0.55);
    rad.addColorStop(0, 'rgba(49,230,168,0.18)');
    rad.addColorStop(1, 'rgba(49,230,168,0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, W, H);
    g.restore();
  }

  /* ---------------- schermate ---------------- */
  const el = {
    home: document.getElementById('home'),
    intro: document.getElementById('intro'),
    result: document.getElementById('result'),
    grid: document.getElementById('grid'),
    quit: document.getElementById('quit')
  };

  function show(name) {
    el.home.classList.toggle('show', name === 'home');
    el.intro.classList.toggle('show', name === 'intro');
    el.result.classList.toggle('show', name === 'result');
    el.quit.classList.toggle('show', D.mode === 'play');
  }

  function buildHome() {
    let html = '';
    D.games.forEach(function (def, i) {
      html +=
        '<button class="card" data-id="' + def.id + '" style="background:linear-gradient(155deg,' + def.grad[0] + ',' + def.grad[1] + ')">' +
        '<div class="card-ic">' + def.icon + '</div>' +
        '<div class="card-no">' + (i + 1 < 10 ? '0' + (i + 1) : i + 1) + '</div>' +
        '<div class="card-name">' + def.name + '</div>' +
        '<div class="card-tag">' + def.tag + '</div>' +
        '</button>';
    });
    el.grid.innerHTML = html;
    const cards = el.grid.querySelectorAll('.card');
    for (let i = 0; i < cards.length; i++) {
      cards[i].addEventListener('click', function () {
        openIntro(this.getAttribute('data-id'));
      });
    }
  }

  function openIntro(id) {
    const def = D.games.find((g) => g.id === id);
    if (!def) return;
    D.mode = 'intro';
    D.pendingId = id;
    const list = (arr) => arr.map((x) => '<li>' + x + '</li>').join('');
    el.intro.innerHTML =
      '<div class="half half-top"><div class="pcard hp2">' +
      '<div class="pname"><span class="pip"></span>Giocatore 2</div>' +
      '<ul>' + list(def.howto.p2) + '</ul></div></div>' +
      '<div class="half half-bot"><div class="pcard hp1">' +
      '<div class="pname"><span class="pip"></span>Giocatore 1</div>' +
      '<ul>' + list(def.howto.p1) + '</ul></div></div>' +
      '<div class="center-card intro-card">' +
      '<div class="cc-ic" style="background:linear-gradient(150deg,' + def.grad[0] + ',' + def.grad[1] + ')">' + def.icon + '</div>' +
      '<h1>' + def.name + '</h1>' +
      '<p>' + def.howto.goal + '</p>' +
      '<button class="btn primary" data-act="go">Inizia</button>' +
      '<button class="btn ghost" data-act="back">Torna ai giochi</button>' +
      '</div>';
    el.intro.querySelector('[data-act="go"]').addEventListener('click', () => D.startGame(id));
    el.intro.querySelector('[data-act="back"]').addEventListener('click', () => {
      D.mode = 'home';
      D.current = null;
      show('home');
    });
    show('intro');
  }

  D.startGame = function (id) {
    const def = D.games.find((g) => g.id === id);
    if (!def) return;
    D.pendingId = id;
    let game = null;
    try {
      game = def.create();
    } catch (e) {
      console.error('[duelli] creazione gioco ' + id, e);
      return;
    }
    D.current = { def: def, game: game };
    D.mode = 'play';
    touches.clear();
    lastTs = 0;
    el.quit.classList.add('show');
    show(null);
  };

  D.finishGame = function (winner, a, b) {
    if (!D.current) return;
    D.mode = 'result';
    touches.clear();
    if (D.current.game && D.current.game.pads) {
      D.current.game.pads[0].release();
      D.current.game.pads[1].release();
    }
    renderResult(D.current.def, winner, a, b);
    show('result');
  };

  function renderResult(def, winner, a, b) {
    const name = winner === 0 ? 'Giocatore 1' : winner === 1 ? 'Giocatore 2' : null;
    const color = winner === 0 ? D.COL.p1 : winner === 1 ? D.COL.p2 : D.COL.ink;
    const title = name ? 'Vince ' + name : 'Pareggio';
    const score =
      a != null && b != null
        ? '<div class="score"><span style="color:' + D.COL.p1 + '">' + a + '</span><em>·</em><span style="color:' + D.COL.p2 + '">' + b + '</span></div>'
        : '';
    el.result.innerHTML =
      '<div class="center-card result-card">' +
      '<div class="trophy">🏆</div>' +
      '<h1 style="color:' + color + '">' + title + '</h1>' +
      score +
      '<button class="btn primary" data-act="again">Rigioca</button>' +
      '<button class="btn ghost" data-act="menu">Tutti i giochi</button>' +
      '</div>';
    el.result.querySelector('[data-act="again"]').addEventListener('click', () => D.startGame(def.id));
    el.result.querySelector('[data-act="menu"]').addEventListener('click', () => {
      D.mode = 'home';
      D.current = null;
      show('home');
    });
  }

  el.quit.addEventListener('click', function () {
    if (D.mode !== 'play') return;
    touches.clear();
    if (D.current && D.current.game && D.current.game.pads) {
      D.current.game.pads[0].release();
      D.current.game.pads[1].release();
    }
    D.mode = 'home';
    D.current = null;
    show('home');
  });

  D.boot = function () {
    resize();
    buildHome();
    ambient();
    show('home');
    if (!rafId) rafId = requestAnimationFrame(frame);
  };

  /* hook usati dai test automatici */
  D.sim = {
    start: (id) => D.startGame(id),
    step: function (frames) {
      if (!D.current) return 'no-game';
      for (let i = 0; i < frames; i++) {
        D.current.game.update(1 / 60);
        D.current.game.draw(ctx);
      }
      return 'ok';
    },
    touch: function (kind, x, y, id) {
      id = id || 'x';
      if (kind === 'down') tDown(id, x, y);
      else if (kind === 'move') tMove(id, x, y);
      else tUp(id);
      return 'ok';
    },
    mode: () => D.mode
  };
})();
