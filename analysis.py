"""QB Value Project: did NFL quarterbacks earn their cap hit? (2018-2025)
Run: python analysis.py   -> downloads data, builds charts + CSVs in /outputs
"""
import os, urllib.request
import numpy as np, pandas as pd
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE = "https://github.com/nflverse/nflverse-data/releases/download"
YEARS = range(2018, 2026)
MIN_ATT = 200            # qualifying QB season
DOLLARS_PER_EPA_NOTE = "EPA = expected points added (nflverse)"
os.makedirs("data", exist_ok=True); os.makedirs("outputs", exist_ok=True)

def get(url, path):
    if not os.path.exists(path):
        print("downloading", url); urllib.request.urlretrieve(url, path)
    return path

# ---------- 1. EXTRACT ----------
stats = []
for y in YEARS:
    for tag in ("stats_player", "player_stats"):
        try:
            f = get(f"{BASE}/{tag}/{tag}_reg_{y}.csv" if tag == "stats_player"
                    else f"{BASE}/{tag}/{tag}_{y}.csv", f"data/stats_{y}.csv")
            stats.append(pd.read_csv(f)); break
        except Exception as e:
            if os.path.exists(f"data/stats_{y}.csv"): os.remove(f"data/stats_{y}.csv")
stats = pd.concat(stats, ignore_index=True)
con = pd.read_parquet(get(f"{BASE}/contracts/historical_contracts.parquet", "data/contracts.parquet"))

# ---------- 2. TRANSFORM: explode per-season cap hits ----------
rows = []
for r in con[con.position == "QB"].itertuples():
    if r.season_history is None or r.gsis_id is None: continue
    for s in r.season_history:
        if s.get("cap_number") is not None and str(s["year"]).isdigit():
            rows.append(dict(gsis_id=r.gsis_id, season=int(s["year"]), cap_hit=s["cap_number"],
                             cap_pct=s["cap_percent"], draft_round=r.draft_round))
cap = pd.DataFrame(rows).groupby(["gsis_id", "season"], as_index=False).agg(
    cap_hit=("cap_hit", "max"), cap_pct=("cap_pct", "max"), draft_round=("draft_round", "first"))

qb = stats[(stats.position == "QB") & (stats.attempts >= MIN_ATT)].copy()
qb["total_epa"] = qb.passing_epa + qb.rushing_epa.fillna(0) - 0  # rushing counted
qb["epa_per_play"] = qb.total_epa / (qb.attempts + qb.carries.fillna(0) + qb.sacks_suffered.fillna(0))
d = qb.merge(cap, left_on=["player_id", "season"], right_on=["gsis_id", "season"], how="inner")
d = d[d.cap_hit > 0.5].copy()
d["cap_hit"] = d.cap_hit.astype(float)

# ---------- 3. MODEL: expected production for a given salary ----------
# Log-cap regression: EPA = a + b*ln(cap). Residual = value over what the money "should" buy.
b, a = np.polyfit(np.log(d.cap_hit), d.total_epa, 1)
d["expected_epa"] = a + b * np.log(d.cap_hit)
d["epa_over_expected"] = d.total_epa - d.expected_epa
# replacement-level QB: ~ league-min-ish contracts (cap hit < $3M) average EPA
repl = d[d.cap_hit < 3].total_epa.mean()
d["epa_over_replacement"] = d.total_epa - repl
# cost of one EPA above replacement (only meaningful where positive)
d["usd_m_per_epa_above_repl"] = np.where(d.epa_over_replacement > 5,
                                         d.cap_hit / d.epa_over_replacement, np.nan)
r2 = np.corrcoef(np.log(d.cap_hit), d.total_epa)[0, 1] ** 2
print(f"n={len(d)} QB seasons | R^2 (log cap -> EPA) = {r2:.3f} | replacement EPA = {repl:.1f}")

cols = ["player_display_name", "season", "recent_team", "cap_hit", "total_epa", "epa_per_play",
        "expected_epa", "epa_over_expected", "epa_over_replacement", "usd_m_per_epa_above_repl", "draft_round"]
d[cols].sort_values("epa_over_expected", ascending=False).to_csv("outputs/qb_seasons_scored.csv", index=False)

# ---------- 4. VISUALS ----------
plt.rcParams.update({"font.family": "DejaVu Sans", "axes.spines.top": False, "axes.spines.right": False})
PURPLE, GOLD, GREY = "#4F2683", "#FFC62F", "#9aa0a6"
is_min = d.recent_team == "MIN"

# Chart 1: pay vs production
fig, ax = plt.subplots(figsize=(10, 6.2))
ax.scatter(d.cap_hit[~is_min], d.total_epa[~is_min], c=GREY, alpha=.55, s=40, label="Other teams")
ax.scatter(d.cap_hit[is_min], d.total_epa[is_min], c=PURPLE, s=90, edgecolor=GOLD, lw=1.5, label="Vikings", zorder=3)
xs = np.linspace(d.cap_hit.min(), d.cap_hit.max(), 200)
ax.plot(xs, a + b * np.log(xs), c="black", ls="--", lw=1.2, label="Expected EPA for the salary")
for r in d[is_min].itertuples():
    ax.annotate(f"{r.player_display_name.split()[-1]} '{str(r.season)[2:]}", (r.cap_hit, r.total_epa),
                fontsize=8, xytext=(5, 4), textcoords="offset points", color=PURPLE)
ax.set_xlabel("Cap hit ($M)"); ax.set_ylabel("Total EPA (pass + rush)")
ax.set_title(f"Does paying a QB more buy more production?  (R² = {r2:.2f})", loc="left", fontweight="bold")
ax.legend(frameon=False); fig.tight_layout(); fig.savefig("outputs/1_pay_vs_production.png", dpi=170); plt.close()

# Chart 2: best / worst value seasons
top = d.nlargest(10, "epa_over_expected"); bot = d.nsmallest(10, "epa_over_expected")
t = pd.concat([top, bot]).sort_values("epa_over_expected")
lab = t.player_display_name + " '" + t.season.astype(str).str[2:] + " ($" + t.cap_hit.round(0).astype(int).astype(str) + "M)"
fig, ax = plt.subplots(figsize=(10, 7))
ax.barh(lab, t.epa_over_expected, color=[PURPLE if v > 0 else "#c0392b" for v in t.epa_over_expected])
ax.axvline(0, c="black", lw=.8); ax.set_xlabel("EPA above / below what that cap hit should buy")
ax.set_title("Best and worst QB contract seasons, 2018-2025", loc="left", fontweight="bold")
fig.tight_layout(); fig.savefig("outputs/2_best_worst_value.png", dpi=170); plt.close()

# Chart 3: rookie deal vs veteran
d["tier"] = pd.cut(d.cap_hit, [0, 10, 30, 45, 100], labels=["< $10M", "$10-30M", "$30-45M", "$45M+"])
g = d.groupby("tier", observed=True).agg(n=("total_epa", "size"), avg_epa=("total_epa", "mean"),
                                         avg_cap=("cap_hit", "mean")).reset_index()
g["usd_m_per_epa"] = g.avg_cap / g.avg_epa.clip(lower=1)
g.to_csv("outputs/tier_summary.csv", index=False); print(g)
fig, ax = plt.subplots(figsize=(8, 5.2))
ax.bar(g.tier.astype(str), g.avg_epa, color=[GOLD, PURPLE, PURPLE, PURPLE])
for i, r in g.iterrows(): ax.text(i, r.avg_epa + 1, f"n={r.n}", ha="center", fontsize=9)
ax.set_ylabel("Average total EPA"); ax.set_title("Diminishing returns: production by contract tier", loc="left", fontweight="bold")
fig.tight_layout(); fig.savefig("outputs/3_contract_tiers.png", dpi=170); plt.close()

# Chart 4: Vikings timeline
m = d[is_min].sort_values("season")
fig, ax = plt.subplots(figsize=(10, 5.2)); ax2 = ax.twinx()
ax.bar(m.season.astype(str) + "\n" + m.player_display_name.str.split().str[-1], m.cap_hit, color=GOLD, alpha=.9)
ax2.plot(range(len(m)), m.total_epa, c=PURPLE, marker="o", lw=2.5)
ax.set_ylabel("Cap hit ($M)"); ax2.set_ylabel("Total EPA", color=PURPLE)
ax.set_title("Vikings QB spending vs. production", loc="left", fontweight="bold")
fig.tight_layout(); fig.savefig("outputs/4_vikings_timeline.png", dpi=170); plt.close()

print("\nTop value seasons:\n", top[["player_display_name", "season", "cap_hit", "total_epa", "epa_over_expected"]].round(1).to_string(index=False))
print("\nWorst:\n", bot[["player_display_name", "season", "cap_hit", "total_epa", "epa_over_expected"]].round(1).to_string(index=False))
print("\nVikings:\n", m[["player_display_name", "season", "cap_hit", "total_epa", "epa_over_expected"]].round(1).to_string(index=False))
print(f"\nSTATS: slope per ln($)={b:.1f}; doubling cap hit adds {b*np.log(2):.1f} EPA")
