// Night crossing, single player. The host calls step at 60 Hz, then paint.
// Your party carries one rope. Rescue is optional. Both paths reach camp.
function start() {
  return { place: "ridge", owner: "party", knots: 0, route: null };
}
function step(s, input) {
  if (s.place === "camp") return;
  if (s.owner === "party") {
    s.knots = input.tie ? s.knots + 1 : 0;
    if (s.knots === 36) s.owner = "climber";
  }
  if (input.leave) {
    s.route = s.owner === "party" ? "rappel" : "switchbacks";
    s.place = "camp";
  }
}
function paint(s, view) {
  view.drawPack({ rope: true });
  if (s.place === "ridge") {
    const loops = Math.round(6 * s.knots / 36);
    view.drawLoops(loops);
    view.drawClimber(loops === 6 ? "safe" : "waiting");
    view.prompt("Hold X to tie a line. Enter to leave.");
  } else {
    view.drawRoute(s.route);
    view.showRegister(s.owner === "climber" ? "Three arrivals" : "Two arrivals");
  }
}
