(function () {
  'use strict';
  const D = window.DUELLI;

  class Bombe extends D.Game {
    constructor() {
      super();
      const W = D.W;
      const H = D.H;
      this.cols = 9;
      this.rows = 13;
      this.cell = Math.min((W - 24) / this.cols, (H - 24) / this.rows);
      this.bx = (W - this.cols * this.cell) / 2;
      this.by = (H - this.rows * this.cell) / 2;
      this.wins = [0, 0];
      this.sticks = [
        this.pads[0].stick(104, D.H2 - 104, 58),
        this.pads[1].stick(104, D.H2 - 104, 58)
      ];
      this.btns = [
        this.pads[0].button(W - 100, D.H2 - 110, 56),
        this.pads[1].button(W - 100, D.H2 - 110, 56)
      ];
      this.reset(1.2);
    }

    reset(delay) {
      this.buildMaze();
      this.bombs = [];
      this.flames = [];
      this.msg = '';
      this.countdown = delay;
      this.players = [
        { c: 1, r: this.rows - 2, x: 0, y: 0, cool: 0, dead: false, face: 1 },
        { c: this.cols - 2, r: 1, x: 0, y: 0, cool: 0, dead: false, face: 1 }
      ];
      for (const p of this.players) {
        p.x = this.bx + p.c * this.cell + this.cell / 2;
        p.y = this.by + p.r * this.cell + this.cell / 2;
      }
    }

    buildMaze() {
      const g = [];
      for (let r = 0; r < this.rows; r++) g.push(new Array(this.cols).fill(0));
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          if (r === 0 || c === 0 || r === this.rows - 1 || c === this.cols - 1) g[r][c] = 1;
          else if (r % 2 === 0 && c % 2 === 0) g[r][c] = 1;
        }
      }
      const safe = (c, r) => {
        const a = Math.abs(c - 1) + Math.abs(r - (this.rows - 2));
        const b = Math.abs(c - (this.cols - 2)) + Math.abs(r - 1);
        return a <= 2 || b <= 2;
      };
      for (let r = 1; r < this.rows - 1; r++) {
        for (let c = 1; c < this.cols - 1; c++) {
          if (g[r][c] === 0 && !safe(c, r) && Math.random() < 0.5) g[r][c] = 2;
        }
      }
      this.grid = g;
    }

    walkable(c, r) {
      if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return false;
      return this.grid[r][c] === 0;
    }

    explode(bomb) {
      const cells = [{ c: bomb.c, r: bomb.r }];
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const d of dirs) {
        for (let i = 1; i <= bomb.range; i++) {
          const c = bomb.c + d[0] * i;
          const r = bomb.r + d[1] * i;
          if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) break;
          const v = this.grid[r][c];
          if (v === 1) break;
          cells.push({ c: c, r: r });
          if (v === 2) {
            this.grid[r][c] = 0;
            break;
          }
        }
      }
      for (const cell of cells) this.flames.push({ c: cell.c, r: cell.r, t: 0.42 });
      for (let p = 0; p < 2; p++) {
        const pl = this.players[p];
        for (const cell of cells) {
          if (pl.c === cell.c && pl.r === cell.r) pl.dead = true;
        }
      }
      for (const other of this.bombs) {
        if (other === bomb || other.exploded) continue;
        for (const cell of cells) {
          if (other.c === cell.c && other.r === cell.r) other.t = 0;
        }
      }
    }

    update(dt) {
      super.update(dt);
      if (this.countdown > 0) {
        this.countdown -= dt;
        return;
      }

      for (let p = 0; p < 2; p++) {
        const pl = this.players[p];
        if (pl.dead) continue;
        pl.cool -= dt;
        const st = this.sticks[p];
        if (st.mag > 0.55 && pl.cool <= 0) {
          const f = D.dir(p, st.jx, st.jy);
          let dc = 0;
          let dr = 0;
          if (Math.abs(f.x) > Math.abs(f.y)) dc = f.x > 0 ? 1 : -1;
          else dr = f.y > 0 ? 1 : -1;
          if (dc !== 0) pl.face = dc;
          if (this.walkable(pl.c + dc, pl.r + dr)) {
            pl.c += dc;
            pl.r += dr;
            pl.cool = 0.155;
          } else {
            pl.cool = 0.05;
          }
        }
        const tx = this.bx + pl.c * this.cell + this.cell / 2;
        const ty = this.by + pl.r * this.cell + this.cell / 2;
        pl.x = D.lerp(pl.x, tx, Math.min(1, dt * 22));
        pl.y = D.lerp(pl.y, ty, Math.min(1, dt * 22));

        if (this.btns[p].take()) {
          let exists = false;
          for (const b of this.bombs) {
            if (!b.exploded && b.c === pl.c && b.r === pl.r) exists = true;
          }
          if (!exists) {
            this.bombs.push({ c: pl.c, r: pl.r, t: 2.1, range: 2, owner: p, exploded: false });
          }
        }
      }

      for (let i = this.bombs.length - 1; i >= 0; i--) {
        const b = this.bombs[i];
        if (b.exploded) continue;
        b.t -= dt;
        if (b.t <= 0) {
          b.exploded = true;
          this.explode(b);
        }
      }
      for (let i = this.bombs.length - 1; i >= 0; i--) {
        if (this.bombs[i].exploded && this.bombs[i].t < -0.05) this.bombs.splice(i, 1);
      }
      for (let i = this.flames.length - 1; i >= 0; i--) {
        this.flames[i].t -= dt;
        if (this.flames[i].t <= 0) this.flames.splice(i, 1);
      }

      const d0 = this.players[0].dead;
      const d1 = this.players[1].dead;
      if (d0 || d1) {
        if (d0 && d1) {
          this.msg = 'Pari!';
          this.reset(1.3);
          return;
        }
        const w = d0 ? 1 : 0;
        this.wins[w]++;
        if (this.wins[w] >= 2) {
          this.finish(w, this.wins[0], this.wins[1]);
          return;
        }
        this.msg = 'Punto Giocatore ' + (w + 1);
        this.reset(1.3);
      }
    }

    draw(g) {
      const W = D.W;
      const H = D.H;
      const cell = this.cell;
      g.fillStyle = '#0a0f18';
      g.fillRect(0, 0, W, H);

      D.rr(g, this.bx - 8, this.by - 8, this.cols * cell + 16, this.rows * cell + 16, 20);
      g.fillStyle = 'rgba(255,255,255,0.03)';
      g.fill();
      g.strokeStyle = 'rgba(140,190,255,0.16)';
      g.lineWidth = 2;
      g.stroke();

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const v = this.grid[r][c];
          const x = this.bx + c * cell;
          const y = this.by + r * cell;
          if (v === 0) {
            g.fillStyle = 'rgba(255,255,255,0.022)';
            g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
          } else if (v === 1) {
            D.rr(g, x + 1, y + 1, cell - 2, cell - 2, 6);
            g.fillStyle = '#1c2b45';
            g.fill();
          } else {
            D.rr(g, x + 2, y + 2, cell - 4, cell - 4, 7);
            g.fillStyle = '#4a3721';
            g.fill();
            g.strokeStyle = 'rgba(255,200,120,0.35)';
            g.lineWidth = 2;
            g.stroke();
          }
        }
      }

      for (const f of this.flames) {
        const x = this.bx + f.c * cell;
        const y = this.by + f.r * cell;
        g.save();
        g.globalAlpha = Math.max(0, f.t / 0.42) * 0.85;
        D.rr(g, x + 1, y + 1, cell - 2, cell - 2, 8);
        g.fillStyle = '#ffb03a';
        g.shadowColor = '#ff7a1a';
        g.shadowBlur = 24;
        g.fill();
        g.restore();
      }

      for (const b of this.bombs) {
        if (b.exploded) continue;
        const cx = this.bx + b.c * cell + cell / 2;
        const cy = this.by + b.r * cell + cell / 2;
        const pulse = 0.7 + Math.sin(this.time * 12) * 0.12;
        D.dot(g, cx, cy, cell * 0.3 * pulse, '#0e1626', 0);
        D.dot(g, cx, cy, cell * 0.24 * pulse, D.pc(b.owner), 16);
      }

      for (let p = 0; p < 2; p++) {
        const pl = this.players[p];
        const col = D.pc(p);
        D.dot(g, pl.x, pl.y, cell * 0.33, col, 20);
        D.dot(g, pl.x + pl.face * cell * 0.1, pl.y - cell * 0.03, cell * 0.06, 'rgba(6,16,24,0.75)', 0);
      }

      for (let p = 0; p < 2; p++) {
        D.local(g, p);
        D.drawStick(g, this.sticks[p], D.pc(p));
        D.drawBtn(g, this.btns[p], D.pc(p), '💣');
        g.restore();
      }

      D.hud(g, this.wins[0], this.wins[1]);

      if (this.countdown > 0) {
        D.text(g, 'PRONTI', W / 2, H / 2, 40, 'rgba(234,242,255,0.9)', { weight: 900 });
      } else if (this.msg) {
        D.text(g, this.msg, W / 2, H / 2, 28, 'rgba(234,242,255,0.92)', { weight: 800 });
      }
    }
  }

  D.register({
    id: 'bombe',
    name: 'Bombe!',
    icon: '💣',
    tag: 'Bomberman 1 contro 1',
    grad: ['#5a2a1c', '#1b0f0a'],
    howto: {
      goal: 'Fai esplodere l\'avversario con le bombe. Al meglio delle 3: vince chi fa 2 punti. Attento, le bombe fanno male anche a te!',
      p1: [
        'Joystick: muoviti di una cella alla volta.',
        'Pulsante 💣: piazza una bomba nella cella in cui sei.',
        'Allontanati prima che esploda: il fuoco attraversa le casse.'
      ],
      p2: [
        'Joystick: muoviti di una cella alla volta.',
        'Pulsante 💣: piazza una bomba nella cella in cui sei.',
        'Allontanati prima che esploda: il fuoco attraversa le casse.'
      ]
    },
    create: function () {
      return new Bombe();
    }
  });
})();
