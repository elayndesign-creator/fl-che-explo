// effects.js — moteur visuel partagé (utilisé par viewer.html ET obs-overlay.html)
// N'a besoin d'aucune dépendance externe.

const canvas = document.getElementById('fx');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const arrows = [];
const particles = [];

class Arrow {
  constructor(targetX, targetY) {
    // départ : bas de l'écran, x aléatoire proche du bas centre
    this.x = canvas.width / 2 + (Math.random() * 200 - 100);
    this.y = canvas.height + 40;
    this.tx = targetX;
    this.ty = targetY;
    const dx = this.tx - this.x;
    const dy = this.ty - this.y;
    this.dist = Math.hypot(dx, dy);
    this.angle = Math.atan2(dy, dx);
    this.speed = 26;
    this.traveled = 0;
    this.done = false;
  }
  update() {
    const step = this.speed;
    this.traveled += step;
    const t = Math.min(this.traveled / this.dist, 1);
    this.x = this.x + (this.tx - this.x) * 0; // (unused, kept for clarity)
    this.curX = lerp(this.startX ?? this.x, this.tx, t);
    if (t >= 1) {
      this.done = true;
      explode(this.tx, this.ty);
    }
  }
  draw() {}
}

// Simpler, robust arrow using param t along a straight line with slight arc.
function spawnArrow(nx, ny) {
  const targetX = nx * canvas.width;
  const targetY = ny * canvas.height;
  arrows.push({
    startX: canvas.width / 2 + (Math.random() * 240 - 120),
    startY: canvas.height + 30,
    targetX,
    targetY,
    t: 0,
    speed: 0.035 + Math.random() * 0.01,
    arcHeight: 80 + Math.random() * 60
  });
}

function lerp(a, b, t) { return a + (b - a) * t; }

function explode(x, y) {
  const count = 55;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 6;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      life: 1,
      decay: 0.012 + Math.random() * 0.02,
      size: 4 + Math.random() * 8,
      hue: Math.random() < 0.5 ? '#f0cf6a' : (Math.random() < 0.5 ? '#d9622b' : '#c9a227')
    });
  }
  // flash central
  particles.push({ x, y, vx: 0, vy: 0, life: 1, decay: 0.06, size: 90, hue: 'rgba(255,220,150,0.9)', flash: true });
}

function drawArrowShape(x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#3a1740';
  ctx.fillStyle = '#ece1c4';
  ctx.lineWidth = 2;
  // hampe
  ctx.beginPath();
  ctx.moveTo(-38, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();
  // pointe
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(4, -7);
  ctx.lineTo(4, 7);
  ctx.closePath();
  ctx.fillStyle = '#c9a227';
  ctx.fill();
  // plumes
  ctx.beginPath();
  ctx.moveTo(-38, 0);
  ctx.lineTo(-50, -8);
  ctx.lineTo(-44, 0);
  ctx.lineTo(-50, 8);
  ctx.closePath();
  ctx.fillStyle = '#d9622b';
  ctx.fill();
  ctx.restore();
}

function loop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // flèches en vol
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    a.t += a.speed;
    const t = Math.min(a.t, 1);
    const x = lerp(a.startX, a.targetX, t);
    const yLinear = lerp(a.startY, a.targetY, t);
    const arc = Math.sin(Math.PI * t) * a.arcHeight;
    const y = yLinear - arc;

    const dx = a.targetX - a.startX;
    const dy = (a.targetY - a.startY);
    const angle = Math.atan2(dy, dx) - Math.sin(Math.PI * t) * 0.6;

    drawArrowShape(x, y, angle);

    if (t >= 1) {
      explode(a.targetX, a.targetY);
      arrows.splice(i, 1);
    }
  }

  // particules de feu
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12; // gravité légère
    p.life -= p.decay;
    if (p.life <= 0) { particles.splice(i, 1); continue; }

    ctx.globalAlpha = Math.max(p.life, 0);
    if (p.flash) {
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
      grad.addColorStop(0, 'rgba(255,235,180,0.9)');
      grad.addColorStop(1, 'rgba(255,235,180,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.hue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  requestAnimationFrame(loop);
}
loop();
