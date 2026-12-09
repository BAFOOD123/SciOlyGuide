// Dynamic Planet, 2027 Division C: Earth's fresh waters. Scope follows content/guides/dynamic-planet.md.
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, num, tf } from "../author.ts";
import { int, pick, round } from "../rng.ts";
import { sigfig } from "../format.ts";
import { svgWrap, text } from "./kit.ts";

const dendritic = { src: "/guides/dp-drainage-patterns.jpg", alt: "Line drawing of a stream network: many small tributaries join at acute angles into larger branches, like the branches of a tree, ending in one main channel.", credit: "Wikimedia Commons (public domain)" };
const strat = { src: "/guides/dp-stratification.png", alt: "Cross section of a summer lake with three layers: I, a warm red-orange surface layer mixed by wind; II, a middle layer where temperature drops quickly; III, a cold blue bottom layer.", credit: "Mbrookings19, Wikimedia Commons" };
const meander = { src: "/guides/dp-meander.jpg", alt: "Aerial photo of a river bend. The outer bank is labeled cutbank; the inner bank, a wide sandy deposit, is labeled sand point bar.", credit: "USGS (public domain)" };
const ripples = { src: "/guides/dp-ripple-marks.jpg", alt: "Close-up of a rock surface covered in parallel, evenly spaced ridges: ancient ripple marks preserved in sedimentary rock.", credit: "Glacier National Park, Wikimedia Commons (CC BY 2.0)" };
const aquifer = { src: "/guides/dp-aquifer.png", alt: "USGS cross section showing an unconfined aquifer at the top with the water table, a low-conductivity confining unit beneath it, a confined aquifer below that, and bedrock at the base, with arrows showing groundwater flow.", credit: "USGS / Hans Hillewaert, Wikimedia Commons" };

/** Storm hydrograph: rainfall bars (top) and discharge curve (bottom), hours on the x-axis. */
function hydrograph(rainPeak: number, qPeak: number, base: number, peakQ: number, hours: number): string {
  const W = 380;
  const H = 230;
  const L = 44;
  const R = W - 10;
  const x = (t: number) => L + (t / hours) * (R - L);
  const step = peakQ <= 70 ? 10 : 20;
  const qTop = Math.ceil((peakQ + 1) / step) * step;
  const y = (q: number) => 210 - (q / qTop) * 130;
  let b = "";
  const minor = hours <= 24 ? 1 : 2;
  for (let t = 0; t <= hours; t += minor) {
    b += `<path d="M${x(t)} 10V210" stroke="currentColor" stroke-opacity="${t % (2 * minor) === 0 ? 0.14 : 0.07}"/>`;
    if (t % (2 * minor) === 0) b += text(x(t), 226, String(t)) + `<path d="M${x(t)} 210v4" stroke="currentColor"/>`;
  }
  for (let q = 0; q <= qTop; q += step) b += text(L - 5, y(q) + 4, String(q), "end") + `<path d="M${L} ${y(q)}H${R}" stroke="currentColor" stroke-opacity="0.12"/>`;
  // rainfall bars (hourly), peaking at rainPeak
  for (let t = Math.max(0, rainPeak - 3); t <= rainPeak + 2; t++) {
    const h = [6, 14, 26, 40, 22, 9][t - (rainPeak - 3)] ?? 0;
    const bw = Math.max(3, x(1) - x(0) - 1);
    b += `<rect x="${x(t) - bw / 2}" y="10" width="${bw}" height="${h}" fill="currentColor" fill-opacity="0.45"/>`;
  }
  b += text(R, 22, "Rainfall (mm/h)", "end");
  const pts: string[] = [];
  for (let t = 0; t <= hours; t += hours / 120) {
    const rise = Math.max(0, t - (rainPeak - 1));
    const k = qPeak - (rainPeak - 1);
    const q = t < rainPeak - 1 ? base : base + (peakQ - base) * Math.pow(rise / k, 2) * Math.exp(2 * (1 - rise / k));
    pts.push(`${x(t).toFixed(1)} ${y(q).toFixed(1)}`);
  }
  b += `<path d="M${pts.join("L")}" stroke="currentColor" stroke-width="2.5" fill="none"/>`;
  b += `<path d="M${L} 210H${R}M${L} 210V70" stroke="currentColor" stroke-width="1.5"/>`;
  b += `<text x="12" y="140" transform="rotate(-90 12 140)" text-anchor="middle" fill="currentColor" font-family="ui-sans-serif,system-ui,sans-serif" font-size="12">Discharge (m³/s)</text>`;
  return svgWrap(W, H + 22, b + text((L + R) / 2, H + 16, "Hours since start of storm"));
}

export default defineBank({
  event: "dynamic-planet",
  name: "Dynamic Planet",
  blurb: "Earth's fresh waters (2027): the water cycle, drainage basins, rivers and sediment, floods, groundwater and karst, lakes and wetlands, human impacts and monitoring.",
  topics: [
    { slug: "cycle", group: "Water cycle", label: "Hydrologic cycle & water budgets" },
    { slug: "climate", group: "Water cycle", label: "Climatic & topographic controls" },
    { slug: "basins", group: "Rivers", label: "Drainage basins & patterns" },
    { slug: "sediment", group: "Rivers", label: "Sediment, loads & bedforms" },
    { slug: "channels", group: "Rivers", label: "Channel types & fluvial landforms" },
    { slug: "flow", group: "Rivers", label: "Streamflow & hydraulics", level: 2 },
    { slug: "floods", group: "Rivers", label: "Hydrographs & floods" },
    { slug: "groundwater", group: "Groundwater", label: "Aquifers & groundwater flow" },
    { slug: "karst", group: "Groundwater", label: "Karst" },
    { slug: "lakes", group: "Lakes & wetlands", label: "Lakes" },
    { slug: "wetlands", group: "Lakes & wetlands", label: "Wetlands" },
    { slug: "paleo", group: "Lakes & wetlands", label: "Sedimentary structures & paleohydrology" },
    { slug: "human", group: "People & water", label: "Human impacts & pollution" },
    { slug: "monitoring", group: "People & water", label: "Maps, gauging & monitoring" },
  ],
  questions: [
    /* ---------------------- Water cycle ---------------------- */
    mc("cycle", "Water lost as vapor through plant stomata is:", "Transpiration", ["Evaporation", "Sublimation", "Interception"], "Evaporation + transpiration = evapotranspiration (ET)."),
    mc("cycle", "Water moving down through soil and rock to the water table is:", "Percolation (recharge)", ["Infiltration", "Throughflow", "Interception"], "Infiltration is entry at the surface; percolation continues downward."),
    mc("cycle", "Runoff that happens because rain falls faster than the soil can absorb it is:", "Hortonian (infiltration-excess) overland flow", ["Saturation-excess overland flow", "Throughflow", "Baseflow"], "Saturation-excess flow happens when the ground is already full of water."),
    mc("cycle", "Groundwater that feeds a stream between storms is:", "Baseflow", ["Quickflow", "Interception", "Throughflow"], "Baseflow keeps perennial streams flowing in dry weather."),
    mc("cycle", "About what share of Earth's water is fresh?", "About 2.5%", ["About 25%", "About 0.01%", "About 10%"], "And most of that is locked in ice and groundwater."),
    mc("cycle", "Most of Earth's fresh water is stored in:", "Ice caps and glaciers", ["Lakes", "Rivers", "The atmosphere"], "About 69% of fresh water; groundwater holds about 30%."),
    mc("cycle", "The average residence time of water in the atmosphere is about:", "9 days", ["9 hours", "9 months", "9 years"], "That's why weather changes quickly."),
    mc("cycle", "Residence time equals:", "Reservoir volume ÷ flux in (or out)", ["Flux × volume", "Volume − flux", "Flux ÷ volume"], "A big reservoir with a small flux holds water a long time."),
    mc("cycle", "In the water budget P = Q + ET ± ΔS, over many years for a basin, ΔS is usually:", "About zero", ["Equal to P", "Equal to ET", "Always negative"], "Storage changes average out over the long term."),
    mc("cycle", "A Thornthwaite water budget compares monthly precipitation with:", "Potential evapotranspiration", ["Streamflow", "Groundwater pumping", "Snowfall only"], "A surplus fills soil moisture and then runs off; a deficit draws soil moisture down."),
    mc("cycle", "The critical zone extends from:", "The treetops down to the bottom of groundwater", ["The ocean surface to the seafloor", "The troposphere to the stratosphere", "The crust to the mantle"], "It's where rock, soil, water, air and life interact."),
    mc("cycle", "Snow turning directly into water vapor on a dry, windy, sunny day is:", "Sublimation", ["Condensation", "Deposition", "Transpiration"], "It matters in high, dry snowfields."),

    /* ---------------------- Climate ---------------------- */
    mc("climate", "Many of the world's deserts lie near 30° N and S because:", "Air sinks there under the subtropical highs", ["Air rises there in the ITCZ", "Those latitudes have the most mountains", "Ocean currents are warm there"], "Sinking air warms and dries; the ITCZ's rising air brings rain near the equator."),
    mc("climate", "The dry side of a mountain range, where descending air warms, is the:", "Rain shadow (leeward side)", ["Windward side", "Orographic side", "ITCZ"], "Nevada's Great Basin is in the Sierra Nevada's rain shadow."),
    mc("climate", "Lake-effect snow falls heaviest:", "On the downwind shores of the lakes", ["On the upwind shores", "Over the middle of the lakes", "Only in spring"], "Cold air picks up moisture over unfrozen lakes (Buffalo, Tug Hill)."),
    mc("climate", "Most of the western U.S.'s streamflow comes from:", "Spring snowmelt", ["Summer thunderstorms", "Groundwater only", "Hurricanes"], "Snowmelt-dominated regimes peak in late spring."),
    mc("climate", "In arid regions, streams are usually:", "Ephemeral and losing", ["Perennial and gaining", "Intermittent and gaining", "Braided and perennial"], "The channel sits above the water table and loses water to the ground."),
    mc("climate", "A basin with no outlet to the ocean, where water leaves only by evaporation or seepage, is:", "Endorheic", ["Exorheic", "Dendritic", "Perennial"], "The Great Basin and the Dead Sea are examples."),
    mc("climate", "A dry lake bed in a desert basin is a:", "Playa", ["Bajada", "Polje", "Yazoo"], "Playas often hold evaporites like halite and gypsum."),
    mc("climate", "Air temperature drops on average about how much per 1,000 m of elevation (the environmental lapse rate)?", "About 6.5 °C", ["About 1 °C", "About 15 °C", "About 30 °C"], "Higher elevations get more of their precipitation as snow."),
    mc("climate", "Air forced up a mountain cools and drops rain on the windward side. This is:", "Orographic lift", ["Convection", "Frontal lifting", "Subsidence"], "It produces the rain shadow downwind."),

    /* ---------------------- Basins ---------------------- */
    mc("basins", "All the land that drains to a given point on a stream is its:", "Watershed (drainage basin)", ["Floodplain", "Aquifer", "Divide"], "Divides separate one watershed from the next."),
    mc("basins", "In Strahler stream ordering, a first-order stream:", "Has no tributaries", ["Is the largest river in the basin", "Flows directly into the ocean", "Is always perennial"], "Two first-order streams join to form a second-order stream."),
    mc("basins", "A third-order stream receives a first-order tributary. Below the junction it is:", "Still third order", ["Fourth order", "Second order", "First order"], "Order rises only when two streams of the same order meet."),
    mc("basins", "Drainage density is:", "Total stream length ÷ basin area", ["Number of streams ÷ basin area", "Basin area ÷ stream length", "Discharge ÷ area"], "Units are km/km²."),
    mc("basins", "Which conditions produce high drainage density?", "Impermeable clay and sparse vegetation", ["Permeable sand and dense forest", "Karst limestone", "Gentle slopes with thick soil"], "When water can't soak in, more channels form."),
    mc("basins", "A trellis drainage pattern forms on:", "Folded sedimentary rocks with alternating resistant and weak layers", ["A volcano", "Uniform rock", "Recently glaciated land"], "The Appalachian Valley and Ridge is the classic example."),
    mc("basins", "Streams flowing outward in all directions from a central high point form a:", "Radial pattern", ["Centripetal pattern", "Dendritic pattern", "Annular pattern"], "Typical of volcanoes and domes."),
    mc("basins", "A chaotic drainage pattern with many lakes and swamps suggests:", "Recently glaciated terrain (deranged)", ["Folded rock (trellis)", "A volcano (radial)", "Jointed bedrock (rectangular)"], "Glaciers erased the old drainage, and new streams haven't organized yet."),
    mc("basins", "Streams with right-angle bends that follow joints or faults form a:", "Rectangular pattern", ["Dendritic pattern", "Parallel pattern", "Radial pattern"], "The streams exploit weaknesses in the bedrock."),
    mc("basins", "Streams draining inward toward a basin or crater form a:", "Centripetal pattern", ["Radial pattern", "Annular pattern", "Trellis pattern"], "The opposite of radial."),
    mc("basins", "The stream network pictured shows which drainage pattern?", "Dendritic", ["Trellis", "Radial", "Rectangular"], "Tree-like branching with tributaries joining at acute angles: uniform rock with no structural control.", { figure: dendritic }),
    mc("basins", "The Continental Divide in North America separates:", "Drainage to the Pacific from drainage to the Atlantic and Gulf of Mexico", ["Wet and dry climates", "Glaciated and unglaciated land", "Karst and non-karst areas"], "It follows the crest of the Rocky Mountains."),
    mc("basins", "Compared with an elongated basin of the same area, a circular basin tends to have:", "A higher, sharper flood peak", ["A lower, longer flood peak", "No floods", "More baseflow"], "Water from all parts arrives at the outlet at about the same time."),

    /* ---------------------- Sediment ---------------------- */
    mc("sediment", "According to the Hjulström curve, which grain size is easiest to erode?", "Sand (about 0.2–0.5 mm)", ["Clay", "Silt", "Boulders"], "Clay and silt are cohesive and need higher velocities to erode."),
    mc("sediment", "Once suspended, clay particles:", "Stay suspended even at very low velocities", ["Settle immediately", "Need high velocity to stay up", "Dissolve"], "That's why muddy water stays muddy."),
    mc("sediment", "On the Wentworth scale, sand is:", "1/16 to 2 mm", ["2 to 4 mm", "1/256 to 1/16 mm", "4 to 64 mm"], "Silt is 1/256–1/16 mm; clay is smaller than 1/256 mm."),
    mc("sediment", "A stream's competence is:", "The largest grain size it can move", ["The total amount of sediment it can carry", "Its discharge", "Its dissolved load"], "Capacity is the total amount."),
    mc("sediment", "Sand grains bouncing along a stream bed are moving by:", "Saltation", ["Suspension", "Solution", "Traction only"], "Traction is rolling and sliding."),
    mc("sediment", "Usually the largest part of a river's sediment load is the:", "Suspended load", ["Bed load", "Dissolved load", "Wash load only"], "Silt and clay carried in the water column."),
    mc("sediment", "A stream draining limestone in a humid climate has an unusually high:", "Dissolved load", ["Bed load", "Suspended load", "Competence"], "Calcite dissolves into Ca²⁺ and HCO₃⁻ ions."),
    mc("sediment", "Glacial till is:", "Poorly sorted", ["Well sorted", "Always rounded", "Only clay"], "Ice dumps all grain sizes together."),
    mc("sediment", "Well-rounded grains usually indicate:", "Long transport", ["Short transport", "Glacial origin", "Recent landslide"], "Abrasion and attrition round the corners."),
    mc("sediment", "Antidunes form when flow is:", "Supercritical (Froude number ≈ 1 or more), and they migrate upstream", ["Subcritical and slow", "Laminar", "Stagnant"], "Ripples and dunes form in the lower flow regime and migrate downstream."),
    mc("sediment", "In the lower flow regime, bedforms change with increasing velocity from:", "Ripples to dunes", ["Dunes to ripples", "Antidunes to ripples", "Plane bed to ripples"], "Then a plane bed and antidunes in the upper regime."),
    mc("sediment", "On the φ (phi) scale, φ = −log₂(d in mm). A grain of 0.25 mm has φ =", "2", ["−2", "0.25", "4"], "−log₂(0.25) = −(−2) = 2. Larger φ means finer grains."),

    /* ---------------------- Channels & landforms ---------------------- */
    mc("channels", "A river with a sinuosity of 1.8 is:", "Meandering", ["Straight", "Braided", "Anastomosing"], "Sinuosity above about 1.5 is meandering."),
    mc("channels", "Braided rivers typically form where there is:", "Abundant coarse sediment, steep slopes and variable flow", ["Fine sediment and cohesive banks", "Very gentle slopes", "Steady spring-fed flow"], "Glacial outwash plains are classic braided environments."),
    mc("channels", "On a meander bend, the steep cut bank is on the:", "Outside of the bend, where flow is fastest", ["Inside of the bend, where flow is slowest", "Center of the channel", "Upstream side of the point bar"], "Point bars are deposited on the inside."),
    mc("channels", "An oxbow lake forms when:", "A meander neck is cut off", ["A glacier melts", "A sinkhole collapses", "A dam is built"], "It eventually fills to become a meander scar."),
    mc("channels", "Natural levees form because floodwaters:", "Drop their coarsest sediment first, right next to the channel", ["Erode the banks", "Deposit clay along the channel", "Carry sediment uphill"], "Finer sediment settles farther away in backswamps."),
    mc("channels", "A tributary that runs parallel to the main river because it can't cross the levee is a:", "Yazoo stream", ["Distributary", "Braid", "Wind gap"], "Named for the Yazoo River along the Mississippi."),
    mc("channels", "The Mississippi Delta is the classic example of which delta shape?", "Bird's-foot (river-dominated)", ["Arcuate (wave-influenced)", "Cuspate (wave-dominated)", "Tide-dominated"], "The Nile delta is arcuate."),
    mc("channels", "Cone-shaped deposits where a steep mountain stream reaches flat land are:", "Alluvial fans", ["Deltas", "Point bars", "Natural levees"], "Merged fans form a bajada."),
    mc("channels", "A stream's ultimate base level is:", "Sea level", ["The nearest lake", "Its source", "The water table"], "Lakes, dams and resistant rock are temporary base levels."),
    mc("channels", "Lowering a river's base level (for example, by uplift) causes:", "Downcutting, incised meanders and stream terraces", ["Deposition and a wider floodplain", "Braiding", "Less erosion"], "Terraces are old floodplains left high above the river."),
    mc("channels", "Downstream of a new dam, rivers often:", "Erode their beds, because the water is sediment-starved ('hungry water')", ["Build up sediment", "Stop flowing", "Become braided"], "The reservoir traps the sediment."),
    mc("channels", "Niagara Falls is an example of a knickpoint that:", "Retreats upstream by headward erosion", ["Moves downstream", "Never moves", "Is caused by a dam"], "It has retreated about 11 km in about 12,000 years."),
    mc("channels", "A dry valley left after a stream's headwaters were captured by another stream is a:", "Wind gap", ["Water gap", "Oxbow", "Polje"], "Stream capture (piracy) also leaves an elbow of capture."),
    mc("channels", "Grinding of the stream bed by sediment, which carves potholes, is:", "Abrasion", ["Attrition", "Hydraulic action", "Solution"], "Attrition is particles wearing each other down."),
    mc("channels", "A graded stream:", "Carries exactly the sediment supplied, with no net erosion or deposition", ["Has a straight channel", "Has no sediment", "Always erodes its bed"], "It's in dynamic equilibrium with its discharge, load and base level."),
    mc("channels", "Lane's balance says that sediment load × grain size is proportional to:", "Water discharge × slope", ["Width × depth", "Velocity²", "Sinuosity × gradient"], "If sediment load increases, the stream steepens or aggrades to restore balance."),
    mc("channels", "Upstream sections of rivers typically have:", "V-shaped valleys, rapids and waterfalls, with mostly vertical erosion", ["Wide floodplains and meanders", "Deltas", "Oxbow lakes"], "Lateral erosion dominates downstream."),
    mc("channels", "In the photo, why is sand deposited on the labeled point bar rather than on the cutbank?", "Flow is slowest on the inside of the bend, so sediment settles there", ["Flow is fastest on the inside of the bend", "The point bar is upstream of the bend", "Wind blows sand onto the inside of bends"], "The fastest flow swings to the outside of the bend and erodes the cutbank; the meander migrates toward the cutbank over time.", { figure: meander }),
    mc("channels", "Multiple stable channels separated by vegetated islands, on a low gradient, describe a(n):", "Anastomosing river", ["Braided river", "Meandering river", "Straight channel"], "Unlike braided rivers, the islands are stable."),

    /* ---------------------- Flow ---------------------- */
    mc("flow", "Discharge equals:", "Cross-sectional area × mean velocity", ["Width × velocity", "Depth × velocity", "Area ÷ velocity"], "Q = A × v, in m³/s or ft³/s."),
    mc("flow", "Hydraulic radius is:", "Cross-sectional area ÷ wetted perimeter", ["Width ÷ depth", "Half the width", "Depth × slope"], "A larger hydraulic radius means less friction per unit of flow."),
    mc("flow", "In Manning's equation, v = (1/n) R^(2/3) S^(1/2), n represents:", "Channel roughness", ["Number of channels", "Sinuosity", "Discharge"], "About 0.03 for a clean natural channel, higher with boulders and vegetation."),
    mc("flow", "Flow with a Froude number greater than 1 is:", "Supercritical (rapid, shooting)", ["Subcritical (tranquil)", "Laminar", "Stagnant"], "A hydraulic jump marks the change from supercritical to subcritical."),
    mc("flow", "Moving downstream, discharge usually:", "Increases, along with width and depth", ["Decreases", "Stays constant", "Drops to zero"], "Tributaries add water; velocity often increases too despite a gentler slope."),
    mc("flow", "Almost all natural river flow is:", "Turbulent", ["Laminar", "Supercritical", "Stagnant"], "Reynolds numbers in rivers are very high."),
    mc("flow", "In a stream gauging, the mean velocity in a subsection is usually approximated by measuring at:", "0.6 of the depth below the surface", ["The surface", "The bed", "0.1 of the depth"], "In deeper water, average the 0.2 and 0.8 depth readings."),
    mc("flow", "If you measure surface velocity with a float, multiply it by about what to estimate mean velocity?", "0.85", ["1.5", "0.25", "2.0"], "Surface water moves faster than the average."),

    /* ---------------------- Floods ---------------------- */
    mc("floods", "Lag time on a storm hydrograph is measured from:", "Peak rainfall to peak discharge", ["Start of rain to peak discharge", "Start of rain to end of runoff", "Peak discharge to return to baseflow"], "A common mistake is starting from the beginning of the rain."),
    mc("floods", "Which basin would have the flashiest hydrograph (short lag, high peak)?", "A small, steep, urbanized basin", ["A large, forested basin", "A basin with permeable sandy soils", "A basin with many lakes and wetlands"], "Impervious surfaces and steep slopes send water quickly to the stream."),
    mc("floods", "A '100-year flood' is a flood that:", "Has a 1% chance of being equaled or exceeded in any year", ["Happens exactly once every 100 years", "Can't happen two years in a row", "Is the largest flood possible"], "Annual exceedance probability = 1/T."),
    mc("floods", "In 49 years of record, the 2nd-largest flood has a recurrence interval of:", "25 years", ["24.5 years", "49 years", "50 years"], "T = (n + 1)/m = 50/2 = 25 years."),
    mc("floods", "The 1889 Johnstown Flood was caused by:", "A dam failure", ["A hurricane", "Snowmelt", "An ice jam"], "The South Fork Dam failed after heavy rain."),
    mc("floods", "The 1976 Big Thompson Flood in Colorado was a:", "Flash flood from intense thunderstorms", ["Snowmelt flood", "Coastal storm surge", "Dam break"], "Up to about 12 inches of rain fell in a few hours."),
    mc("floods", "On a storm hydrograph, the water under the curve that comes from groundwater is:", "Baseflow", ["Quickflow", "Overland flow", "Interception"], "Stormflow (quickflow) rides on top of it."),
    mc("floods", "Urbanization changes a stream's hydrograph by:", "Raising the peak and shortening the lag time", ["Lowering the peak and lengthening the lag", "Increasing baseflow", "Eliminating floods"], "Pavement and storm drains move water fast."),

    /* ---------------------- Groundwater ---------------------- */
    mc("groundwater", "The water table is:", "The top of the zone of saturation", ["The bottom of the aquifer", "The top of the soil", "The level of the nearest lake"], "Water pressure there equals atmospheric pressure."),
    mc("groundwater", "Clay has high porosity but:", "Very low permeability", ["High permeability", "No water", "Large connected pores"], "Its pores are tiny and water is held tightly."),
    mc("groundwater", "Porosity equals:", "Specific yield + specific retention", ["Permeability × area", "Hydraulic gradient ÷ K", "Void volume × total volume"], "Specific yield drains by gravity; specific retention is held by surface tension."),
    mc("groundwater", "A confined aquifer is:", "Sandwiched between low-permeability layers and under pressure", ["Open to recharge directly above", "Always shallow", "Made of clay"], "Water in a well rises to the potentiometric surface."),
    mc("groundwater", "A flowing artesian well occurs when:", "The potentiometric surface is above the land surface", ["The water table is at the surface", "The aquifer is unconfined", "The well is pumped"], "Water flows out on its own."),
    mc("groundwater", "Groundwater flows from:", "High hydraulic head to low hydraulic head", ["High elevation to low elevation, always", "Low head to high head", "Wells to springs only"], "Usually downhill, but not necessarily."),
    mc("groundwater", "Pumping a well creates a cone of depression, which:", "Lowers the water table around the well", ["Raises the water table", "Has no effect on nearby wells", "Creates an artesian well"], "Overlapping cones can dry up shallow wells."),
    mc("groundwater", "A gaining stream:", "Receives groundwater because the water table is above the stream", ["Loses water into the ground", "Only flows after rain", "Is found mainly in deserts"], "Common in humid climates."),
    mc("groundwater", "The Ogallala (High Plains) Aquifer is a concern because:", "It's being pumped for irrigation much faster than it recharges", ["It's contaminated by seawater", "It's a karst aquifer", "It's too deep to reach"], "Water levels have dropped by tens of meters in places."),
    mc("groundwater", "By the Ghyben–Herzberg relation, if the water table is 1 m above sea level, the fresh–salt interface is about:", "40 m below sea level", ["1 m below sea level", "4 m below sea level", "400 m below sea level"], "z ≈ 40h; overpumping that lowers h by 1 m lets salt water rise about 40 m."),
    mc("groundwater", "A small saturated zone held up by a clay lens above the main water table is a:", "Perched water table", ["Confined aquifer", "Cone of depression", "Capillary fringe"], "Wells into it can run dry quickly."),
    mc("groundwater", "The capillary fringe is thickest in:", "Fine-grained material like clay or silt", ["Coarse gravel", "Karst conduits", "Fractured granite"], "Smaller pores pull water up higher."),
    mc("groundwater", "Gasoline, which is lighter than water, spreads in an aquifer as an LNAPL that:", "Floats on the water table", ["Sinks to the bottom of the aquifer", "Dissolves completely", "Evaporates instantly"], "Dense DNAPLs like chlorinated solvents sink."),
    mc("groundwater", "The hyporheic zone is:", "The mixing zone of groundwater and surface water under and beside a stream bed", ["The deepest part of a lake", "The zone above the water table", "The edge of a glacier"], "Important for stream chemistry and habitat."),
    mc("groundwater", "In the aquifer diagram, which layer is under pressure, so a well into it may rise above the layer's top?", "The confined aquifer between the confining unit and bedrock", ["The unconfined aquifer at the top", "The unsaturated zone", "The bedrock"], "It's sandwiched by low-conductivity layers.", { figure: aquifer }),
    mc("groundwater", "Seepage velocity v = Ki/nₑ is faster than the Darcy flux q = Ki because:", "Water moves only through the pore spaces", ["K is larger in pores", "The gradient is steeper in pores", "Porosity adds pressure"], "Dividing by effective porosity gives the actual travel speed."),

    /* ---------------------- Karst ---------------------- */
    mc("karst", "Karst forms by dissolution of:", "Soluble rocks like limestone, dolomite and gypsum", ["Granite", "Basalt", "Sandstone"], "Carbonic acid dissolves calcite: CaCO₃ + H₂CO₃ → Ca²⁺ + 2HCO₃⁻."),
    mc("karst", "Stalactites:", "Hang from cave ceilings", ["Grow up from cave floors", "Form in rivers", "Are made of ice"], "'C' for ceiling; stalagmites grow from the ground."),
    mc("karst", "Speleothems form when dripping water:", "Loses CO₂, so calcite precipitates", ["Gains CO₂ and dissolves rock", "Freezes", "Evaporates completely"], "Less dissolved CO₂ means less carbonic acid holding calcite in solution."),
    mc("karst", "Cover-collapse sinkholes:", "Form suddenly when the soil roof over a cavity fails", ["Form slowly by surface dissolution", "Are caused by volcanoes", "Only form in deserts"], "Common in Florida."),
    mc("karst", "Why are karst aquifers especially vulnerable to contamination?", "Water moves fast through conduits with little filtering", ["They are always deep", "They contain no water", "Limestone absorbs pollutants"], "Contaminants can travel kilometers in a day."),
    mc("karst", "The world's longest known cave system is:", "Mammoth Cave, Kentucky", ["Carlsbad Caverns, New Mexico", "Lechuguilla Cave", "Son Doong, Vietnam"], "Son Doong has the largest cave passage."),
    mc("karst", "A stream that vanishes underground through a swallow hole is a:", "Sinking (disappearing) stream", ["Spring", "Gaining stream", "Yazoo stream"], "It may reappear at a resurgence spring."),
    mc("karst", "Because groundwater divides in karst don't match surface divides, flow paths are mapped using:", "Dye tracing", ["Stream ordering", "Rating curves", "Secchi disks"], "Fluorescein and rhodamine are common dyes."),
    mc("karst", "Merged sinkholes form a(n):", "Uvala", ["Polje", "Doline", "Karren"], "Poljes are larger flat-floored depressions."),
    mc("karst", "Guilin, China, is famous for which karst landscape?", "Tower karst", ["Limestone pavement", "Cover-collapse sinkholes", "Glacial karst"], "Steep isolated hills of tropical karst."),

    /* ---------------------- Lakes ---------------------- */
    mc("lakes", "Fresh water is densest at about:", "4 °C", ["0 °C", "−4 °C", "10 °C"], "So ice floats and deep lake water stays near 4 °C in winter."),
    mc("lakes", "In a stratified summer lake, the cold, dense bottom layer is the:", "Hypolimnion", ["Epilimnion", "Metalimnion", "Littoral zone"], "It can lose its oxygen as organic matter decays."),
    mc("lakes", "In the diagram, layer II, where temperature drops fastest with depth, is the:", "Metalimnion (containing the thermocline)", ["Epilimnion", "Hypolimnion", "Littoral zone"], "Layer I is the warm, mixed epilimnion; layer III is the cold hypolimnion.", { figure: strat }),
    mc("lakes", "In the diagram, which layer is mixed by wind and warmed by the sun?", "Layer I (epilimnion)", ["Layer II (metalimnion)", "Layer III (hypolimnion)", "None of them"], "The warm surface layer circulates on its own.", { figure: strat }),
    mc("lakes", "Fall turnover happens when:", "The surface cools to the same density as deeper water, and wind mixes the whole lake", ["Ice forms on the lake", "The surface warms in spring", "The lake dries up"], "It brings oxygen down and nutrients up."),
    mc("lakes", "A lake that mixes completely twice a year is:", "Dimictic", ["Monomictic", "Meromictic", "Polymictic"], "Most temperate lakes are dimictic."),
    mc("lakes", "A lake that never fully mixes, with a permanent deep layer, is:", "Meromictic", ["Dimictic", "Polymictic", "Oligotrophic"], "Its bottom water can stay anoxic for centuries."),
    mc("lakes", "An oligotrophic lake is:", "Nutrient-poor, clear and well oxygenated", ["Nutrient-rich, murky and low in deep oxygen", "Always shallow", "Always saline"], "Lake Superior and Crater Lake are oligotrophic."),
    mc("lakes", "A Secchi disk measures a lake's:", "Water clarity", ["Temperature", "Dissolved oxygen", "pH"], "Lower it until it disappears."),
    mc("lakes", "The deepest and oldest lake on Earth is:", "Lake Baikal", ["Lake Tanganyika", "Crater Lake", "Lake Superior"], "About 1,642 m deep, ~25 million years old, holding ~20% of unfrozen surface fresh water."),
    mc("lakes", "Crater Lake, Oregon, formed in a:", "Volcanic caldera", ["Glacial kettle", "Rift valley", "Oxbow"], "It's the deepest lake in the U.S. (~594 m)."),
    mc("lakes", "A lake formed when a buried block of glacial ice melts is a:", "Kettle lake", ["Tarn", "Oxbow lake", "Rift lake"], "Tarns sit in cirques carved by glaciers."),
    mc("lakes", "Closed (endorheic) lakes like the Great Salt Lake become salty because:", "Water leaves only by evaporation, leaving salts behind", ["Ocean water flows in", "Salt springs feed them", "They are below sea level"], "Their levels also swing sharply with climate and diversions."),
    mc("lakes", "A seiche is:", "A standing wave sloshing across a lake", ["A tidal wave", "A lake's deepest point", "A type of wetland"], "Lake Erie seiches can raise water several meters at one end."),
    mc("lakes", "Wave height on a lake depends on wind speed, duration and:", "Fetch (distance the wind blows over water)", ["Water temperature", "Lake depth only", "Salinity"], "Longer fetch builds bigger waves."),
    mc("lakes", "Cultural eutrophication is mainly caused by:", "Excess phosphorus and nitrogen from fertilizer and sewage", ["Acid rain", "Thermal pollution", "Sediment from erosion only"], "It fuels algal blooms like those in Lake Erie."),
    mc("lakes", "The shallow zone near shore where rooted plants grow is the:", "Littoral zone", ["Limnetic zone", "Profundal zone", "Benthic zone"], "The limnetic zone is open water with light."),

    /* ---------------------- Wetlands ---------------------- */
    mc("wetlands", "A bog gets most of its water from:", "Precipitation, so it's acidic and nutrient-poor", ["Groundwater", "Rivers", "Tides"], "Sphagnum moss and carnivorous plants are typical."),
    mc("wetlands", "A fen differs from a bog because it is fed by:", "Groundwater, so it's less acidic and richer in minerals", ["Rain only", "Ocean tides", "Snowmelt only"], "Both can accumulate peat."),
    mc("wetlands", "A marsh is dominated by:", "Herbaceous plants like cattails and reeds", ["Trees like cypress", "Sphagnum moss", "No vegetation"], "Swamps are dominated by woody plants."),
    mc("wetlands", "A swamp is dominated by:", "Woody plants (trees and shrubs)", ["Grasses and sedges", "Mosses", "Algae"], "Cypress swamps and mangrove swamps are examples."),
    ms("wetlands", "Which are functions of wetlands? Select all that apply.", ["Flood storage", "Filtering nutrients and sediment", "Carbon storage"], ["Increasing flood peaks", "Raising salinity of rivers"], "They also recharge groundwater and provide critical habitat."),
    mc("wetlands", "Wetlands are delineated using hydrology, hydrophytic vegetation and:", "Hydric soils", ["Bedrock type", "Air temperature", "Stream order"], "Hydric soils are gray, often with mottles, from low oxygen."),
    mc("wetlands", "Peatlands store about what share of the world's soil carbon?", "About 30%", ["About 1%", "About 75%", "About 5%"], "Draining them releases CO₂."),
    mc("wetlands", "About how much of the original U.S. wetland area has been lost?", "More than half", ["About 5%", "None", "About 10%"], "Mostly to agriculture and development."),

    /* ---------------------- Paleo ---------------------- */
    mc("paleo", "Symmetrical ripple marks indicate:", "Oscillating (wave) motion in shallow water", ["A one-way current", "Wind blowing sand", "Glacial ice"], "Asymmetrical ripples show a one-way current."),
    mc("paleo", "Asymmetrical ripples have their steep side facing east. The current flowed:", "Toward the east", ["Toward the west", "North", "Back and forth"], "The steep lee side faces downstream."),
    mc("paleo", "Graded bedding (coarse at the bottom, fine at the top) records:", "A waning current, such as a turbidity current or flood", ["Wind deposition", "Evaporation", "A steady current"], "Coarse grains settle first as flow slows."),
    mc("paleo", "Mud cracks show that sediment was:", "Exposed to air and dried out", ["Deposited in deep water", "Frozen", "Moved by a glacier"], "They form on floodplains, playas and tidal flats."),
    mc("paleo", "Imbricated pebbles dip:", "Upstream", ["Downstream", "Vertically", "Randomly"], "They stack like shingles leaning into the current."),
    mc("paleo", "The ripple marks pictured, now preserved in sedimentary rock, tell you the sediment was originally:", "Loose sand or silt shaped by moving water (or wind) at the surface", ["Cooled from lava", "Deposited by glacial ice", "Formed deep underground by metamorphism"], "Ripples form at the sediment surface under a current or waves; whether they are symmetrical or asymmetrical tells you which.", { figure: ripples }),
    mc("paleo", "Varves are:", "Annual sediment layer pairs in glacial lakes", ["Layers of volcanic ash", "Tree rings", "Cave deposits"], "Light summer silt and dark winter clay; counting them dates the sediment."),
    mc("paleo", "Washington's Channeled Scablands were carved by:", "Repeated outburst floods from glacial Lake Missoula", ["Slow river erosion over millions of years", "Lake Bonneville's overflow", "Lava flows"], "Ice dams failed again and again near the end of the last ice age."),
    mc("paleo", "Lake Bonneville was:", "A large Ice Age lake in Utah that drained catastrophically ~15,000 years ago", ["A lake in Montana dammed by ice", "A modern reservoir", "The ancestor of Lake Superior"], "The Great Salt Lake is its remnant; old shorelines ring Salt Lake City."),
    mc("paleo", "The dip direction of cross-beds shows:", "The direction the current flowed", ["The direction of north", "Which way was down", "The water temperature"], "Cross-bed tangents curving at the base also show which way was up."),

    /* ---------------------- Human impacts ---------------------- */
    mc("human", "Acid mine drainage forms when:", "Pyrite reacts with water and oxygen to make sulfuric acid", ["Limestone dissolves", "Fertilizer runs off fields", "Salt is spread on roads"], "It dissolves heavy metals and leaves orange iron deposits ('yellow boy')."),
    mc("human", "Levees can increase flood heights downstream because they:", "Confine floodwater that would have spread over the floodplain", ["Absorb water", "Slow the river", "Lower the water table"], "They also stop sediment from building the floodplain."),
    mc("human", "Channelization (straightening a river) usually leads to:", "Faster flow, more erosion and more downstream flooding", ["Slower flow and less flooding", "More meanders", "More wetland habitat"], "Florida's Kissimmee River is now being restored."),
    mc("human", "The Aral Sea shrank by about 90% because of:", "Diversion of its feeder rivers for irrigation", ["Drought alone", "An earthquake", "Groundwater pumping in Russia"], "Soviet cotton irrigation took the Amu Darya and Syr Darya."),
    mc("human", "Excess groundwater pumping in California's Central Valley has caused:", "Land subsidence of up to about 9 m", ["Artesian flow", "New lakes", "Karst formation"], "Compacted clay layers can't be refilled."),
    mc("human", "A factory discharge pipe is a:", "Point source of pollution", ["Nonpoint source", "Natural source", "Diffuse source"], "Point sources are regulated through NPDES permits."),
    mc("human", "The leading cause of impaired waters in the U.S. today is:", "Nonpoint source pollution such as farm and urban runoff", ["Factory pipes", "Sewage treatment plants", "Oil spills"], "It's diffuse and hard to regulate."),
    mc("human", "The 1969 Cuyahoga River fire helped lead to the:", "Clean Water Act (1972)", ["Safe Drinking Water Act (1974)", "Clean Air Act (1990)", "Endangered Species Act (1973)"], "The Safe Drinking Water Act covers public drinking water."),
    mc("human", "The Flint, Michigan, water crisis (2014) happened because:", "A new water source was used without corrosion control, leaching lead from pipes", ["A factory dumped lead into the river", "Sewage contaminated wells", "Salt water intruded"], "The water was corrosive to old lead service lines."),
    mc("human", "PFAS are called 'forever chemicals' because:", "They barely break down in the environment", ["They are radioactive", "They evaporate forever", "They are naturally occurring"], "Their carbon–fluorine bonds are extremely strong."),
    mc("human", "High biochemical oxygen demand (BOD) in a stream indicates:", "Lots of decomposable organic matter that will consume oxygen", ["Very clean water", "High dissolved oxygen", "Low temperatures"], "Sewage and food waste raise BOD."),
    mc("human", "The Aswan High Dam caused the Nile Delta to:", "Shrink, because sediment is trapped behind the dam", ["Grow faster", "Become a bird's-foot delta", "Flood more often"], "Deltas need a steady sediment supply."),
    mc("human", "Urban 'stream syndrome' includes:", "Flashier floods, less baseflow, warmer and more polluted water", ["More baseflow and colder water", "Fewer floods", "More wetlands"], "Impervious surfaces cause most of it."),

    /* ---------------------- Monitoring & maps ---------------------- */
    mc("monitoring", "Where a contour line crosses a stream, the V it makes points:", "Upstream (uphill)", ["Downstream", "North", "Toward the steepest slope"], "So the stream flows opposite to where the V points."),
    mc("monitoring", "Closely spaced contour lines indicate:", "A steep slope", ["A gentle slope", "A valley", "A depression"], "Wide spacing means gentle terrain."),
    mc("monitoring", "Hachured contour lines (with short tick marks pointing inward) show:", "A closed depression, like a sinkhole", ["A hilltop", "A cliff", "A stream"], "Important on karst maps."),
    mc("monitoring", "A rating curve relates:", "Stream stage to discharge", ["Rainfall to runoff", "Depth to velocity", "Head to distance"], "Once built, discharge can be estimated continuously from stage."),
    mc("monitoring", "Why does a rating curve need updating after a big flood?", "The channel's shape may have changed", ["Stage gauges stop working", "Discharge is always lower after floods", "The units change"], "Erosion or deposition shifts the stage–discharge relation."),
    mc("monitoring", "The GRACE and GRACE-FO satellites measure water storage changes by detecting changes in:", "Earth's gravity", ["Surface temperature", "Visible color", "Radar echoes from lakes only"], "They revealed groundwater depletion in California and India."),
    mc("monitoring", "The SWOT satellite (2022) measures:", "Surface water heights in rivers, lakes and the ocean", ["Groundwater age", "Soil chemistry", "Rainfall only"], "SWOT = Surface Water and Ocean Topography."),
    mc("monitoring", "Tritium from 1950s–60s nuclear tests is used to:", "Identify young groundwater (recharged in recent decades)", ["Date water thousands of years old", "Measure stream velocity", "Measure salinity"], "Carbon-14 dates much older groundwater."),
    mc("monitoring", "How many wells do you need to find the direction and gradient of a planar water table?", "3", ["1", "2", "10"], "The classic three-point problem."),
    mc("monitoring", "Water table elevation at a well equals:", "Land surface elevation − depth to water", ["Depth to water", "Land surface elevation + depth to water", "Well depth − depth to water"], "Contour these head values to map the water table."),
    mc("monitoring", "Groundwater flow lines on a water table map are drawn:", "Perpendicular to the contours, from high to low head", ["Parallel to the contours", "Toward the highest well", "Along streams only"], "Just like water flowing downhill across topographic contours."),
    mc("monitoring", "SNOTEL stations measure:", "Snowpack water content and related weather in the western U.S.", ["Stream discharge", "Groundwater levels", "Lake temperature"], "They help forecast snowmelt runoff."),
    mc("monitoring", "An acoustic Doppler current profiler (ADCP) measures:", "Water velocity throughout the depth of a channel", ["Water temperature", "Sediment size", "Groundwater head"], "It's mounted on a boat crossing the river."),
  ],
  generators: [
    gen("channels", "sinuosity", "Sinuosity", (rand) => {
      const straight = pick(rand, [4, 6, 8, 10, 12, 15, 20, 25]);
      const s = pick(rand, [1.02, 1.1, 1.25, 1.4, 1.6, 1.8, 2.1, 2.5]);
      const ch = round(straight * s, 1);
      const v = ch / straight;
      return { prompt: `A river's channel is ${ch} km long between two points that are ${straight} km apart in a straight line. What is its sinuosity?`, value: v, tol: 0.005, format: (x) => sigfig(x, 3), distractors: [straight / ch, ch - straight, (ch + straight) / straight], explanation: `Sinuosity = channel length ÷ straight-line distance = ${ch}/${straight} = ${sigfig(v, 3)}. ${v >= 1.5 ? "That's meandering (> 1.5)." : v < 1.05 ? "That's essentially straight." : "That's sinuous but below the meandering threshold of 1.5."}` };
    }),
    gen("flow", "discharge", "Discharge (Q = A × v)", (rand) => {
      if (rand() < 0.5) {
        const w = pick(rand, [4, 8, 12, 15, 20, 35, 60]);
        const d = pick(rand, [0.4, 0.6, 0.8, 1.2, 1.5, 2.5, 3]);
        const v = pick(rand, [0.3, 0.5, 0.8, 1.1, 1.4, 2]);
        const q = w * d * v;
        return { prompt: `A stream channel is ${w} m wide with a mean depth of ${d} m, and the mean velocity is ${v} m/s. What is the discharge?`, value: q, unit: "m³/s", distractors: [w * v, w * d, w + d + v], explanation: `Q = width × depth × velocity = ${w} × ${d} × ${v} = ${sigfig(q, 3)} m³/s.` };
      }
      const n = int(rand, 4, 5);
      const rows: (string | number)[][] = [];
      let q = 0;
      for (let i = 0; i < n; i++) {
        const w = pick(rand, [1, 1.5, 2, 2.5]);
        const d = round(0.3 + rand() * 1.4, 2);
        const v = round(0.2 + rand() * 0.9, 2);
        q += w * d * v;
        rows.push([i + 1, w, d, v]);
      }
      return { prompt: "A hydrologist gauges a stream by subsections, as shown in the table. What is the total discharge?", table: { head: ["Subsection", "Width (m)", "Depth (m)", "Velocity at 0.6 depth (m/s)"], rows }, value: q, unit: "m³/s", tol: 0.01, distractors: [rows.reduce((s, r) => s + (r[1] as number) * (r[3] as number), 0), q / n, rows.reduce((s, r) => s + (r[2] as number) * (r[3] as number), 0)], explanation: `Q = Σ(width × depth × velocity) over all subsections = ${rows.map((r) => `${r[1]}×${r[2]}×${r[3]}`).join(" + ")} = ${sigfig(q, 3)} m³/s.` };
    }),
    gen("flow", "manning", "Manning's equation", (rand) => {
      const w = pick(rand, [8, 10, 15, 20, 30, 40]);
      const d = pick(rand, [0.5, 1, 1.5, 2, 3]);
      const S = pick(rand, [0.0005, 0.001, 0.002, 0.004, 0.01]);
      const n = pick(rand, [0.025, 0.03, 0.035, 0.04, 0.05]);
      const A = w * d;
      const P = w + 2 * d;
      const R = A / P;
      const v = (1 / n) * R ** (2 / 3) * Math.sqrt(S);
      const askQ = rand() < 0.5;
      return {
        prompt: `A rectangular channel is ${w} m wide and ${d} m deep, with slope ${S} and Manning's n = ${n}. Using v = (1/n) R^(2/3) S^(1/2), what is the ${askQ ? "discharge" : "mean velocity"}?`,
        value: askQ ? v * A : v,
        unit: askQ ? "m³/s" : "m/s",
        distractors: askQ ? [((1 / n) * d ** (2 / 3) * Math.sqrt(S)) * A, v * w, v * A * 1.49] : [(1 / n) * d ** (2 / 3) * Math.sqrt(S), v * 1.49, (1 / n) * R ** (2 / 3) * S],
        explanation: `A = ${w} × ${d} = ${A} m²; P = ${w} + 2 × ${d} = ${P} m; R = A/P = ${sigfig(R, 3)} m. v = (1/${n}) × ${sigfig(R, 3)}^(2/3) × √${S} = ${sigfig(1 / n, 3)} × ${sigfig(R ** (2 / 3), 3)} × ${sigfig(Math.sqrt(S), 3)} = ${sigfig(v, 3)} m/s.${askQ ? ` Q = A × v = ${A} × ${sigfig(v, 3)} = ${sigfig(v * A, 3)} m³/s.` : ""}`,
      };
    }, 2),
    gen("flow", "froude", "Froude number", (rand) => {
      const v = pick(rand, [0.5, 0.8, 1.2, 2, 3, 4.5, 6]);
      const d = pick(rand, [0.2, 0.4, 0.8, 1.5, 3]);
      const fr = v / Math.sqrt(9.81 * d);
      return { prompt: `Water flows ${v} m/s in a channel ${d} m deep. What is the Froude number? (Fr = v/√(gD), g = 9.81 m/s²)`, value: fr, tol: 0.01, format: (x) => `${sigfig(x, 3)} (${x > 1 ? "supercritical" : "subcritical"})`, distractors: [v / (9.81 * d), (v * v) / (9.81 * d), Math.sqrt(v / (9.81 * d))], explanation: `Fr = ${v}/√(9.81 × ${d}) = ${v}/${sigfig(Math.sqrt(9.81 * d), 3)} = ${sigfig(fr, 3)}. ${fr > 1 ? "Fr > 1: supercritical (rapid, shooting) flow." : "Fr < 1: subcritical (tranquil) flow."}` };
    }, 2),
    gen("channels", "gradient", "Stream gradient", (rand) => {
      const top = pick(rand, [420, 860, 1250, 1600, 2300, 3100]);
      const drop = pick(rand, [15, 40, 85, 120, 300, 640]);
      const km = pick(rand, [2.5, 5, 8, 12, 20, 40, 75]);
      const g = drop / km;
      return { prompt: `A stream drops from ${top} m to ${top - drop} m elevation over a channel distance of ${km} km. What is its average gradient?`, value: g, unit: "m/km", distractors: [km / drop, drop / (km * 1000), top / km], explanation: `Gradient = drop ÷ distance = ${drop} m ÷ ${km} km = ${sigfig(g, 3)} m/km.` };
    }),
    gen("floods", "recurrence", "Recurrence intervals & flood risk", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const n = pick(rand, [29, 39, 49, 59, 79, 99, 119]);
        const m = pick(rand, [1, 2, 3, 4, 5, 8, 10]);
        const T = (n + 1) / m;
        const askP = rand() < 0.4;
        return { prompt: `A gauge has ${n} years of annual peak flows. The flood ranked #${m} (1 = largest) has what ${askP ? "annual exceedance probability" : "recurrence interval"}?`, value: askP ? 100 / T : T, unit: askP ? "%" : "years", tol: 0.01, distractors: askP ? [(m / n) * 100 * 2, 1 / T, (100 * m) / (n - 1)] : [n / m, (n + 1) * m, (n - 1) / m], explanation: `T = (n + 1)/m = (${n} + 1)/${m} = ${sigfig(T, 3)} years.${askP ? ` P = 1/T = ${sigfig(100 / T, 3)}%.` : ""}` };
      }
      const T = pick(rand, [10, 25, 50, 100, 500]);
      const N = pick(rand, [5, 10, 20, 30, 50]);
      if (mode === 1) {
        const p = 1 - (1 - 1 / T) ** N;
        return { prompt: `What is the probability of at least one ${T}-year flood during a ${N}-year period?`, value: p * 100, unit: "%", tol: 0.01, distractors: [Math.min(99, (N / T) * 100), (1 / T) * 100, (1 - 1 / T) ** N * 100], explanation: `P = 1 − (1 − 1/T)ᴺ = 1 − (1 − 1/${T})^${N} = 1 − ${sigfig((1 - 1 / T) ** N, 4)} = ${sigfig(p * 100, 3)}%.` };
      }
      const p = (1 - 1 / T) ** N;
      return { prompt: `What is the probability that no ${T}-year flood occurs in the next ${N} years?`, value: p * 100, unit: "%", tol: 0.01, distractors: [(1 - p) * 100, Math.max(1, 100 - (N / T) * 100) / 2, (1 / T) ** N * 100 + 1], explanation: `Each year has a (1 − 1/${T}) chance of no such flood: (${sigfig(1 - 1 / T, 4)})^${N} = ${sigfig(p * 100, 3)}%.` };
    }),
    gen("floods", "lag", "Read a storm hydrograph", (rand) => {
      const hours = pick(rand, [24, 48]);
      const rainPeak = pick(rand, hours === 24 ? [3, 4, 5] : [4, 6, 8]);
      const lag = pick(rand, hours === 24 ? [3, 4, 5, 6, 8] : [6, 8, 10, 12, 16]);
      const qPeak = rainPeak + lag;
      const base = pick(rand, [5, 10, 15, 20]);
      const peakQ = base + pick(rand, [25, 40, 60, 80, 120]);
      const askPeak = rand() < 0.3;
      return {
        prompt: askPeak ? `The storm hydrograph shows rainfall (bars) and stream discharge (line) for a ${pick(rand, ["small forested", "suburban", "rural", "mountain"])} basin. What was the peak discharge?` : `The storm hydrograph shows rainfall (bars) and stream discharge (line) after a storm in a ${pick(rand, ["small forested", "suburban", "rural", "mountain"])} basin. What is the lag time?`,
        figure: { svg: hydrograph(rainPeak, qPeak, base, peakQ, hours), alt: `Storm hydrograph. Rainfall peaks at hour ${rainPeak}. Discharge starts at a baseflow of ${base} m³/s and peaks at ${peakQ} m³/s at hour ${qPeak}, then recedes.` },
        value: askPeak ? peakQ : lag,
        unit: askPeak ? "m³/s" : "hours",
        tol: askPeak ? 0.06 : 0.001,
        distractors: askPeak ? [peakQ - base, base, peakQ + 20] : [qPeak, qPeak - (rainPeak - 3), lag + 4],
        explanation: askPeak ? `Read the top of the discharge curve: about ${peakQ} m³/s (of which ${base} m³/s is baseflow).` : `Lag time runs from peak rainfall (hour ${rainPeak}) to peak discharge (hour ${qPeak}): ${lag} hours. Don't start from the beginning of the rain.`,
      };
    }),
    gen("groundwater", "darcy", "Darcy's law & seepage velocity", (rand) => {
      const h1 = pick(rand, [120, 150, 212, 305, 98]);
      const dh = pick(rand, [2, 3, 5, 8, 12]);
      const L = pick(rand, [200, 400, 500, 800, 1000, 1500]);
      const K = pick(rand, [0.5, 2, 5, 10, 25, 50]);
      const ne = pick(rand, [0.15, 0.2, 0.25, 0.3]);
      const i = dh / L;
      const v = (K * i) / ne;
      const mode = int(rand, 0, 2);
      const lead = `Two wells ${L} m apart have hydraulic heads of ${h1} m and ${h1 - dh} m. The aquifer has K = ${K} m/day and effective porosity ${ne}.`;
      if (mode === 0) return { prompt: `${lead} What is the average linear (seepage) velocity?`, value: v, unit: "m/day", distractors: [K * i, K * i * ne, (K * dh) / ne], explanation: `i = Δh/L = ${dh}/${L} = ${sigfig(i, 3)}. v = Ki/nₑ = ${K} × ${sigfig(i, 3)} / ${ne} = ${sigfig(v, 3)} m/day.` };
      if (mode === 1) return { prompt: `${lead} About how many days will a contaminant take to travel from the first well to the second (advection only)?`, value: L / v, unit: "days", distractors: [L / (K * i), (L * ne) / K, L / v / 365], explanation: `v = Ki/nₑ = ${K} × ${sigfig(i, 3)} / ${ne} = ${sigfig(v, 3)} m/day. Time = ${L} m ÷ ${sigfig(v, 3)} m/day = ${sigfig(L / v, 3)} days (≈ ${sigfig(L / v / 365, 2)} years).` };
      const A = pick(rand, [50, 100, 200, 500]);
      return { prompt: `${lead} What is the discharge through a ${A} m² cross section of the aquifer (Darcy's law)?`, value: K * A * i, unit: "m³/day", distractors: [(K * A * i) / ne, K * A * dh, K * i], explanation: `Q = KA(Δh/L) = ${K} × ${A} × ${sigfig(i, 3)} = ${sigfig(K * A * i, 3)} m³/day.` };
    }),
    gen("groundwater", "ghyben", "Ghyben–Herzberg relation", (rand) => {
      const h = pick(rand, [0.25, 0.5, 0.8, 1, 1.5, 2, 3]);
      if (rand() < 0.5) return { prompt: `On an island, the water table in a well is ${h} m above sea level. Using the Ghyben–Herzberg relation, about how deep below sea level is the fresh–salt water interface?`, value: 40 * h, unit: "m", distractors: [h, 4 * h, 41 * h + 10], explanation: `z ≈ 40h = 40 × ${h} = ${sigfig(40 * h, 3)} m below sea level.` };
      const dd = pick(rand, [0.1, 0.2, 0.25, 0.5]);
      return { prompt: `A coastal water table is ${h} m above sea level. Pumping lowers it by ${dd} m. By about how much does the fresh–salt interface rise?`, value: 40 * dd, unit: "m", distractors: [dd, 40 * (h - dd), 40 * h], explanation: `The interface depth is ~40× the water table height, so lowering h by ${dd} m raises the interface by about 40 × ${dd} = ${sigfig(40 * dd, 3)} m.` };
    }),
    gen("cycle", "residence", "Residence time", (rand) => {
      const vol = pick(rand, [2e6, 5e7, 3e8, 5e8, 1.2e9, 4e10]);
      const flux = vol / pick(rand, [0.5, 2, 8, 25, 60, 150]);
      const t = vol / flux;
      return { prompt: `A lake holds ${sigfig(vol, 3)} m³ of water, and its outflow (plus evaporation) totals ${sigfig(flux, 3)} m³ per year. What is the residence time of water in the lake?`, value: t, unit: "years", distractors: [flux / vol, vol * flux / 1e12, t * 12], explanation: `Residence time = volume ÷ flux = ${sigfig(vol, 3)} ÷ ${sigfig(flux, 3)} = ${sigfig(t, 3)} years.` };
    }),
    gen("cycle", "budget", "Water budgets", (rand) => {
      const P = pick(rand, [400, 600, 750, 900, 1100, 1400]);
      const Q = Math.round(P * pick(rand, [0.1, 0.2, 0.3, 0.4, 0.5]));
      const mode = int(rand, 0, 2);
      if (mode === 0) return { prompt: `A watershed receives ${P} mm of precipitation a year, and its stream carries away the equivalent of ${Q} mm. Assuming no change in storage, what is the evapotranspiration?`, value: P - Q, unit: "mm", tol: 0.001, distractors: [P + Q, Q, P / Q], explanation: `P = Q + ET ± ΔS → ET = ${P} − ${Q} = ${P - Q} mm.` };
      if (mode === 1) return { prompt: `A basin gets ${P} mm of rain per year and ${Q} mm leaves as streamflow. What is the runoff ratio?`, value: Q / P, tol: 0.005, format: (x) => sigfig(x, 3), distractors: [P / Q, (P - Q) / P, Q / (P - Q)], explanation: `Runoff ratio = Q/P = ${Q}/${P} = ${sigfig(Q / P, 3)}.` };
      const area = pick(rand, [25, 80, 150, 200, 640]);
      const vol = (Q / 1000) * area * 1e6;
      return { prompt: `A ${area} km² watershed produces ${Q} mm of runoff in a year. What volume of water is that?`, value: vol, unit: "m³", distractors: [Q * area * 1e6, (Q / 1000) * area * 1e3, (Q / 100) * area * 1e6], explanation: `Volume = depth × area = ${Q / 1000} m × ${area} × 10⁶ m² = ${sigfig(vol, 3)} m³. (1 km² = 10⁶ m²; 1 mm = 0.001 m.)` };
    }),
    gen("basins", "morphometry", "Drainage density & bifurcation ratio", (rand) => {
      if (rand() < 0.5) {
        const len = pick(rand, [45, 120, 260, 380, 920]);
        const area = pick(rand, [30, 60, 110, 240, 500]);
        return { prompt: `A basin of ${area} km² contains ${len} km of stream channels. What is its drainage density?`, value: len / area, unit: "km/km²", distractors: [area / len, len * area / 1000, len / Math.sqrt(area)], explanation: `Drainage density = total stream length ÷ area = ${len}/${area} = ${sigfig(len / area, 3)} km/km².` };
      }
      const rb = pick(rand, [3, 3.5, 4, 4.5, 5]);
      const n3 = pick(rand, [2, 3, 4]);
      const n2 = Math.round(n3 * rb);
      const n1 = Math.round(n2 * rb);
      const askOrder = pick(rand, [1, 2] as const);
      const v = askOrder === 1 ? n1 / n2 : n2 / n3;
      return { prompt: `A basin has ${n1} first-order, ${n2} second-order, ${n3} third-order and 1 fourth-order stream. What is the bifurcation ratio between orders ${askOrder} and ${askOrder + 1}?`, value: v, tol: 0.01, format: (x) => sigfig(x, 3), distractors: [1 / v, askOrder === 1 ? n1 - n2 : n2 - n3, (n1 + n2 + n3) / 3], explanation: `Rb = Nₙ/Nₙ₊₁ = ${askOrder === 1 ? `${n1}/${n2}` : `${n2}/${n3}`} = ${sigfig(v, 3)}. Typical values are 3–5.` };
    }),
    gen("sediment", "phi", "Grain size & the φ scale", (rand) => {
      const d = pick(rand, [0.002, 0.0156, 0.0625, 0.125, 0.25, 0.5, 1, 2, 4, 8, 16, 64, 128, 256]);
      const phi = -Math.log2(d);
      if (rand() < 0.5) return { prompt: `What is the φ value of a grain ${d} mm in diameter? (φ = −log₂ d)`, value: phi, tol: 0.01, format: (x) => (Math.abs(x) < 1e-9 ? "0" : x < 0 ? `−${sigfig(-x, 3)}` : sigfig(x, 3)), distractors: [phi === 0 ? 1 : -phi, phi + 1, phi - 1, phi === 0 ? 2 : 2 * phi], explanation: `φ = −log₂(${d}) = ${sigfig(phi, 3)}. Positive φ = finer than 1 mm; negative φ = coarser.` };
      const cls = d >= 256 ? "Boulder" : d >= 64 ? "Cobble" : d >= 4 ? "Pebble" : d >= 2 ? "Granule" : d >= 0.0625 ? "Sand" : d >= 1 / 256 ? "Silt" : "Clay";
      const all = ["Clay", "Silt", "Sand", "Granule", "Pebble", "Cobble", "Boulder"];
      const k = all.indexOf(cls);
      const near = all.filter((c) => c !== cls).sort((a, b) => Math.abs(all.indexOf(a) - k) - Math.abs(all.indexOf(b) - k)).slice(0, 3);
      return { prompt: `On the Wentworth scale, a sediment grain ${d} mm across is classified as:`, answer: cls, distractors: near, explanation: `Boulder > 256 mm; cobble 64–256; pebble 4–64; granule 2–4; sand 1/16–2; silt 1/256–1/16; clay < 1/256 mm. ${d} mm is ${cls.toLowerCase()}.` };
    }),
    gen("monitoring", "wells", "Water table from wells", (rand) => {
      const land1 = pick(rand, [210, 245, 280, 315]);
      const land2 = land1 - pick(rand, [5, 10, 15, 20]);
      const dtw1 = pick(rand, [6, 9, 12, 15]);
      const dtw2 = pick(rand, [3, 5, 8, 10]);
      const h1 = land1 - dtw1;
      const h2 = land2 - dtw2;
      const L = pick(rand, [300, 500, 800, 1200]);
      if (h1 === h2) return { prompt: `Well A: land surface ${land1} m, depth to water ${dtw1} m. What is the water table elevation at Well A?`, value: h1, unit: "m", tol: 0.001, distractors: [land1 + dtw1, dtw1, land1], explanation: `Head = land elevation − depth to water = ${land1} − ${dtw1} = ${h1} m.` };
      const i = Math.abs(h1 - h2) / L;
      return {
        prompt: `Well A: land surface ${land1} m, depth to water ${dtw1} m. Well B (${L} m away): land surface ${land2} m, depth to water ${dtw2} m. What is the hydraulic gradient between them?`,
        value: i,
        tol: 0.01,
        format: (x) => sigfig(x, 3),
        distractors: [Math.abs(land1 - land2) / L, Math.abs(dtw1 - dtw2) / L, Math.abs(h1 - h2) / (L / 1000)],
        explanation: `Heads: A = ${land1} − ${dtw1} = ${h1} m; B = ${land2} − ${dtw2} = ${h2} m. i = |Δh|/L = ${Math.abs(h1 - h2)}/${L} = ${sigfig(i, 3)}. Flow goes from ${h1 > h2 ? "A to B" : "B to A"} (high head to low head).`,
      };
    }),
  ],
});
