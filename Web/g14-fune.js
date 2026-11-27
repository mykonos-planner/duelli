(function () {
  'use strict';
  const D = window.DUELLI;

  class Fune extends D.Game {
    constructor() {
      super();
      this.pos = 0;
      this.tug = [0, 0];
      this.pop = [0, 0];
      this.taps = [0, 0];
      this.wobble = 0;
      this.end = 0.62;
    }

    onDown(t) {
      const p = t.player;
      this.tug[p] += 1;
      this.pop[p] = 1;
      this.taps[p]++;
      this.wobble += 0.5 * (p === 0 ? 1 : -1);
    }

    onMove() {}
    onUp() {}

    update(dt) {
      super.update(dt);
      for (let p = 0; p < 2; p++) {
        this.tug[p] *= Math.exp(-2.6 * dt);
        if (this.pop[p] > 0) this.pop[p] -= dt * 4;
      }
      this.wobble *= Math.exp(-5 * dt);
      this.pos += (this.tug[0] - this.tug[1]) * 0.052 * dt;
      this.pos = D.clamp(this.pos, -this.end, this.end);

      if (this.pos >= this.end) this.finish(0, this.taps[0], this.taps[1]);
      else if (this.pos <= -this.end) this.finish(1, this.taps[0], this.taps[1]);
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      const cx = W / 2;
      const top = 90;
      const bot = H - 90;
      const knotY = H / 2 + this.pos * (H / 2 - 110);

      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, 'rgba(255,95,143,0.18)');
      bg.addColorStop(0.5, 'rgba(7,11,22,1)');
      bg.addColorStop(1, 'rgba(49,230,168,0.18)');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      g.save();
      g.strokeStyle = 'rgba(255,255,255,0.08)';
      g.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const y = H / 2 + (i - 1) * 120;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
      }
      g.restore();

      g.save();
      g.lineCap = 'round';
      g.strokeStyle = '#8a6a3f';
      g.lineWidth = 13;
      g.beginPath();
      const segments = 26;
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const y = top + (bot - top) * t;
        const x = cx + Math.sin(t * 9 + this.time * 2) * 4 + Math.sin(this.wobble + t * 4) * 5 + this.pos * 26 * Math.sin(t * Math.PI);
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();

      g.strokeStyle = 'rgba(255,240,200,0.22)';
      g.lineWidth = 3;
      g.setLineDash([6, 12]);
      g.beginPath();
      g.moveTo(cx + this.pos * 26, top);
      g.lineTo(cx + this.pos * 26, bot);
      g.stroke();
      g.restore();

      D.dot(g, cx + this.pos * 26, knotY, 18, '#ffd166', 22);
      D.dot(g, cx + this.pos * 26, knotY, 8, '#7a5410');

      g.save();
      g.strokeStyle = 'rgba(255,255,255,0.16)';
      g.lineWidth = 2;
      g.setLineDash([10, 10]);
      g.beginPath();
      g.moveTo(cx - 34, H / 2 - this.end * (H / 2 - 110));
      g.lineTo(cx + 34, H / 2 - this.end * (H / 2 - 110));
      g.moveTo(cx - 34, H / 2 + this.end * (H / 2 - 110));
      g.lineTo(cx + 34, H / 2 + this.end * (H / 2 - 110));
      g.stroke();
      g.restore();

      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        const col = D.pc(p);
        const glow = Math.max(0, this.pop[p]);
        g.save();
        g.globalAlpha = 0.12 + glow * 0.28;
        g.fillStyle = col;
        g.fillRect(0, 0, D.W, D.H2);
        g.restore();

        D.text(g, 'TAPPA!', D.W / 2, D.H2 * 0.42, 46 + glow * 12, col, { weight: 900, alpha: 0.35 + glow * 0.65 });
        D.text(g, this.taps[p] + ' tocchi', D.W / 2, D.H2 * 0.42 + 46, 16, 'rgba(234,242,255,0.6)', { weight: 700 });

        const fill = D.clamp(this.tug[p] / 4, 0, 1);
        D.bar(g, 60, D.H2 - 54, D.W - 120, 14, fill, col);
        g.restore();
      }

      D.text(g, 'TIRO ALLA FUNE', W / 2, H / 2 - 76, 16, 'rgba(234,242,255,0.35)', { weight: 800 });
    }
  }

  D.register({
    id: 'fune',
    name: 'Tiro alla Fune',
    icon: '🪢',
    tag: 'Chi tocca più veloce',
    grad: ['#3c1a3f', '#120a18'],
    howto: {
      goal: 'Trascina la corda dalla tua parte: vince chi la porta oltre il segno. Conta la velocità dei tocchi, non la forza.',
      p1: [
        'Tocca il tuo lato dello schermo il più velocemente possibile.',
        'Ogni tocco tira la corda verso di te.',
        'Se smetti di toccare, la corda torna indietro.'
      ],
      p2: [
        'Tocca il tuo lato dello schermo il più velocemente possibile.',
        'Ogni tocco tira la corda verso di te.',
        'Se smetti di toccare, la corda torna indietro.'
      ]
    },
    create: function () {
      return new Fune();
    }
  });
})();
