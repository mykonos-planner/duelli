(function () {
  'use strict';
  const D = window.DUELLI;
  const TAU = Math.PI * 2;

  class Sumo extends D.Game {
    constructor() {
      super();
      const W = D.W;
      const H = D.H;
      this.cx = W / 2;
      this.cy = H / 2;
      this.R = Math.min(W / 2 - 34, H / 2 - 34);
      this.r = Math.min(W * 0.055, 42);
      this.wins = [0, 0];
      this.sticks = [
        this.pads[0].stick(110, D.H2 - 110, 62),
        this.pads[1].stick(110, D.H2 - 110, 62)
      ];
      this.reset(1.6);
    }

    reset(delay) {
      this.countdown = delay;
      this.msg = '';
      this.body = [
        { x: this.cx, y: this.cy + this.R * 0.42, vx: 0, vy: 0, a: 0 },
        { x: this.cx, y: this.cy - this.R * 0.42, vx: 0, vy: 0, a: 0 }
      ];
    }

    update(dt) {
      super.update(dt);
      if (this.countdown > 0) {
        this.countdown -= dt;
        return;
      }
      for (let p = 0; p < 2; p++) {
        const b = this.body[p];
        const st = this.sticks[p];
        if (st.mag > 0.12) {
          const dir = D.dir(p, st.jx, st.jy);
          b.vx += dir.x * 2100 * st.mag * dt;
          b.vy += dir.y * 2100 * st.mag * dt;
        }
        const f = Math.exp(-2.3 * dt);
        b.vx *= f;
        b.vy *= f;
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 560) {
          b.vx = (b.vx / sp) * 560;
          b.vy = (b.vy / sp) * 560;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += Math.hypot(b.vx, b.vy) * dt * 0.01;
      }

      const a = this.body[0];
      const b = this.body[1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = this.r * 2;
      if (d < min && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        const push = (min - d) / 2;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const imp = (-(1 + 0.55) * rel) / 2;
          a.vx -= imp * nx;
          a.vy -= imp * ny;
          b.vx += imp * nx;
          b.vy += imp * ny;
        }
      }

      for (let p = 0; p < 2; p++) {
        const s = this.body[p];
        const out = Math.hypot(s.x - this.cx, s.y - this.cy);
        if (out > this.R) {
          this.round(1 - p);
          return;
        }
      }
    }

    round(winner) {
      this.wins[winner]++;
      if (this.wins[winner] >= 2) {
        this.finish(winner, this.wins[0], this.wins[1]);
        return;
      }
      this.msg = winner === 0 ? 'Punto Giocatore 1' : 'Punto Giocatore 2';
      this.reset(1.5);
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      const bg = g.createRadialGradient(this.cx, this.cy, 40, this.cx, this.cy, H * 0.75);
      bg.addColorStop(0, '#182a44');
      bg.addColorStop(1, '#070c15');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      g.save();
      g.beginPath();
      g.arc(this.cx, this.cy, this.R + 10, 0, TAU);
      g.fillStyle = 'rgba(120,190,255,0.07)';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(140,200,255,0.28)';
      g.stroke();

      g.beginPath();
      g.arc(this.cx, this.cy, this.R, 0, TAU);
      g.fillStyle = 'rgba(9,20,36,0.9)';
      g.fill();

      g.strokeStyle = 'rgba(140,200,255,0.1)';
      g.lineWidth = 2;
      for (let i = 1; i <= 3; i++) {
        g.beginPath();
        g.arc(this.cx, this.cy, this.R * (i / 4), 0, TAU);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(this.cx - this.R, this.cy);
      g.lineTo(this.cx + this.R, this.cy);
      g.stroke();
      g.restore();

      for (let p = 0; p < 2; p++) {
        const b = this.body[p];
        const col = D.pc(p);
        D.dot(g, b.x, b.y, this.r + 8, 'rgba(255,255,255,0.05)');
        D.dot(g, b.x, b.y, this.r, col, 24);
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.a);
        g.strokeStyle = 'rgba(4,16,24,0.55)';
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(-this.r * 0.9, 0);
        g.lineTo(this.r * 0.9, 0);
        g.stroke();
        g.restore();
      }

      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        D.drawStick(g, this.sticks[p], D.pc(p));
        g.restore();
      }

      D.hud(g, this.wins[0], this.wins[1]);

      if (this.countdown > 0) {
        D.text(g, this.countdown > 0.2 ? 'PRONTI' : 'VIA!', W / 2, H / 2, 42, 'rgba(234,242,255,0.85)', { weight: 900 });
      } else if (this.msg) {
        D.text(g, this.msg, W / 2, H / 2, 30, 'rgba(234,242,255,0.9)', { weight: 800 });
      }
    }
  }

  D.register({
    id: 'sumo',
    name: 'Spinta Sumo',
    icon: '🤼',
    tag: 'Butta fuori l\'avversario',
    grad: ['#3f2450', '#160d22'],
    howto: {
      goal: 'Spingi l\'avversario fuori dal cerchio. Al meglio delle 3 spinte: vince chi arriva a 2 punti.',
      p1: [
        'Joystick: muoviti e prendi velocità.',
        'Carica l\'avversario per spingerlo verso il bordo.',
        'Se esci dal cerchio il punto va all\'altro.'
      ],
      p2: [
        'Joystick: muoviti e prendi velocità.',
        'Carica l\'avversario per spingerlo verso il bordo.',
        'Se esci dal cerchio il punto va all\'altro.'
      ]
    },
    create: function () {
      return new Sumo();
    }
  });
})();
