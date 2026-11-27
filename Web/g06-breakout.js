(function () {
  'use strict';
  const D = window.DUELLI;

  const COLS = 6;
  const ROWS = 4;

  class Breakout extends D.Game {
    constructor() {
      super();
      this.players = [this.newCourt(), this.newCourt()];
      this.max = COLS * ROWS;
    }

    newCourt() {
      const W = D.W;
      const H2 = D.H2;
      const bw = (W - 96) / COLS;
      const bh = 24;
      const bricks = [];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          bricks.push({
            x: 48 + c * bw,
            y: 78 + r * (bh + 8),
            w: bw - 8,
            h: bh,
            alive: true
          });
        }
      }
      return {
        bricks: bricks,
        left: bricks.length,
        paddle: { x: W / 2, y: H2 - 54, w: Math.min(W * 0.27, 200), h: 15 },
        ball: { x: W / 2, y: H2 - 96, vx: 0, vy: -1, launched: false },
        delay: 0.7,
        hit: 0
      };
    }

    update(dt) {
      super.update(dt);
      const W = D.W;
      const H2 = D.H2;

      for (let p = 0; p < 2; p++) {
        const P = this.players[p];
        let touch = null;
        for (const t of D.touches.values()) {
          if (t.player === p) {
            touch = t;
            break;
          }
        }
        if (touch) {
          const target = D.clamp(touch.lx, P.paddle.w / 2 + 10, W - P.paddle.w / 2 - 10);
          P.paddle.x = D.lerp(P.paddle.x, target, Math.min(1, dt * 26));
        }
        if (P.hit > 0) P.hit -= dt;

        const b = P.ball;
        if (!b.launched) {
          b.x = P.paddle.x;
          b.y = P.paddle.y - 26;
          P.delay -= dt;
          if (P.delay <= 0) {
            const a = D.rand(-0.4, 0.4);
            b.vx = Math.sin(a);
            b.vy = -Math.cos(a);
            b.launched = true;
          }
          continue;
        }

        const speed = 360 + (this.max - P.left) * 5;
        const steps = 2;
        const sdt = dt / steps;
        let lost = false;
        for (let s = 0; s < steps && !lost; s++) {
          b.x += b.vx * speed * sdt;
          b.y += b.vy * speed * sdt;

          if (b.x < 12) {
            b.x = 12;
            b.vx = Math.abs(b.vx);
          }
          if (b.x > W - 12) {
            b.x = W - 12;
            b.vx = -Math.abs(b.vx);
          }
          if (b.y < 14) {
            b.y = 14;
            b.vy = Math.abs(b.vy);
          }

          const r = 9;
          const pad = P.paddle;
          if (b.y + r > pad.y - pad.h / 2 && b.y < pad.y + 12 && b.vy > 0) {
            if (Math.abs(b.x - pad.x) < pad.w / 2 + r) {
              b.y = pad.y - pad.h / 2 - r;
              const off = (b.x - pad.x) / (pad.w / 2);
              b.vx = off * 0.9;
              b.vy = -1;
            }
          }

          for (const k of P.bricks) {
            if (!k.alive) continue;
            if (b.x + r > k.x && b.x - r < k.x + k.w && b.y + r > k.y && b.y - r < k.y + k.h) {
              const ox = Math.min(b.x + r - k.x, k.x + k.w - (b.x - r));
              const oy = Math.min(b.y + r - k.y, k.y + k.h - (b.y - r));
              if (ox < oy) {
                b.x += b.vx > 0 ? -ox : ox;
                b.vx = -b.vx;
              } else {
                b.y += b.vy > 0 ? -oy : oy;
                b.vy = -b.vy;
              }
              k.alive = false;
              P.left--;
              P.hit = 0.25;
              break;
            }
          }

          if (b.y > H2 + 30) lost = true;
        }

        const m = Math.hypot(b.vx, b.vy) || 1;
        b.vx /= m;
        b.vy /= m;

        if (lost) {
          b.launched = false;
          b.x = P.paddle.x;
          b.y = P.paddle.y - 26;
          P.delay = 0.8;
        }

        if (P.left <= 0) {
          this.finish(p, this.max - this.players[0].left, this.max - this.players[1].left);
          return;
        }
      }
    }

    drawCourt(g, p) {
      const W = D.W;
      const H2 = D.H2;
      const P = this.players[p];
      const col = D.pc(p);

      g.fillStyle = p === 0 ? '#0a1220' : '#0d1018';
      g.fillRect(0, 0, W, H2);

      g.save();
      g.strokeStyle = 'rgba(255,255,255,0.05)';
      g.lineWidth = 1;
      for (let y = 0; y < H2; y += 40) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
      }
      g.restore();

      for (const k of P.bricks) {
        if (!k.alive) continue;
        g.save();
        g.shadowColor = col;
        g.shadowBlur = 12;
        D.rr(g, k.x, k.y, k.w, k.h, 7);
        g.fillStyle = col;
        g.globalAlpha = 0.82;
        g.fill();
        g.restore();
      }

      const pad = P.paddle;
      g.save();
      g.shadowColor = col;
      g.shadowBlur = 20;
      D.rr(g, pad.x - pad.w / 2, pad.y - pad.h / 2, pad.w, pad.h, 7);
      g.fillStyle = col;
      g.fill();
      g.restore();

      const b = P.ball;
      D.dot(g, b.x, b.y, 9, '#f6fbff', 18);

      D.text(g, P.left + ' mattoni', W / 2, 44, 17, 'rgba(234,242,255,0.55)', { weight: 700 });
    }

    draw(g) {
      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        this.drawCourt(g, p);
        g.restore();
      }

      g.save();
      g.strokeStyle = 'rgba(140,190,255,0.22)';
      g.lineWidth = 2;
      g.setLineDash([12, 12]);
      g.beginPath();
      g.moveTo(0, D.H / 2);
      g.lineTo(D.W, D.H / 2);
      g.stroke();
      g.restore();

      D.hud(g, this.max - this.players[0].left, this.max - this.players[1].left);
    }
  }

  D.register({
    id: 'mattoni',
    name: 'Rompi Mattoni',
    icon: '🧱',
    tag: 'Gara a chi pulisce prima',
    grad: ['#3a2a63', '#160f28'],
    howto: {
      goal: 'Ogni giocatore ha il suo muro di 24 mattoni: vince chi lo distrugge tutto per primo.',
      p1: [
        'Trascina il dito nella tua metà: la racchetta segue in orizzontale.',
        'Rimbalza la pallina e colpisci tutti i mattoni.',
        'Se la pallina cade, riparte da sola.'
      ],
      p2: [
        'Trascina il dito nella tua metà: la racchetta segue in orizzontale.',
        'Rimbalza la pallina e colpisci tutti i mattoni.',
        'Se la pallina cade, riparte da sola.'
      ]
    },
    create: function () {
      return new Breakout();
    }
  });
})();
