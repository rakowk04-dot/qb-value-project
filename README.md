# Are NFL QBs Worth Their Cap Hit? (2018-2025)

A data pipeline and valuation model that treats the salary cap like a budget and each QB season like an investment. It joins **nflverse** player stats with **Over The Cap** contract history to score 273 QB seasons (200+ attempts) on production versus what the contract should buy, with a Vikings case study.

![Pay vs production](outputs/1_pay_vs_production.png)

## Key findings
- **Pay explains little:** cap hit explains about 9% of QB production (R² = 0.09). Doubling a QB's cap hit adds only about 11 EPA on average.
- **Diminishing returns:** cap cost per EPA rises from about $0.29M (QBs under $10M) to about $0.76M (QBs at $45M+).
- **Surplus value:** the biggest surplus came from stars on small deals (Mahomes, Lamar Jackson, Purdy, Allen). The biggest misses were expensive veterans.
- **Vikings:** Cousins beat expectations in 2019-2021 and fell short in 2018 and 2022. Darnold in 2024 was +18.7 EPA over expected on a $5M cap hit.

![Best and worst contract seasons](outputs/2_best_worst_value.png)

## Method
1. **Extract:** pull nflverse stats and Over The Cap contracts via script.
2. **Transform:** explode per-season cap hits, join to stats on GSIS player ID, filter to 200+ attempts.
3. **Model:** regress total EPA (passing + rushing) on ln(cap hit). The residual is EPA over expected for the salary.
4. **Visualize:** charts plus a scored CSV of every QB season.

## Run it
```
pip install -r requirements.txt
python analysis.py
```
Needs Python 3.10+. The first run downloads about 10 MB of data. Results land in `outputs/`.

## Limits
Cap hit includes bonus proration, not cash. EPA is noisy and ignores offensive line, receivers, scheme, injuries and age. Next steps: age curves, dead-cap risk, Monte Carlo of contract outcomes.

**Tools:** Python, pandas, NumPy, matplotlib
