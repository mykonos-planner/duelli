(function () {
  'use strict';
  const D = window.DUELLI;

  class SnakeDuel extends D.Game {
    constructor() {
      super();
      const W = D.W;
      const H = D.H;
      this.cols = 13;
      this.rows = 17;
      this.cell = Math.min((W - 26) / this.cols, (H - 26) / this.rows);
      this.bx = (W - this.cols * this.cell) / 2;
      this.by = (H - this.rows * this.cell) / 2;
      this.wins = [0, 0];
      this.pads[0].stick(110, D.H2 - 110, 62);
      this.pads[1].stick(D.W - 110, D.H2 - 110, 62);
      this.reset(1.4);
    }

    reset(delay) {
      this.countdown = delay;
      this.msg = '';
      this.tick = 0;
      this.step = 0.135;
      this.snakes = [
        [{ c: 6, r: 13 }, { c: 6, r: 14 }, { c: 6, r: 15 }],
        [{ c: 6, r: 3 }, { c: 6, r: 2 }, { c: 6, r: 1 }]
      ];
      this.dirs = [
        { c: 0, r: -1 },
        { c: 0, r: 1 }
      ];
      this.pendingDirs = [{ c: 0, r: -1 }, { c: 0, r: 1 }];
      this.food = this.newFood();
    }

    newFood() {
      for (let i = 0; i < 400; i++) {
        const c = Math.floor(D.rand(0, this.cols));
        const r = Math.floor(D.rand(0, this.rows));
        let busy = false;
        for (const s of this.snakes) {
          for (const seg of s) {
            if (seg.c === c && seg.r === r) busy = true;
          }
        }
        if (!busy) return { c: c, r: r };
      }
      return { c: 0, r: 0 };
    }

    readDir(p) {
      const st = this.pads[p].items[0];
      if (!st || st.mag < 0.32) return null;
      const f = D.dir(p, st.jx, st.jy);
      if (Math.abs(f.x) > Math.abs(f.y)) return { c: f.x > 0 ? 1 : -1, r: 0 };
      return { c: 0, r: f.y > 0 ? 1 : -1 };
    }

    update(dt) {
      super.update(dt);
      if (this.countdown > 0) {
        this.countdown -= dt;
        return;
      }
      for (let p = 0; p < 2; p++) {
        const d = this.readDir(p);
        if (!d) continue;
        const cur = this.dirs[p];
        if (d.c === -cur.c && d.r === -cur.r) continue;
        this.pendingDirs[p] = d;
      }

      this.tick += dt;
      while (this.tick >= this.step) {
        this.tick -= this.step;
        this.advance();
        if (this.countdown > 0) return;
      }
    }

    advance() {
      const dead = [false, false];
      const heads = [];
      for (let p = 0; p < 2; p++) {
        this.dirs[p] = this.pendingDirs[p];
        const head = this.snakes[p][0];
        const nh = { c: head.c + this.dirs[p].c, r: head.r + this.dirs[p].r };
        heads.push(nh);
      }

      for (let p = 0; p < 2; p++) {
        const h = heads[p];
        if (h.c < 0 || h.r < 0 || h.c >= this.cols || h.r >= this.rows) dead[p] = true;
      }

      for (let p = 0; p < 2; p++) {
        for (let q = 0; q < 2; q++) {
          const body = this.snakes[q];
          for (let i = 0; i < body.length; i++) {
            if (i === body.length - 1 && !(heads[q].c === body[i].c && heads[q].r === body[i].r)) continue;
            if (body[i].c === heads[p].c && body[i].r === heads[p].r) dead[p] = true;
          }
        }
      }

      if (dead[0] || dead[1]) {
        if (dead[0] && dead[1]) {
          this.msg = 'Pari! Nessun punto';
          this.reset(1.6);
          return;
        }
        const w = dead[0] ? 1 : 0;
        this.wins[w]++;
        if (this.wins[w] >= 3) {
          this.finish(w, this.wins[0], this.wins[1]);
          return;
        }
        this.msg = 'Punto Giocatore ' + (w + 1);
        this.reset(1.5);
        return;
      }

      for (let p = 0; p < 2; p++) {
        const body = this.snakes[p];
        body.unshift(heads[p]);
        const ate = heads[p].c === this.food.c && heads[p].r === this.food.r;
        if (!ate) body.pop();
      }

      if (heads[0].c === this.food.c && heads[0].r === this.food.r) this.food = this.newFood();
      if (heads[1].c === this.food.c && heads[1].r === this.food.r) this.food = this.newFood();
    }

    drawBox(g, c, r, col, alpha, round) {
      const x = this.bx + c * this.cell;
      const y = this.by + r * this.cell;
      D.rr(g, x + 1.5, y + 1.5, this.cell - 3, this.cell - 3, round ? this.cell * 0.34 : 5);
      g.fillStyle = col;
      g.globalAlpha = alpha;
      g.fill();
      g.globalAlpha = 1;
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0a1a16');
      bg.addColorStop(1, '#060f14');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      D.rr(g, this.bx - 6, this.by - 6, this.cols * this.cell + 12, this.rows * this.cell + 12, 18);
      g.fillStyle = 'rgba(255,255,255,0.03)';
      g.fill();
      g.strokeStyle = 'rgba(90,230,180,0.18)';
      g.lineWidth = 2;
      g.stroke();

      g.fillStyle = 'rgba(255,255,255,0.025)';
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          if ((r + c) % 2 === 0) g.fillRect(this.bx + c * this.cell, this.by + r * this.cell, this.cell, this.cell);
        }
      }

      D.dot(
        g,
        this.bx + this.food.c * this.cell + this.cell / 2,
        this.by + this.food.r * this.cell + this.cell / 2,
        this.cell * 0.28,
        '#ffcf4d',
        18
      );

      for (let p = 0; p < 2; p++) {
        const body = this.snakes[p];
        const col = D.pc(p);
        for (let i = body.length - 1; i >= 0; i--) {
          const seg = body[i];
          this.drawBox(g, seg.c, seg.r, col, i === 0 ? 1 : 0.72 - Math.min(0.35, i * 0.02), i === 0);
        }
      }

      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        D.drawStick(g, this.pads[p].items[0], D.pc(p));
        g.restore();
      }

      D.hud(g, this.wins[0], this.wins[1]);

      if (this.countdown > 0) {
        D.text(g, 'PRONTI', W / 2, H / 2, 40, 'rgba(234,242,255,0.9)', { weight: 900 });
      } else if (this.msg) {
        D.text(g, this.msg, W / 2, H / 2, 28, 'rgba(234,242,255,0.92)', { weight: 800 });
      }
    }
  }

  D.register({
    id: 'serpenti',
    name: 'Serpenti',
    icon: '🐍',
    tag: 'Mangia e non schiantarti',
    grad: ['#0f4a36', '#08170f'],
    howto: {
      goal: 'Fai schiantare l\'avversario contro un muro, un corpo o la tua coda. Primo a 3 punti.',
      p1: [
        'Joystick: scegli la direzione (su, giù, destra, sinistra).',
        'Mangia il frutto giallo per allungarti.',
        'Non toccare muri, te stesso o l\'altro serpente.'
      ],
      p2: [
        'Joystick: scegli la direzione (su, giù, destra, sinistra).',
        'Mangia il frutto giallo per allungarti.',
        'Non toccare muri, te stesso o l\'altro serpente.'
      ]
    },
    create: function () {
      return new SnakeDuel();
    }
  });
})();
