(function () {
  'use strict';
  const D = window.DUELLI;
  const TAU = Math.PI * 2;

  class Catapulta extends D.Game {
    constructor() {
      super();
      const W = D.W;
      const H = D.H;
      this.hp = [100, 100];
      this.fort = [
        { x: W / 2 - 95, y: H - 98, w: 190, h: 80 },
        { x: W / 2 - 95, y: 18, w: 190, h: 80 }
      ];
      this.cat = [
        { x: W / 2, y: H - 210, a: -Math.PI / 2 },
        { x: W / 2, y: 210, a: Math.PI / 2 }
      ];
      this.spawn = [
        { x: W / 2, y: H - 250 },
        { x: W / 2, y: 250 }
      ];
      this.shots = [];
      this.aim = [null, null];
      this.cool = [0, 0];
      this.boom = [];
      this.shake = 0;
    }

    onDown(t) {
      const p = t.player;
      if (this.cool[p] > 0 || this.aim[p]) return;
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
      let dx = a.x - a.sx;
      let dy = a.y - a.sy;
      const m = Math.hypot(dx, dy);
      if (m < 26) return;
      const f = D.dir(p, dx / m, dy / m);
      const sp = Math.min(1750, m * 6.4);
      this.cool[p] = 0.85;
      const s = this.spawn[p];
      this.shots.push({
        x: s.x,
        y: s.y,
        vx: f.x * sp,
        vy: f.y * sp,
        owner: p,
        life: 4.5,
        trail: []
      });
      this.shake = 0.25;
    }

    update(dt) {
      super.update(dt);
      const W = D.W;
      const H = D.H;
      if (this.shake > 0) this.shake -= dt;
      for (let p = 0; p < 2; p++) if (this.cool[p] > 0) this.cool[p] -= dt;

      for (let i = this.boom.length - 1; i >= 0; i--) {
        this.boom[i].t -= dt;
        if (this.boom[i].t <= 0) this.boom.splice(i, 1);
      }

      for (let i = this.shots.length - 1; i >= 0; i--) {
        const b = this.shots[i];
        const steps = 2;
        const sdt = dt / steps;
        let dead = false;
        for (let s = 0; s < steps && !dead; s++) {
          b.vy += 980 * sdt;
          b.x += b.vx * sdt;
          b.y += b.vy * sdt;
          b.life -= sdt;

          if (b.x < 12) {
            b.x = 12;
            b.vx = Math.abs(b.vx) * 0.6;
          }
          if (b.x > W - 12) {
            b.x = W - 12;
            b.vx = -Math.abs(b.vx) * 0.6;
          }

          const target = b.owner === 0 ? 1 : 0;
          const F = this.fort[target];
          if (b.x > F.x && b.x < F.x + F.w && b.y > F.y && b.y < F.y + F.h) {
            const sp = Math.hypot(b.vx, b.vy);
            const dmg = D.clamp(sp * 0.028, 7, 42);
            this.hp[target] = Math.max(0, this.hp[target] - dmg);
            this.boom.push({ x: b.x, y: b.y, t: 0.45 });
            this.shake = 0.4;
            dead = true;
            if (this.hp[target] <= 0) {
              this.finish(1 - target, Math.round(this.hp[0]), Math.round(this.hp[1]));
              return;
            }
          }

          if (b.y < -60 || b.y > H + 60 || b.life <= 0) dead = true;
        }

        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 8) b.trail.shift();
        if (dead) this.shots.splice(i, 1);
      }
    }

    drawFort(g, p) {
      const F = this.fort[p];
      const col = D.pc(p);
      g.save();
      g.shadowColor = col;
      g.shadowBlur = 14;
      D.rr(g, F.x, F.y, F.w, F.h, 8);
      g.fillStyle = '#26324a';
      g.fill();
      g.restore();

      g.strokeStyle = 'rgba(255,255,255,0.12)';
      g.lineWidth = 1.5;
      for (let i = 1; i < 4; i++) {
        g.beginPath();
        g.moveTo(F.x, F.y + (F.h / 4) * i);
        g.lineTo(F.x + F.w, F.y + (F.h / 4) * i);
        g.stroke();
      }
      for (let i = 1; i < 5; i++) {
        g.beginPath();
        g.moveTo(F.x + (F.w / 5) * i, F.y);
        g.lineTo(F.x + (F.w / 5) * i, F.y + F.h);
        g.stroke();
      }

      g.fillStyle = col;
      g.globalAlpha = 0.85;
      for (let i = 0; i < 5; i++) g.fillRect(F.x + 8 + i * 38, p === 0 ? F.y - 8 : F.y + F.h - 2, 24, 10);
      g.globalAlpha = 1;
    }

    drawCat(g, p) {
      const c = this.cat[p];
      const col = D.pc(p);
      g.save();
      g.translate(c.x, c.y);
      g.rotate(p === 0 ? 0 : Math.PI);
      D.rr(g, -30, -6, 60, 26, 8);
      g.fillStyle = '#3a2a18';
      g.fill();
      g.strokeStyle = 'rgba(255,220,160,0.35)';
      g.lineWidth = 2;
      g.stroke();
      g.lineWidth = 7;
      g.strokeStyle = col;
      g.beginPath();
      g.moveTo(-14, 0);
      g.lineTo(-2, -34);
      g.stroke();
      D.dot(g, -2, -34, 7, col, 12);
      g.restore();
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#1d1230');
      bg.addColorStop(0.5, '#0b1020');
      bg.addColorStop(1, '#1d1230');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      g.save();
      g.strokeStyle = 'rgba(255,255,255,0.06)';
      g.lineWidth = 1;
      for (let x = 0; x < W; x += 44) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, H);
        g.stroke();
      }
      for (let y = 0; y < H; y += 44) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
      }
      g.restore();

      g.save();
      g.strokeStyle = 'rgba(140,190,255,0.18)';
      g.lineWidth = 2;
      g.setLineDash([10, 12]);
      g.beginPath();
      g.moveTo(0, H / 2);
      g.lineTo(W, H / 2);
      g.stroke();
      g.restore();

      this.drawFort(g, 0);
      this.drawFort(g, 1);
      this.drawCat(g, 0);
      this.drawCat(g, 1);

      for (const b of this.shots) {
        for (let i = 0; i < b.trail.length; i++) {
          const t = b.trail[i];
          g.globalAlpha = (i / b.trail.length) * 0.35;
          D.dot(g, t.x, t.y, 6, b.owner === 0 ? D.COL.p1 : D.COL.p2, 0);
        }
        g.globalAlpha = 1;
        D.dot(g, b.x, b.y, 11, '#ffe0a8', 22);
      }

      for (const e of this.boom) {
        g.save();
        g.globalAlpha = Math.max(0, e.t / 0.45);
        D.dot(g, e.x, e.y, 40 * (1.4 - e.t), '#ffb03a', 30);
        g.restore();
      }

      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        const a = this.aim[p];
        if (a) {
          const dx = a.x - a.sx;
          const dy = a.y - a.sy;
          const m = Math.hypot(dx, dy);
          if (m > 14) {
            g.save();
            g.strokeStyle = D.pc(p);
            g.globalAlpha = 0.7;
            g.lineWidth = 4;
            g.setLineDash([8, 8]);
            g.beginPath();
            g.moveTo(this.spawn[p].x, p === 0 ? D.H - 250 - D.H2 : D.H2 - 250);
            g.lineTo(a.x, a.y);
            g.stroke();
            g.restore();
            D.bar(g, 40, D.H2 - 48, D.W - 80, 10, Math.min(1, m / 280), D.pc(p));
          }
        }
        g.restore();
      }

      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        D.bar(g, 60, D.H2 - 78, D.W - 120, 12, this.hp[p] / 100, D.pc(p));
        D.text(g, Math.round(this.hp[p]) + '%', D.W / 2, D.H2 - 100, 15, 'rgba(234,242,255,0.7)', { weight: 800 });
        g.restore();
      }

      D.text(g, 'CATAPULTA', W / 2, H / 2, 14, 'rgba(234,242,255,0.3)', { weight: 800 });
    }
  }

  D.register({
    id: 'catapulta',
    name: 'Catapulta',
    icon: '🏰',
    tag: 'Distruggi il castello',
    grad: ['#5c2a3a', '#1a0d16'],
    howto: {
      goal: 'Distruggi il castello avversario: vince chi lo demolisce per primo. Il tuo castello è dietro di te, quello da colpire è lontano.',
      p1: [
        'Trascina il dito nella tua metà e rilascia: direzione e lunghezza del gesto danno traiettoria e potenza.',
        'Mira in alto verso il centro dell\'iPad per colpire il castello avversario.',
        'Ogni colpo ha un tempo di ricarica: non sprecare tiri.'
      ],
      p2: [
        'Trascina il dito nella tua metà e rilascia: direzione e lunghezza del gesto danno traiettoria e potenza.',
        'Mira in alto verso il centro dell\'iPad per colpire il castello avversario.',
        'Ogni colpo ha un tempo di ricarica: non sprecare tiri.'
      ]
    },
    create: function () {
      return new Catapulta();
    }
  });
})();
