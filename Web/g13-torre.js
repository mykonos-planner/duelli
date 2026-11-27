(function () {
  'use strict';
  const D = window.DUELLI;

  const TARGET = 10;
  const BH = 15;
  const BW = 112;

  class Torre extends D.Game {
    constructor() {
      super();
      this.t = [this.newT(), this.newT()];
    }

    newT() {
      return {
        blocks: [],
        swing: Math.random() * 6,
        cool: 0,
        flash: 0,
        combo: 0
      };
    }

    onDown(t) {
      const p = t.player;
      const T = this.t[p];
      if (T.cool > 0) return;
      const x = this.swingX(p);
      const top = T.blocks.length ? T.blocks[T.blocks.length - 1] : { x: D.W / 2 };
      if (Math.abs(x - top.x) < BW * 0.62) {
        T.blocks.push({ x: x });
        T.flash = 0.5;
        T.combo++;
        if (T.blocks.length >= TARGET) {
          this.finish(p, this.t[0].blocks.length, this.t[1].blocks.length);
          return;
        }
        T.swing = 0.4;
      } else {
        T.flash = -0.5;
        T.combo = 0;
      }
      T.cool = 0.22;
    }

    swingX(p) {
      const T = this.t[p];
      const amp = Math.min(D.W * 0.34, 230);
      return D.W / 2 + Math.sin(T.swing) * amp;
    }

    update(dt) {
      super.update(dt);
      for (let p = 0; p < 2; p++) {
        const T = this.t[p];
        const speed = 1.7 + T.blocks.length * 0.22;
        T.swing += dt * speed;
        if (T.cool > 0) T.cool -= dt;
        if (T.flash > 0) T.flash -= dt * 2;
        if (T.flash < 0) T.flash += dt * 2;
      }
    }

    drawTower(g, p) {
      const W = D.W;
      const H2 = D.H2;
      const T = this.t[p];
      const col = D.pc(p);
      const baseY = H2 - 96;
      const cx = W / 2;

      g.fillStyle = p === 0 ? '#12101f' : '#141020';
      g.fillRect(0, 0, W, H2);

      g.strokeStyle = 'rgba(255,255,255,0.05)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(40, baseY + 12);
      g.lineTo(W - 40, baseY + 12);
      g.stroke();

      g.fillStyle = 'rgba(255,255,255,0.07)';
      g.fillRect(cx - 120, baseY, 240, 12);

      for (let i = 0; i < T.blocks.length; i++) {
        const b = T.blocks[i];
        const y = baseY - (i + 1) * BH;
        g.save();
        g.shadowColor = col;
        g.shadowBlur = 12;
        D.rr(g, b.x - BW / 2, y, BW, BH - 2, 5);
        g.fillStyle = col;
        g.globalAlpha = 0.85;
        g.fill();
        g.restore();
      }

      const topY = baseY - T.blocks.length * BH;
      const sx = this.swingX(p);
      D.rr(g, sx - BW / 2, topY - BH - 22, BW, BH, 5);
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.fill();

      g.save();
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = 2;
      g.setLineDash([5, 6]);
      g.beginPath();
      g.moveTo(sx, topY - BH - 22);
      g.lineTo(sx, topY);
      g.stroke();
      g.restore();

      g.save();
      g.strokeStyle = col;
      g.globalAlpha = 0.25;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(sx, topY - 6, 22, 0, Math.PI * 2);
      g.stroke();
      g.restore();

      D.text(g, T.blocks.length + ' / ' + TARGET, W / 2, H2 - 40, 22, 'rgba(234,242,255,0.72)', { weight: 800 });
      D.text(g, 'TOCCA PER POSARE', W / 2, H2 - 66, 12, 'rgba(147,167,201,0.7)', { weight: 700 });

      if (T.flash > 0) {
        g.save();
        g.globalAlpha = Math.min(1, T.flash);
        D.text(g, 'PERFETTO', W / 2, H2 / 2 - 60, 26, '#8affd0', { weight: 900 });
        g.restore();
      } else if (T.flash < 0) {
        g.save();
        g.globalAlpha = Math.min(1, -T.flash);
        D.text(g, 'FUORI!', W / 2, H2 / 2 - 60, 26, '#ff8f8f', { weight: 900 });
        g.restore();
      }
    }

    draw(g) {
      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        this.drawTower(g, p);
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

      D.hud(g, this.t[0].blocks.length, this.t[1].blocks.length);
    }
  }

  D.register({
    id: 'torre',
    name: 'Torre Perfetta',
    icon: '🏗️',
    tag: '10 blocchi, mano ferma',
    grad: ['#4a3a12', '#171208'],
    howto: {
      goal: 'Impila 10 blocchi senza sbagliare: vince chi arriva prima in cima. Il blocco che oscilla deve essere sopra la torre quando tocchi.',
      p1: [
        'Tocca ovunque nella tua metà per far cadere il blocco.',
        'Il blocco si muove a destra e sinistra: tocca quando è allineato.',
        'Più sali, più il blocco corre veloce.'
      ],
      p2: [
        'Tocca ovunque nella tua metà per far cadere il blocco.',
        'Il blocco si muove a destra e sinistra: tocca quando è allineato.',
        'Più sali, più il blocco corre veloce.'
      ]
    },
    create: function () {
      return new Torre();
    }
  });
})();
