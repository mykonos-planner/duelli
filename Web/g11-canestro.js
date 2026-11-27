(function () {
  'use strict';
  const D = window.DUELLI;
  const TAU = Math.PI * 2;

  class Canestro extends D.Game {
    constructor() {
      super();
      this.limit = 5;
      this.hoop = { x: D.W / 2, y: 136, w: 100 };
      this.p = [this.newP(), this.newP()];
      this.aim = [null, null];
      this.flash = [0, 0];
      this.br = 15;
    }

    newP() {
      return { x: D.W / 2, y: D.H2 - 130, vx: 0, vy: 0, ready: true, score: 0 };
    }

    onDown(t) {
      const p = t.player;
      if (!this.p[p].ready || this.aim[p]) return;
      this.aim[p] = { id: t.id, sx: t.lx, sy: t.ly, x: t.lx, y: t.ly };
    }

    onMove(t) {
      const a = this.aim[t.player];
      if (a && a.id === t.id) {
        a.x = t.lx;
        a.y = t.ly;
      }
    }

    onUp(t) {
      const p = t.player;
      const a = this.aim[p];
      if (!a || a.id !== t.id) return;
      this.aim[p] = null;
      const dx = a.x - a.sx;
      const dy = a.y - a.sy;
      const m = Math.hypot(dx, dy);
      if (m < 22) return;
      const b = this.p[p];
      const sp = Math.min(1750, m * 7.4);
      b.vx = (dx / m) * sp;
      b.vy = (dy / m) * sp;
      b.ready = false;
      this.flash[p] = 0.35;
    }

    goal(p) {
      const b = this.p[p];
      b.score++;
      b.ready = true;
      this.flash[p] = 1;
      if (b.score >= this.limit) this.finish(p, this.p[0].score, this.p[1].score);
    }

    update(dt) {
      super.update(dt);
      for (let p = 0; p < 2; p++) this.sim(p, dt);
    }

    sim(p, dt) {
      const b = this.p[p];
      const W = D.W;
      const H2 = D.H2;
      if (this.flash[p] > 0) this.flash[p] -= dt;
      if (b.ready) {
        b.x = W / 2;
        b.y = H2 - 130;
        b.vx = 0;
        b.vy = 0;
        return;
      }
      const steps = 3;
      const sdt = dt / steps;
      for (let s = 0; s < steps; s++) {
        const prevY = b.y;
        b.vy += 1480 * sdt;
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;

        if (b.x < 14 + this.br) {
          b.x = 14 + this.br;
          b.vx = Math.abs(b.vx) * 0.72;
        }
        if (b.x > W - 14 - this.br) {
          b.x = W - 14 - this.br;
          b.vx = -Math.abs(b.vx) * 0.72;
        }
        if (b.y < 44 + this.br) {
          b.y = 44 + this.br;
          b.vy = Math.abs(b.vy) * 0.55;
        }

        const bb = { x: this.hoop.x - 72, y: 100, w: 144, h: 10 };
        if (b.x > bb.x - this.br && b.x < bb.x + bb.w + this.br && b.y - this.br < bb.y + bb.h && b.y + this.br > bb.y) {
          if (b.vy < 0 && b.y > bb.y) {
            b.y = bb.y + bb.h + this.br;
            b.vy = Math.abs(b.vy) * 0.55;
          }
        }

        for (let side = -1; side <= 1; side += 2) {
          const rx = this.hoop.x + side * (this.hoop.w / 2);
          const ry = this.hoop.y;
          const d = Math.hypot(b.x - rx, b.y - ry);
          const min = this.br + 7;
          if (d < min && d > 0.01) {
            const nx = (b.x - rx) / d;
            const ny = (b.y - ry) / d;
            b.x = rx + nx * min;
            b.y = ry + ny * min;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= 1.45 * vn * nx;
              b.vy -= 1.45 * vn * ny;
            }
          }
        }

        if (
          prevY > this.hoop.y &&
          b.y <= this.hoop.y &&
          Math.abs(b.x - this.hoop.x) < this.hoop.w / 2 - 2 &&
          b.vy < 0
        ) {
          this.goal(p);
          return;
        }

        if (b.y > H2 + 40) {
          b.ready = true;
          return;
        }
      }
    }

    drawCourt(g, p) {
      const W = D.W;
      const H2 = D.H2;
      const col = D.pc(p);
      const b = this.p[p];

      g.fillStyle = p === 0 ? '#141024' : '#161021';
      g.fillRect(0, 0, W, H2);

      g.strokeStyle = 'rgba(255,255,255,0.05)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(W / 2, H2 + 40, 150, Math.PI, TAU);
      g.stroke();

      g.fillStyle = 'rgba(255,255,255,0.05)';
      g.fillRect(W / 2 - 72, 100, 144, 10);
      g.fillStyle = col;
      g.globalAlpha = 0.55;
      g.fillRect(W / 2 - 72, 96, 144, 5);
      g.globalAlpha = 1;

      g.strokeStyle = col;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(W / 2 - this.hoop.w / 2, this.hoop.y);
      g.lineTo(W / 2 + this.hoop.w / 2, this.hoop.y);
      g.stroke();

      g.strokeStyle = 'rgba(255,255,255,0.22)';
      g.lineWidth = 1.6;
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        g.beginPath();
        g.moveTo(W / 2 - this.hoop.w / 2 + 4, this.hoop.y);
        g.lineTo(W / 2 - this.hoop.w / 2 + 16 + (this.hoop.w - 32) * t, this.hoop.y + 34);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(W / 2 - this.hoop.w / 2 + 8, this.hoop.y + 34);
      g.lineTo(W / 2 + this.hoop.w / 2 - 8, this.hoop.y + 34);
      g.stroke();

      const a = this.aim[p];
      if (a) {
        const dx = a.x - a.sx;
        const dy = a.y - a.sy;
        const m = Math.hypot(dx, dy);
        if (m > 12) {
          g.save();
          g.strokeStyle = col;
          g.globalAlpha = 0.75;
          g.lineWidth = 4;
          g.setLineDash([9, 9]);
          g.beginPath();
          g.moveTo(b.x, b.y);
          g.lineTo(b.x + dx * 1.4, b.y + dy * 1.4);
          g.stroke();
          g.restore();
          D.bar(g, 40, H2 - 44, W - 80, 10, Math.min(1, m / 240), col);
        }
      }

      D.dot(g, b.x, b.y, this.br, '#ffb057', 22);
      D.dot(g, b.x - 4, b.y - 4, this.br * 0.5, 'rgba(255,255,255,0.35)');

      if (this.flash[p] > 0) {
        g.save();
        g.globalAlpha = Math.min(1, this.flash[p]);
        D.text(g, 'CANESTRO!', W / 2, H2 / 2 + 40, 34, '#ffd76a', { weight: 900 });
        g.restore();
      }
    }

    draw(g) {
      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        this.drawCourt(g, p);
        g.restore();
      }

      g.save();
      g.strokeStyle = 'rgba(140,190,255,0.2)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, D.H / 2);
      g.lineTo(D.W, D.H / 2);
      g.stroke();
      g.restore();

      D.hud(g, this.p[0].score, this.p[1].score);
    }
  }

  D.register({
    id: 'canestro',
    name: 'Sfida a Canestro',
    icon: '🏀',
    tag: 'Tira a chi segna 5',
    grad: ['#6a3617', '#1d0f08'],
    howto: {
      goal: 'Segna 5 canestri prima dell\'avversario. Il canestro è verso il centro dell\'iPad: tira allontanandoti da te.',
      p1: [
        'Trascina il dito nella tua metà come una fionda: la direzione del gesto è quella del tiro.',
        'Più lungo è il gesto, più forte è il tiro.',
        'Il canestro è la retina illuminata davanti a te.'
      ],
      p2: [
        'Trascina il dito nella tua metà come una fionda: la direzione del gesto è quella del tiro.',
        'Più lungo è il gesto, più forte è il tiro.',
        'Il canestro è la retina illuminata davanti a te.'
      ]
    },
    create: function () {
      return new Canestro();
    }
  });
})();
