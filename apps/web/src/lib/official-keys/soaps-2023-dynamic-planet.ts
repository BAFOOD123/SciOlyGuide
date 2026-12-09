import { parseKey } from "@sciolyguide/qbank";

/** Science Olympiad at Penn State (SOAPS) Invitational, January 14, 2023 — Dynamic Planet (Earth's fresh waters). 158 points. */
export default parseKey(
  {
    test: "d-1-sxFcR2f59JUQxf",
    minutes: 50,
    note: "Identification parts are one box per letter. Graph readings in 50 accept answers close to the key's (the key is read off the same graph). The sketch (49), explanations and drainage descriptions are self-marked against the key.",
  },
  `
## Multiple choice (1 point each)
1 C
2 B
3 C
4 B
5 D
6 D
7 B
8 A
9 C
10 B
11 A
12 C
13 H o12
14 B
15 D o5
16 A
17 D
18 B
19 A
20 D
21 B
22 B o5
23 D
24 A
25 C
26 B
27 C
28 A
29 multi ABCD // all four contribute
30 D
31 C
32 C
33 A
34 D
35 D
36 D
37 B
38 D
39 C
40 B o2 // a = True, b = False: karst is the terrain that does have sinkholes

## Identification
41a text | Multistep | multi-step | tiered
41b text | Plunge
41c text | Cascade
41d text | Punchbowl | punch bowl
41e text | Cataract
41f text | Fan
41g text | Segmented
42a fr 2pt | Dendritic: the most common pattern; forms where rock is fairly uniform and erodes equally in all directions // name the pattern and its topography
42b fr 2pt | Annular: concentric paths in weak rock around a central point, typically on structural domes or basins // name the pattern and its topography
42c fr 2pt | Trellis: sedimentary rock that erodes unevenly with differing strength (folded ridges and valleys) // name the pattern and its topography
42d fr 2pt | Parallel: a pronounced slope that directs flow in straight lines // name the pattern and its topography
42e fr 2pt | Deranged: no coherent pattern; areas of recent geological disruption (e.g. glaciation) or limestone // name the pattern and its topography
43a text | Saddle
43b text | Peak | hilltop | summit | hill
43c text | Drainage with permanent water | stream | river | perennial stream
43d text | Ridge
43e text | Steep
44.1 text | Hill
44.2 text | Valley
44.3 text | Ridge
44.4 text | Saddle
44.5 text | Depression
44.6 text | Draw
44.7 text | Spur
44.8 text | Cliff
44.9 text | Cut
44.10 text | Fill
45a text | Spring
45b text | Perched water table
45c text | Aquiclude
45d text | Unsaturated zone | zone of aeration | vadose zone
45e text | Aquifer
45f text | River | stream
45g text | Water table

## Open-ended
46 fr 8pt | Aquifers are permeable and both store and yield water (sand, gravel). Aquitards are partly permeable, store water and yield it slowly (sandy clay). Aquicludes are impermeable, store water but don't yield it (hard clays). Aquifuges are impermeable and neither store nor yield water (compact rock such as basalt or granite). // describe all four and their sediments
47 text 5pt | gravel, sand, silt, clay, salts // lowest to highest porosity
48a fr 3pt | Any three: groundwater pumping for oil and gas extraction, dumping toxic waste, landfills and waste disposal, agricultural contaminants, urban and industrial discharges (others may be acceptable)
48b fr 3pt | Effects that match the actions above: land subsidence, changing topography, contaminants toxic to life, decreasing water quality
49 fr 15pt | A sketch of the water cycle labeling all 15 terms: storage in ice and snow, precipitation, snowmelt runoff to streams, infiltration, streamflow, evapotranspiration, condensation, evaporation, storage in oceans, freshwater storage, spring, groundwater discharge, groundwater storage, sublimation, storage in the atmosphere // 1 point per term labeled correctly
50a.i num 2pt tol0.05 | 5000 // 10-year flood, CFS
50a.ii num 2pt tol0.05 | 6500 // 25-year flood, CFS
50a.iii num 2pt tol0.05 | 7700 // 50-year flood, CFS
50a.iv num 2pt tol0.05 | 9000 // 100-year flood, CFS
50b num 5pt tol0.05 | 50 // years
50c.i num 5pt tol0.1 | 1.5 // recurrence interval of 1,500 CFS, years
50c.ii num 5pt tol0.08 | 65 | 0.65 // annual exceedance probability, %
50d fr 10pt | Should discuss increasing phosphorus and increasing eutrophication; other effects of higher sediment loads may also earn credit
50e.i num 3pt tol0.01 | 8810 // highest peak streamflow, CFS
50e.ii num 3pt tol0 | 1997 // year
50e.iii num 3pt tol0.15 | 2 | 0.02 // AEP, %
50e.iv num 3pt tol0.03 | 46 // recurrence interval, years
`,
);
