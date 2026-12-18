export class Hud {
  constructor() {
    this.healthbar = document.getElementById('healthbar');
    this.carried = document.getElementById('stat-carried');
    this.score = document.getElementById('stat-score');
    this.wanted = document.getElementById('wanted');
    this.prompt = document.getElementById('prompt');
    this.msg = document.getElementById('msg');
    this.minimap = document.getElementById('minimap').getContext('2d');
    this.msgTimer = 0;
  }

  setHealth(hp) {
    this.healthbar.style.width = `${Math.max(0, hp)}%`;
  }

  setCarried(n) {
    this.carried.textContent = `🎁 ${n}`;
  }

  setScore(n) {
    this.score.textContent = `💰 ${n}`;
  }

  setWanted(level) {
    this.wanted.textContent = '★'.repeat(level);
  }

  showPrompt(text) {
    if (text) {
      this.prompt.style.display = 'block';
      this.prompt.textContent = text;
    } else {
      this.prompt.style.display = 'none';
    }
  }

  flash(text) {
    this.msg.textContent = text;
    this.msg.style.opacity = '1';
    this.msgTimer = 2.2;
  }

  update(dt, game) {
    if (this.msgTimer > 0) {
      this.msgTimer -= dt;
      if (this.msgTimer <= 0) this.msg.style.opacity = '0';
    }
    this.drawMinimap(game);
  }

  drawMinimap(game) {
    const ctx = this.minimap;
    const S = 150;
    const scale = S / 240;
    ctx.clearRect(0, 0, S, S);
    const toMap = (x, z) => [S / 2 + x * scale, S / 2 + z * scale];

    ctx.fillStyle = 'rgba(120,130,160,.5)';
    for (const r of [-70, 0, 70]) {
      const [x1, y1] = toMap(-110, r);
      ctx.fillRect(x1, y1 - 2, 110 * 2 * scale, 4);
      const [x2, y2] = toMap(r, -110);
      ctx.fillRect(x2 - 2, y2, 4, 110 * 2 * scale);
    }

    ctx.fillStyle = '#8d6e4f';
    for (const h of game.world.houses) {
      const [x, y] = toMap(h.center.x, h.center.z);
      ctx.fillRect(x - 5, y - 4, 10, 8);
    }

    const [sx, sy] = toMap(game.world.sleighPos.x, game.world.sleighPos.z);
    ctx.fillStyle = '#ffc107';
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4caf50';
    for (const e of game.elves) {
      if (e.dead || e.state !== 'chase') continue;
      const [x, y] = toMap(e.mesh.position.x, e.mesh.position.z);
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    const p = game.player.mesh.position;
    const [px, py] = toMap(p.x, p.z);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}