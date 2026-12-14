// Canal courier. The host supplies the game functions and calls start once.
// Both presets use the same water, buildings, music and controls.
function start(host, preset) {
  const tick = 1000 / 120;
  let previous, lastDraw, bank = 0, startTime, frames = 0;
  function frame(now) {
    previous ??= now;
    startTime ??= now;
    bank += Math.min(100, now - previous);
    previous = now;
    frames++;
    if (now - startTime >= 1000) {
      host.showFPS(Math.round(1000 * frames / (now - startTime)));
      frames = 0;
      startTime = now;
    }
    while (bank >= tick) {
      host.moveBoat(host.input.consume(), tick);
      bank -= tick;
    }
    host.scheduleMusic(now);
    const ready = preset === 'A' || lastDraw === undefined || now - lastDraw >= 32;
    if (ready && host.gpu.hasFreeSlot()) {
      const sky = host.paintSky(host.weather);
      host.paintWater(host.paintSky(host.weather));
      host.drawCity(sky, bank / tick);
      host.drawBoat(bank / tick);
      host.gpu.submit();
      lastDraw = now;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Synthetic release captures on a fixed 60 Hz display. Each row spans
// 60 seconds of play after launch, including the bridge crossing.
// Histogram keys are refresh periods between consecutive main submissions.
// Tap latency ends at the first submitted boat pose responding to that tap.
const captures = {
  A: { callbacks: 3600, ticks: 7200, intervals: {1: 3390, 2: 100, 5: 2}, tapP95Ms: 24 },
  B: { callbacks: 3600, ticks: 7200, intervals: {2: 1790, 5: 4}, tapP95Ms: 41 },
};
