/** Touch joystick of walk mode (phones): x = strafe, y = forward/back, both -1..1. */
import { $ } from "./dom.ts";

const joyEl = $<HTMLElement>("#joy");
const joyKnob = joyEl?.querySelector<HTMLElement>("i") ?? null;
export const joy = { x: 0, y: 0, id: -1 };
function joyMove(e: PointerEvent) {
  if (!joyEl || e.pointerId !== joy.id) return;
  const r = joyEl.getBoundingClientRect();
  let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
  let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
  const len = Math.hypot(dx, dy);
  if (len > 1) {
    dx /= len;
    dy /= len;
  }
  joy.x = dx;
  joy.y = dy;
  if (joyKnob) joyKnob.style.transform = `translate(${dx * 36}px, ${dy * 36}px)`;
}
joyEl?.addEventListener("pointerdown", (e) => {
  joy.id = e.pointerId;
  try {
    joyEl.setPointerCapture(e.pointerId);
  } catch {
    /* puntero ya inactivo: InvalidStateError */
  }
  joyMove(e);
});
joyEl?.addEventListener("pointermove", joyMove);
const joyEnd = (e: PointerEvent) => {
  if (e.pointerId !== joy.id) return;
  try {
    if (joyEl?.hasPointerCapture(e.pointerId)) joyEl.releasePointerCapture(e.pointerId);
  } catch {
    /* ya liberado */
  }
  joy.id = -1;
  joy.x = joy.y = 0;
  if (joyKnob) joyKnob.style.transform = "";
};
joyEl?.addEventListener("pointerup", joyEnd);
joyEl?.addEventListener("pointercancel", joyEnd);
