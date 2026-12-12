# Are NFL QBs Worth Their Cap Hit? (2018-2025)

Pipeline + valuation model joining **nflverse** player stats with **Over The Cap** contract history.
It scores 273 QB seasons (200+ attempts) on EPA vs. what the cap hit "should" buy. Includes a Vikings case study.

**Headline results:** pay explains ~9% of QB production (R² = 0.09); doubling cap hit adds ~11 EPA;
cap cost per EPA rises from ~$0.29M (<$10M tier) to ~$0.76M ($45M+ tier).

## Run it (no Git needed)
1. Install Python 3.10+ from python.org (Windows: check "Add Python to PATH").
2. Download this folder (or the ZIP) and unzip it.
3. Open Terminal (Mac) or Command Prompt (Windows), then:
   ```
   cd path/to/qb-value-project
   pip install -r requirements.txt
   python analysis.py
   ```
   (Mac: use `python3` / `pip3` if needed.)
4. First run downloads ~10 MB of data into `data/`. Charts and `qb_seasons_scored.csv` land in `outputs/`.

## Optional: put it on GitHub for your portfolio
1. Install Git (git-scm.com) or use GitHub Desktop (desktop.github.com), which needs no commands.
2. Create a free repo on github.com, then in the project folder:
   ```
   git init
   git add .
   git commit -m "QB value project"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/qb-value-project.git
   git push -u origin main
   ```

## Files
- `analysis.py` extract, transform, model, charts
- `QB_Value_Deck.pptx` 8-slide presentation with speaker notes
- `build_deck.js` regenerates the deck (optional; needs Node + pptxgenjs)
- `outputs/` charts + scored CSVs

## Method notes and limits
- Total EPA = passing EPA + rushing EPA. Cap hit includes prorated bonuses, not cash.
- Regression: EPA = a + b·ln(cap hit); residual = EPA over expected.
- Ignores OL/WR/scheme, injuries, age. Data is as of the latest nflverse/OTC release.
