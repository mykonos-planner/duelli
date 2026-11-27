(function () {
  'use strict';
  const D = window.DUELLI;
  const TAU = Math.PI * 2;

  class Astro extends D.Game {
    constructor() {
      super();
      const W = D.W;
      const H = D.H;
      this.ships = [
        { x: W / 2, y: H * 0.74, a: -Math.PI / 2, vx: 0, vy: 0, hp: 3, cool: 0, inv: 0, thrust: 0 },
        { x: W / 2, y: H * 0.26, a: Math.PI / 2, vx: 0, vy: 0, hp: 3, cool: 0, inv: 0, thrust: 0 }
      ];
      this.sticks = [
        this.pads[0].stick(108, D.H2 - 108, 60),
        this.pads[1].stick(108, D.H2 - 108, 60)
      ];
      this.fires = [
        this.pads[0].button(W - 100, D.H2 - 112, 58),
        this.pads[1].button(W - 100, D.H2 - 112, 58)
      ];
      this.bullets = [];
      this.stars = [];
      for (let i = 0; i < 70; i++) {
        this.stars.push({ x: D.rand(0, W), y: D.rand(0, H), r: D.rand(0.5, 1.7), p: D.rand(0, 6) });
      }
    }

    turn(a, target, k) {
      let d = target - a;
      while (d > Math.PI) d -= TAU;
      while (d < -Math.PI) d += TAU;
      return a + D.clamp(d, -k, k);
    }

    update(dt) {
      super.update(dt);
      const W = D.W;
      const H = D.H;

      for (let p = 0; p < 2; p++) {
        const s = this.ships[p];
        const st = this.sticks[p];
        if (s.cool > 0) s.cool -= dt;
        if (s.inv > 0) s.inv -= dt;

        s.thrust = 0;
        if (st.mag > 0.14) {
          const dir = D.dir(p, st.jx, st.jy);
          const target = Math.atan2(dir.y, dir.x);
          s.a = this.turn(s.a, target, 6 * dt);
          s.vx += dir.x * 760 * st.mag * dt;
          s.vy += dir.y * 760 * st.mag * dt;
          s.thrust = st.mag;
        }
        const f = Math.exp(-0.85 * dt);
        s.vx *= f;
        s.vy *= f;
        const sp = Math.hypot(s.vx, s.vy);
        if (sp > 430) {
          s.vx = (s.vx / sp) * 430;
          s.vy = (s.vy / sp) * 430;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.x = (s.x + W) % W;
        s.y = (s.y + H) % H;

        if (this.fires[p].take() && s.cool <= 0) {
          s.cool = 0.32;
          this.bullets.push({
            x: s.x + Math.cos(s.a) * 20,
            y: s.y + Math.sin(s.a) * 20,
            vx: Math.cos(s.a) * 760 + s.vx * 0.35,
            vy: Math.sin(s.a) * 760 + s.vy * 0.35,
            owner: p,
            life: 1.5
          });
        }
      }

      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.x = (b.x + W) % W;
        b.y = (b.y + H) % H;
        b.life -= dt;
        let dead = b.life <= 0;
        if (!dead) {
          for (let p = 0; p < 2; p++) {
            if (p === b.owner) continue;
            const s = this.ships[p];
            if (s.inv <= 0 && D.dist(b.x, b.y, s.x, s.y) < 20) {
              dead = true;
              s.hp--;
              s.inv = 1.6;
              s.vx *= -0.4;
              s.vy *= -0.4;
              if (s.hp <= 0) {
                this.finish(1 - p, this.ships[0].hp, this.ships[1].hp);
                return;
              }
            }
          }
        }
        if (dead) this.bullets.splice(i, 1);
      }
    }

    drawShip(g, s, col) {
      g.save();
      g.translate(s.x, s.y);
      g.rotate(s.a);
      if (s.inv > 0 && Math.floor(s.inv * 12) % 2 === 0) g.globalAlpha = 0.35;
      if (s.thrust > 0.1) {
        g.beginPath();
        g.moveTo(-14, -7);
        g.lineTo(-14 - 18 * s.thrust, 0);
        g.lineTo(-14, 7);
        g.closePath();
        g.fillStyle = 'rgba(120,210,255,0.75)';
        g.fill();
      }
      g.beginPath();
      g.moveTo(22, 0);
      g.lineTo(-14, -15);
      g.lineTo(-8, 0);
      g.lineTo(-14, 15);
      g.closePath();
      g.fillStyle = col;
      g.shadowColor = col;
      g.shadowBlur = 18;
      g.fill();
      g.restore();
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      const bg = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, H * 0.8);
      bg.addColorStop(0, '#131a33');
      bg.addColorStop(1, '#05070f');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      for (const s of this.stars) {
        g.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(this.time * 1.2 + s.p));
        g.fillStyle = '#cfe2ff';
        g.beginPath();
        g.arc(s.x, s.y, s.r, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;

      for (const b of this.bullets) D.dot(g, b.x, b.y, 4.5, b.owner === 0 ? D.COL.p1 : D.COL.p2, 14);

      this.drawShip(g, this.ships[0], D.COL.p1);
      this.drawShip(g, this.ships[1], D.COL.p2);

      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        D.drawStick(g, this.sticks[p], D.pc(p));
        D.drawBtn(g, this.fires[p], D.pc(p), 'SPARA');
        g.restore();
      }

      D.hud(g, this.ships[0].hp, this.ships[1].hp);
    }
  }

  D.register({
    id: 'astro',
    name: 'Astro Duello',
    icon: '🚀',
    tag: 'Astronavi a gravità zero',
    grad: ['#22245e', '#0a0b22'],
    howto: {
      goal: 'Distruggi l\'astronave avversaria con 3 colpi. Lo spazio è un ciclo: esci da un lato ed entri dall\'altro.',
      p1: [
        'Joystick: spingi nella direzione in cui vuoi andare, la nave si orienta.',
        'Pulsante SPARA: spara in avanti.',
        'Muoviti sempre: un bersaglio fermo è un bersaglio morto.'
      ],
      p2: [
        'Joystick: spingi nella direzione in cui vuoi andare, la nave si orienta.',
        'Pulsante SPARA: spara in avanti.',
        'Muoviti sempre: un bersaglio fermo è un bersaglio morto.'
      ]
    },
    create: function () {
      return new Astro();
    }
  });
})();
