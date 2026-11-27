(function () {
  'use strict';
  const D = window.DUELLI;
  const TAU = Math.PI * 2;

  class TankDuel extends D.Game {
    constructor() {
      super();
      const W = D.W;
      const H = D.H;
      this.x0 = 12;
      this.y0 = 12;
      this.x1 = W - 12;
      this.y1 = H - 12;
      const bw = W * 0.2;
      const bh = 26;
      this.walls = [
        { x: W / 2 - bw / 2, y: H / 2 - bh / 2, w: bw, h: bh },
        { x: W * 0.14, y: H * 0.34, w: 26, h: H * 0.14 },
        { x: W * 0.86 - 26, y: H * 0.34, w: 26, h: H * 0.14 },
        { x: W * 0.14, y: H * 0.52, w: 26, h: H * 0.14 },
        { x: W * 0.86 - 26, y: H * 0.52, w: 26, h: H * 0.14 }
      ];
      this.tanks = [
        { x: W / 2, y: H - 140, a: -Math.PI / 2, hp: 3, cool: 0, hit: 0 },
        { x: W / 2, y: 140, a: Math.PI / 2, hp: 3, cool: 0, hit: 0 }
      ];
      this.sticks = [
        this.pads[0].stick(112, D.H2 - 112, 64),
        this.pads[1].stick(112, D.H2 - 112, 64)
      ];
      this.fires = [
        this.pads[0].button(W - 104, D.H2 - 118, 62),
        this.pads[1].button(W - 104, D.H2 - 118, 62)
      ];
      this.bullets = [];
      this.stars = [];
      for (let i = 0; i < 40; i++) this.stars.push({ x: D.rand(0, W), y: D.rand(0, H), r: D.rand(0.6, 1.8) });
    }

    turn(a, target, k) {
      let d = target - a;
      while (d > Math.PI) d -= TAU;
      while (d < -Math.PI) d += TAU;
      return a + D.clamp(d, -k, k);
    }

    collide(t) {
      const r = 21;
      t.x = D.clamp(t.x, this.x0 + r, this.x1 - r);
      t.y = D.clamp(t.y, this.y0 + r, this.y1 - r);
      for (const w of this.walls) {
        const nx = D.clamp(t.x, w.x, w.x + w.w);
        const ny = D.clamp(t.y, w.y, w.y + w.h);
        const dx = t.x - nx;
        const dy = t.y - ny;
        const d = Math.hypot(dx, dy);
        if (d < r) {
          if (d < 0.01) {
            t.y = w.y - r;
          } else {
            t.x = nx + (dx / d) * r;
            t.y = ny + (dy / d) * r;
          }
        }
      }
    }

    hitWall(b) {
      let bounced = false;
      for (const w of this.walls) {
        if (b.x > w.x - 5 && b.x < w.x + w.w + 5 && b.y > w.y - 5 && b.y < w.y + w.h + 5) {
          const left = b.x - (w.x - 5);
          const right = w.x + w.w + 5 - b.x;
          const top = b.y - (w.y - 5);
          const bot = w.y + w.h + 5 - b.y;
          const m = Math.min(left, right, top, bot);
          if (m === left) {
            b.x = w.x - 5;
            b.vx = -Math.abs(b.vx);
          } else if (m === right) {
            b.x = w.x + w.w + 5;
            b.vx = Math.abs(b.vx);
          } else if (m === top) {
            b.y = w.y - 5;
            b.vy = -Math.abs(b.vy);
          } else {
            b.y = w.y + w.h + 5;
            b.vy = Math.abs(b.vy);
          }
          bounced = true;
        }
      }
      return bounced;
    }

    update(dt) {
      super.update(dt);
      for (let p = 0; p < 2; p++) {
        const tank = this.tanks[p];
        const st = this.sticks[p];
        const btn = this.fires[p];
        if (tank.hit > 0) tank.hit -= dt;
        if (tank.cool > 0) tank.cool -= dt;

        if (st.mag > 0.16) {
          const dir = D.dir(p, st.jx, st.jy);
          const target = Math.atan2(dir.y, dir.x);
          tank.a = this.turn(tank.a, target, 8 * dt);
          tank.x += dir.x * 215 * st.mag * dt;
          tank.y += dir.y * 215 * st.mag * dt;
        }
        this.collide(tank);

        if (btn.take() && tank.cool <= 0) {
          tank.cool = 0.5;
          this.bullets.push({
            x: tank.x + Math.cos(tank.a) * 34,
            y: tank.y + Math.sin(tank.a) * 34,
            vx: Math.cos(tank.a) * 620,
            vy: Math.sin(tank.a) * 620,
            owner: p,
            bounces: 0,
            life: 2.6
          });
        }
      }

      const t0 = this.tanks[0];
      const t1 = this.tanks[1];
      const dd = D.dist(t0.x, t0.y, t1.x, t1.y);
      if (dd < 42 && dd > 0.01) {
        const nx = (t1.x - t0.x) / dd;
        const ny = (t1.y - t0.y) / dd;
        const push = (42 - dd) / 2;
        t0.x -= nx * push;
        t0.y -= ny * push;
        t1.x += nx * push;
        t1.y += ny * push;
      }

      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;

        if (b.x < this.x0 + 5) {
          b.x = this.x0 + 5;
          b.vx = Math.abs(b.vx);
          b.bounces++;
        }
        if (b.x > this.x1 - 5) {
          b.x = this.x1 - 5;
          b.vx = -Math.abs(b.vx);
          b.bounces++;
        }
        if (b.y < this.y0 + 5) {
          b.y = this.y0 + 5;
          b.vy = Math.abs(b.vy);
          b.bounces++;
        }
        if (b.y > this.y1 - 5) {
          b.y = this.y1 - 5;
          b.vy = -Math.abs(b.vy);
          b.bounces++;
        }
        if (this.hitWall(b)) b.bounces++;

        let dead = b.life <= 0 || b.bounces > 2;
        if (!dead) {
          for (let p = 0; p < 2; p++) {
            if (p === b.owner) continue;
            const tank = this.tanks[p];
            if (D.dist(b.x, b.y, tank.x, tank.y) < 26) {
              dead = true;
              tank.hp--;
              tank.hit = 0.5;
              if (tank.hp <= 0) {
                this.finish(1 - p, this.tanks[0].hp, this.tanks[1].hp);
                return;
              }
            }
          }
        }
        if (dead) this.bullets.splice(i, 1);
      }
    }

    drawTank(g, t, col) {
      g.save();
      g.translate(t.x, t.y);
      g.rotate(t.a);
      D.rr(g, -25, -23, 50, 46, 11);
      g.fillStyle = '#16233a';
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = -18; i <= 18; i += 9) {
        g.fillRect(i, -25, 5, 7);
        g.fillRect(i, 18, 5, 7);
      }
      D.rr(g, -20, -16, 40, 32, 8);
      g.fillStyle = col;
      g.fill();
      D.rr(g, 6, -5, 30, 10, 5);
      g.fillStyle = '#e6efff';
      g.fill();
      g.restore();
      if (t.hit > 0) {
        g.save();
        g.globalAlpha = t.hit;
        D.dot(g, t.x, t.y, 30, 'rgba(255,255,255,0.6)');
        g.restore();
      }
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0c1320');
      bg.addColorStop(1, '#080d16');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      for (const s of this.stars) {
        g.fillStyle = 'rgba(160,190,235,0.35)';
        g.beginPath();
        g.arc(s.x, s.y, s.r, 0, TAU);
        g.fill();
      }

      g.strokeStyle = 'rgba(255,255,255,0.045)';
      g.lineWidth = 1;
      for (let x = 0; x < W; x += 48) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, H);
        g.stroke();
      }
      for (let y = 0; y < H; y += 48) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
      }

      g.save();
      g.strokeStyle = 'rgba(120,190,255,0.18)';
      g.lineWidth = 3;
      D.rr(g, this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0, 24);
      g.stroke();
      g.restore();

      for (const w of this.walls) {
        D.rr(g, w.x, w.y, w.w, w.h, 8);
        g.fillStyle = '#20304c';
        g.fill();
        g.strokeStyle = 'rgba(140,190,255,0.22)';
        g.lineWidth = 2;
        g.stroke();
      }

      for (const b of this.bullets) {
        D.dot(g, b.x, b.y, 6, b.owner === 0 ? D.COL.p1 : D.COL.p2, 18);
      }

      this.drawTank(g, this.tanks[0], D.COL.p1);
      this.drawTank(g, this.tanks[1], D.COL.p2);

      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        D.drawStick(g, this.sticks[p], D.pc(p));
        D.drawBtn(g, this.fires[p], D.pc(p), 'FUOCO');
        g.restore();
      }

      D.hud(g, this.tanks[0].hp, this.tanks[1].hp);
    }
  }

  D.register({
    id: 'tank',
    name: 'Duello di Carri',
    icon: '🎯',
    tag: 'Spara e schiva · 3 vite',
    grad: ['#1d3f5e', '#0b1626'],
    howto: {
      goal: 'Colpisci il carro avversario 3 volte. I proiettili rimbalzano sui muri: anche tu puoi essere colpito dal tuo stesso colpo.',
      p1: [
        'Joystick a sinistra: muovi e orienta il carro.',
        'Premi FUOCO a destra per sparare.',
        'Usa i muri come scudo e per far rimbalzare i colpi.'
      ],
      p2: [
        'Joystick a sinistra: muovi e orienta il carro.',
        'Premi FUOCO a destra per sparare.',
        'Usa i muri come scudo e per far rimbalzare i colpi.'
      ]
    },
    create: function () {
      return new TankDuel();
    }
  });
})();
