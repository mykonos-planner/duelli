(function () {
  'use strict';
  const D = window.DUELLI;

  const GOAL = 1000;

  class Corsa extends D.Game {
    constructor() {
      super();
      this.track = [this.newTrack(), this.newTrack()];
    }

    newTrack() {
      return {
        dist: 0,
        car: { x: D.W / 2, y: 0, tilt: 0 },
        obstacles: [],
        spawn: 0.8,
        stun: 0,
        flash: 0
      };
    }

    update(dt) {
      super.update(dt);
      const W = D.W;
      const H2 = D.H2;
      const roadX0 = 44;
      const roadX1 = W - 44;
      const carY = H2 - 92;

      for (let p = 0; p < 2; p++) {
        const T = this.track[p];
        let touch = null;
        for (const t of D.touches.values()) {
          if (t.player === p) {
            touch = t;
            break;
          }
        }
        if (touch) {
          const target = D.clamp(touch.lx, roadX0 + 30, roadX1 - 30);
          const prev = T.car.x;
          T.car.x = D.lerp(T.car.x, target, Math.min(1, dt * 18));
          T.car.tilt = D.lerp(T.car.tilt, D.clamp((T.car.x - prev) * 0.05, -0.25, 0.25), Math.min(1, dt * 12));
        } else {
          T.car.tilt = D.lerp(T.car.tilt, 0, Math.min(1, dt * 6));
        }
        T.car.y = carY;

        if (T.stun > 0) {
          T.stun -= dt;
          T.flash = Math.max(0, T.flash - dt);
        } else {
          T.dist += 260 * dt;
        }

        const speed = 360 + T.dist * 0.22;
        T.spawn -= dt;
        if (T.spawn <= 0) {
          T.spawn = Math.max(0.42, 0.95 - T.dist / 2200);
          const lane = Math.floor(D.rand(0, 3));
          const laneW = (roadX1 - roadX0) / 3;
          const w = Math.min(laneW * 0.62, 90);
          T.obstacles.push({
            x: D.clamp(roadX0 + laneW * lane + laneW / 2 + D.rand(-12, 12), roadX0 + w / 2 + 6, roadX1 - w / 2 - 6),
            y: -70,
            w: w,
            h: 34
          });
        }

        for (let i = T.obstacles.length - 1; i >= 0; i--) {
          const o = T.obstacles[i];
          o.y += speed * dt * 0.55 + 40 * dt;
          if (o.y > H2 + 60) {
            T.obstacles.splice(i, 1);
            continue;
          }
          if (T.stun <= 0 && Math.abs(o.x - T.car.x) < o.w / 2 + 22 && Math.abs(o.y - carY) < o.h / 2 + 40) {
            T.obstacles.splice(i, 1);
            T.stun = 0.85;
            T.flash = 0.9;
          }
        }

        if (T.dist >= GOAL) {
          this.finish(p, Math.min(GOAL, Math.floor(this.track[0].dist)), Math.min(GOAL, Math.floor(this.track[1].dist)));
          return;
        }
      }
    }

    drawTrack(g, p) {
      const W = D.W;
      const H2 = D.H2;
      const T = this.track[p];
      const col = D.pc(p);
      const roadX0 = 44;
      const roadX1 = W - 44;

      g.fillStyle = p === 0 ? '#0b111c' : '#0d1017';
      g.fillRect(0, 0, W, H2);

      g.fillStyle = '#121826';
      g.fillRect(roadX0, 0, roadX1 - roadX0, H2);

      g.save();
      g.beginPath();
      g.rect(roadX0, 0, roadX1 - roadX0, H2);
      g.clip();
      g.strokeStyle = 'rgba(255,255,255,0.10)';
      g.lineWidth = 3;
      g.setLineDash([26, 30]);
      g.lineDashOffset = T.dist % 56;
      for (let i = 1; i < 3; i++) {
        const x = roadX0 + ((roadX1 - roadX0) / 3) * i;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, H2);
        g.stroke();
      }
      g.restore();

      g.save();
      g.strokeStyle = col;
      g.globalAlpha = 0.55;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(roadX0, 0);
      g.lineTo(roadX0, H2);
      g.moveTo(roadX1, 0);
      g.lineTo(roadX1, H2);
      g.stroke();
      g.restore();

      for (const o of T.obstacles) {
        D.rr(g, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, 8);
        g.fillStyle = '#ff5a4a';
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.fillRect(o.x - o.w / 2 + 6, o.y - 4, o.w - 12, 8);
      }

      const car = T.car;
      g.save();
      g.translate(car.x, car.y);
      g.rotate(car.tilt);
      if (T.flash > 0 && Math.floor(T.flash * 14) % 2 === 0) g.globalAlpha = 0.5;
      D.rr(g, -26, -44, 52, 88, 14);
      g.fillStyle = col;
      g.shadowColor = col;
      g.shadowBlur = 20;
      g.fill();
      D.rr(g, -18, -30, 36, 30, 8);
      g.fillStyle = 'rgba(8,18,30,0.75)';
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.fillRect(-20, 26, 12, 8);
      g.fillRect(8, 26, 12, 8);
      g.restore();

      D.bar(g, 54, 30, W - 108, 10, T.dist / GOAL, col);
      D.text(g, Math.min(GOAL, Math.floor(T.dist)) + ' m', W / 2, 62, 15, 'rgba(234,242,255,0.7)', { weight: 700 });
    }

    draw(g) {
      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        this.drawTrack(g, p);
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
    }
  }

  D.register({
    id: 'corsa',
    name: 'Corsa a Ostacoli',
    icon: '🏎️',
    tag: 'Primo a 1000 metri',
    grad: ['#204a63', '#0a1720'],
    howto: {
      goal: 'Guida fino a 1000 metri schivando gli ostacoli: il primo che arriva vince. Ogni incidente ti fa perdere tempo.',
      p1: [
        'Trascina il dito nella tua metà: l\'auto segue in orizzontale.',
        'Schiva i blocchi rossi che scendono verso di te.',
        'La velocità aumenta con i metri: occhio.'
      ],
      p2: [
        'Trascina il dito nella tua metà: l\'auto segue in orizzontale.',
        'Schiva i blocchi rossi che scendono verso di te.',
        'La velocità aumenta con i metri: occhio.'
      ]
    },
    create: function () {
      return new Corsa();
    }
  });
})();
