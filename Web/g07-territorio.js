(function () {
  'use strict';
  const D = window.DUELLI;

  class Conquista extends D.Game {
    constructor() {
      super();
      const W = D.W;
      const H = D.H;
      this.cols = 12;
      this.rows = 16;
      this.cw = W / this.cols;
      this.ch = H / this.rows;
      this.owner = new Array(this.cols * this.rows).fill(-1);
      this.count = [0, 0];
      this.dots = [
        { x: W / 2, y: H * 0.72, vx: 0, vy: 0 },
        { x: W / 2, y: H * 0.28, vx: 0, vy: 0 }
      ];
      this.sticks = [
        this.pads[0].stick(110, D.H2 - 110, 62),
        this.pads[1].stick(110, D.H2 - 110, 62)
      ];
      this.timeLeft = 45;
      this.endsAt = 45;
    }

    paint(p) {
      const d = this.dots[p];
      const c = D.clamp(Math.floor(d.x / this.cw), 0, this.cols - 1);
      const r = D.clamp(Math.floor(d.y / this.ch), 0, this.rows - 1);
      const i = r * this.cols + c;
      const old = this.owner[i];
      if (old === p) return;
      if (old >= 0) this.count[old]--;
      this.owner[i] = p;
      this.count[p]++;
    }

    update(dt) {
      super.update(dt);
      this.timeLeft = Math.max(0, this.timeLeft - dt);

      for (let p = 0; p < 2; p++) {
        const d = this.dots[p];
        const st = this.sticks[p];
        if (st.mag > 0.1) {
          const dir = D.dir(p, st.jx, st.jy);
          d.vx += dir.x * 2900 * st.mag * dt;
          d.vy += dir.y * 2900 * st.mag * dt;
        }
        const f = Math.exp(-4.2 * dt);
        d.vx *= f;
        d.vy *= f;
        const sp = Math.hypot(d.vx, d.vy);
        if (sp > 380) {
          d.vx = (d.vx / sp) * 380;
          d.vy = (d.vy / sp) * 380;
        }
        d.x = D.clamp(d.x + d.vx * dt, 6, D.W - 6);
        d.y = D.clamp(d.y + d.vy * dt, 6, D.H - 6);
        this.paint(p);
      }

      if (this.timeLeft <= 0) {
        const a = this.count[0];
        const b = this.count[1];
        this.finish(a === b ? null : a > b ? 0 : 1, a, b);
      }
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      g.fillStyle = '#070d17';
      g.fillRect(0, 0, W, H);

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const o = this.owner[r * this.cols + c];
          const x = c * this.cw;
          const y = r * this.ch;
          if (o < 0) {
            g.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(255,255,255,0.012)';
            g.fillRect(x, y, this.cw, this.ch);
          } else {
            g.fillStyle = D.pc(o);
            g.globalAlpha = 0.42;
            g.fillRect(x + 0.5, y + 0.5, this.cw - 1, this.ch - 1);
            g.globalAlpha = 1;
          }
        }
      }

      g.strokeStyle = 'rgba(255,255,255,0.12)';
      g.lineWidth = 2;
      g.setLineDash([10, 12]);
      g.beginPath();
      g.moveTo(0, H / 2);
      g.lineTo(W, H / 2);
      g.stroke();
      g.setLineDash([]);

      for (let p = 0; p < 2; p++) {
        const d = this.dots[p];
        const col = D.pc(p);
        D.dot(g, d.x, d.y, 19, col, 26);
        D.dot(g, d.x, d.y, 8, 'rgba(6,16,24,0.6)');
      }

      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        D.drawStick(g, this.sticks[p], D.pc(p));
        D.text(g, String(this.count[p]), 62, D.H2 - 44, 26, D.pc(p), { weight: 900, align: 'center' });
        g.restore();
      }

      const t = Math.ceil(this.timeLeft);
      g.save();
      g.globalAlpha = 0.9;
      D.rr(g, W / 2 - 44, H / 2 - 26, 88, 52, 26);
      g.fillStyle = 'rgba(255,255,255,0.07)';
      g.fill();
      g.restore();
      D.text(g, t + '″', W / 2, H / 2, 26, 'rgba(234,242,255,0.86)', { weight: 900 });
    }
  }

  D.register({
    id: 'conquista',
    name: 'Conquista',
    icon: '🗺️',
    tag: 'Colora più celle · 45 secondi',
    grad: ['#0f4a5c', '#07161d'],
    howto: {
      goal: 'Muoviti sulla griglia e colora più celle dell\'avversario. Dopo 45 secondi vince chi ha più territorio.',
      p1: [
        'Joystick: muovi il tuo segnalino.',
        'Ogni cella che tocchi diventa tua.',
        'Ripassa sulle celle avversarie per conquistarle.'
      ],
      p2: [
        'Joystick: muovi il tuo segnalino.',
        'Ogni cella che tocchi diventa tua.',
        'Ripassa sulle celle avversarie per conquistarle.'
      ]
    },
    create: function () {
      return new Conquista();
    }
  });
})();
