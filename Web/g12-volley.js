(function () {
  'use strict';
  const D = window.DUELLI;
  const TAU = Math.PI * 2;

  class Volley extends D.Game {
    constructor() {
      super();
      const W = D.W;
      const H = D.H;
      this.limit = 5;
      this.score = [0, 0];
      this.pr = Math.min(W * 0.062, 50);
      this.br = 17;
      this.pad = [
        { x: W / 2, y: H * 0.78 },
        { x: W / 2, y: H * 0.22 }
      ];
      this.ball = { x: W / 2, y: H / 2 - 40, vx: 0, vy: 0 };
      this.serveDelay = 1;
      this.flash = 0;
    }

    serve() {
      const W = D.W;
      const H = D.H;
      this.ball.x = W / 2;
      this.ball.y = H / 2;
      this.ball.vx = D.rand(-110, 110);
      this.ball.vy = 0;
      this.serveDelay = 1;
    }

    point(p) {
      this.score[p]++;
      this.flash = 0.8;
      if (this.score[p] >= this.limit) {
        this.finish(p, this.score[0], this.score[1]);
        return;
      }
      this.serve();
    }

    update(dt) {
      super.update(dt);
      const W = D.W;
      const H = D.H;

      if (this.flash > 0) this.flash -= dt;

      for (let p = 0; p < 2; p++) {
        let touch = null;
        for (const t of D.touches.values()) {
          if (t.player === p) {
            touch = t;
            break;
          }
        }
        if (touch) {
          const tx = D.clamp(touch.sx, this.pr + 8, W - this.pr - 8);
          const ty = p === 0
            ? D.clamp(touch.sy, H / 2 + this.pr + 8, H - this.pr - 8)
            : D.clamp(touch.sy, this.pr + 8, H / 2 - this.pr - 8);
          this.pad[p].x = D.lerp(this.pad[p].x, tx, Math.min(1, dt * 24));
          this.pad[p].y = D.lerp(this.pad[p].y, ty, Math.min(1, dt * 24));
        }
      }

      if (this.serveDelay > 0) {
        this.serveDelay -= dt;
        return;
      }

      const steps = 3;
      const sdt = dt / steps;
      for (let s = 0; s < steps; s++) {
        const b = this.ball;
        b.vy += 1000 * sdt;
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;

        if (b.x < this.br + 8) {
          b.x = this.br + 8;
          b.vx = Math.abs(b.vx) * 0.94;
        }
        if (b.x > W - this.br - 8) {
          b.x = W - this.br - 8;
          b.vx = -Math.abs(b.vx) * 0.94;
        }

        for (let p = 0; p < 2; p++) {
          const pad = this.pad[p];
          const dx = b.x - pad.x;
          const dy = b.y - pad.y;
          const d = Math.hypot(dx, dy);
          const min = this.pr + this.br;
          if (d < min && d > 0.01) {
            const nx = dx / d;
            const ny = dy / d;
            b.x = pad.x + nx * min;
            b.y = pad.y + ny * min;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= 1.65 * vn * nx;
              b.vy -= 1.65 * vn * ny;
            }
            if (p === 0 && b.vy > -240) b.vy = -260;
            if (p === 1 && b.vy < 240) b.vy = 260;
            b.vx = D.clamp(b.vx, -900, 900);

            const sp = Math.hypot(b.vx, b.vy);
            const max = 1250;
            if (sp > max) {
              b.vx = (b.vx / sp) * max;
              b.vy = (b.vy / sp) * max;
            }
          }
        }

        if (b.y > H + 50) {
          this.point(1);
          return;
        }
        if (b.y < -50) {
          this.point(0);
          return;
        }
      }
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0d1b33');
      bg.addColorStop(0.5, '#102542');
      bg.addColorStop(1, '#0d1b33');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      g.save();
      g.strokeStyle = 'rgba(255,255,255,0.10)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, H / 2);
      g.lineTo(W, H / 2);
      g.stroke();

      g.strokeStyle = 'rgba(255,255,255,0.16)';
      g.lineWidth = 1;
      for (let y = H / 2 - 12; y <= H / 2 + 12; y += 12) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
      }

      g.strokeStyle = 'rgba(120,200,255,0.5)';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(0, H / 2);
      g.lineTo(W, H / 2);
      g.stroke();
      g.restore();

      for (let p = 0; p < 2; p++) {
        const pad = this.pad[p];
        const col = D.pc(p);
        D.dot(g, pad.x, pad.y, this.pr + 7, 'rgba(255,255,255,0.05)');
        D.dot(g, pad.x, pad.y, this.pr, col, 24);
        D.dot(g, pad.x, pad.y, this.pr * 0.5, 'rgba(5,16,26,0.35)');
      }

      D.dot(g, this.ball.x, this.ball.y, this.br + 6, 'rgba(255,255,255,0.10)');
      D.dot(g, this.ball.x, this.ball.y, this.br, '#fdf6e3', 24);

      if (this.flash > 0) {
        g.save();
        g.globalAlpha = Math.min(1, this.flash);
        D.text(g, 'PUNTO!', W / 2, H / 2, 38, '#ffffff', { weight: 900 });
        g.restore();
      }

      D.hud(g, this.score[0], this.score[1]);
    }
  }

  D.register({
    id: 'volley',
    name: 'Pallavolo',
    icon: '🏐',
    tag: 'Non farla cadere · 5 punti',
    grad: ['#1a4b63', '#08161f'],
    howto: {
      goal: 'La palla non deve toccare il pavimento dalla tua parte. Primo a 5 punti.',
      p1: [
        'Trascina il dito nella tua metà: il disco segue il dito (su e giù, destra e sinistra).',
        'Colpisci la palla dal basso per lanciarla oltre la rete.',
        'La rete è la linea luminosa a metà iPad.'
      ],
      p2: [
        'Trascina il dito nella tua metà: il disco segue il dito (su e giù, destra e sinistra).',
        'Colpisci la palla dal basso per lanciarla oltre la rete.',
        'La rete è la linea luminosa a metà iPad.'
      ]
    },
    create: function () {
      return new Volley();
    }
  });
})();
