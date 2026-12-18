import { prefersReducedMotion } from './dom.ts';

interface Star {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
}

const FPS = 60;
const LINK_DISTANCE = 150;

/**
 * Starfield behind the typology, as on the original website (background.js):
 * white stars drifting and bouncing, joined by hairlines when they are close
 * and to the mouse pointer. Improvements: it fills its section at any size,
 * is sharp on high-density screens, follows the pointer correctly when the
 * page is scrolled, pauses when off screen or in a background tab, and draws
 * a still frame when the user prefers reduced motion.
 */
export function initStars(canvas: HTMLCanvasElement | null): void {
  const context = canvas?.getContext('2d');
  if (!canvas || !context) return;

  const host = canvas.parentElement ?? canvas;
  const reduced = prefersReducedMotion();
  const stars: Star[] = [];
  const mouse = { x: -1e4, y: -1e4 };
  let width = 0;
  let height = 0;
  let frame = 0;
  let visible = false;

  const spawn = (): Star => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: Math.random() + 1,
    vx: Math.floor(Math.random() * 50) - 25,
    vy: Math.floor(Math.random() * 50) - 25,
  });

  const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

  function resize(): void {
    const rect = canvas!.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas!.width = Math.round(width * ratio);
    canvas!.height = Math.round(height * ratio);
    context!.setTransform(ratio, 0, 0, ratio, 0, 0);
    // The original drew 100 stars on a 1440 × 1605 px area.
    const target = Math.round(Math.min(140, Math.max(35, (width * height) / 23000)));
    while (stars.length < target) stars.push(spawn());
    stars.length = target;
    for (const star of stars) {
      star.x = Math.min(star.x, width);
      star.y = Math.min(star.y, height);
    }
    draw();
  }

  function draw(): void {
    context!.clearRect(0, 0, width, height);
    context!.globalCompositeOperation = 'lighter';
    context!.fillStyle = '#fff';
    for (const star of stars) {
      context!.beginPath();
      context!.arc(star.x, star.y, star.radius, 0, 2 * Math.PI);
      context!.fill();
    }
    // Same path as the original: from each star, to the pointer and to its neighbours.
    context!.beginPath();
    for (const star of stars) {
      context!.moveTo(star.x, star.y);
      if (distance(mouse, star) < LINK_DISTANCE) context!.lineTo(mouse.x, mouse.y);
      for (const other of stars) {
        if (distance(star, other) < LINK_DISTANCE) context!.lineTo(other.x, other.y);
      }
    }
    context!.lineWidth = 0.05;
    context!.strokeStyle = '#fff';
    context!.stroke();
  }

  function update(): void {
    for (const star of stars) {
      star.x += star.vx / FPS;
      star.y += star.vy / FPS;
      if (star.x < 0 || star.x > width) star.vx = -star.vx;
      if (star.y < 0 || star.y > height) star.vy = -star.vy;
    }
  }

  function tick(): void {
    draw();
    update();
    frame = requestAnimationFrame(tick);
  }

  function sync(): void {
    cancelAnimationFrame(frame);
    if (!reduced && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  host.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  });
  host.addEventListener('pointerleave', () => {
    mouse.x = -1e4;
    mouse.y = -1e4;
  });
  resize();
}
