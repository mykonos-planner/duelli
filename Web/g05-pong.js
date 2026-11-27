(function () {
  'use strict';
  const D = window.DUELLI;
  const TAU = Math.PI * 2;

  class Pong extends D.Game {
    constructor() {
      super();
      const W = D.W;
      const H = D.H;
      this.limit = 7;
      this.score = [0, 0];
      this.pw = W * 0.3;
      this.ph = 16;
      this.py = [H - 72, 72];
      this.px = [W / 2, W / 2];
      this.r = 13;
      this.balls = [];
      this.serveDelay = 0.9;
      this.serve();
    }

    serve() {
      const W = D.W;
      const H = D.H;
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.balls = [{ x: W / 2 + D.rand(-60, 60), y: H / 2, vx: D.rand(-90, 90), vy: dir * 440 }];
      if (this.score[0] + this.score[1] >= 4) {
        this.balls.push({ x: W / 2, y: H / 2, vx: D.rand(-70, 70), vy: -dir * 440 });
      }
      this.serveDelay = 0.85;
    }

    point(p) {
      this.score[p]++;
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

      for (let p = 0; p < 2; p++) {
        let touch = null;
        for (const t of D.touches.values()) {
          if (t.player === p) {
            touch = t;
            break;
          }
        }
        if (touch) {
          const target = D.clamp(touch.sx, this.pw / 2 + 8, W - this.pw / 2 - 8);
          this.px[p] = D.lerp(this.px[p], target, Math.min(1, dt * 26));
        }
      }

      if (this.serveDelay > 0) {
        this.serveDelay -= dt;
        return;
      }

      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.x < this.r + 8) {
          b.x = this.r + 8;
          b.vx = Math.abs(b.vx);
        }
        if (b.x > W - this.r - 8) {
          b.x = W - this.r - 8;
          b.vx = -Math.abs(b.vx);
        }

        for (let p = 0; p < 2; p++) {
          const y = this.py[p];
          const half = this.pw / 2;
          const facing = p === 0 ? 1 : -1;
          const crossed = p === 0 ? b.y + this.r >= y && b.y < y + 30 : b.y - this.r <= y && b.y > y - 30;
          const moving = p === 0 ? b.vy > 0 : b.vy < 0;
          if (crossed && moving && Math.abs(b.x - this.px[p]) < half + this.r) {
            b.y = y + facing * (this.r + 1);
            const off = (b.x - this.px[p]) / half;
            b.vx = D.clamp(b.vx + off * 260, -900, 900);
            b.vy = -facing * Math.max(430, Math.abs(b.vy) * 1.04);
            const sp = Math.hypot(b.vx, b.vy);
            const max = 1150;
            if (sp > max) {
              b.vx = (b.vx / sp) * max;
              b.vy = (b.vy / sp) * max;
            }
          }
        }

        if (b.y > H + 40) {
          this.balls.splice(i, 1);
          if (this.balls.length === 0) this.point(1);
        } else if (b.y < -40) {
          this.balls.splice(i, 1);
          if (this.balls.length === 0) this.point(0);
        }
      }
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      g.fillStyle = '#080d18';
      g.fillRect(0, 0, W, H);

      g.save();
      g.strokeStyle = 'rgba(120,190,255,0.14)';
      g.lineWidth = 3;
      g.setLineDash([14, 16]);
      g.beginPath();
      g.moveTo(10, H / 2);
      g.lineTo(W - 10, H / 2);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(W / 2, H / 2, 54, 0, TAU);
      g.stroke();
      g.restore();

      for (let p = 0; p < 2; p++) {
        const col = D.pc(p);
        g.save();
        g.shadowColor = col;
        g.shadowBlur = 22;
        D.rr(g, this.px[p] - this.pw / 2, this.py[p] - this.ph / 2, this.pw, this.ph, 8);
        g.fillStyle = col;
        g.fill();
        g.restore();
      }

      for (const b of this.balls) D.dot(g, b.x, b.y, this.r, '#f4f9ff', 24);

      D.hud(g, this.score[0], this.score[1]);
    }
  }

  D.register({
    id: 'pong',
    name: 'Pong Estremo',
    icon: '🏓',
    tag: 'Velocità crescente · 7 punti',
    grad: ['#1b2a63', '#0a0f26'],
    howto: {
      goal: 'Rimanda la palla oltre la racchetta avversaria. Primo a 7 punti. Dopo qualche punto entrano in gioco due palle insieme.',
      p1: [
        'Trascina il dito nella tua metà: la racchetta segue in orizzontale.',
        'Colpisci la palla sul bordo per dare effetto.',
        'Se la palla passa dietro di te, punto all\'avversario.'
      ],
      p2: [
        'Trascina il dito nella tua metà: la racchetta segue in orizzontale.',
        'Colpisci la palla sul bordo per dare effetto.',
        'Se la palla passa dietro di te, punto all\'avversario.'
      ]
    },
    create: function () {
      return new Pong();
    }
  });
})();
