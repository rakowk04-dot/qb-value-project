const pptxgen = require("pptxgenjs");
const { applyTheme } = require("/mnt/skills/public/pptx/scripts/apply_theme.js");
const THEME = { name: "QB Value", headFontFace: "Georgia", bodyFontFace: "Calibri",
  colors: { dk1:"1B1030", lt1:"FFFFFF", dk2:"4F2683", lt2:"F5F2FA", accent1:"4F2683", accent2:"FFC62F",
            accent3:"9AA0A6", accent4:"C0392B", accent5:"7B5EA7", accent6:"2E7D32", hlink:"4F2683", folHlink:"7B5EA7" } };
const pres = new pptxgen(); pres.layout = "LAYOUT_16x9"; pres.theme = { headFontFace:"Georgia", bodyFontFace:"Calibri" };
const C = pres.SchemeColor;

pres.defineSlideMaster({ title:"DARK", background:{ color:"1B1030" }, objects:[
  { rect:{ x:0, y:5.3, w:10, h:0.325, fill:{ color:"FFC62F" } } },
  { placeholder:{ options:{ name:"title", type:"title", x:0.7, y:1.5, w:8.6, h:1.4, fontSize:38, bold:true, color:"FFFFFF", fontFace:"Georgia", margin:0, valign:"top", align:"left" }, text:"" } } ] });
pres.defineSlideMaster({ title:"CONTENT", background:{ color:"FFFFFF" }, slideNumber:{ x:9.3, y:5.3, fontSize:9, color:"9AA0A6" }, objects:[
  { rect:{ x:0, y:0, w:0.18, h:5.625, fill:{ color:"4F2683" } } },
  { placeholder:{ options:{ name:"title", type:"title", x:0.55, y:0.3, w:8.9, h:0.9, fontSize:26, bold:true, color:"4F2683", fontFace:"Georgia", margin:0, valign:"top", align:"left" }, text:"" } } ] });

const T = (s, t) => s.addText(t, { placeholder:"title" });
const body = (s, items, o={}) => s.addText(items.map((t,i)=>({ text:t, options:{ bullet:true, breakLine:i<items.length-1, paraSpaceAfter:9 } })),
  Object.assign({ x:0.55, y:1.35, w:4.4, h:3.6, fontSize:15, color:"1B1030", valign:"top", isTextBox:true, margin:0 }, o));
const stat = (s, x, y, big, small, color="4F2683") => {
  s.addShape(pres.ShapeType.rect, { x, y, w:2.0, h:1.25, fill:{ color:"F5F2FA" }, line:{ color:"F5F2FA" }, objectName:"stat card "+big });
  s.addText(big, { x, y:y+0.1, w:2.0, h:0.6, fontSize:30, bold:true, fontFace:"Georgia", color, align:"center", isTextBox:true, margin:0 });
  s.addText(small, { x:x+0.1, y:y+0.72, w:1.8, h:0.45, fontSize:11, color:"1B1030", align:"center", isTextBox:true, margin:0 }); };

// 1 Title
pres.addSection({ title:"Intro" });
let s = pres.addSlide({ masterName:"DARK", sectionTitle:"Intro" });
T(s, "Are NFL Quarterbacks Worth Their Cap Hit?");
s.addText("A data pipeline + valuation model on 273 QB seasons, 2018-2025, with a Vikings lens", { x:0.7, y:3.1, w:8.4, h:0.7, fontSize:16, color:"FFC62F", isTextBox:true, margin:0 });
s.addText("Your Name  |  Carlson School of Management, Finance + MIS", { x:0.7, y:4.3, w:8.4, h:0.4, fontSize:12, color:"CFC6E0", isTextBox:true, margin:0 });
s.addNotes("Open with the question: the QB is the most expensive single position decision a front office makes. I treated the salary cap like a budget and each QB season like an investment, then asked what return each dollar bought.");

// 2 Why
s = pres.addSlide({ masterName:"CONTENT", sectionTitle:"Intro" }); pres.addSection({ title:"Analysis" });
T(s, "The salary cap is a budget. The QB is the biggest line item.");
body(s, ["A hard cap means every dollar on one player is a dollar not spent elsewhere.", "Top QB deals now consume roughly a fifth or more of the cap (Burrow: 24.5% APY/cap).", "Question: does extra QB spend reliably buy extra production, and who delivered surplus value?"], { w:5.0 });
stat(s, 6.3, 1.5, "273", "qualifying QB seasons (200+ attempts)"); stat(s, 6.3, 3.0, "8", "seasons of data, 2018-2025");
s.addNotes("Frame it like a finance problem: fixed budget, concentrated position, uncertain return. This is capital allocation under a constraint.");

// 3 Method
s = pres.addSlide({ masterName:"CONTENT", sectionTitle:"Analysis" });
T(s, "How I built it: a small ETL pipeline and a valuation model");
const steps = [["1  Extract","nflverse player stats + Over The Cap contract history, pulled by script"],["2  Transform","Explode per-season cap hits, join to stats on GSIS player ID, filter to 200+ attempts"],["3  Model","Regress total EPA on ln(cap hit); the residual is EPA over expected for the salary"],["4  Visualize","Charts + scored CSV of every QB season, reproducible with one command"]];
steps.forEach((st,i)=>{ const x=0.55+i*2.3;
  s.addShape(pres.ShapeType.rect,{ x, y:1.6, w:2.1, h:2.4, fill:{ color:i%2?"F5F2FA":"4F2683" }, line:{ color:"F5F2FA" }, objectName:"step card "+(i+1) });
  s.addText(st[0],{ x:x+0.12, y:1.7, w:1.86, h:0.5, fontSize:15, bold:true, fontFace:"Georgia", color:i%2?"4F2683":"FFC62F", isTextBox:true, margin:0 });
  s.addText(st[1],{ x:x+0.12, y:2.25, w:1.86, h:1.65, fontSize:12, color:i%2?"1B1030":"FFFFFF", valign:"top", isTextBox:true, margin:0 }); });
s.addText("EPA = expected points added: how many points a player's plays added versus a typical play. Total EPA = passing + rushing.", { x:0.55, y:4.3, w:8.9, h:0.6, fontSize:12, italic:true, color:"555555", isTextBox:true, margin:0 });
s.addNotes("Be ready to explain the join: contract data and stats data come from different sources, so the GSIS ID is the key. Mention the one data quirk: contract history includes 'Total' summary rows that had to be filtered out.");

// 4 Scatter
s = pres.addSlide({ masterName:"CONTENT", sectionTitle:"Analysis" });
T(s, "Finding 1: pay explains only about 9% of QB production");
s.addImage({ path:"outputs/1_pay_vs_production.png", x:0.55, y:1.2, w:6.0, h:3.72 });
body(s, ["R-squared of 0.09 between ln(cap hit) and EPA.", "Doubling a QB's cap hit adds only about 11 EPA on average.", "Huge spread at every price point: the market is noisy."], { x:6.8, w:2.9, fontSize:13 });
s.addNotes("The dashed line is the expected EPA for a given salary. Vikings seasons are highlighted. Point out how much the dots scatter vertically at the same price: salary is a weak predictor of output.");

// 5 Tiers (native chart)
s = pres.addSlide({ masterName:"CONTENT", sectionTitle:"Analysis" });
T(s, "Finding 2: diminishing returns. Each tier costs more per point.");
s.addChart(pres.charts.BAR, [{ name:"Avg total EPA", labels:["< $10M","$10-30M","$30-45M","$45M+"], values:[17.2,45.4,52.6,63.0] }],
  { x:0.55, y:1.3, w:5.6, h:3.7, barDir:"col", chartColors:["4F2683"], showTitle:true, title:"Average total EPA by cap-hit tier", titleFontSize:13, titleColor:"1B1030",
    showValue:true, dataLabelPosition:"outEnd", dataLabelFontSize:12, showLegend:false, catAxisLabelColor:"1B1030", valAxisLabelColor:"555555",
    valGridLine:{ color:"E5E0EE", size:0.5 }, catGridLine:{ style:"none" }, catAxisLabelFontFace:"+mn-lt", valAxisLabelFontFace:"+mn-lt", dataLabelFontFace:"+mn-lt", titleFontFace:"+mn-lt" });
stat(s, 6.6, 1.4, "$0.29M", "cap per EPA, under $10M tier"); stat(s, 6.6, 2.85, "$0.76M", "cap per EPA, $45M+ tier", "C0392B");
s.addText("Caveat: the cheap tier includes many struggling young QBs. The point is price per unit of output, not that cheap always wins.", { x:6.6, y:4.2, w:2.9, h:0.8, fontSize:10, italic:true, color:"555555", isTextBox:true, margin:0 });
s.addNotes("Average production rises with salary, but cost per EPA nearly triples from the cheapest tier to the $45M+ tier. In finance terms: marginal return per dollar falls as the position gets bigger.");

// 6 Best/worst
s = pres.addSlide({ masterName:"CONTENT", sectionTitle:"Analysis" });
T(s, "Who delivered surplus value, and who burned cap");
s.addImage({ path:"outputs/2_best_worst_value.png", x:0.55, y:1.15, w:5.4, h:3.78 });
body(s, ["Best: Mahomes, Jackson, Purdy, Allen on small deals; Mahomes '22 even at $35.8M.", "Worst: high-profile busts, including Geno Smith '25 at $40M and Watson '24 at $27.9M.", "Rookie-scale stars produce the biggest surplus in the league."], { x:6.2, w:3.3, fontSize:13 });
s.addNotes("Surplus here means EPA above what the cap hit would normally buy. Note the lesson: the biggest winners were cheap stars, the biggest losers were expensive veterans.");

// 7 Vikings
pres.addSection({ title:"Vikings + Takeaways" });
s = pres.addSlide({ masterName:"CONTENT", sectionTitle:"Vikings + Takeaways" });
T(s, "Vikings lens: three good Cousins years, two costly misses");
s.addImage({ path:"outputs/4_vikings_timeline.png", x:0.55, y:1.2, w:5.4, h:2.8 });
body(s, ["Cousins 2019-21: +19.6, +38.9, +11.7 EPA over expected.", "Cousins 2018 (-65.0) and 2022 (-28.2) were below what $24M-$31M should buy.", "Darnold 2024: +18.7 on a $5M cap hit, the best value season here.", "McCarthy 2025: -56.6 on a rookie deal; a small cap cost, a big opportunity cost."], { x:6.2, w:3.3, fontSize:12 });
s.addNotes("Pull numbers from outputs/qb_seasons_scored.csv if asked. Keep it factual: this model sees production vs. price only, not injuries, supporting cast, or scheme.");

// 8 Takeaways
s = pres.addSlide({ masterName:"CONTENT", sectionTitle:"Vikings + Takeaways" });
T(s, "Takeaways and limits");
body(s, ["Cheap, high-upside QBs create the most surplus value per dollar.", "Mega-deals buy reliability and a floor more than extra production.", "Treat QB spend like a portfolio: avoid concentrating all risk in one expensive contract."], { w:4.3, fontSize:14 });
s.addText("Limits and next steps", { x:5.2, y:1.35, w:4.3, h:0.4, fontSize:16, bold:true, fontFace:"Georgia", color:"4F2683", isTextBox:true, margin:0 });
s.addText(["Cap hit includes bonus proration, not just cash","EPA is noisy and ignores OL, WR and scheme","Next: age curves, dead-cap risk, Monte Carlo of contract outcomes, add defense and other positions"].map((t,i,a)=>({ text:t, options:{ bullet:true, breakLine:i<a.length-1, paraSpaceAfter:8 } })), { x:5.2, y:1.8, w:4.3, h:3.0, fontSize:13, color:"1B1030", valign:"top", isTextBox:true, margin:0 });
s.addNotes("End by naming the limits yourself before anyone asks. Then point to the repo/ZIP: everything reruns with one command.");

(async()=>{ await pres.writeFile({ fileName:"QB_Value_Deck.pptx" }); await applyTheme("QB_Value_Deck.pptx", THEME); console.log("done"); })();
