# Production Workflow

Use this workflow for seasonal planning. Keep the final plan short; keep the
reasoning and calculations brief enough to audit.

## 1. Production Profile

| Area | Record | Why it changes the decision |
|---|---|---|
| Crop and cultivar | Species, cultivar, maturity group, seed source | Determines climate fit, stand target, disease risk, harvest window |
| Location | Province, county, town; elevation if relevant | Anchors frost-free period, heat units, rainfall, local standards |
| Field | Area, slope, soil texture, pH, organic matter, drainage | Changes water, nutrient, erosion, and trafficability choices |
| Previous crop | Species, yield, fertilization, herbicide history | Changes residual nutrients, pathogens, pests, and carryover risk |
| Water | Irrigated/rainfed, source, capacity, drainage | Determines planting window and drought contingency |
| Target | Sowing date, harvest use, target yield/quality | Prevents recommendations that are agronomically or economically inconsistent |
| Resources | Machinery, labor, budget, storage | Must match the farmer's real operating capacity |
| Current issue | Stage, first date, spread, recent operations, weather | Separates a real field problem from a textbook risk |

If the farmer has a soil test, retain the laboratory, sampling depth, date,
method, and all reported units. Do not compare values measured with
incompatible methods.

## 2. Constraint Triage

Rank constraints before selecting inputs:

1. Climate and season fit, especially temperature and water at establishment
   and reproductive stages.
2. Soil drainage, salinity, pH, or compaction that will make later inputs
   ineffective.
3. cultivar maturity and resistance relative to local disease and pest
   pressure.
4. Establishment uniformity and plant population.
5. Nutrient and water supply at yield-forming stages.
6. Weed, pest, disease, lodging, and harvest losses.

Do not solve a drainage, stand, or cultivar-fit problem with extra fertilizer.

## 3. Decision Sequence

### Cultivar and seed

- Choose cultivars approved or recommended for the locality and season.
- Match maturity to the safe sowing-to-harvest window, not only to yield
  potential.
- Check seed certification or seed-lot quality: germination, purity, moisture,
  treatment, and thousand-seed weight.
- If the farmer saves seed, state the added risks of poor purity, disease, and
  uneven emergence.

### Sowing

- Match the sowing date to soil temperature, moisture, frost risk, and the
  cultivar's maturity.
- Decide depth by seed size, soil texture, and moisture. Deeper is not a
  universal solution to dry soil.
- Record target plants per hectare and the equipment's actual delivery.
- Arrange a small calibration run with seed and check seed spacing or dropped
  seed count before filling the whole planter.

### Fertilizer

- Use a current soil test and a local recommendation for the crop and target.
- Add nutrient credits from manure, compost, legume residue, irrigation, and
  previous fertilizer where reliable data exist.
- Separate total crop need from applied product amount. Use nutrient
  concentration and local efficiency assumptions explicitly.
- Split mobile nutrients where locally recommended; avoid a single
  high-risk application at sowing.
- For manure, require maturity/composting status and estimate nutrient
  content rather than treating it as a free or uniform input.

### Water

- Define the most drought-sensitive stages for the crop.
- Irrigate to refill the root zone, not merely to wet the surface.
- Use forecast rain and drainage before scheduling.
- Avoid traffic and irrigation when fields are saturated; waterlogging can
  outweigh a short dry period.

### Crop protection

- Scout in a representative pattern, not only at field edges.
- Identify the pest or disease and quantify its stage and incidence where
  practical.
- Check whether a control threshold or local warning justifies action.
- Select registered products for that exact crop and target; verify current
  label and resistance guidance before recommending a rotation.

### Harvest and storage

- Set the harvest trigger by crop maturity, moisture, weather, and storage
  capacity.
- Plan combine or manual harvest loss checks.
- Dry and store at moisture and temperature appropriate to the crop and
  intended use.

## 4. Farmer-Facing Format

Use action language:

- "播种后 7-10 天，五点取样检查出苗；缺苗超过当地品种说明允许范围时，先查墒情、播深和虫害，再决定补种。"
- "喷雾前核对标签上的作物、防治对象、剂量和安全间隔，并避开大风、降雨和高温时段。"
- "本轮不追施固定配方。先取土样并核对当地推荐，因为目标产量、前茬和基肥数据缺失。"

Avoid unsupported statements such as "多施一点总没坏处" or "必须每周灌一次".
State the cost and risk of unnecessary action as well as the risk of delay.

## 5. Calculation Discipline

- Keep units attached and convert once: 1 ha = 15 mu; 1 kg = 1,000 g.
- Show formula, inputs, assumptions, and rounded result.
- Distinguish products from nutrients: for example, compound fertilizer
  contains nutrient percentages, not 100% plant nutrients.
- For seed rate, use the formula in `SKILL.md` and then check with the
  planter's field calibration.
- For fertilizer, do not calculate a rate if soil-test or local crop-response
  coefficients are missing. Provide a sampling and confirmation step.
- Round only at the final practical step. Never round safety limits or
  regulatory thresholds.
