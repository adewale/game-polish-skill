// Pause menu and toasts for a canvas game. Esc opens the menu, arrows move the
// highlight, and toasts slide in from the top when you pick something up.
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 960, H = 540;

const PANEL_IN_S = 0.25;   // menu panel slide-in time
const TOAST_IN_S = 0.3;    // toast drop-in time
const HIGHLIGHT_S = 0.2;   // highlight move time between menu items

const easeInCubic = (t) => t * t * t;
const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

const items = ['Resume', 'Settings', 'Controls', 'Quit'];
const menu = { open: false, t: 0, selected: 0 };
const highlight = { from: 0, to: 0, t: 1 };
const toasts = [];

addEventListener('keydown', (e) => {
  if (e.code === 'Escape') { menu.open = !menu.open; menu.t = 0; }
  if (!menu.open) return;
  if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
    const next = (menu.selected + (e.code === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
    // restart the highlight tween toward the new item
    highlight.from = menu.selected; highlight.to = next; highlight.t = 0;
    menu.selected = next;
  }
});

export function showToast(text) { toasts.push({ text, t: 0, life: 2.5 }); }

function update() {
  // advance tweens a fixed amount each frame (60 fps)
  if (menu.open && menu.t < 1) menu.t = Math.min(1, menu.t + 1 / (60 * PANEL_IN_S));
  if (highlight.t < 1) highlight.t = Math.min(1, highlight.t + 1 / (60 * HIGHLIGHT_S));
  for (const toast of toasts) { toast.t = Math.min(1, toast.t + 1 / (60 * TOAST_IN_S)); toast.life -= 1 / 60; }
  while (toasts.length && toasts[0].life <= 0) toasts.shift();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  if (menu.open) {
    const x = -320 + 320 * easeInCubic(menu.t);          // slides in from the left
    ctx.fillStyle = 'rgba(10,12,20,0.92)'; ctx.fillRect(x, 0, 320, H);
    const y = 140 + 60 * (highlight.from + (highlight.to - highlight.from) * easeInOutQuad(highlight.t));
    ctx.fillStyle = '#2c6'; ctx.fillRect(x + 20, y - 30, 280, 44);
    ctx.fillStyle = '#fff'; ctx.font = '24px sans-serif';
    items.forEach((label, i) => ctx.fillText(label, x + 40, 140 + 60 * i));
  }
  toasts.forEach((toast, i) => {
    const y = -50 + (70 + 56 * i) * toast.t;              // linear drop from above
    ctx.fillStyle = '#333'; ctx.fillRect(W / 2 - 160, y, 320, 44);
    ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'; ctx.fillText(toast.text, W / 2 - 140, y + 28);
  });
}

function frame() { update(); draw(); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
