// Chemistry Lab, 2027 Division C: gases and kinetics (scored half and half).
// Scope follows content/guides/chemistry-lab.md. State/National add the extra
// ions, rate laws, integrated rate laws, Arrhenius and mechanisms.
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, num, tf } from "../author.ts";
import { int, pick, round } from "../rng.ts";
import { sigfig, superscript } from "../format.ts";

const R_ATM = 0.08206;
const R_J = 8.314;
const VP: Record<number, number> = { 20: 17.5, 21: 18.7, 22: 19.8, 23: 21.1, 24: 22.4, 25: 23.8, 26: 25.2 };
const GASES = [
  ["He", 4.003],
  ["Ne", 20.18],
  ["Ar", 39.95],
  ["H₂", 2.016],
  ["N₂", 28.02],
  ["O₂", 32.0],
  ["CO₂", 44.01],
  ["CH₄", 16.04],
  ["NH₃", 17.03],
  ["HCl", 36.46],
  ["SO₂", 64.07],
  ["Cl₂", 70.9],
] as const;

const sci = (x: number, sig = 3) => sigfig(x, sig);

export default defineBank({
  event: "chemistry-lab",
  name: "Chemistry Lab",
  blurb: "Gases and kinetics, split evenly: gas laws, gas collection over water, greenhouse gases and ozone, reaction rates and rate labs. State and National add rate laws, half-lives, Arrhenius and mechanisms.",
  topics: [
    { slug: "tools", group: "Lab essentials", label: "Ions, stoichiometry & sig figs" },
    { slug: "ions2", group: "Lab essentials", label: "Oxyanions & transition-metal ions", level: 2 },
    { slug: "kmt", group: "Gases", label: "Kinetic molecular theory & real gases" },
    { slug: "gaslaws", group: "Gases", label: "Boyle, Charles, Gay-Lussac & combined laws" },
    { slug: "idealgas", group: "Gases", label: "Ideal gas law, molar mass & density" },
    { slug: "dalton", group: "Gases", label: "Dalton's & Graham's laws, gas over water" },
    { slug: "gaslabs", group: "Gases", label: "Gas labs & sources of error" },
    { slug: "atmosphere", group: "Gases", label: "Greenhouse gases & ozone" },
    { slug: "rates", group: "Kinetics", label: "Reaction rates & collision theory" },
    { slug: "ratelabs", group: "Kinetics", label: "Rate labs & data analysis" },
    { slug: "ratelaws", group: "Kinetics", label: "Rate laws & initial rates", level: 2 },
    { slug: "integrated", group: "Kinetics", label: "Integrated rate laws & half-life", level: 2 },
    { slug: "arrhenius", group: "Kinetics", label: "Activation energy & Arrhenius", level: 2 },
    { slug: "mechanisms", group: "Kinetics", label: "Reaction mechanisms", level: 2 },
  ],
  questions: [
    /* ----------------------- Ions, stoichiometry & sig figs ----------------------- */
    mc("tools", "What is the formula of the ammonium ion?", "NH₄⁺", ["NH₃", "NH₄⁻", "NH₂⁻"], "Ammonium is NH₄⁺; ammonia (NH₃) is the neutral molecule."),
    mc("tools", "What is the formula of the carbonate ion?", "CO₃²⁻", ["HCO₃⁻", "CO₂²⁻", "C₂O₄²⁻"], "Carbonate CO₃²⁻; bicarbonate (hydrogen carbonate) HCO₃⁻; oxalate C₂O₄²⁻."),
    mc("tools", "What is the formula of the phosphate ion?", "PO₄³⁻", ["PO₃³⁻", "PO₄²⁻", "P₂O₇⁴⁻"], "Phosphate is PO₄³⁻; phosphite is PO₃³⁻."),
    mc("tools", "Which formula is calcium nitrate?", "Ca(NO₃)₂", ["CaNO₃", "Ca₂NO₃", "Ca(NO₂)₂"], "Ca²⁺ needs two NO₃⁻ to balance its charge. Ca(NO₂)₂ is calcium nitrite."),
    mc("tools", "The acetate ion is:", "C₂H₃O₂⁻", ["CH₃O⁻", "C₂H₅O⁻", "HCOO⁻"], "Acetate (CH₃COO⁻) can also be written C₂H₃O₂⁻. HCOO⁻ is formate."),
    mc("tools", "Percent yield is:", "Actual yield ÷ theoretical yield × 100%", ["Theoretical yield ÷ actual yield × 100%", "Mass of reactants ÷ mass of products × 100%", "Moles of limiting reagent × 100%"], "Percent yield compares what you got with what the stoichiometry says you could get."),
    mc("tools", "The limiting reagent is the reactant that:", "Runs out first and so sets the amount of product", ["Has the smallest mass", "Has the smallest coefficient", "Is left over at the end"], "Compare moles available ÷ coefficient for each reactant; the smallest ratio limits the reaction."),
    mc("tools", "A 100 mL graduated cylinder is marked every 1 mL. To how many decimal places should you read it?", "One (e.g., 43.6 mL)", ["None (e.g., 44 mL)", "Two (e.g., 43.62 mL)", "Three (e.g., 43.621 mL)"], "Read to one estimated digit beyond the smallest marking."),
    mc("tools", "How should you read the volume of water in a graduated cylinder?", "At the bottom of the meniscus, at eye level", ["At the top of the meniscus, from above", "At the edge where water touches the glass", "At the bottom of the meniscus, from below"], "Water's meniscus curves down; read its lowest point with your eye level with it to avoid parallax."),
    mc("tools", "How many significant figures does 0.004050 have?", "4", ["3", "6", "7"], "Leading zeros don't count; the zero between 4 and 5 and the trailing zero after the decimal do: 4, 0, 5, 0."),
    mc("tools", "12.11 + 18.0 + 1.013 should be reported as:", "31.1", ["31.123", "31.12", "31"], "Addition keeps the fewest decimal places (18.0 has one): 31.123 → 31.1."),
    mc("tools", "4.56 × 1.4 should be reported as:", "6.4", ["6.38", "6.384", "6"], "Multiplication keeps the fewest significant figures (1.4 has two)."),
    num("tools", "How many milliliters of 6.0 M HCl are needed to make 250 mL of 1.5 M HCl?", 62.5, { unit: "mL", distractors: ["1000 mL", "40 mL", "16 mL"] }, "M₁V₁ = M₂V₂: V₁ = (1.5 × 250)/6.0 = 62.5 mL (then dilute to 250 mL, adding acid to water)."),
    mc("tools", "In Mg + 2HCl → MgCl₂ + H₂, 0.0100 mol Mg reacts with excess HCl. How many moles of H₂ form?", "0.0100 mol", ["0.0200 mol", "0.00500 mol", "0.0400 mol"], "The ratio Mg : H₂ is 1 : 1."),

    /* ----------------------- Oxyanions & transition metals ----------------------- */
    mc("ions2", "Which is the chlorite ion?", "ClO₂⁻", ["ClO⁻", "ClO₃⁻", "ClO₄⁻"], "hypochlorite ClO⁻, chlorite ClO₂⁻, chlorate ClO₃⁻, perchlorate ClO₄⁻."),
    mc("ions2", "Which is the perchlorate ion?", "ClO₄⁻", ["ClO₃⁻", "ClO₂⁻", "ClO⁻"], "'Per-…-ate' has one more oxygen than '-ate' (chlorate ClO₃⁻)."),
    mc("ions2", "Which is the hypochlorite ion (the active ingredient in bleach)?", "ClO⁻", ["ClO₂⁻", "Cl⁻", "ClO₃⁻"], "'Hypo-…-ite' has one fewer oxygen than '-ite' (chlorite ClO₂⁻)."),
    mc("ions2", "What is the formula of the dichromate ion?", "Cr₂O₇²⁻", ["CrO₄²⁻", "Cr₂O₄²⁻", "CrO₃⁻"], "Dichromate (orange) Cr₂O₇²⁻; chromate (yellow) CrO₄²⁻."),
    mc("ions2", "What is the formula of the permanganate ion?", "MnO₄⁻", ["MnO₄²⁻", "MnO₂⁻", "Mn₂O₇²⁻"], "Permanganate is the deep-purple MnO₄⁻. MnO₄²⁻ is manganate."),
    mc("ions2", "What is the formula of the thiocyanate ion?", "SCN⁻", ["CN⁻", "OCN⁻", "S₂O₃²⁻"], "Thiocyanate SCN⁻ forms the blood-red FeSCN²⁺ complex with Fe³⁺. S₂O₃²⁻ is thiosulfate."),
    mc("ions2", "The peroxide ion is:", "O₂²⁻", ["O²⁻", "O₂⁻", "OH⁻"], "Peroxide O₂²⁻ (as in H₂O₂); oxide O²⁻; superoxide O₂⁻."),
    mc("ions2", "What is the formula of iron(III) sulfate?", "Fe₂(SO₄)₃", ["FeSO₄", "Fe₃(SO₄)₂", "Fe(SO₄)₃"], "Fe³⁺ and SO₄²⁻: two irons (+6) balance three sulfates (−6)."),
    mc("ions2", "Which name matches SO₃²⁻?", "Sulfite", ["Sulfate", "Sulfide", "Thiosulfate"], "Sulfite SO₃²⁻, sulfate SO₄²⁻, sulfide S²⁻, thiosulfate S₂O₃²⁻."),
    mc("ions2", "CuCl is named:", "Copper(I) chloride", ["Copper(II) chloride", "Copper chloride(I)", "Cupric chloride"], "Chloride is −1, so copper is +1. Cupric is the old name for Cu²⁺; cuprous is Cu⁺."),

    /* ----------------------- Kinetic molecular theory ----------------------- */
    mc("kmt", "According to kinetic molecular theory, the average kinetic energy of gas particles is proportional to:", "The absolute (kelvin) temperature", ["The pressure", "The molar mass", "The volume"], "KE_avg = (3/2)kT. At the same temperature, all gases have the same average kinetic energy."),
    mc("kmt", "At the same temperature, how do the average speeds of H₂ and O₂ molecules compare?", "H₂ molecules move faster", ["O₂ molecules move faster", "They are the same", "It depends on the pressure"], "Same average KE = ½mv², so lighter molecules move faster (by √(32/2) = 4 times for H₂ vs O₂)."),
    mc("kmt", "Real gases behave least ideally at:", "High pressure and low temperature", ["Low pressure and high temperature", "High pressure and high temperature", "Low pressure and low temperature"], "Squeezed together, molecules' own volume matters; when slow (cold), their attractions matter."),
    mc("kmt", "In the van der Waals equation, the constant 'a' corrects for:", "Attractions between molecules", ["The volume of the molecules", "The molar mass", "The temperature"], "'a' is larger for polar or large, polarizable molecules; 'b' corrects for molecular volume."),
    mc("kmt", "Which gas would have the largest van der Waals 'a' constant?", "H₂O", ["He", "H₂", "Ne"], "Water's strong hydrogen bonding gives the strongest attractions."),
    ms("kmt", "Which are assumptions of an ideal gas? Select all that apply.", ["Particles have negligible volume", "Collisions are perfectly elastic", "There are no attractions between particles"], ["Particles all move at the same speed", "Heavier particles have more kinetic energy at the same temperature"], "Speeds follow a distribution (Maxwell–Boltzmann), and at a given temperature every gas has the same average kinetic energy."),
    tf("kmt", "Gas pressure comes from gas particles colliding with the walls of their container.", true, "Each collision transfers momentum; the total force per area is the pressure."),

    /* ------------------------------- Gas laws ------------------------------- */
    mc("gaslaws", "A graph of pressure versus 1/volume for a gas at constant temperature is:", "A straight line through the origin", ["A hyperbola", "A horizontal line", "An exponential curve"], "Boyle's law P = k(1/V). Plotting P vs V gives a hyperbola instead."),
    mc("gaslaws", "Extrapolating a gas's volume-versus-temperature (°C) line to zero volume gives approximately:", "−273 °C", ["0 °C", "−100 °C", "−459 °C"], "That's absolute zero. (−459 is absolute zero in °F.)"),
    mc("gaslaws", "Which law relates pressure and temperature at constant volume?", "Gay-Lussac's law", ["Boyle's law", "Charles's law", "Avogadro's law"], "P₁/T₁ = P₂/T₂ (kelvin)."),
    mc("gaslaws", "Avogadro's law says that at the same temperature and pressure:", "Equal volumes of gases contain equal numbers of moles", ["Equal masses of gases have equal volumes", "All gases have the same density", "Lighter gases fill larger volumes"], "V ∝ n at constant P and T, whatever the gas."),
    mc("gaslaws", "1 atm equals:", "760 mmHg = 101.325 kPa", ["760 kPa = 101.325 mmHg", "1 kPa = 760 torr", "14.7 kPa = 1 bar"], "1 atm = 760 mmHg = 760 torr = 101.325 kPa = 14.7 psi."),
    tf("gaslaws", "At constant pressure, a gas heated from 100 K to 200 K doubles in volume.", true, "Charles's law: V ∝ T in kelvin, and 200 K is twice 100 K."),
    num("gaslaws", "A gas at 2.00 atm and 300 K is heated to 450 K at constant volume. What is its new pressure?", 3.0, { unit: "atm", display: "3.00", distractors: ["1.33 atm", "4.50 atm", "2.00 atm"] }, "Gay-Lussac: P₂ = P₁ × T₂/T₁ = 2.00 × 450/300 = 3.00 atm."),

    /* ---------------------- Ideal gas law, molar mass & density ---------------------- */
    mc("idealgas", "Which R value goes with pressure in atm and volume in liters?", "0.08206 L·atm/(mol·K)", ["8.314 L·atm/(mol·K)", "62.36 L·atm/(mol·K)", "1.987 L·atm/(mol·K)"], "8.314 is J/(mol·K) = L·kPa/(mol·K); 62.36 is L·mmHg/(mol·K)."),
    mc("idealgas", "At STP (0 °C and 1 atm), 1 mole of an ideal gas occupies:", "22.4 L", ["24.5 L", "22.7 L", "1.00 L"], "22.4 L at 0 °C and 1 atm. (22.7 L at the newer IUPAC STP of 1 bar; 24.5 L at 25 °C and 1 atm.)"),
    mc("idealgas", "The molar mass of a gas can be found from its mass, pressure, volume and temperature using:", "M = mRT / (PV)", ["M = PV / (mRT)", "M = mPV / (RT)", "M = RT / (mPV)"], "n = PV/RT and M = m/n, so M = mRT/(PV)."),
    mc("idealgas", "At the same temperature and pressure, which gas is densest?", "CO₂", ["N₂", "O₂", "CH₄"], "Density d = PM/RT is proportional to molar mass: CO₂ (44) > O₂ (32) > N₂ (28) > CH₄ (16)."),
    mc("idealgas", "As a gas is heated at constant pressure, its density:", "Decreases", ["Increases", "Stays the same", "Doubles"], "d = PM/RT: higher T means lower density. That's why hot-air balloons float."),
    num("idealgas", "A 0.250 g gas sample fills 125 mL at 25.0 °C and 0.985 atm. What is its molar mass?", 49.7, { unit: "g/mol", distractors: ["0.0497 g/mol", "4.13 g/mol", "20.1 g/mol"] }, "n = PV/RT = (0.985)(0.125)/[(0.08206)(298.15)] = 5.03 × 10⁻³ mol. M = 0.250/0.00503 = 49.7 g/mol."),

    /* ---------------------- Dalton's & Graham's laws ---------------------- */
    mc("dalton", "When a gas is collected over water, the pressure of the dry gas is:", "P_atm − P_water vapor", ["P_atm + P_water vapor", "P_atm", "P_water vapor − P_atm"], "Dalton's law: the gas inside the tube is a mixture of your gas and water vapor."),
    mc("dalton", "If the water level inside a collection tube is higher than the level outside, the gas inside is at:", "Lower pressure than the atmosphere", ["Higher pressure than the atmosphere", "Exactly atmospheric pressure", "Zero pressure"], "The atmosphere is pushing the water up into the tube. Level the water before reading, or correct for the column (mm water ÷ 13.6 = mmHg)."),
    mc("dalton", "Graham's law says the rate of effusion of a gas is:", "Inversely proportional to the square root of its molar mass", ["Proportional to its molar mass", "Inversely proportional to its molar mass", "Independent of molar mass"], "rate₁/rate₂ = √(M₂/M₁): lighter gases effuse faster."),
    mc("dalton", "NH₃ and HCl are released from opposite ends of a glass tube. Where does the white NH₄Cl ring form?", "Closer to the HCl end", ["Closer to the NH₃ end", "Exactly in the middle", "At both ends"], "NH₃ (17 g/mol) diffuses faster than HCl (36.5 g/mol), so it travels farther before they meet."),
    mc("dalton", "Which gas effuses fastest?", "He", ["Ne", "N₂", "CO₂"], "Smallest molar mass (4 g/mol) means fastest effusion."),
    num("dalton", "Hydrogen is collected over water at 25 °C with atmospheric pressure 755 mmHg. The vapor pressure of water at 25 °C is 23.8 mmHg. What is the pressure of the dry H₂?", 731, { unit: "mmHg", distractors: ["779 mmHg", "755 mmHg", "23.8 mmHg"] }, "P_H₂ = 755 − 23.8 = 731.2 ≈ 731 mmHg."),
    mc("dalton", "In a mixture of gases, a gas's partial pressure equals:", "Its mole fraction × the total pressure", ["Its mass fraction × the total pressure", "The total pressure ÷ the number of gases", "Its molar mass × the total pressure"], "Pᵢ = xᵢP_total, where xᵢ = nᵢ/n_total."),

    /* ------------------------ Gas labs & error ------------------------ */
    mc("gaslabs", "In the butane lighter lab, the lighter is still wet when it's weighed at the end. How does that affect the calculated molar mass?", "Too low", ["Too high", "No effect", "It can't be determined"], "Extra water makes the final mass too high, so the measured mass loss is too small. A smaller mass with the same moles gives M too low. (A lighter wet at the first weighing has the opposite effect.)"),
    mc("gaslabs", "In the butane lab, forgetting to subtract water's vapor pressure makes the calculated molar mass:", "Too low", ["Too high", "Unchanged", "Negative"], "Using the full atmospheric pressure overstates P, so n = PV/RT is too big and M = m/n comes out too small."),
    mc("gaslabs", "The accepted molar mass of butane (C₄H₁₀) is:", "58.12 g/mol", ["44.10 g/mol", "72.15 g/mol", "16.04 g/mol"], "4(12.01) + 10(1.008) = 58.12 g/mol. (44.10 is propane, 72.15 pentane, 16.04 methane.)"),
    mc("gaslabs", "In the magnesium-ribbon lab, Mg + 2HCl → MgCl₂ + H₂ is used to find:", "The molar volume of hydrogen gas", ["The molar mass of HCl", "The rate constant of the reaction", "The density of magnesium"], "Moles of H₂ = moles of Mg; measure the gas volume, correct to STP, and divide."),
    mc("gaslabs", "A flask's pressure is measured in water baths at several temperatures (°C). Extrapolating the P vs T line to P = 0 estimates:", "Absolute zero", ["The boiling point of water", "The vapor pressure of water", "Room temperature"], "Pressure is proportional to absolute temperature, so P = 0 at about −273 °C."),
    mc("gaslabs", "Percent error is calculated as:", "|experimental − accepted| ÷ accepted × 100%", ["|experimental − accepted| ÷ experimental × 100%", "experimental ÷ accepted × 100%", "(experimental + accepted) ÷ 2"], "Divide by the accepted value, not your measurement."),
    mc("gaslabs", "With a syringe and pressure sensor at constant temperature, plotting P against 1/V gives a straight line whose slope equals:", "nRT", ["nR/T", "1/(nRT)", "R/T"], "PV = nRT → P = nRT × (1/V)."),

    /* -------------------- Greenhouse gases & ozone -------------------- */
    mc("atmosphere", "Why is N₂ not a greenhouse gas?", "Its vibration doesn't change its dipole moment, so it doesn't absorb infrared", ["It is too light to stay in the atmosphere", "It reacts with ozone", "It absorbs only ultraviolet light"], "IR absorption needs a vibration that changes the dipole moment. N₂, O₂ and Ar can't; CO₂, H₂O and CH₄ can."),
    mc("atmosphere", "The greenhouse effect happens because greenhouse gases:", "Absorb infrared emitted by Earth's surface and re-radiate some of it back down", ["Reflect incoming sunlight back to space", "Absorb ultraviolet light in the stratosphere", "Block visible sunlight from reaching the surface"], "Sunlight arrives mostly as visible light; the surface re-emits infrared, which the gases absorb."),
    mc("atmosphere", "Which greenhouse gas has the highest 100-year global warming potential of these?", "N₂O", ["CH₄", "CO₂", "H₂O"], "N₂O ≈ 265–273, CH₄ ≈ 28–30, CO₂ = 1 by definition. (CFCs are in the thousands.)"),
    mc("atmosphere", "Methane's atmospheric lifetime is about:", "12 years", ["12 days", "120 years", "Thousands of years"], "Methane is short-lived but powerful; CO₂ lingers for centuries."),
    mc("atmosphere", "The Keeling curve, measured at Mauna Loa since 1958, shows:", "Rising CO₂ with a yearly up-and-down cycle", ["Falling ozone over Antarctica", "Steady CO₂ near 280 ppm", "Rising methane with no seasonal pattern"], "The seasonal wiggle comes from Northern Hemisphere plants absorbing CO₂ in summer."),
    mc("atmosphere", "Before the Industrial Revolution, atmospheric CO₂ was about:", "280 ppm", ["420 ppm", "28 ppm", "2,800 ppm"], "It's now over 420 ppm."),
    mc("atmosphere", "Stratospheric ozone protects life by absorbing:", "Ultraviolet (UV-B and UV-C) radiation", ["Infrared radiation", "Visible light", "Radio waves"], "In the Chapman cycle, ozone absorbs UV and splits, then re-forms."),
    mc("atmosphere", "In ozone destruction by CFCs, what role does the chlorine atom play?", "A catalyst: it is regenerated and can destroy many ozone molecules", ["A reactant that is used up in one step", "An inhibitor that slows the reaction", "A product of ozone formation"], "Cl + O₃ → ClO + O₂; ClO + O → Cl + O₂. One Cl atom can destroy ~100,000 O₃ molecules."),
    mc("atmosphere", "The 1987 international treaty that phased out CFCs is the:", "Montreal Protocol", ["Kyoto Protocol", "Paris Agreement", "Clean Air Act"], "Montreal targeted ozone-depleting substances; Kyoto and Paris target greenhouse gases."),
    mc("atmosphere", "The Antarctic ozone hole is most severe during:", "Southern Hemisphere spring (September–October)", ["Southern Hemisphere summer", "Northern Hemisphere spring", "Year-round equally"], "Polar stratospheric clouds form in the dark winter and free up chlorine; returning sunlight in spring drives the destruction."),
    mc("atmosphere", "Ozone at ground level (in the troposphere) is:", "A pollutant that forms photochemical smog", ["Essential for blocking UV at the surface", "A product of CFC breakdown", "Harmless and unreactive"], "It forms from NOx and VOCs in sunlight and irritates lungs."),
    mc("atmosphere", "Total column ozone is measured in:", "Dobson units", ["Parts per million", "Pascals", "Kelvins"], "The ozone 'hole' is defined as below 220 DU."),
    tf("atmosphere", "Water vapor is a greenhouse gas, but it acts mainly as a feedback rather than a direct driver of climate change.", true, "Warmer air holds more water vapor, amplifying warming; its levels follow temperature within days."),

    /* --------------------- Reaction rates & collision theory --------------------- */
    mc("rates", "According to collision theory, a reaction happens when particles collide with:", "Enough energy and the proper orientation", ["Any energy and any orientation", "Exactly the same speed", "A catalyst present"], "Collisions must reach the activation energy and line up the reacting atoms."),
    mc("rates", "Raising the temperature increases a reaction rate mainly because:", "A larger fraction of collisions have energy above the activation energy", ["Activation energy decreases", "The reaction becomes more exothermic", "Molecules become larger"], "The Maxwell–Boltzmann distribution shifts right; the high-energy tail grows a lot. More frequent collisions help too, but less."),
    mc("rates", "A catalyst speeds up a reaction by:", "Providing a pathway with a lower activation energy", ["Raising the temperature", "Increasing ΔH", "Shifting the equilibrium toward products"], "It isn't consumed and doesn't change ΔH or the equilibrium position — it just gets there faster."),
    mc("rates", "Grinding a solid reactant into powder speeds up the reaction because:", "It increases the surface area available for collisions", ["It raises the activation energy", "It increases the concentration of the solid", "It acts as a catalyst"], "More exposed particles means more collisions per second."),
    tf("rates", "A catalyst changes the ΔH of a reaction.", false, "ΔH depends only on the reactants and products. A catalyst lowers only the activation energy."),
    mc("rates", "For 2H₂ + O₂ → 2H₂O, if O₂ is consumed at 0.10 M/s, H₂ is consumed at:", "0.20 M/s", ["0.10 M/s", "0.05 M/s", "0.40 M/s"], "Rate = −Δ[O₂]/Δt = −½Δ[H₂]/Δt, so H₂ disappears twice as fast as O₂."),
    mc("rates", "A rough rule of thumb says many reaction rates roughly double for every:", "10 °C rise in temperature", ["1 °C rise in temperature", "100 °C rise in temperature", "Doubling of pressure"], "It's only approximate; it corresponds to an activation energy of about 50 kJ/mol near room temperature."),
    mc("rates", "On a reaction energy diagram, the activation energy is the height from:", "The reactants up to the transition state", ["The products up to the transition state", "The reactants down to the products", "The transition state down to the products"], "The difference between reactants and products is ΔH."),
    mc("rates", "Ionic reactions in solution (like Ag⁺ + Cl⁻ → AgCl) are usually very fast because:", "No covalent bonds need to break", ["They have a very high activation energy", "They are catalyzed by water", "They are endothermic"], "Oppositely charged ions just need to meet."),

    /* --------------------------- Rate labs & data --------------------------- */
    mc("ratelabs", "In an iodine clock reaction, the solution suddenly turns blue-black when:", "The thiosulfate is used up and iodine can react with starch", ["The iodine is used up", "The temperature reaches a set point", "Hydrogen peroxide decomposes"], "Thiosulfate removes I₂ as fast as it forms; once it's gone, I₂ builds up and the starch complex appears."),
    mc("ratelabs", "In a clock reaction, if the time to the color change halves, the rate has:", "Doubled", ["Halved", "Stayed the same", "Quadrupled"], "Rate ∝ 1/time for a fixed amount of reaction."),
    mc("ratelabs", "In the sodium thiosulfate + HCl reaction, you time how long it takes to:", "Hide an 'X' under the flask with cloudy sulfur", ["Produce a blue-black color", "Release a set volume of O₂", "Reach a set temperature"], "S₂O₃²⁻ + 2H⁺ → S(s) + SO₂ + H₂O; the sulfur precipitate makes the solution cloudy."),
    mc("ratelabs", "Which catalyst is NOT commonly used to decompose hydrogen peroxide in rate labs?", "Sodium chloride", ["Manganese dioxide", "Potassium iodide", "Yeast (catalase)"], "MnO₂, KI and catalase all catalyze 2H₂O₂ → 2H₂O + O₂ (the 'elephant toothpaste' reaction)."),
    mc("ratelabs", "In the crystal violet + NaOH lab, a colorimeter measures absorbance because, by Beer's law, absorbance is:", "Proportional to concentration", ["Inversely proportional to concentration", "Proportional to temperature", "Independent of concentration"], "A = εbc, so tracking absorbance over time tracks [crystal violet]."),
    mc("ratelabs", "Why should the same person start and stop the timer in every trial?", "To keep reaction-time errors consistent between trials", ["Because timers can't be shared", "To keep the temperature constant", "To make the reaction faster"], "Consistent technique reduces random error."),
    mc("ratelabs", "You measure the rate of Mg + HCl at several HCl concentrations. The independent variable is:", "The HCl concentration", ["The reaction rate", "The volume of H₂", "The mass of Mg"], "You change the concentration; the rate (dependent variable) responds."),
    mc("ratelabs", "Which change would NOT speed up an Alka-Seltzer tablet dissolving in water?", "Using cold water", ["Crushing the tablet", "Using warm water", "Stirring"], "Lower temperature slows the reaction; crushing, warming and stirring speed it up."),

    /* ------------------------- Rate laws & initial rates ------------------------- */
    mc("ratelaws", "The exponents in a rate law (rate = k[A]^m[B]^n) are found from:", "Experimental data", ["The coefficients of the balanced overall equation", "The molar masses of the reactants", "The equilibrium constant"], "Only for an elementary step do the exponents match the coefficients."),
    mc("ratelaws", "Doubling [A] quadruples the initial rate while everything else is constant. The reaction is what order in A?", "Second", ["First", "Zero", "Fourth"], "2^m = 4, so m = 2."),
    mc("ratelaws", "Doubling [B] has no effect on the rate. The reaction is what order in B?", "Zero", ["First", "Second", "Negative one"], "2^n = 1, so n = 0. B may still be consumed, just not in the rate-determining step."),
    mc("ratelaws", "For rate = k[A]²[B], the overall order is:", "3", ["2", "1", "4"], "Add the exponents: 2 + 1 = 3."),
    mc("ratelaws", "What are the units of k for a third-order reaction (concentrations in M, time in s)?", "M⁻² s⁻¹", ["M⁻¹ s⁻¹", "s⁻¹", "M s⁻¹"], "Units of k = M^(1−n) s⁻¹. For n = 3: M⁻² s⁻¹."),
    mc("ratelaws", "A rate constant has units of s⁻¹. The reaction is:", "First order", ["Zero order", "Second order", "Third order"], "M^(1−n) = M⁰ when n = 1."),
    num("ratelaws", "With [A] = 0.10 M and [B] = 0.10 M, rate = k[A]²[B] = 2.0 × 10⁻³ M/s. What is k (in M⁻² s⁻¹)?", 2.0, { display: "2.0", unit: "M⁻² s⁻¹", distractors: ["0.20 M⁻² s⁻¹", "0.020 M⁻² s⁻¹", "20 M⁻² s⁻¹"] }, "k = rate / ([A]²[B]) = 2.0 × 10⁻³ / (0.010 × 0.10) = 2.0 M⁻² s⁻¹."),

    /* ---------------------- Integrated rate laws & half-life ---------------------- */
    mc("integrated", "For a first-order reaction, which plot gives a straight line?", "ln[A] vs time", ["[A] vs time", "1/[A] vs time", "[A]² vs time"], "ln[A] = ln[A]₀ − kt. Zero order: [A] vs t. Second order: 1/[A] vs t."),
    mc("integrated", "For a second-order reaction, which plot gives a straight line?", "1/[A] vs time", ["ln[A] vs time", "[A] vs time", "[A] vs 1/time"], "1/[A] = 1/[A]₀ + kt, with slope +k."),
    mc("integrated", "The half-life of a first-order reaction:", "Is constant, independent of the starting concentration", ["Doubles each half-life", "Is proportional to [A]₀", "Is inversely proportional to [A]₀"], "t½ = 0.693/k. Zero order: t½ = [A]₀/2k. Second order: t½ = 1/(k[A]₀)."),
    mc("integrated", "A plot of ln[A] vs time is a straight line with slope −0.0231 s⁻¹. The half-life is:", "30.0 s", ["0.0231 s", "43.3 s", "15.0 s"], "First order with k = 0.0231 s⁻¹: t½ = 0.693/0.0231 = 30.0 s."),
    mc("integrated", "After three half-lives of a first-order reaction, what fraction of the reactant remains?", "1/8", ["1/3", "1/6", "1/9"], "(1/2)³ = 1/8 = 12.5%."),
    mc("integrated", "Radioactive decay follows which kinetics?", "First order", ["Zero order", "Second order", "Third order"], "Each nucleus decays independently, so the rate is proportional to the number present: constant half-life."),
    mc("integrated", "For a zero-order reaction, the half-life:", "Gets shorter as the reaction proceeds", ["Stays constant", "Gets longer as the reaction proceeds", "Is always 0.693/k"], "t½ = [A]₀/(2k) shrinks as [A] falls."),

    /* -------------------------- Activation energy -------------------------- */
    mc("arrhenius", "In the Arrhenius equation k = A e^(−Eₐ/RT), plotting ln k vs 1/T gives a line with slope:", "−Eₐ/R", ["−Eₐ/RT", "ln A", "Eₐ/R"], "ln k = −(Eₐ/R)(1/T) + ln A; the intercept is ln A."),
    mc("arrhenius", "A reaction with a larger activation energy is:", "More sensitive to temperature changes", ["Less sensitive to temperature changes", "Always faster", "Always exothermic"], "A steeper ln k vs 1/T slope (−Eₐ/R) means k changes more per degree."),
    mc("arrhenius", "In the Arrhenius equation, A (the frequency factor) relates to:", "How often molecules collide with the proper orientation", ["The activation energy", "The equilibrium constant", "The enthalpy change"], "It sets the rate constant if every properly oriented collision reacted."),
    mc("arrhenius", "When using ln(k₂/k₁) = (Eₐ/R)(1/T₁ − 1/T₂), which value of R is correct if Eₐ is in J/mol?", "8.314 J/(mol·K)", ["0.08206 L·atm/(mol·K)", "62.36 L·mmHg/(mol·K)", "1.381 × 10⁻²³ J/K"], "Match units: J/mol for Eₐ needs R in J/(mol·K). Temperatures must be in kelvin."),

    /* ------------------------------- Mechanisms ------------------------------- */
    mc("mechanisms", "The rate-determining step of a mechanism is the:", "Slowest step", ["Fastest step", "First step", "Last step"], "The overall reaction can't go faster than its slowest step."),
    mc("mechanisms", "A species that is produced in one step and consumed in a later step is a(n):", "Intermediate", ["Catalyst", "Transition state", "Inhibitor"], "A catalyst is the opposite: consumed first, then regenerated."),
    mc("mechanisms", "A species that is consumed in an early step and regenerated in a later step is a(n):", "Catalyst", ["Intermediate", "Product", "Transition state"], "It appears in the rate law (possibly) but not in the overall equation."),
    mc("mechanisms", "For the elementary step A + 2B → C, the rate law is:", "rate = k[A][B]²", ["rate = k[A][B]", "rate = k[C]", "It must be determined experimentally"], "For an elementary step only, the rate law follows directly from its molecularity."),
    mc("mechanisms", "For a proposed mechanism to be valid, it must:", "Add up to the overall equation and give a rate law that matches experiment", ["Have only one step", "Contain no intermediates", "Have its fastest step first"], "Matching experiment doesn't prove a mechanism, but failing either test rules it out."),
    mc("mechanisms", "On a multi-step reaction energy diagram, intermediates are found:", "In the valleys between the humps", ["At the tops of the humps", "Only at the start", "Only at the end"], "Transition states are at the peaks; intermediates sit in the energy wells between them."),
    mc("mechanisms", "For 2NO + O₂ → 2NO₂ with mechanism (1) 2NO ⇌ N₂O₂ (fast), (2) N₂O₂ + O₂ → 2NO₂ (slow), the predicted rate law is:", "rate = k[NO]²[O₂]", ["rate = k[N₂O₂][O₂]", "rate = k[NO][O₂]", "rate = k[NO]²"], "Slow step: k₂[N₂O₂][O₂]. The fast equilibrium gives [N₂O₂] = K[NO]², so rate = k₂K[NO]²[O₂]."),
    mc("mechanisms", "A unimolecular elementary step involves:", "One reactant particle", ["Two colliding particles", "Three colliding particles", "Only a catalyst"], "Unimolecular (1), bimolecular (2), termolecular (3, rare)."),
  ],
  generators: [
    gen("tools", "stoich", "Stoichiometry and percent yield", (rand) => {
      const mode = int(rand, 0, 1);
      if (mode === 0) {
        const g = pick(rand, [0.12, 0.15, 0.2, 0.243, 0.3, 0.36, 0.5]);
        const nmg = g / 24.31;
        const vol = nmg * 22.4 * 1000;
        return { prompt: `${g} g of magnesium reacts with excess HCl (Mg + 2HCl → MgCl₂ + H₂). What volume of H₂ forms at STP (22.4 L/mol), in mL?`, value: vol, unit: "mL", distractors: [vol * 2, vol / 2, (g / 2.016) * 22.4 * 1000, g * 22.4 * 1000], explanation: `n(Mg) = ${g}/24.31 = ${sci(nmg)} mol = n(H₂). V = ${sci(nmg)} × 22.4 L = ${sci(vol)} mL.` };
      }
      const theo = pick(rand, [2.5, 3.2, 4.0, 5.6, 8.0, 10.0, 12.5]);
      const actual = round(theo * pick(rand, [0.55, 0.62, 0.7, 0.78, 0.85, 0.91, 0.96]), 2);
      const py = (actual / theo) * 100;
      return { prompt: `A reaction's theoretical yield is ${theo.toFixed(2)} g, but you recover ${actual.toFixed(2)} g. What is the percent yield?`, value: py, unit: "%", distractors: [(theo / actual) * 100, 100 - py, ((theo - actual) / theo) * 100 + 5], explanation: `Percent yield = actual/theoretical × 100% = ${actual.toFixed(2)}/${theo.toFixed(2)} × 100% = ${sigfig(py, 3)}%.` };
    }),
    gen("tools", "dilution", "Dilution (M₁V₁ = M₂V₂)", (rand) => {
      const m1 = pick(rand, [1.0, 2.0, 3.0, 6.0, 12.0, 18.0]);
      const m2 = pick(rand, [0.1, 0.25, 0.5, 0.75, 1.0]);
      const v2 = pick(rand, [50, 100, 250, 500, 1000]);
      if (m2 >= m1) return { prompt: `What volume of 12.0 M HCl is needed to make ${v2} mL of ${m2} M HCl?`, value: (m2 * v2) / 12, unit: "mL", distractors: [(12 * v2) / m2, (12 * m2) / v2, v2 / 12], explanation: `V₁ = M₂V₂/M₁ = ${m2} × ${v2}/12.0 = ${sci((m2 * v2) / 12)} mL.` };
      const v1 = (m2 * v2) / m1;
      return { prompt: `What volume of ${m1.toFixed(1)} M stock solution is needed to make ${v2} mL of ${m2} M solution?`, value: v1, unit: "mL", distractors: [(m1 * v2) / m2, (m1 * m2) / v2, v2 - v1], explanation: `M₁V₁ = M₂V₂ → V₁ = (${m2} × ${v2})/${m1.toFixed(1)} = ${sci(v1)} mL. Then add water up to ${v2} mL.` };
    }),
    gen("gaslaws", "simple", "Boyle, Charles and Gay-Lussac", (rand) => {
      const law = int(rand, 0, 2);
      if (law === 0) {
        const p1 = pick(rand, [0.5, 1.0, 1.25, 1.5, 2.0, 3.0]);
        const v1 = pick(rand, [1.0, 2.0, 2.5, 4.0, 5.0, 10.0]);
        const p2 = pick(rand, [0.25, 0.75, 2.5, 4.0, 5.0, 6.0]);
        const v2 = (p1 * v1) / p2;
        return { prompt: `A gas at ${p1} atm occupies ${v1} L. At constant temperature, what volume does it occupy at ${p2} atm?`, value: v2, unit: "L", distractors: [(p2 * v1) / p1, p1 * v1 * p2, v1 * (p2 - p1 + 1)], explanation: `Boyle's law: P₁V₁ = P₂V₂ → V₂ = ${p1} × ${v1}/${p2} = ${sci(v2)} L.` };
      }
      if (law === 1) {
        const v1 = pick(rand, [0.5, 1.0, 2.0, 2.5, 5.0]);
        const t1 = pick(rand, [0, 20, 25, 27, 50]);
        const t2 = pick(rand, [-73, -20, 75, 100, 127, 227]);
        const v2 = (v1 * (t2 + 273.15)) / (t1 + 273.15);
        return { prompt: `A balloon holds ${v1} L of gas at ${t1} °C. At constant pressure, what is its volume at ${t2 < 0 ? "−" + -t2 : t2} °C?`, value: v2, unit: "L", distractors: [t1 ? (v1 * t2) / t1 : v1 * 2, (v1 * (t1 + 273.15)) / (t2 + 273.15), v1 + (t2 - t1) / 100], explanation: `Charles's law with kelvin: V₂ = V₁ × T₂/T₁ = ${v1} × ${sigfig(t2 + 273.15, 5)}/${sigfig(t1 + 273.15, 5)} = ${sci(v2)} L.` };
      }
      const p1 = pick(rand, [1.0, 1.5, 2.0, 2.5, 3.0]);
      const t1 = pick(rand, [250, 273, 300, 320]);
      const t2 = pick(rand, [350, 400, 450, 500, 600]);
      const p2 = (p1 * t2) / t1;
      return { prompt: `A sealed rigid container holds gas at ${p1} atm and ${t1} K. What is the pressure at ${t2} K?`, value: p2, unit: "atm", distractors: [(p1 * t1) / t2, p1 * (t2 - t1), p1 + (t2 - t1) / 100], explanation: `Gay-Lussac's law: P₂ = P₁ × T₂/T₁ = ${p1} × ${t2}/${t1} = ${sci(p2)} atm.` };
    }),
    gen("gaslaws", "units", "Pressure unit conversions", (rand) => {
      const kinds = [
        ["atm", 1],
        ["mmHg", 760],
        ["kPa", 101.325],
        ["psi", 14.7],
        ["torr", 760],
      ] as const;
      const from = pick(rand, kinds);
      let to = pick(rand, kinds);
      while (to[0] === from[0] || (from[0] === "mmHg" && to[0] === "torr") || (from[0] === "torr" && to[0] === "mmHg")) to = pick(rand, kinds);
      const x = round(from[1] * pick(rand, [0.85, 0.92, 0.97, 1.05, 1.3, 1.75, 2.5]), from[0] === "atm" ? 3 : 1);
      const y = (x / from[1]) * to[1];
      return { prompt: `Convert ${x} ${from[0]} to ${to[0]}.`, value: y, unit: to[0], distractors: [(x * from[1]) / to[1], x * to[1], x / to[1]], explanation: `${x} ${from[0]} × (${to[1]} ${to[0]} / ${from[1]} ${from[0]}) = ${sci(y)} ${to[0]}. (1 atm = 760 mmHg = 760 torr = 101.325 kPa = 14.7 psi.)` };
    }),
    gen("idealgas", "molarmass", "Molar mass from gas data", (rand) => {
      const [name, m] = pick(rand, [["butane", 58.12], ["propane", 44.1], ["carbon dioxide", 44.01], ["oxygen", 32.0], ["argon", 39.95], ["nitrogen", 28.02], ["methane", 16.04]] as const);
      const vml = pick(rand, [100, 125, 150, 200, 250]);
      const tc = pick(rand, [20, 21, 22, 23, 24, 25]);
      const p = pick(rand, [0.95, 0.965, 0.98, 0.985, 0.99, 1.0]);
      const n = (p * (vml / 1000)) / (R_ATM * (tc + 273.15));
      const mass = round(n * m, 3);
      const M = (mass * R_ATM * (tc + 273.15)) / (p * (vml / 1000));
      return {
        prompt: `A ${mass.toFixed(3)} g sample of an unknown gas fills ${vml} mL at ${tc} °C and ${p} atm. What is its molar mass?`,
        value: M,
        unit: "g/mol",
        distractors: [(mass * R_ATM * tc) / (p * (vml / 1000)), (mass * R_ATM * (tc + 273.15)) / (p * vml), (p * (vml / 1000)) / (R_ATM * (tc + 273.15) * mass), (mass * 8.314 * (tc + 273.15)) / (p * (vml / 1000))],
        explanation: `n = PV/RT = (${p})(${vml / 1000})/[(0.08206)(${sigfig(tc + 273.15, 5)})] = ${sigfig(n, 3)} mol. M = m/n = ${mass.toFixed(3)}/${sigfig(n, 3)} = ${sci(M)} g/mol (consistent with ${name}, ${m} g/mol).`,
      };
    }),
    gen("idealgas", "density", "Gas density", (rand) => {
      const [g, m] = pick(rand, GASES);
      const p = pick(rand, [0.5, 1.0, 1.5, 2.0]);
      const tc = pick(rand, [0, 25, 100, 200]);
      const d = (p * m) / (R_ATM * (tc + 273.15));
      return { prompt: `What is the density of ${g} gas (M = ${m} g/mol) at ${p} atm and ${tc} °C, in g/L?`, value: d, unit: "g/L", distractors: [(p * m) / (R_ATM * Math.max(tc, 1)), (R_ATM * (tc + 273.15)) / (p * m), (p * m) / (8.314 * (tc + 273.15)), m / 22.4 === d ? d * 2 : m / 22.4], explanation: `d = PM/RT = (${p})(${m}) / [(0.08206)(${sigfig(tc + 273.15, 5)})] = ${sci(d)} g/L.` };
    }),
    gen("idealgas", "pvnrt", "PV = nRT (atm and liters)", (rand) => {
      const n = pick(rand, [0.05, 0.1, 0.25, 0.5, 1.0, 2.0]);
      const tc = pick(rand, [0, 25, 37, 100]);
      const v = pick(rand, [1.0, 2.0, 5.0, 10.0, 22.4]);
      const p = (n * R_ATM * (tc + 273.15)) / v;
      return { prompt: `What is the pressure of ${n} mol of gas in a ${v} L container at ${tc} °C?`, value: p, unit: "atm", distractors: [(n * R_ATM * Math.max(tc, 1)) / v, (n * 8.314 * (tc + 273.15)) / v, (v * R_ATM * (tc + 273.15)) / n, p * 760], explanation: `P = nRT/V = (${n})(0.08206)(${sigfig(tc + 273.15, 5)}) / ${v} = ${sci(p)} atm.` };
    }),
    gen("dalton", "overwater", "Gas collected over water", (rand) => {
      const t = pick(rand, [20, 21, 22, 23, 24, 25, 26]);
      const patm = pick(rand, [742, 748, 752, 755, 760, 763, 768]);
      const pg = patm - VP[t]!;
      if (rand() < 0.5) return { prompt: `Oxygen is collected over water at ${t} °C. Atmospheric pressure is ${patm} mmHg and water's vapor pressure at ${t} °C is ${VP[t]} mmHg. What is the pressure of the dry O₂?`, value: pg, unit: "mmHg", sig: 4, distractors: [patm + VP[t]!, patm, (pg / 760) * 100], explanation: `Dalton: P_O₂ = P_atm − P_H₂O = ${patm} − ${VP[t]} = ${sigfig(pg, 4)} mmHg.` };
      const vml = pick(rand, [35.0, 42.5, 48.0, 55.5, 62.0, 75.0]);
      const n = ((pg / 760) * (vml / 1000)) / (R_ATM * (t + 273.15));
      return { prompt: `${vml} mL of H₂ is collected over water at ${t} °C and ${patm} mmHg (water vapor pressure ${VP[t]} mmHg). How many moles of H₂ were collected?`, value: n, unit: "mol", distractors: [((patm / 760) * (vml / 1000)) / (R_ATM * (t + 273.15)), ((pg / 760) * vml) / (R_ATM * (t + 273.15)), ((pg / 760) * (vml / 1000)) / (R_ATM * t), (pg * (vml / 1000)) / (R_ATM * (t + 273.15))], explanation: `P_H₂ = ${patm} − ${VP[t]} = ${sigfig(pg, 4)} mmHg = ${sigfig(pg / 760, 4)} atm. n = PV/RT = (${sigfig(pg / 760, 4)})(${vml / 1000}) / [(0.08206)(${t + 273.15})] = ${sci(n)} mol.` };
    }),
    gen("dalton", "graham", "Graham's law of effusion", (rand) => {
      let a = pick(rand, GASES);
      let b = pick(rand, GASES);
      while (b[0] === a[0]) b = pick(rand, GASES);
      if (a[1] > b[1]) [a, b] = [b, a];
      const ratio = Math.sqrt(b[1] / a[1]);
      if (rand() < 0.6) return { prompt: `How many times faster does ${a[0]} (${a[1]} g/mol) effuse than ${b[0]} (${b[1]} g/mol)?`, value: ratio, format: (v) => `${sigfig(v, 3)} times`, distractors: [b[1] / a[1], Math.sqrt(a[1] / b[1]), (b[1] / a[1]) ** 2], explanation: `rate(${a[0]})/rate(${b[0]}) = √(M_${b[0]}/M_${a[0]}) = √(${b[1]}/${a[1]}) = ${sigfig(ratio, 3)}.` };
      const t1 = pick(rand, [30, 45, 60, 90, 120]);
      const t2 = t1 * ratio;
      return { prompt: `A sample of ${a[0]} (${a[1]} g/mol) takes ${t1} s to effuse through a pinhole. How long does the same amount of ${b[0]} (${b[1]} g/mol) take under the same conditions?`, value: t2, unit: "s", distractors: [t1 / ratio, t1 * (b[1] / a[1]), t1 * ratio * ratio], explanation: `Heavier gas is slower: time ∝ √M. t = ${t1} × √(${b[1]}/${a[1]}) = ${sci(t2)} s.` };
    }),
    gen("dalton", "partial", "Partial pressures (Dalton's law)", (rand) => {
      const na = pick(rand, [0.5, 1.0, 1.5, 2.0, 3.0]);
      const nb = pick(rand, [0.25, 0.5, 1.0, 2.5]);
      const nc = pick(rand, [0, 0.5, 1.0]);
      const pt = pick(rand, [1.0, 1.5, 2.0, 3.0, 5.0, 760]);
      const unit = pt === 760 ? "mmHg" : "atm";
      const x = na / (na + nb + nc);
      return { prompt: `A container holds ${na} mol N₂, ${nb} mol O₂${nc ? ` and ${nc} mol Ar` : ""} at a total pressure of ${pt} ${unit}. What is the partial pressure of N₂?`, value: x * pt, unit, distractors: [(na / (nb + nc || 1)) * pt, pt / (nc ? 3 : 2), (nb / (na + nb + nc)) * pt], explanation: `Mole fraction x = ${na}/${na + nb + nc} = ${sigfig(x, 3)}. P_N₂ = x × P_total = ${sigfig(x, 3)} × ${pt} = ${sci(x * pt)} ${unit}.` };
    }),
    gen("ratelabs", "perror", "Percent error", (rand) => {
      const [what, acc, unit] = pick(rand, [["the molar mass of butane", 58.12, "g/mol"], ["the molar volume of H₂ at STP", 22.4, "L/mol"], ["absolute zero", -273.15, "°C"], ["the molar mass of CO₂", 44.01, "g/mol"], ["Avogadro's number (× 10²³)", 6.022, ""]] as const);
      const exp = round(acc * pick(rand, [0.88, 0.92, 0.95, 0.97, 1.03, 1.06, 1.1, 1.15]), 2);
      const pe = (Math.abs(exp - acc) / Math.abs(acc)) * 100;
      return { prompt: `Your measurement of ${what} is ${exp}${unit ? " " + unit : ""}. The accepted value is ${acc}${unit ? " " + unit : ""}. What is your percent error?`, value: pe, unit: "%", distractors: [(Math.abs(exp - acc) / Math.abs(exp)) * 100, (exp / acc) * 100, Math.abs(exp - acc)], explanation: `% error = |${exp} − ${acc}| / |${acc}| × 100% = ${sigfig(pe, 3)}%.` };
    }),
    gen("rates", "stoichrate", "Relating rates through coefficients", (rand) => {
      const rxn = pick(rand, [
        { eq: "N₂ + 3H₂ → 2NH₃", sp: [["N₂", 1, 0], ["H₂", 3, 0], ["NH₃", 2, 1]] },
        { eq: "2N₂O₅ → 4NO₂ + O₂", sp: [["N₂O₅", 2, 0], ["NO₂", 4, 1], ["O₂", 1, 1]] },
        { eq: "2SO₂ + O₂ → 2SO₃", sp: [["SO₂", 2, 0], ["O₂", 1, 0], ["SO₃", 2, 1]] },
        { eq: "4NH₃ + 5O₂ → 4NO + 6H₂O", sp: [["NH₃", 4, 0], ["O₂", 5, 0], ["H₂O", 6, 1]] },
        { eq: "2H₂O₂ → 2H₂O + O₂", sp: [["H₂O₂", 2, 0], ["O₂", 1, 1], ["H₂O", 2, 1]] },
      ] as const);
      const i = int(rand, 0, 2);
      let j = int(rand, 0, 2);
      if (j === i) j = (i + 1) % 3;
      const [a, ca, pa] = rxn.sp[i]!;
      const [b, cb, pb] = rxn.sp[j]!;
      const r = pick(rand, [0.012, 0.024, 0.05, 0.06, 0.15, 0.3]);
      const out = (r * cb) / ca;
      return { prompt: `For ${rxn.eq}, ${a} is ${pa ? "formed" : "consumed"} at ${r} M/s. At what rate is ${b} ${pb ? "formed" : "consumed"}?`, value: out, unit: "M/s", distractors: [(r * ca) / cb, r, r * ca * cb], explanation: `Rates are proportional to coefficients: rate(${b}) = ${r} × ${cb}/${ca} = ${sci(out)} M/s.` };
    }),
    gen("ratelabs", "beer", "Beer's law (A = εbc)", (rand) => {
      const eps = pick(rand, [1.2e4, 2.5e4, 8.7e4, 5.0e3, 1.65e4]);
      const b = 1.0;
      const c = pick(rand, [1.0e-6, 2.5e-6, 5.0e-6, 1.0e-5, 2.0e-5, 4.0e-5]);
      const a = eps * b * c;
      if (rand() < 0.5 && a < 2) return { prompt: `A dye has a molar absorptivity of ${sigfig(eps, 3)} M⁻¹cm⁻¹. What absorbance does a ${sigfig(c, 2)} M solution give in a 1.00 cm cuvette?`, value: a, format: (v) => sigfig(v, 3), distractors: [eps / c / 1e10, c / eps * 1e9, a * 10], explanation: `A = εbc = ${sigfig(eps, 3)} × 1.00 × ${sigfig(c, 2)} = ${sigfig(a, 3)}.` };
      const aa = round(pick(rand, [0.125, 0.25, 0.38, 0.5, 0.64, 0.82]), 3);
      const cc = aa / (eps * b);
      return { prompt: `A solution of a dye (ε = ${sigfig(eps, 3)} M⁻¹cm⁻¹) has an absorbance of ${aa} in a 1.00 cm cuvette. What is its concentration in M?`, value: cc, unit: "M", distractors: [aa * eps, eps / aa, cc * 10], explanation: `c = A/(εb) = ${aa} / (${sigfig(eps, 3)} × 1.00) = ${sigfig(cc, 3)} M.` };
    }),
    gen("ratelaws", "initialrates", "Method of initial rates", (rand) => {
      const m = int(rand, 0, 2);
      const n = int(rand, 0, 2);
      const k = pick(rand, [0.015, 0.05, 0.12, 0.5, 2.0, 3.5]);
      const a0 = pick(rand, [0.1, 0.2, 0.05]);
      const b0 = pick(rand, [0.1, 0.2, 0.05]);
      const fa = pick(rand, [2, 3]);
      const fb = pick(rand, [2, 3]);
      const rate = (a: number, b: number) => k * a ** m * b ** n;
      const rows = [
        [a0, b0],
        [a0 * fa, b0],
        [a0, b0 * fb],
      ].map(([a, b], i) => [String(i + 1), sigfig(a!, 2), sigfig(b!, 2), sigfig(rate(a!, b!), 3)]);
      const law = `rate = k${m ? "[A]" + (m > 1 ? superscript(m) : "") : ""}${n ? "[B]" + (n > 1 ? superscript(n) : "") : ""}`;
      const wrong = (mm: number, nn: number) => `rate = k${mm ? "[A]" + (mm > 1 ? superscript(mm) : "") : ""}${nn ? "[B]" + (nn > 1 ? superscript(nn) : "") : ""}`;
      const opts = new Set<string>();
      for (const [mm, nn] of [[n, m], [m === 2 ? 1 : m + 1, n], [m, n === 2 ? 1 : n + 1], [m === 0 ? 2 : 0, n], [1, 1], [2, 1]] as const) {
        const w = wrong(mm, nn);
        if (w !== law && w !== "rate = k") opts.add(w);
      }
      return {
        prompt: `Use the initial-rate data to find the rate law for A + B → products.`,
        table: { head: ["Trial", "[A] (M)", "[B] (M)", "Initial rate (M/s)"], rows },
        answer: law === "rate = k" ? "rate = k (zero order in both)" : law,
        distractors: [...opts].slice(0, 4),
        explanation: `Trial 1 → 2: [A] × ${fa}, rate × ${sigfig(fa ** m, 3)} → order ${m} in A. Trial 1 → 3: [B] × ${fb}, rate × ${sigfig(fb ** n, 3)} → order ${n} in B. So ${law}${m + n ? `, overall order ${m + n}` : ""}.`,
      };
    }),
    gen("ratelaws", "kunits", "Units of k", (rand) => {
      const m = int(rand, 0, 2);
      const n = int(rand, 0, 2);
      const t = pick(rand, ["s", "min"] as const);
      const order = m + n;
      const unit = (o: number) => (o === 1 ? `${t}⁻¹` : `M${superscript(1 - o)} ${t}⁻¹`.replace("M¹ ", "M "));
      const law = `rate = k${m ? "[A]" + (m > 1 ? superscript(m) : "") : ""}${n ? "[B]" + (n > 1 ? superscript(n) : "") : ""}`;
      return {
        prompt: `For ${law === "rate = k" ? "a zero-order reaction (rate = k)" : law}, with concentrations in M and time in ${t === "s" ? "seconds" : "minutes"}, what are the units of k?`,
        answer: unit(order),
        distractors: [0, 1, 2, 3, 4].filter((o) => o !== order).map(unit),
        explanation: `Overall order = ${m} + ${n} = ${order}. k has units M^(1−n) ${t}⁻¹ so the rate comes out in M/${t}: ${unit(order)}.`,
      };
    }),
    gen("integrated", "firstorder", "First-order kinetics and half-life", (rand) => {
      const mode = int(rand, 0, 2);
      const unit = pick(rand, ["s", "min", "h"] as const);
      if (mode === 0) {
        const k = pick(rand, [0.0231, 0.0462, 0.0693, 0.01, 0.025, 0.115, 0.35]);
        return { prompt: `A first-order reaction has k = ${k} ${unit}⁻¹. What is its half-life?`, value: Math.LN2 / k, unit, distractors: [k / Math.LN2, 1 / k, 0.5 / k], explanation: `t½ = ln 2/k = 0.693/${k} = ${sci(Math.LN2 / k)} ${unit}.` };
      }
      if (mode === 1) {
        const half = pick(rand, [5, 10, 12, 15, 20, 30]);
        const nh = pick(rand, [2, 3, 4, 5]);
        const a0 = pick(rand, [0.8, 1.0, 1.6, 2.0, 0.5]);
        const a = a0 / 2 ** nh;
        return { prompt: `A first-order reactant has a half-life of ${half} ${unit}. Starting at ${a0} M, what is its concentration after ${half * nh} ${unit}?`, value: a, unit: "M", distractors: [a0 / nh / 2, a0 * (1 - nh * 0.1), a0 / 2 ** (nh - 1)], explanation: `${half * nh} ${unit} is ${nh} half-lives, so [A] = ${a0} × (1/2)${superscript(nh)} = ${sci(a)} M.` };
      }
      const k = pick(rand, [0.01, 0.02, 0.05, 0.08, 0.12]);
      const t = pick(rand, [10, 20, 25, 40, 60]);
      const a0 = pick(rand, [0.5, 1.0, 1.5, 2.0]);
      const a = a0 * Math.exp(-k * t);
      return { prompt: `For a first-order reaction with k = ${k} ${unit}⁻¹ and [A]₀ = ${a0} M, what is [A] after ${t} ${unit}?`, value: a, unit: "M", distractors: [a0 - k * t > 0 ? a0 - k * t : a0 / 3, a0 / (1 + k * t * a0), a0 * Math.exp(-k / t)], explanation: `ln[A] = ln[A]₀ − kt → [A] = ${a0} × e^(−${k} × ${t}) = ${a0} × e^(−${sigfig(k * t, 3)}) = ${sci(a)} M.` };
    }),
    gen("integrated", "orders", "Zero- and second-order kinetics", (rand) => {
      const a0 = pick(rand, [0.2, 0.5, 0.8, 1.0, 1.5]);
      if (rand() < 0.5) {
        const k = pick(rand, [0.05, 0.1, 0.25, 0.5, 1.2]);
        const half = 1 / (k * a0);
        return { prompt: `A second-order reaction (rate = k[A]²) has k = ${k} M⁻¹s⁻¹ and [A]₀ = ${a0} M. What is the first half-life?`, value: half, unit: "s", distractors: [Math.LN2 / k, a0 / (2 * k), 1 / k], explanation: `Second order: t½ = 1/(k[A]₀) = 1/(${k} × ${a0}) = ${sci(half)} s. It gets longer as [A] drops.` };
      }
      const k = pick(rand, [0.002, 0.005, 0.01, 0.02]);
      const t = pick(rand, [10, 20, 30, 50]);
      const a = a0 - k * t;
      if (a <= 0) return { prompt: `A zero-order reaction has k = ${k} M/s and [A]₀ = ${a0} M. What is its half-life?`, value: a0 / (2 * k), unit: "s", distractors: [Math.LN2 / k, 1 / (k * a0), a0 / k], explanation: `Zero order: t½ = [A]₀/(2k) = ${a0}/(2 × ${k}) = ${sci(a0 / (2 * k))} s.` };
      return { prompt: `A zero-order reaction has k = ${k} M/s and [A]₀ = ${a0} M. What is [A] after ${t} s?`, value: a, unit: "M", distractors: [a0 * Math.exp(-k * t), a0 - k, 1 / (1 / a0 + k * t)], explanation: `[A] = [A]₀ − kt = ${a0} − ${k} × ${t} = ${sci(a)} M.` };
    }),
    gen("arrhenius", "ea", "Activation energy from two temperatures", (rand) => {
      const t1c = pick(rand, [20, 25, 30]);
      const dt = pick(rand, [10, 15, 20, 25]);
      const f = pick(rand, [1.8, 2, 2.5, 3, 4]);
      const t1 = t1c + 273.15;
      const t2 = t1 + dt;
      const ea = (R_J * Math.log(f)) / (1 / t1 - 1 / t2) / 1000;
      return {
        prompt: `A rate constant increases by a factor of ${f} when the temperature rises from ${t1c} °C to ${t1c + dt} °C. What is the activation energy, in kJ/mol?`,
        value: ea,
        unit: "kJ/mol",
        distractors: [(R_J * Math.log(f)) / (1 / t1c - 1 / (t1c + dt)) / 1000, (R_J * f) / (1 / t1 - 1 / t2) / 1000, (0.08206 * Math.log(f)) / (1 / t1 - 1 / t2), ea * 1000],
        explanation: `ln(k₂/k₁) = (Eₐ/R)(1/T₁ − 1/T₂). ln ${f} = ${sigfig(Math.log(f), 3)}; 1/${sigfig(t1, 5)} − 1/${sigfig(t2, 5)} = ${sigfig(1 / t1 - 1 / t2, 3)} K⁻¹. Eₐ = 8.314 × ${sigfig(Math.log(f), 3)} / ${sigfig(1 / t1 - 1 / t2, 3)} = ${sci(ea * 1000)} J/mol = ${sci(ea)} kJ/mol.`,
      };
    }),
    gen("arrhenius", "k2", "Rate constant at a new temperature", (rand) => {
      const ea = pick(rand, [40, 50, 55, 60, 75, 90]);
      const t1 = pick(rand, [298, 300, 310]);
      const t2 = t1 + pick(rand, [10, 20, 30, 50]);
      const k1 = pick(rand, [0.0015, 0.012, 0.05, 0.25, 1.8]);
      const k2 = k1 * Math.exp(((ea * 1000) / R_J) * (1 / t1 - 1 / t2));
      return { prompt: `A reaction has Eₐ = ${ea} kJ/mol and k = ${k1} s⁻¹ at ${t1} K. What is k at ${t2} K?`, value: k2, unit: "s⁻¹", distractors: [k1 * Math.exp((ea / R_J) * (1 / t1 - 1 / t2)) * 1.0 === k1 ? k1 * 1.2 : k1 * Math.exp((ea / R_J) * (1 / t1 - 1 / t2)), k1 * (t2 / t1), k1 / Math.exp(((ea * 1000) / R_J) * (1 / t1 - 1 / t2)), k1 * 2 ** ((t2 - t1) / 10)], explanation: `ln(k₂/k₁) = (${ea * 1000}/8.314)(1/${t1} − 1/${t2}) = ${sigfig(((ea * 1000) / R_J) * (1 / t1 - 1 / t2), 3)}, so k₂ = ${k1} × e^${sigfig(((ea * 1000) / R_J) * (1 / t1 - 1 / t2), 3)} = ${sci(k2)} s⁻¹. Convert kJ to J!` };
    }),
  ],
});
