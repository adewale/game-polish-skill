// Arena client. Predicts the local player; interpolates others 100 ms in the past.
const INTERP_DELAY_MS = 100;
const buffer = []; // snapshots with server time t

function onSnapshot(s) { buffer.push(s); if (buffer.length > 30) buffer.shift(); }

function remotePositions(nowServerMs) {
  const renderT = nowServerMs - INTERP_DELAY_MS;
  let a = buffer[0], b = buffer[buffer.length - 1];
  for (let i = 0; i < buffer.length - 1; i++) {
    if (buffer[i].t <= renderT && buffer[i + 1].t >= renderT) { a = buffer[i]; b = buffer[i + 1]; break; }
  }
  const k = b.t === a.t ? 0 : (renderT - a.t) / (b.t - a.t);
  return a.players.map((pa) => {
    const pb = b.players.find((q) => q.id === pa.id) || pa;
    return { id: pa.id, x: pa.x + (pb.x - pa.x) * k, y: pa.y + (pb.y - pa.y) * k };
  });
}

function onClickFire(aimX, aimY) {
  // Aim is where the target is drawn (interpolated, 100 ms old), sent with the next input.
  pendingInput.fire = true; pendingInput.aimX = aimX; pendingInput.aimY = aimY;
}
const pendingInput = { seq: 0, dx: 0, dy: 0, fire: false };
module.exports = { onSnapshot, remotePositions, onClickFire };
