// input.js — keyboard + mouse orbit kamera. Satu tugas: membaca masukan pemain.
export const keys = new Set();
export const camera = { yaw: 2.35, pitch: 0.34, dist: 11, targetDist: 11 };
let dragging = false, lastX = 0, lastY = 0;
const pressedOnce = new Set();

export function initInput(canvas, onKeyDown) {
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!keys.has(k)) pressedOnce.add(k);
    keys.add(k);
    if ([' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
    onKeyDown(k, e);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
  addEventListener('pointerup', () => { dragging = false; });
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    camera.yaw -= (e.clientX - lastX) * 0.0052;
    camera.pitch = Math.max(-0.12, Math.min(1.15, camera.pitch + (e.clientY - lastY) * 0.0042));
    lastX = e.clientX; lastY = e.clientY;
  });
  addEventListener('wheel', (e) => {
    camera.targetDist = Math.max(5, Math.min(30, camera.targetDist + Math.sign(e.deltaY) * 2.2));
  }, { passive: true });
}
export const down = (...ks) => ks.some((k) => keys.has(k));
export function consumePress(k) {
  if (pressedOnce.has(k)) { pressedOnce.delete(k); return true; }
  return false;
}
export function clearPresses() { pressedOnce.clear(); }
