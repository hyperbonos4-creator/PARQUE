"""Plan (DWG block) vs model for one U stair core: python3 scripts/stair-plan-vs-model.py stairs.json core out.png"""
import json, sys
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon, Rectangle
d = json.load(open(sys.argv[1]))[sys.argv[2]]
x0, y0, x1, y1 = d["core"]; yd = d["yd"]
fig, ax = plt.subplots(1, 3, figsize=(17, 5.6), gridspec_kw={"width_ratios": [1, 1, 0.9]})
def walls(a, c):
    for r in d["walls"]: a.add_patch(Polygon(r, closed=True, fc=c, ec="#444", lw=0.6))
    a.set_xlim(x0 - 0.7, x1 + 0.7); a.set_ylim(y0 - 0.6, y1 + 0.6); a.set_aspect("equal")
blk = d["block"]
walls(ax[0], "#999")
for l in blk["lines"]: ax[0].plot([l[0], l[2]], [l[1], l[3]], color="k", lw=0.8)
for n in blk["numbers"]: ax[0].text(n["at"][0], n["at"][1], str(n["n"]), fontsize=6, color="#a00")
ax[0].set_title(f"Plano DWG {blk['block']}: 8 narices / 0,30, 16 c., ojo y={yd}")
walls(ax[1], "#ccc")
# treads from the walked profile
for lane, ya, yb in (("laneA", y0, yd - 0.05), ("laneB", yd + 0.05, y1)):
    steps = [p[0] for p, q in zip(d[lane], d[lane][1:]) if p[1] == p[1] and q[1] == q[1] and abs(q[1] - p[1]) > 0.05]
    for sx in steps: ax[1].plot([sx, sx], [ya, yb], color="#555", lw=0.8)
ax[1].add_patch(Rectangle((d["n7"], y0), x1 - d["n7"], y1 - y0, fc="#e6d9b8", ec="none", alpha=0.7))
ax[1].text((d["n7"] + x1) / 2, (y0 + y1) / 2, "descanso\n+8 c.", ha="center", va="center", fontsize=7)
ax[1].text((x0 + d["n0"]) / 2, (y0 + y1) / 2, "piso", ha="center", va="center", fontsize=7)
ax[1].annotate("", xy=(d["n7"] - 0.1, (y0 + yd) / 2), xytext=(d["n0"] + 0.1, (y0 + yd) / 2), arrowprops=dict(arrowstyle="->", color="#a00"))
ax[1].annotate("", xy=(d["n0"] + 0.1, (yd + y1) / 2), xytext=(d["n7"] - 0.1, (yd + y1) / 2), arrowprops=dict(arrowstyle="->", color="#a00"))
for r in d["rails"]["rails"]:
    ax[1].plot([r["a"][0], r["b"][0]], [r["a"][1], r["b"][1]], color="red" if r["kind"] != "wall" else "#1f77b4", lw=2)
for n in d["rails"]["newels"]: ax[1].plot(n["x"], n["y"], "ko", ms=5)
ax[1].set_title("Modelo: huellas, descanso, pasamanos, pilarotes")
# section of lanes
for lane, c in (("laneA", "#d62728"), ("laneB", "#1f77b4")):
    xs = [p[0] for p in d[lane]]; hs = [p[1] for p in d[lane]]
    ax[2].plot(xs, hs, color=c, label=f"tramo {'A (sube →)' if lane == 'laneA' else 'B (sube ←)'}")
for l in blk["lines"]:
    if abs(l[0] - l[2]) < 1e-3 and l[0] < x1 - 0.1: ax[2].axvline(l[0], color="#bbb", lw=0.6)
ax[2].set_title(f"Corte por los carriles (piso tipo): contrahuella {d['riser']:.4f} m")
ax[2].set_xlabel("x (m)"); ax[2].set_ylabel("altura sobre el piso (m)"); ax[2].legend(fontsize=7)
plt.tight_layout(); plt.savefig(sys.argv[3], dpi=110)
