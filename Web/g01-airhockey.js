(function () {
  'use strict';
  const D = window.DUELLI;
  const TAU = Math.PI * 2;

  class AirHockey extends D.Game {
    constructor() {
      super();
      this.limit = 7;
      this.score = [0, 0];
      this.flash = 0;
      const W = D.W;
      const H = D.H;
      this.x0 = 10;
      this.y0 = 10;
      this.x1 = W - 10;
      this.y1 = H - 10;
      this.gw = Math.min(W * 0.42, 300);
      this.padR = Math.min(W * 0.06, 44);
      this.puckR = this.padR * 0.68;
      this.pad = [
        { x: W / 2, y: H - 150, vx: 0, vy: 0 },
        { x: W / 2, y: 150, vx: 0, vy: 0 }
      ];
      this.wait = 0.8;
      this.puck = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
    }

    goal(scorer) {
      this.score[scorer]++;
      this.flash = 1;
      this.wait = 0.95;
      this.puck = { x: D.W / 2, y: D.H / 2, vx: 0, vy: 0 };
      if (this.score[scorer] >= this.limit) {
        this.finish(scorer, this.score[0], this.score[1]);
      }
    }

    update(dt) {
      super.update(dt);
      const W = D.W;
      const H = D.H;
      const margin = this.padR + 6;

      for (let p = 0; p < 2; p++) {
        const pad = this.pad[p];
        const oldX = pad.x;
        const oldY = pad.y;
        let touch = null;
        for (const t of D.touches.values()) {
          if (t.player === p) {
            touch = t;
            break;
          }
        }
        if (touch) {
          const tx = D.clamp(touch.sx, this.x0 + margin, this.x1 - margin);
          const ty = p === 0
            ? D.clamp(touch.sy, H / 2 + margin, this.y1 - margin)
            : D.clamp(touch.sy, this.y0 + margin, H / 2 - margin);
          const k = Math.min(1, dt * 30);
          pad.x = D.lerp(pad.x, tx, k);
          pad.y = D.lerp(pad.y, ty, k);
        }
        pad.vx = (pad.x - oldX) / Math.max(dt, 0.001);
        pad.vy = (pad.y - oldY) / Math.max(dt, 0.001);
      }

      if (this.flash > 0) this.flash -= dt * 1.6;

      if (this.wait > 0) {
        this.wait -= dt;
        return;
      }

      const steps = 3;
      const sdt = dt / steps;
      for (let i = 0; i < steps; i++) {
        if (this.wait > 0) break;
        this.step(sdt);
      }
      void W;
    }

    step(dt) {
      const q = this.puck;
      const W = D.W;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 0.9985;
      q.vy *= 0.9985;

      for (let p = 0; p < 2; p++) {
        const pad = this.pad[p];
        const dx = q.x - pad.x;
        const dy = q.y - pad.y;
        const min = this.padR + this.puckR;
        const d = Math.hypot(dx, dy);
        if (d < min && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          q.x = pad.x + nx * min;
          q.y = pad.y + ny * min;
          const rel = (q.vx - pad.vx) * nx + (q.vy - pad.vy) * ny;
          if (rel < 0) {
            q.vx -= 1.85 * rel * nx;
            q.vy -= 1.85 * rel * ny;
          }
          q.vx += pad.vx * 0.2;
          q.vy += pad.vy * 0.2;
        }
      }

      const sp = Math.hypot(q.vx, q.vy);
      const MAX = 2300;
      if (sp > MAX) {
        q.vx = (q.vx / sp) * MAX;
        q.vy = (q.vy / sp) * MAX;
      }

      if (q.x < this.x0 + this.puckR) {
        q.x = this.x0 + this.puckR;
        q.vx = Math.abs(q.vx) * 0.95;
      }
      if (q.x > this.x1 - this.puckR) {
        q.x = this.x1 - this.puckR;
        q.vx = -Math.abs(q.vx) * 0.95;
      }

      const inGoal = Math.abs(q.x - W / 2) < this.gw / 2;
      if (q.y < this.y0 + this.puckR) {
        if (inGoal) {
          this.goal(0);
          return;
        }
        q.y = this.y0 + this.puckR;
        q.vy = Math.abs(q.vy) * 0.95;
      }
      if (q.y > this.y1 - this.puckR) {
        if (inGoal) {
          this.goal(1);
          return;
        }
        q.y = this.y1 - this.puckR;
        q.vy = -Math.abs(q.vy) * 0.95;
      }
    }

    drawGoal(g, side) {
      const W = D.W;
      const y = side === 0 ? this.y0 : this.y1;
      const col = side === 0 ? D.COL.p2 : D.COL.p1;
      g.save();
      g.shadowColor = col;
      g.shadowBlur = 26;
      D.rr(g, W / 2 - this.gw / 2, y - 7, this.gw, 14, 7);
      g.fillStyle = col;
      g.fill();
      g.restore();
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0a1322');
      bg.addColorStop(0.5, '#0e1d33');
      bg.addColorStop(1, '#0a1322');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      D.rr(g, this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0, 28);
      g.fillStyle = '#091426';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(122,192,255,0.2)';
      g.stroke();

      g.save();
      g.strokeStyle = 'rgba(122,192,255,0.16)';
      g.lineWidth = 2;
      g.setLineDash([9, 13]);
      g.beginPath();
      g.moveTo(this.x0 + 4, H / 2);
      g.lineTo(this.x1 - 4, H / 2);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(W / 2, H / 2, this.gw * 0.42, 0, TAU);
      g.stroke();
      g.restore();

      this.drawGoal(g, 0);
      this.drawGoal(g, 1);

      for (let p = 0; p < 2; p++) {
        const pad = this.pad[p];
        const col = D.pc(p);
        D.dot(g, pad.x, pad.y, this.padR + 10, 'rgba(255,255,255,0.05)');
        D.dot(g, pad.x, pad.y, this.padR, col, 26);
        D.dot(g, pad.x, pad.y, this.padR * 0.42, 'rgba(4,12,20,0.5)');
      }

      if (this.wait <= 0) D.dot(g, this.puck.x, this.puck.y, this.puckR, '#f3f9ff', 26);

      if (this.flash > 0) {
        D.text(g, 'GOL!', W / 2, H / 2 + 70, 54, 'rgba(255,255,255,' + Math.min(1, this.flash) + ')', { weight: 900 });
      }

      D.hud(g, this.score[0], this.score[1]);
    }
  }

  D.register({
    id: 'aria-hockey',
    name: 'Aria Hockey',
    icon: '🏒',
    tag: 'Classico · primo a 7',
    grad: ['#12507a', '#0a1a2c'],
    howto: {
      goal: 'Segna 7 gol nella porta avversaria: la tua porta è dalla tua parte, quella da attaccare è oltre il centro.',
      p1: [
        'Trascina un dito nella tua metà: la mazza segue il dito.',
        'Colpisci il disco di striscio per caricarlo di potenza.',
        'Difendi la porta in fondo alla tua vista.'
      ],
      p2: [
        'Trascina un dito nella tua metà: la mazza segue il dito.',
        'Colpisci il disco di striscio per caricarlo di potenza.',
        'Difendi la porta in fondo alla tua vista.'
      ]
    },
    create: function () {
      return new AirHockey();
    }
  });
})();
