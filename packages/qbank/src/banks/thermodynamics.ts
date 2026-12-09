// Thermodynamics, 2027 Division C (written test half of the event). Scope follows
// content/guides/thermodynamics.md; State/National add blackbody radiation,
// entropy, enthalpy and the third law. Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, num, tf } from "../author.ts";
import { int, pick, round } from "../rng.ts";
import { sigfig } from "../format.ts";

const C_WATER = 4.18;
const C_ICE = 2.09;
const L_F = 334;
const L_V = 2260;
const R = 8.314;
const SIGMA = 5.67e-8;
const WIEN = 2.898e-3;

const deg = (x: number) => `${sigfig(x, 3)} °C`;

export default defineBank({
  event: "thermodynamics",
  name: "Thermodynamics",
  blurb: "Temperature, heat transfer, phase changes, gas laws, the laws of thermodynamics and engines, plus your heat-collector device. State and National add blackbody radiation and entropy.",
  topics: [
    { slug: "systems", group: "Foundations", label: "Systems, temperature & units" },
    { slug: "phases", group: "Foundations", label: "Phases & latent heat" },
    { slug: "gas", group: "Foundations", label: "Ideal gas law" },
    { slug: "transfer", group: "Heat transfer", label: "Conduction, convection & radiation" },
    { slug: "calorimetry", group: "Heat transfer", label: "Specific heat & calorimetry" },
    { slug: "laws", group: "Laws & engines", label: "Processes & the laws of thermodynamics" },
    { slug: "engines", group: "Laws & engines", label: "Heat engines & refrigerators" },
    { slug: "history", group: "Foundations", label: "History of thermodynamics" },
    { slug: "device", group: "Your device", label: "Device design & scoring" },
    { slug: "blackbody", group: "State & National", label: "Blackbody radiation", level: 2 },
    { slug: "entropy", group: "State & National", label: "Entropy, enthalpy & the third law", level: 2 },
  ],
  questions: [
    /* ----------------------- Systems, temperature & units ----------------------- */
    mc("systems", "A sealed, insulated thermos that lets neither heat nor matter in or out is an example of a(n):", "Isolated system", ["Open system", "Closed system", "Adiabatic surroundings"], "Isolated: no exchange of energy or matter. Closed: energy only. Open: both."),
    mc("systems", "A pot of boiling water with no lid is a(n):", "Open system", ["Closed system", "Isolated system", "Adiabatic system"], "Steam (matter) and heat both leave, so it's open."),
    mc("systems", "A sealed metal can of soda cooling in a refrigerator is a:", "Closed system", ["Open system", "Isolated system", "Phase system"], "Heat leaves through the metal but no matter crosses the boundary."),
    mc("systems", "Which property is intensive (independent of the amount of material)?", "Temperature", ["Mass", "Volume", "Total internal energy"], "Intensive: temperature, pressure, density. Extensive: mass, volume, energy, which double when you double the sample."),
    ms("systems", "Which of these are extensive properties? Select all that apply.", ["Mass", "Volume", "Heat capacity"], ["Density", "Specific heat", "Pressure"], "Extensive properties scale with the amount of substance. Specific heat (per gram) and density are intensive; heat capacity of an object is extensive."),
    mc("systems", "Temperature is a measure of the:", "Average kinetic energy of the particles", ["Total energy of the particles", "Heat contained in an object", "Potential energy between molecules"], "A bathtub of warm water has more total energy than a cup of boiling water, but a lower temperature."),
    mc("systems", "\"If A and B are each in thermal equilibrium with C, then A and B are in thermal equilibrium with each other.\" This is the:", "Zeroth law of thermodynamics", ["First law of thermodynamics", "Second law of thermodynamics", "Third law of thermodynamics"], "The zeroth law is what makes thermometers meaningful: the thermometer is object C."),
    mc("systems", "Absolute zero is:", "0 K = −273.15 °C", ["0 K = −459.67 °C", "−273.15 K = 0 °C", "0 K = −100 °C"], "−273.15 °C (= −459.67 °F) is the lowest possible temperature."),
    mc("systems", "At what temperature do the Celsius and Fahrenheit scales read the same number?", "−40°", ["0°", "32°", "−273°"], "Set F = C in F = 9C/5 + 32: C = −40."),
    mc("systems", "One food Calorie (capital C) equals:", "1 kilocalorie ≈ 4,184 J", ["1 calorie ≈ 4.184 J", "1 joule", "1 BTU ≈ 1,055 J"], "The food Calorie is a kilocalorie: 1,000 cal × 4.184 J/cal."),
    tf("systems", "A change of 1 K is the same size as a change of 1 °C.", true, "The kelvin and Celsius degree are the same size; the scales are just offset by 273.15."),
    mc("systems", "Which temperature is the hottest?", "300 K", ["20 °C", "68 °F", "290 K"], "300 K = 26.85 °C. 20 °C = 68 °F = 293.15 K, and 290 K = 16.85 °C."),

    /* ---------------------------- Phases & latent heat ---------------------------- */
    mc("phases", "Solid changing directly to gas is called:", "Sublimation", ["Deposition", "Vaporization", "Condensation"], "Dry ice and frost disappearing in sunlight both sublimate. The reverse (gas → solid) is deposition."),
    mc("phases", "Gas changing directly to solid (like frost forming) is called:", "Deposition", ["Sublimation", "Freezing", "Condensation"], "Deposition is the reverse of sublimation."),
    mc("phases", "While ice is melting at 0 °C, the heat added goes into:", "Breaking intermolecular bonds; the temperature stays at 0 °C", ["Raising the temperature of the ice", "Raising the temperature of the water", "Nothing; melting needs no energy"], "Latent heat changes the phase at constant temperature: Q = mL."),
    mc("phases", "Water's latent heat of fusion is about:", "334 J/g", ["2,260 J/g", "4.18 J/g", "100 J/g"], "Fusion (melting) 334 J/g; vaporization 2,260 J/g; specific heat of liquid water 4.18 J/(g·°C)."),
    mc("phases", "Water's latent heat of vaporization is about:", "2,260 J/g", ["334 J/g", "4.18 J/g", "540 J/g"], "2,260 J/g (= 540 cal/g). It's nearly 7 times the heat of fusion, which is why steam burns are so severe."),
    mc("phases", "On a phase diagram, the point where solid, liquid and gas coexist is the:", "Triple point", ["Critical point", "Boiling point", "Sublimation point"], "Water's triple point is 0.01 °C at 0.006 atm."),
    mc("phases", "Above the critical point on a phase diagram:", "Liquid and gas become indistinguishable (a supercritical fluid)", ["Only solid can exist", "All three phases coexist", "The substance cannot exist"], "Past the critical temperature and pressure, there's no phase boundary between liquid and gas."),
    mc("phases", "Water's solid–liquid line on a phase diagram slopes to the left (negative slope) because:", "Ice is less dense than liquid water", ["Ice is more dense than liquid water", "Water has a high specific heat", "Water's triple point is above 0 °C"], "Higher pressure favors the denser phase. For water that's the liquid, so pressure lowers the melting point."),
    mc("phases", "Why does evaporation cool the liquid left behind?", "The fastest-moving molecules escape, lowering the average kinetic energy", ["Evaporation releases latent heat into the liquid", "Vapor pressure pushes heat out", "The liquid's specific heat drops"], "Vaporization absorbs latent heat from the remaining liquid. That's why sweating and an uncovered cup both lose heat."),
    tf("phases", "Condensation releases heat to the surroundings.", true, "Condensation is the reverse of vaporization, so it releases the latent heat (this powers thunderstorms)."),
    mc("phases", "On a heating curve for water, the flat sections represent:", "Phase changes at constant temperature", ["Times when no heat is added", "The specific heat of each phase", "Supercooling"], "During melting and boiling, added heat goes into latent heat, so the temperature plateaus."),
    mc("phases", "Raising the pressure on liquid water makes its boiling point:", "Increase", ["Decrease", "Stay at 100 °C", "Drop to 0 °C"], "Pressure cookers cook hotter; at high altitude (lower pressure) water boils below 100 °C."),

    /* ------------------------------- Ideal gas law ------------------------------- */
    mc("gas", "In PV = nRT, temperature must be in:", "Kelvin", ["Celsius", "Fahrenheit", "Any scale"], "Gas laws use absolute temperature. Using °C gives wrong (even negative) volumes."),
    mc("gas", "Boyle's law says that at constant temperature:", "Pressure and volume are inversely proportional", ["Volume is proportional to temperature", "Pressure is proportional to temperature", "Volume is proportional to moles"], "P₁V₁ = P₂V₂."),
    mc("gas", "Charles's law says that at constant pressure, a gas's volume is proportional to its:", "Absolute temperature", ["Pressure", "Celsius temperature", "Molar mass"], "V₁/T₁ = V₂/T₂, with T in kelvin."),
    mc("gas", "At STP (0 °C, 1 atm), one mole of an ideal gas occupies about:", "22.4 L", ["24.5 L", "1.0 L", "8.314 L"], "V = nRT/P = (1)(0.08206)(273.15)/1 ≈ 22.4 L. (At 25 °C it's about 24.5 L.)"),
    mc("gas", "The gas constant R in SI units is:", "8.314 J/(mol·K)", ["0.08206 J/(mol·K)", "6.022 × 10²³ J/(mol·K)", "1.381 × 10⁻²³ J/(mol·K)"], "R = 8.314 J/(mol·K) = 0.08206 L·atm/(mol·K). 1.381 × 10⁻²³ J/K is Boltzmann's constant (per molecule)."),
    tf("gas", "Doubling the Celsius temperature of a gas at constant pressure doubles its volume.", false, "Only doubling the kelvin temperature doubles the volume. 20 °C → 40 °C is only 293 K → 313 K."),
    mc("gas", "A sealed rigid tank of gas is heated. Its pressure:", "Increases in proportion to the absolute temperature", ["Stays the same", "Decreases", "Increases in proportion to the Celsius temperature"], "Gay-Lussac's law: at constant volume, P/T is constant."),

    /* ---------------------- Conduction, convection & radiation ---------------------- */
    mc("transfer", "Heat from the heat lamp reaches your device mainly by:", "Radiation", ["Conduction", "Convection", "Evaporation"], "Radiation is electromagnetic and needs no medium; the lamp's infrared and visible light carry the energy."),
    mc("transfer", "Warm air rising from a radiator is an example of:", "Convection", ["Conduction", "Radiation", "Sublimation"], "Convection is heat carried by the bulk motion of a fluid."),
    mc("transfer", "A metal spoon in hot soup gets hot along its handle by:", "Conduction", ["Convection", "Radiation", "Advection"], "Conduction passes energy through collisions between neighboring particles (and free electrons in metals)."),
    mc("transfer", "Which mode of heat transfer can cross a vacuum?", "Radiation", ["Conduction", "Convection", "None of them"], "Sunlight reaches Earth through the vacuum of space; conduction and convection need matter."),
    mc("transfer", "Fourier's law of conduction is:", "Q/t = kAΔT/L", ["Q = mcΔT", "Q = mL", "P = εσAT⁴"], "Heat flow rate rises with conductivity k, area A and temperature difference, and falls with thickness L."),
    mc("transfer", "Doubling the thickness of an insulating wall (everything else the same) changes the conductive heat loss by a factor of:", "1/2", ["2", "1/4", "4"], "Q/t = kAΔT/L, so heat flow is inversely proportional to thickness."),
    mc("transfer", "Which material has the lowest thermal conductivity?", "Still air", ["Copper", "Glass", "Water"], "Trapped still air is an excellent insulator, which is why foam, wool and down work."),
    mc("transfer", "A dark, matte surface compared with a shiny one:", "Absorbs and emits radiation better", ["Reflects more radiation", "Absorbs better but emits worse", "Conducts heat better"], "Good absorbers are good emitters (Kirchhoff's law of thermal radiation); shiny surfaces reflect."),
    mc("transfer", "Double-pane windows reduce heat loss mainly because:", "The gas layer between the panes is a poor conductor", ["Glass reflects all infrared", "Two panes double the specific heat", "The gas absorbs visible light"], "The thin trapped gas layer has low conductivity and is too thin for much convection."),
    mc("transfer", "Sea breezes during the day happen because:", "Land heats faster than water, so warm air rises over land and cooler sea air flows in", ["Water heats faster than land", "Radiation pushes air off the ocean", "Conduction through the sand pulls air inland"], "Water's high specific heat keeps it cooler by day; the convection loop brings air from sea to land."),
    tf("transfer", "A clear cover over a solar collector traps heat partly by stopping warm air from escaping (blocking convection).", true, "Greenhouses and solar ovens work largely by blocking convection; the glass also absorbs some re-radiated infrared."),

    /* ------------------------- Specific heat & calorimetry ------------------------- */
    mc("calorimetry", "Water's specific heat is about:", "4.18 J/(g·°C)", ["1.00 J/(g·°C)", "0.385 J/(g·°C)", "334 J/(g·°C)"], "4.18 J/(g·°C) = 1 cal/(g·°C). Copper's is about 0.385."),
    mc("calorimetry", "Equal masses of water and copper absorb the same heat. Which warms more?", "Copper", ["Water", "Both the same", "It depends on their starting temperatures"], "ΔT = Q/(mc). Copper's specific heat (0.385) is about 11 times smaller than water's, so it warms about 11 times more."),
    mc("calorimetry", "The difference between heat capacity and specific heat is that heat capacity is:", "For a whole object; specific heat is per gram", ["Per gram; specific heat is per mole", "Always larger than specific heat", "Measured only for gases"], "Heat capacity C = mc (J/°C) depends on how much there is; specific heat c is a material property."),
    mc("calorimetry", "In a calorimetry experiment with no heat lost to the surroundings:", "Heat lost by the hot object = heat gained by the cold object", ["Both objects end at their average temperature", "Temperature lost = temperature gained", "The final temperature is always the higher one"], "Energy is conserved: Q_hot + Q_cold = 0. The final temperature is an average weighted by mc, not a simple average."),
    tf("calorimetry", "Mixing equal masses of water at 20 °C and 60 °C gives a final temperature of 40 °C (ignoring losses).", true, "Same mass and same specific heat, so the simple average is correct in this special case."),
    mc("calorimetry", "Why do coastal cities have milder temperatures than inland cities?", "Water's high specific heat slows its temperature changes", ["Ocean water conducts heat inland", "Salt water absorbs no radiation", "Humid air has a low specific heat"], "The ocean stores and releases huge amounts of heat with little change in temperature."),
    mc("calorimetry", "A coffee-cup calorimeter is made of foam because foam:", "Is a poor conductor, so little heat escapes", ["Has a very high specific heat", "Reflects all radiation", "Absorbs the reaction's heat"], "The goal is to make it nearly isolated so all heat goes into the water."),

    /* ------------------- Processes & the laws of thermodynamics ------------------- */
    mc("laws", "A process in which no heat enters or leaves the system is:", "Adiabatic", ["Isothermal", "Isobaric", "Isochoric"], "Adiabatic: Q = 0. Fast compressions (a bike pump) are nearly adiabatic, so the gas heats up."),
    mc("laws", "A process at constant volume is:", "Isochoric (isovolumetric)", ["Isobaric", "Isothermal", "Adiabatic"], "Iso-choric = same volume. No volume change means no work is done (W = PΔV = 0)."),
    mc("laws", "A process at constant pressure is:", "Isobaric", ["Isochoric", "Isothermal", "Adiabatic"], "Iso-baric = same pressure; the work done is W = PΔV."),
    mc("laws", "A process at constant temperature is:", "Isothermal", ["Isobaric", "Adiabatic", "Isochoric"], "For an ideal gas, ΔU = 0 in an isothermal process, so Q = W."),
    mc("laws", "The first law of thermodynamics (ΔU = Q − W) is a statement of:", "Conservation of energy", ["The direction of heat flow", "The increase of entropy", "The impossibility of reaching absolute zero"], "Internal energy changes by the heat added minus the work the system does."),
    mc("laws", "Which statement is the second law of thermodynamics?", "Heat flows spontaneously from hot to cold, and the entropy of an isolated system tends to increase", ["Energy cannot be created or destroyed", "Absolute zero cannot be reached", "Objects in contact reach the same temperature"], "The first law is energy conservation; the third concerns absolute zero; the zeroth defines equilibrium."),
    mc("laws", "On a P–V diagram, the work done by a gas during a process equals:", "The area under the curve", ["The slope of the curve", "The height of the curve", "The length of the curve"], "W = ∫P dV, which is the area under the path. For a full cycle, the enclosed area is the net work."),
    tf("laws", "In an adiabatic compression, the temperature of the gas rises.", true, "Work is done on the gas with no heat leaving, so its internal energy (and temperature) increases."),
    mc("laws", "For an ideal gas in an isothermal expansion:", "All heat added becomes work done by the gas (Q = W)", ["No work is done", "The internal energy increases", "No heat is added"], "Constant temperature means ΔU = 0 for an ideal gas, so Q − W = 0."),
    mc("laws", "A perpetual motion machine that turns heat completely into work with no other effect violates:", "The second law of thermodynamics", ["The first law of thermodynamics", "The zeroth law of thermodynamics", "Newton's third law"], "It would conserve energy (first law is fine) but a heat engine must reject some heat to a cold reservoir."),

    /* ------------------------ Heat engines & refrigerators ------------------------ */
    mc("engines", "The efficiency of a heat engine is:", "W / Q_hot = 1 − Q_cold / Q_hot", ["Q_cold / Q_hot", "Q_hot / W", "T_hot / T_cold"], "Efficiency is useful work out divided by heat taken in."),
    mc("engines", "The maximum (Carnot) efficiency of an engine between T_hot and T_cold is:", "1 − T_cold / T_hot, with temperatures in kelvin", ["1 − T_cold / T_hot, with temperatures in Celsius", "T_cold / T_hot", "1 − T_hot / T_cold"], "Only kelvin works; using Celsius gives nonsense (and makes 0 °C look like infinite efficiency)."),
    mc("engines", "A Carnot cycle consists of:", "Two isothermal and two adiabatic steps", ["Two isobaric and two isochoric steps", "Four isothermal steps", "Two adiabatic and two isobaric steps"], "Isothermal expansion, adiabatic expansion, isothermal compression, adiabatic compression."),
    mc("engines", "A refrigerator moves heat from cold to hot by:", "Using work (usually from an electric compressor)", ["Violating the second law", "Producing heat from nothing", "Letting heat flow naturally from cold to hot"], "Heat only flows uphill when work is supplied. The back of a fridge releases Q_cold + W."),
    mc("engines", "The coefficient of performance (COP) of a refrigerator is:", "Heat removed from the cold space ÷ work input", ["Work input ÷ heat removed", "Heat released to the room ÷ heat removed", "1 − T_cold / T_hot"], "COP = Q_cold / W. It's often greater than 1, unlike efficiency."),
    tf("engines", "Leaving a refrigerator door open will cool the kitchen.", false, "The fridge dumps Q_cold + W out the back into the same room, so the kitchen warms up overall."),
    mc("engines", "To raise the maximum efficiency of a heat engine, you should:", "Increase T_hot or decrease T_cold", ["Decrease T_hot", "Increase T_cold", "Use a larger engine"], "Carnot efficiency 1 − T_c/T_h grows as the temperature ratio grows."),

    /* ------------------------------- History ------------------------------- */
    mc("history", "Who discovered latent heat and pioneered calorimetry and specific heat in the 1760s?", "Joseph Black", ["James Joule", "Sadi Carnot", "Rudolf Clausius"], "Black noticed melting ice absorbs heat without warming: latent ('hidden') heat."),
    mc("history", "James Joule's famous paddle-wheel experiment showed:", "Mechanical work and heat are equivalent forms of energy", ["Heat is a fluid called caloric", "Entropy always increases", "Gases expand when heated"], "Falling weights turned a paddle in water and warmed it, measuring the mechanical equivalent of heat."),
    mc("history", "Who analyzed the ideal heat engine (1824) and found its efficiency depends only on the reservoir temperatures?", "Sadi Carnot", ["Lord Kelvin", "Ludwig Boltzmann", "Max Planck"], "Carnot's 'Reflections on the Motive Power of Fire' founded engine theory."),
    mc("history", "Lord Kelvin (William Thomson) is known for:", "The absolute temperature scale and a statement of the second law", ["The paddle-wheel experiment", "Statistical entropy S = k ln W", "Blackbody radiation and the quantum"], "The kelvin is named for him."),
    mc("history", "Who introduced the concept and name of entropy?", "Rudolf Clausius", ["Joseph Black", "James Joule", "Daniel Fahrenheit"], "Clausius (1865) coined 'entropy' and stated that the entropy of the universe tends to a maximum."),
    mc("history", "The equation S = k ln W, linking entropy to the number of microstates, is due to:", "Ludwig Boltzmann", ["Rudolf Clausius", "James Clerk Maxwell", "Sadi Carnot"], "It's engraved on Boltzmann's tombstone in Vienna."),
    mc("history", "Max Planck's work on blackbody radiation (1900) led to:", "Quantum theory", ["The ideal gas law", "The Carnot cycle", "The caloric theory of heat"], "Planck proposed energy comes in discrete quanta (E = hf) to explain the blackbody spectrum."),
    mc("history", "The thought experiment of a tiny being that sorts fast and slow molecules (seemingly beating the second law) is:", "Maxwell's demon", ["Carnot's engine", "Joule's paddle", "Boltzmann's brain"], "Maxwell proposed it in 1867; resolving it showed information processing has an entropy cost."),

    /* --------------------------- Device design & scoring --------------------------- */
    mc("device", "How much water does the supervisor put in the cup for the device test?", "100 mL", ["250 mL", "50 mL", "9 oz"], "100 mL of room-temperature water goes into a supervisor-provided 9 oz clear plastic cup."),
    mc("device", "The device, including the cup, must fit inside a cube of side:", "30 cm", ["20 cm", "50 cm", "65 cm"], "30 × 30 × 30 cm. The lamp hangs 40–65 cm above the table."),
    mc("device", "Which of these is NOT allowed in the device?", "A small battery-powered fan", ["Foam-board insulation", "Aluminum foil reflectors", "A clear plastic lid"], "No energy sources of any kind: no electricity, batteries or chemical reactions. The device must be purely passive."),
    ms("device", "Which materials are banned from the device? Select all that apply.", ["Fiberglass", "Mineral wool", "A commercial thermos"], ["Cardboard", "Cork"], "Hazardous materials (asbestos, mineral wool, fiberglass) and commercial thermoses, coolers or vacuum devices are banned."),
    mc("device", "Why must the device be at room temperature when impounded?", "A pre-warmed device would add heat that didn't come from the lamp", ["Cold devices crack under the lamp", "So the prediction is always zero", "So it fits in the impound box"], "The test measures heat collected from the lamp during the Heating Time only."),
    mc("device", "How are the 100 points split?", "Exam 50, temperature gain 30, prediction 20", ["Exam 30, temperature gain 50, prediction 20", "Exam 50, temperature gain 50", "Exam 40, temperature gain 40, prediction 20"], "Final = Exam + Temperature + Prediction, each scaled to the best team."),
    mc("device", "Covering the cup (without touching the water) mainly helps by:", "Cutting convective and evaporative heat loss", ["Increasing the lamp's power", "Raising the water's specific heat", "Making the cup reflect more light"], "Evaporation pulls latent heat from the water, and moving air carries heat away; a lid stops both."),
    mc("device", "Lining the area around the cup with matte black material helps because black surfaces:", "Absorb more of the lamp's radiation", ["Reflect the lamp's light onto the cup", "Insulate better than foam", "Have a higher specific heat"], "High absorptivity turns more of the incoming light into heat right next to the water."),
    mc("device", "A shiny reflective funnel around the top of the device is useful because it:", "Concentrates more of the lamp's light onto the cup", ["Absorbs heat and conducts it to the water", "Stops all convection", "Adds thermal mass"], "The bulb's light spreads out; a reflector gathers light that would miss the cup."),
    mc("device", "The prediction efficiency is PE = 1 − |actual − predicted| / actual. Predicting 40.0 °C when the actual final temperature is 38.0 °C gives a PE of:", "0.947", ["0.950", "0.053", "0.900"], "PE = 1 − |38.0 − 40.0|/38.0 = 1 − 0.0526 = 0.947."),
    tf("device", "Your temperature score depends only on your own temperature gain, not on other teams'.", false, "TS = (your gain / the highest gain) × 30, so it's scored relative to the best team."),
    mc("device", "Heavy thermal mass (like a thick metal plate) around the cup is usually a bad idea because:", "It soaks up heat slowly in the short 10–15 minute heating time", ["It reflects the lamp's light", "Metal is banned", "It increases evaporation"], "Energy spent warming the mass isn't warming the water."),

    /* ----------------------------- Blackbody radiation ----------------------------- */
    mc("blackbody", "The Stefan–Boltzmann law says the power radiated per unit area by a blackbody is proportional to:", "T⁴", ["T", "T²", "1/T"], "M = εσT⁴, with T in kelvin and σ = 5.67 × 10⁻⁸ W/(m²·K⁴)."),
    mc("blackbody", "Wien's displacement law says that as a body gets hotter, its peak emission wavelength:", "Gets shorter", ["Gets longer", "Stays the same", "Moves to the radio range"], "λ_max = b/T. Hot stars look blue; cooler ones look red."),
    mc("blackbody", "A perfect blackbody has an emissivity of:", "1", ["0", "0.5", "Any value above 1"], "Emissivity ranges from 0 (perfect reflector) to 1 (perfect absorber and emitter)."),
    mc("blackbody", "If an object's absolute temperature doubles, the power it radiates increases by a factor of:", "16", ["2", "4", "8"], "Radiated power scales with T⁴, so doubling T gives 2⁴ = 16 times the power."),
    mc("blackbody", "Room-temperature objects (about 300 K) radiate mostly in the:", "Infrared", ["Visible", "Ultraviolet", "X-ray"], "λ_max = 2.898 × 10⁻³ / 300 ≈ 9.7 µm, in the infrared."),
    tf("blackbody", "A good absorber of a given wavelength is also a good emitter of that wavelength.", true, "Kirchhoff's law of thermal radiation: at equilibrium, emissivity equals absorptivity."),

    /* ---------------------- Entropy, enthalpy & the third law ---------------------- */
    mc("entropy", "For heat Q added reversibly at constant absolute temperature T, the entropy change is:", "ΔS = Q / T", ["ΔS = Q × T", "ΔS = T / Q", "ΔS = Q − T"], "Units: J/K. Adding heat at low temperature raises entropy more than the same heat at high temperature."),
    mc("entropy", "Which process decreases the entropy of the system?", "Water freezing into ice", ["Ice melting", "A gas expanding into a vacuum", "Salt dissolving in water"], "A crystal is more ordered than a liquid, so freezing lowers the system's entropy (the surroundings' entropy rises more)."),
    mc("entropy", "Enthalpy is defined as:", "H = U + PV", ["H = U − TS", "H = Q / T", "H = mcΔT"], "ΔH equals the heat exchanged at constant pressure. U − TS is the Helmholtz free energy."),
    mc("entropy", "A reaction with ΔH < 0 is:", "Exothermic; it releases heat", ["Endothermic; it absorbs heat", "Always spontaneous", "Always non-spontaneous"], "Negative ΔH means heat flows out to the surroundings. Spontaneity also depends on entropy (ΔG = ΔH − TΔS)."),
    mc("entropy", "The third law of thermodynamics states that:", "The entropy of a perfect crystal approaches zero as T approaches 0 K", ["Energy is conserved", "Heat flows from hot to cold", "Entropy of the universe is constant"], "A consequence is that absolute zero cannot be reached in a finite number of steps."),
    tf("entropy", "The total entropy of the universe can decrease during a spontaneous process.", false, "For any spontaneous process ΔS_universe > 0. The system's entropy can fall if the surroundings' rises more."),
    mc("entropy", "Melting is endothermic but still happens on its own above 0 °C because:", "The increase in entropy outweighs the energy cost at that temperature", ["Melting releases heat", "Enthalpy decreases when ice melts", "Entropy decreases when ice melts"], "ΔG = ΔH − TΔS: above 0 °C, TΔS exceeds ΔH, so ΔG < 0."),
  ],
  generators: [
    gen("systems", "convert", "Temperature conversions", (rand) => {
      const mode = int(rand, 0, 3);
      if (mode === 0) {
        const f = pick(rand, [-40, -4, 14, 32, 50, 68, 77, 86, 98.6, 104, 212, 350, 451]);
        const c = ((f - 32) * 5) / 9;
        return { prompt: `Convert ${f} °F to degrees Celsius.`, value: c, unit: "°C", format: (v) => `${sigfig(v, 3)} °C`, tol: 0.01, distractors: [(f - 32) * 9 / 5, f * 5 / 9 - 32, (f + 32) * 5 / 9, c + 273.15], explanation: `°C = (°F − 32) × 5/9 = (${f} − 32) × 5/9 = ${sigfig(c, 3)} °C.` };
      }
      if (mode === 1) {
        const c = pick(rand, [-196, -78.5, -40, -10, 0, 15, 22, 37, 60, 100, 250]);
        const f = (c * 9) / 5 + 32;
        return { prompt: `Convert ${c} °C to degrees Fahrenheit.`, value: f, format: (v) => `${sigfig(v, 4)} °F`, tol: 0.01, distractors: [(c - 32) * 5 / 9, c * 5 / 9 + 32, (c + 32) * 9 / 5, c * 9 / 5], explanation: `°F = °C × 9/5 + 32 = ${c} × 1.8 + 32 = ${sigfig(f, 4)} °F.` };
      }
      if (mode === 2) {
        const c = pick(rand, [-196, -78.5, -40, 0, 25, 37, 100, 327, 1000]);
        const k = c + 273.15;
        return { prompt: `Convert ${c} °C to kelvin.`, value: k, unit: "K", sig: 5, tol: 0.002, distractors: [c - 273.15, c + 373.15, -c + 273.15, c * 1.8 + 273.15], explanation: `K = °C + 273.15 = ${sigfig(k, 5)} K.` };
      }
      const f = pick(rand, [-40, 0, 32, 68, 98.6, 212, 451]);
      const k = ((f - 32) * 5) / 9 + 273.15;
      return { prompt: `Convert ${f} °F to kelvin.`, value: k, unit: "K", sig: 4, tol: 0.003, distractors: [f + 273.15, (f - 32) * 5 / 9, ((f + 32) * 5) / 9 + 273.15, (f * 9) / 5 + 273.15], explanation: `First to Celsius: (${f} − 32) × 5/9 = ${sigfig(((f - 32) * 5) / 9, 4)} °C. Then K = °C + 273.15 = ${sigfig(k, 4)} K.` };
    }),
    gen("systems", "energyunits", "Energy unit conversions", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const cal = pick(rand, [150, 250, 400, 600, 900, 2000]);
        const kj = (cal * 4.184);
        return { prompt: `A snack contains ${cal} food Calories. How many kilojoules is that?`, value: kj, unit: "kJ", distractors: [cal * 4.184 / 1000, cal / 4.184, cal * 4184, cal * 1.055], explanation: `1 Calorie = 1 kcal = 4.184 kJ, so ${cal} × 4.184 = ${sigfig(kj, 3)} kJ.` };
      }
      if (mode === 1) {
        const j = pick(rand, [500, 1000, 2500, 5000, 10000, 41840]);
        const cal = j / 4.184;
        return { prompt: `Convert ${j.toLocaleString("en-US")} J to calories.`, value: cal, unit: "cal", distractors: [j * 4.184, j / 4184, j / 1055, cal * 1000], explanation: `1 cal = 4.184 J, so ${j} ÷ 4.184 = ${sigfig(cal, 3)} cal.` };
      }
      const btu = pick(rand, [5000, 8000, 10000, 12000, 18000, 24000]);
      const kw = (btu * 1055) / 3600 / 1000;
      return { prompt: `An air conditioner is rated at ${btu.toLocaleString("en-US")} BTU per hour. What is that in kilowatts? (1 BTU = 1,055 J)`, value: kw, unit: "kW", distractors: [btu * 1055 / 1000, (btu * 1055) / 60 / 1000, btu / 1055, (btu * 4.184) / 3600 / 1000], explanation: `${btu} BTU/h × 1055 J/BTU ÷ 3600 s/h = ${sigfig(kw * 1000, 4)} W = ${sigfig(kw, 3)} kW.` };
    }),
    gen("phases", "latent", "Latent heat", (rand) => {
      const m = pick(rand, [5, 10, 20, 25, 40, 50, 75, 100, 250, 500]);
      if (rand() < 0.5) {
        const q = (m * L_F) / 1000;
        return { prompt: `How much heat is needed to melt ${m} g of ice at 0 °C into water at 0 °C? (L_f = 334 J/g)`, value: q, unit: "kJ", distractors: [(m * L_V) / 1000, (m * C_WATER) / 1000, m * L_F, (m * C_ICE) / 1000], explanation: `Q = mL_f = ${m} g × 334 J/g = ${sigfig(m * L_F, 3)} J = ${sigfig(q, 3)} kJ. The temperature doesn't change during melting.` };
      }
      const q = (m * L_V) / 1000;
      return { prompt: `How much heat is needed to boil ${m} g of water at 100 °C into steam at 100 °C? (L_v = 2,260 J/g)`, value: q, unit: "kJ", distractors: [(m * L_F) / 1000, (m * C_WATER * 100) / 1000, m * L_V, ((m * L_V) / 1000) * 4.18], explanation: `Q = mL_v = ${m} g × 2,260 J/g = ${sigfig(m * L_V, 3)} J = ${sigfig(q, 3)} kJ.` };
    }),
    gen("phases", "heatingcurve", "Heating curve (multi-step)", (rand) => {
      const m = pick(rand, [10, 20, 25, 50, 100]);
      const t0 = -pick(rand, [5, 10, 15, 20, 25]);
      const t1 = pick(rand, [10, 20, 25, 37, 50, 80]);
      const q1 = m * C_ICE * -t0;
      const q2 = m * L_F;
      const q3 = m * C_WATER * t1;
      const q = (q1 + q2 + q3) / 1000;
      return {
        prompt: `How much heat turns ${m} g of ice at −${-t0} °C into liquid water at ${t1} °C? (c_ice = 2.09 J/(g·°C), L_f = 334 J/g, c_water = 4.18 J/(g·°C))`,
        value: q,
        unit: "kJ",
        distractors: [(q1 + q3) / 1000, (m * C_WATER * (t1 - t0)) / 1000, (q2 + q3) / 1000, (q1 + q2) / 1000],
        explanation: `Three steps: warm the ice ${m} × 2.09 × ${-t0} = ${sigfig(q1, 3)} J; melt it ${m} × 334 = ${sigfig(q2, 3)} J; warm the water ${m} × 4.18 × ${t1} = ${sigfig(q3, 3)} J. Total = ${sigfig(q * 1000, 3)} J = ${sigfig(q, 3)} kJ.`,
      };
    }),
    gen("gas", "pvnrt", "Ideal gas law", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const n = pick(rand, [0.25, 0.5, 1, 1.5, 2, 3]);
        const tc = pick(rand, [0, 20, 25, 37, 100]);
        const vl = pick(rand, [5, 10, 12.5, 20, 25, 50]);
        const p = (n * R * (tc + 273.15)) / (vl / 1000) / 1000;
        return { prompt: `${n} mol of an ideal gas at ${tc} °C occupies ${vl} L. What is its pressure in kPa?`, value: p, unit: "kPa", distractors: [(n * R * tc) / (vl / 1000) / 1000, (n * R * (tc + 273.15)) / vl, p * 1000, (n * 0.08206 * (tc + 273.15)) / vl], explanation: `P = nRT/V = ${n} × 8.314 × ${sigfig(tc + 273.15, 5)} ÷ ${vl / 1000} m³ = ${sigfig(p * 1000, 3)} Pa = ${sigfig(p, 3)} kPa.` };
      }
      if (mode === 1) {
        const pk = pick(rand, [101.3, 150, 200, 250, 500]);
        const vl = pick(rand, [2, 5, 10, 22.4, 30]);
        const tc = pick(rand, [0, 25, 50, 100, 200]);
        const n = (pk * 1000 * (vl / 1000)) / (R * (tc + 273.15));
        return { prompt: `How many moles of gas are in a ${vl} L container at ${pk} kPa and ${tc} °C?`, value: n, unit: "mol", distractors: [(pk * vl) / (R * (tc + 273.15)) / 1000, (pk * 1000 * (vl / 1000)) / (R * Math.max(tc, 1)), n * 1000, (pk * vl) / (R * (tc + 273.15))], explanation: `n = PV/RT = (${pk * 1000} Pa)(${vl / 1000} m³) ÷ (8.314 × ${sigfig(tc + 273.15, 5)} K) = ${sigfig(n, 3)} mol.` };
      }
      const n = pick(rand, [0.5, 1, 2, 4]);
      const tc = pick(rand, [-20, 0, 25, 50, 150]);
      const pk = pick(rand, [50, 101.3, 200, 300]);
      const vl = ((n * R * (tc + 273.15)) / (pk * 1000)) * 1000;
      return { prompt: `What volume (in liters) do ${n} mol of an ideal gas occupy at ${tc} °C and ${pk} kPa?`, value: vl, unit: "L", distractors: [(n * R * (tc + 273.15)) / pk / 1000, (n * R * Math.abs(tc || 1)) / pk, vl * 1000, n * 22.4], explanation: `V = nRT/P = ${n} × 8.314 × ${sigfig(tc + 273.15, 5)} ÷ ${pk * 1000} Pa = ${sigfig(vl / 1000, 3)} m³ = ${sigfig(vl, 3)} L.` };
    }),
    gen("gas", "combined", "Combined gas law", (rand) => {
      const p1 = pick(rand, [100, 101.3, 120, 150, 200]);
      const v1 = pick(rand, [1, 2, 2.5, 4, 5, 10]);
      const t1c = pick(rand, [0, 20, 25, 27]);
      const p2 = pick(rand, [80, 100, 150, 250, 300, 400]);
      const t2c = pick(rand, [-50, 0, 50, 100, 127, 227]);
      if (p2 === p1 && t2c === t1c) return { prompt: `A gas at ${p1} kPa and ${t1c} °C occupies ${v1} L. Its absolute temperature doubles at constant pressure. What is the new volume?`, value: v1 * 2, unit: "L", distractors: [v1 / 2, v1 * 4, v1], explanation: `Charles's law: V ∝ T (kelvin), so doubling T doubles V to ${v1 * 2} L.` };
      const v2 = (p1 * v1 * (t2c + 273.15)) / ((t1c + 273.15) * p2);
      return {
        prompt: `A gas occupies ${v1} L at ${p1} kPa and ${t1c} °C. What volume does it occupy at ${p2} kPa and ${t2c} °C?`,
        value: v2,
        unit: "L",
        distractors: [(p2 * v1 * (t2c + 273.15)) / ((t1c + 273.15) * p1), (p1 * v1 * (t1c + 273.15)) / ((t2c + 273.15) * p2), t1c && t2c > 0 ? (p1 * v1 * t2c) / (t1c * p2) : v1 * 2, (p1 * v1) / p2],
        explanation: `P₁V₁/T₁ = P₂V₂/T₂ → V₂ = V₁ × (P₁/P₂) × (T₂/T₁) = ${v1} × (${p1}/${p2}) × (${sigfig(t2c + 273.15, 5)}/${sigfig(t1c + 273.15, 5)}) = ${sigfig(v2, 3)} L. Temperatures must be in kelvin.`,
      };
    }),
    gen("transfer", "fourier", "Conduction through a wall (Fourier's law)", (rand) => {
      const [mat, k] = pick(rand, [["glass", 0.8], ["brick", 0.6], ["wood", 0.12], ["polystyrene foam", 0.033], ["concrete", 1.0], ["copper", 400], ["aluminum", 205]] as const);
      const area = pick(rand, [0.5, 1, 1.5, 2, 4, 10]);
      const lcm = k > 50 ? pick(rand, [1, 2, 5, 10]) : pick(rand, [0.4, 0.5, 1, 2, 5, 10, 20]);
      const dt = pick(rand, [5, 10, 15, 20, 25, 30, 40]);
      const rate = (k * area * dt) / (lcm / 100);
      return {
        prompt: `Heat flows through a ${lcm} cm thick slab of ${mat} (k = ${k} W/(m·K)) with an area of ${area} m². One side is ${dt} °C warmer than the other. What is the rate of heat flow?`,
        value: rate,
        unit: "W",
        distractors: [(k * area * dt) / lcm, (k * area * (dt + 273)) / (lcm / 100), (k * dt) / (lcm / 100), (k * area * dt * lcm) / 100],
        explanation: `Q/t = kAΔT/L = ${k} × ${area} × ${dt} ÷ ${lcm / 100} m = ${sigfig(rate, 3)} W. (A temperature difference in °C equals one in K.)`,
      };
    }),
    gen("calorimetry", "mcdt", "Q = mcΔT", (rand) => {
      const [mat, c] = pick(rand, [["water", 4.18], ["aluminum", 0.897], ["copper", 0.385], ["iron", 0.449], ["glass", 0.84], ["ethanol", 2.44]] as const);
      const m = pick(rand, [25, 50, 100, 150, 200, 250, 500]);
      const t1 = round(pick(rand, [18, 20, 21.5, 22, 25]), 1);
      const dt = pick(rand, [5, 10, 12.5, 15, 18, 23, 30, 45]);
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const q = m * c * dt;
        return { prompt: `How much heat raises ${m} g of ${mat} (c = ${c} J/(g·°C)) from ${t1} °C to ${round(t1 + dt, 1)} °C?`, value: q, unit: "J", distractors: [m * c * (t1 + dt), m * dt / c, c * dt, m * C_WATER * dt === q ? q * 2 : m * C_WATER * dt], explanation: `Q = mcΔT = ${m} × ${c} × ${dt} = ${sigfig(q, 3)} J.` };
      }
      if (mode === 1) {
        const q = round(m * c * dt, 0);
        const d = q / (m * c);
        return { prompt: `${q.toLocaleString("en-US")} J of heat is added to ${m} g of ${mat} (c = ${c} J/(g·°C)) at ${t1} °C. What is its final temperature?`, value: t1 + d, format: deg, distractors: [d, t1 + q / m, t1 + q / (m * C_WATER) === t1 + d ? t1 + d * 2 : t1 + q / (m * C_WATER), t1 - d], explanation: `ΔT = Q/(mc) = ${q} ÷ (${m} × ${c}) = ${sigfig(d, 3)} °C, so T = ${t1} + ${sigfig(d, 3)} = ${sigfig(t1 + d, 3)} °C.` };
      }
      const q = m * c * dt;
      return { prompt: `${sigfig(q, 3)} J raises the temperature of ${m} g of a metal by ${dt} °C. What is its specific heat?`, value: q / (m * dt), unit: "J/(g·°C)", distractors: [(m * dt) / q, q / m, q / dt / 1000 + 0.1, (q * dt) / m / 100], explanation: `c = Q/(mΔT) = ${sigfig(q, 3)} ÷ (${m} × ${dt}) = ${sigfig(q / (m * dt), 3)} J/(g·°C)${c !== 4.18 ? ` (that's ${mat})` : ""}.` };
    }),
    gen("calorimetry", "mixing", "Calorimetry: final temperature", (rand) => {
      const [mat, c] = pick(rand, [["copper", 0.385], ["aluminum", 0.897], ["iron", 0.449], ["lead", 0.128], ["water", 4.18]] as const);
      const m1 = pick(rand, [20, 50, 75, 100, 150, 200]);
      const t1 = pick(rand, [60, 80, 90, 95, 100]);
      const m2 = pick(rand, [50, 100, 150, 200, 250]);
      const t2 = pick(rand, [15, 18, 20, 22, 25]);
      const tf_ = (m1 * c * t1 + m2 * C_WATER * t2) / (m1 * c + m2 * C_WATER);
      return {
        prompt: `${m1} g of ${mat === "water" ? "hot water" : mat} (c = ${c} J/(g·°C)) at ${t1} °C is added to ${m2} g of water at ${t2} °C in an insulated cup. What is the final temperature?`,
        value: tf_,
        format: deg,
        tol: 0.01,
        distractors: [(t1 + t2) / 2, (m1 * t1 + m2 * t2) / (m1 + m2), (m1 * c * t1 + m2 * t2) / (m1 * c + m2), t2 + (t1 - t2) * 0.5 * (m1 / (m1 + m2))],
        explanation: `Heat lost = heat gained: ${m1}(${c})(${t1} − T) = ${m2}(4.18)(T − ${t2}). Solve: T = (m₁c₁T₁ + m₂c₂T₂)/(m₁c₁ + m₂c₂) = ${sigfig(tf_, 3)} °C. It's not the simple average because the heat capacities differ.`,
      };
    }),
    gen("laws", "firstlaw", "First law: ΔU = Q − W", (rand) => {
      const q = pick(rand, [-500, -250, 150, 200, 300, 450, 600, 800, 1200]);
      const w = pick(rand, [-300, -150, 50, 100, 200, 250, 400]);
      const du = q - w;
      const qText = q >= 0 ? `absorbs ${q} J of heat` : `releases ${-q} J of heat`;
      const wText = w >= 0 ? `does ${w} J of work on its surroundings` : `has ${-w} J of work done on it`;
      return {
        prompt: `A gas ${qText} and ${wText}. What is the change in its internal energy, ΔU?`,
        value: du,
        unit: "J",
        format: (v) => `${v < 0 ? "−" : v > 0 ? "+" : ""}${sigfig(Math.abs(v), 3)} J`,
        distractors: [q + w, w - q, -(q - w) === du ? du + 100 : -(q - w), Math.abs(q) + Math.abs(w)],
        explanation: `ΔU = Q − W, with Q positive when heat enters and W positive when the gas does work. Q = ${q} J, W = ${w} J, so ΔU = ${q} − (${w}) = ${du} J.`,
      };
    }),
    gen("laws", "pdv", "Work at constant pressure", (rand) => {
      const p = pick(rand, [100, 101.3, 150, 200, 250, 500]);
      const v1 = pick(rand, [1, 2, 2.5, 3, 5]);
      const dv = pick(rand, [0.5, 1, 1.5, 2, 3, 4]);
      const w = p * 1000 * (dv / 1000);
      return {
        prompt: `A gas expands at a constant pressure of ${p} kPa from ${v1} L to ${v1 + dv} L. How much work does it do?`,
        value: w,
        unit: "J",
        distractors: [p * dv * 1000, p * (v1 + dv), p * dv / 1000, p * 1000 * ((v1 + dv) / 1000)],
        explanation: `W = PΔV = ${p * 1000} Pa × ${dv / 1000} m³ = ${sigfig(w, 3)} J. Convert L to m³ (1 L = 10⁻³ m³).`,
      };
    }),
    gen("engines", "carnot", "Carnot efficiency", (rand) => {
      const celsius = rand() < 0.5;
      const th = pick(rand, celsius ? [100, 150, 227, 300, 400, 527, 600] : [400, 450, 500, 600, 750, 800, 1000]);
      const tc = pick(rand, celsius ? [0, 20, 25, 27, 50] : [273, 290, 300, 310, 350]);
      const thk = celsius ? th + 273.15 : th;
      const tck = celsius ? tc + 273.15 : tc;
      const e = (1 - tck / thk) * 100;
      return {
        prompt: `What is the maximum (Carnot) efficiency of a heat engine running between ${th} ${celsius ? "°C" : "K"} and ${tc} ${celsius ? "°C" : "K"}?`,
        value: e,
        unit: "%",
        distractors: celsius ? [(1 - tc / th) * 100, (tck / thk) * 100, (1 - tc / thk) * 100] : [(tc / th) * 100, (1 - th / tc) * -10, ((th - tc) / tc) * 100],
        explanation: `e = 1 − T_cold/T_hot in kelvin: 1 − ${sigfig(tck, 5)}/${sigfig(thk, 5)} = ${sigfig(e / 100, 3)} = ${sigfig(e, 3)}%.${celsius ? " Using Celsius directly is the classic mistake." : ""}`,
      };
    }),
    gen("engines", "efficiency", "Engine efficiency and heat flows", (rand) => {
      const qh = pick(rand, [500, 800, 1000, 1200, 2000, 2500, 5000]);
      const eff = pick(rand, [0.15, 0.2, 0.25, 0.3, 0.35, 0.4]);
      const w = qh * eff;
      const qc = qh - w;
      const mode = int(rand, 0, 2);
      if (mode === 0) return { prompt: `An engine takes in ${qh} J from a hot reservoir and exhausts ${qc} J to a cold one each cycle. What is its efficiency?`, value: eff * 100, unit: "%", distractors: [(qc / qh) * 100, (qh / qc) * 100 - 100 + 3, (w / qc) * 100], explanation: `W = Q_hot − Q_cold = ${qh} − ${qc} = ${w} J. e = W/Q_hot = ${w}/${qh} = ${sigfig(eff * 100, 3)}%.` };
      if (mode === 1) return { prompt: `An engine with ${eff * 100}% efficiency takes in ${qh} J of heat per cycle. How much heat does it exhaust?`, value: qc, unit: "J", distractors: [w, qh, qh + w], explanation: `W = e × Q_hot = ${w} J. Q_cold = Q_hot − W = ${qh} − ${w} = ${qc} J.` };
      const cop = pick(rand, [2, 2.5, 3, 3.5, 4, 5]);
      const win = pick(rand, [100, 200, 250, 400, 500]);
      return { prompt: `A refrigerator with a coefficient of performance of ${cop} uses ${win} J of work. How much heat does it remove from the cold interior?`, value: cop * win, unit: "J", distractors: [win / cop, cop * win + win, win * (cop - 1)], explanation: `COP = Q_cold/W, so Q_cold = ${cop} × ${win} = ${cop * win} J. (It dumps Q_cold + W = ${cop * win + win} J into the room.)` };
    }),
    gen("device", "prediction", "Prediction score (PE)", (rand) => {
      const start = round(pick(rand, [19, 20, 20.5, 21, 21.5, 22, 23]), 1);
      const gain = round(pick(rand, [8, 10, 12.5, 14, 15.5, 18, 20, 22.5, 25]), 1);
      const actual = round(start + gain, 1);
      const off = round(pick(rand, [-4, -3, -2.5, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 3, 4.5]), 1);
      const pred = round(actual + off, 1);
      const pe = 1 - Math.abs(actual - pred) / actual;
      return {
        prompt: `The water started at ${start.toFixed(1)} °C and finished at ${actual.toFixed(1)} °C. Your team predicted a final temperature of ${pred.toFixed(1)} °C. What is your prediction efficiency, PE = 1 − |actual − predicted| / actual?`,
        value: pe,
        sig: 3,
        tol: 0.002,
        format: (v) => v.toFixed(3),
        distractors: [1 - Math.abs(actual - pred) / pred, 1 - Math.abs(actual - pred) / gain, Math.abs(actual - pred) / actual],
        explanation: `PE = 1 − |${actual.toFixed(1)} − ${pred.toFixed(1)}| / ${actual.toFixed(1)} = 1 − ${Math.abs(off).toFixed(1)}/${actual.toFixed(1)} = ${pe.toFixed(3)}. The denominator is the actual final temperature, not the gain.`,
      };
    }),
    gen("device", "model", "Device energy model", (rand) => {
      const watts = pick(rand, [100, 125]);
      const eff = pick(rand, [0.05, 0.08, 0.1, 0.12, 0.15, 0.18, 0.2]);
      const min = pick(rand, [10, 12, 15]);
      const q = watts * eff * min * 60;
      const dt = q / (100 * C_WATER);
      if (rand() < 0.5) return { prompt: `A device captures ${Math.round(eff * 100)}% of a ${watts} W lamp's output into 100 g of water for ${min} minutes. Ignoring other losses, about how much does the water's temperature rise?`, value: dt, unit: "°C", format: deg, distractors: [q / 100, (watts * eff * min) / (100 * C_WATER), (watts * min * 60) / (100 * C_WATER), dt / 4.18], explanation: `Q = ${eff} × ${watts} W × ${min * 60} s = ${sigfig(q, 3)} J. ΔT = Q/(mc) = ${sigfig(q, 3)} ÷ (100 × 4.18) = ${sigfig(dt, 3)} °C.` };
      const rise = round(dt, 1);
      const e2 = ((100 * C_WATER * rise) / (watts * min * 60)) * 100;
      return { prompt: `In testing under a ${watts} W lamp for ${min} minutes, your device warmed 100 g of water by ${rise} °C. What fraction of the lamp's energy ended up in the water?`, value: e2, unit: "%", distractors: [(rise / watts) * 100, ((100 * C_WATER * rise) / (watts * min)) * 100 / 60 / 10, ((100 * rise) / (watts * min * 60)) * 100], explanation: `Energy into water = 100 g × 4.18 × ${rise} = ${sigfig(100 * C_WATER * rise, 3)} J. Lamp output = ${watts} × ${min * 60} = ${watts * min * 60} J. Fraction = ${sigfig(e2, 3)}%.` };
    }),
    gen("blackbody", "stefan", "Stefan–Boltzmann law", (rand) => {
      if (rand() < 0.5) {
        const t1 = pick(rand, [300, 400, 500, 600, 1000, 3000]);
        const f = pick(rand, [1.5, 2, 3, 0.5]);
        const ratio = f ** 4;
        return { prompt: `An object at ${t1} K is heated (or cooled) to ${sigfig(t1 * f, 4)} K. By what factor does the power it radiates change?`, value: ratio, format: (v) => `${sigfig(v, 3)}×`, distractors: [f, f * f, f ** 3, 4 * f], explanation: `P ∝ T⁴, so the factor is (${sigfig(t1 * f, 4)}/${t1})⁴ = ${f}⁴ = ${sigfig(ratio, 3)}.` };
      }
      const t = pick(rand, [300, 310, 373, 500, 800, 1000, 1500, 2800]);
      const e = pick(rand, [0.1, 0.5, 0.8, 0.9, 0.95, 1]);
      const a = pick(rand, [0.01, 0.05, 0.1, 0.5, 1, 2]);
      const p = e * SIGMA * a * t ** 4;
      return { prompt: `How much power does a surface of area ${a} m², emissivity ${e} and temperature ${t} K radiate? (σ = 5.67 × 10⁻⁸ W/(m²·K⁴))`, value: p, unit: "W", distractors: [SIGMA * a * t ** 4 * (e === 1 ? 2 : 1), e * SIGMA * a * (t - 273) ** 4, e * SIGMA * a * t ** 2, e * SIGMA * t ** 4], explanation: `P = εσAT⁴ = ${e} × 5.67 × 10⁻⁸ × ${a} × ${t}⁴ = ${sigfig(p, 3)} W.` };
    }),
    gen("blackbody", "wien", "Wien's displacement law", (rand) => {
      if (rand() < 0.5) {
        const [what, t] = pick(rand, [["the Sun's surface", 5778], ["a human body", 310], ["a heat-lamp filament", 2700], ["a red dwarf star", 3200], ["a hot stove burner", 900], ["the cosmic microwave background", 2.725], ["Sirius A", 9940]] as const);
        const lam = (WIEN / t) * 1e9;
        return { prompt: `Treating it as a blackbody, at what wavelength does ${what} (${t} K) emit most strongly, in nanometers? (b = 2.898 × 10⁻³ m·K)`, value: lam, unit: "nm", distractors: [(WIEN * t) * 1e9 / 1e6, lam / 1000, (WIEN / (t + 273)) * 1e9, lam * 2], explanation: `λ_max = b/T = 2.898 × 10⁻³ ÷ ${t} = ${sigfig(lam / 1e9, 3)} m = ${sigfig(lam, 3)} nm.` };
      }
      const lam = pick(rand, [300, 400, 450, 500, 550, 700, 1000, 2000, 10000]);
      const t = WIEN / (lam * 1e-9);
      return { prompt: `A star's spectrum peaks at ${lam.toLocaleString("en-US")} nm. What is its approximate surface temperature?`, value: t, unit: "K", distractors: [WIEN * lam, t - 273.15 === t ? t * 2 : t / 1000 + 300, (lam * 1e-9) / WIEN, t * 2], explanation: `T = b/λ_max = 2.898 × 10⁻³ m·K ÷ ${lam} × 10⁻⁹ m = ${sigfig(t, 3)} K.` };
    }),
    gen("entropy", "dsqt", "Entropy change ΔS = Q/T", (rand) => {
      const m = pick(rand, [10, 25, 50, 100, 200, 500]);
      if (rand() < 0.5) {
        const ds = (m * L_F) / 273.15;
        return { prompt: `What is the entropy change when ${m} g of ice melts at 0 °C? (L_f = 334 J/g)`, value: ds, unit: "J/K", distractors: [m * L_F, (m * L_F) / 1, (m * L_F * 273.15) / 1e5, (m * L_V) / 273.15], explanation: `ΔS = Q/T = (${m} × 334) J ÷ 273.15 K = ${sigfig(ds, 3)} J/K. Using 0 °C as T would divide by zero — always use kelvin.` };
      }
      const ds = (m * L_V) / 373.15;
      return { prompt: `What is the entropy change when ${m} g of water boils at 100 °C? (L_v = 2,260 J/g)`, value: ds, unit: "J/K", distractors: [(m * L_V) / 100, (m * L_F) / 373.15, m * L_V, (m * L_V) / 273.15], explanation: `ΔS = Q/T = (${m} × 2,260) J ÷ 373.15 K = ${sigfig(ds, 3)} J/K.` };
    }),
  ],
});
