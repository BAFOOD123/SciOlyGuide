// Circuit Lab, 2027 Division C. Scope follows content/guides/circuit-lab.md:
// Regional covers history, charge, quantities, AC/DC, DC circuits, Kirchhoff,
// diodes and digital logic; State/National add sequential logic, BJTs and op-amps.
// Questions are numbered per topic in order, so append new ones to keep ids stable.
import { defineBank, gen, mc, ms, num, sa, tf } from "../author.ts";
import { between, int, pick, round } from "../rng.ts";
import { sigfig, superscript } from "../format.ts";
import type { Rng } from "../types.ts";
import { battV, dot, line, ohms, resH, resV, signed, stdResistor, svgWrap } from "./kit.ts";

const K = 8.99e9;
const E_CHARGE = 1.602e-19;
const RHO_CU = 1.7e-8;
const par = (...rs: number[]) => 1 / rs.reduce((a, r) => a + 1 / r, 0);

/* ------------------------------- Figures ------------------------------- */

function seriesParallelFig(v: number, r1: number, r2: number, r3: number) {
  return {
    svg: svgWrap(
      360,
      190,
      battV(40, 35, 155, `${sigfig(v, 3)} V`) +
        resH(40, 190, 35, `R₁ = ${ohms(r1)}`) +
        resV(190, 35, 155, `R₂ = ${ohms(r2)}`) +
        line(190, 35, 300, 35) +
        resV(300, 35, 155, `R₃ = ${ohms(r3)}`) +
        line(40, 155, 300, 155) +
        dot(190, 35) +
        dot(190, 155),
    ),
    alt: `A ${sigfig(v, 3)} volt battery in series with R1 (${ohms(r1)}), which feeds R2 (${ohms(r2)}) and R3 (${ohms(r3)}) connected in parallel.`,
  };
}

function twoSourceFig(e1: number, e2: number, r1: number, r2: number, r3: number) {
  return {
    svg: svgWrap(
      390,
      200,
      battV(50, 40, 160, `E₁ = ${e1} V`) +
        resH(50, 195, 40, `R₁ = ${ohms(r1)}`) +
        resV(195, 40, 160, `R₃ = ${ohms(r3)}`) +
        resH(195, 340, 40, `R₂ = ${ohms(r2)}`) +
        battV(340, 40, 160, `E₂ = ${e2} V`, "right") +
        line(50, 160, 340, 160) +
        dot(195, 40) +
        dot(195, 160),
    ),
    alt: `Two batteries, E1 = ${e1} V on the left and E2 = ${e2} V on the right, both with positive terminal at the top. E1 connects through R1 (${ohms(r1)}) and E2 through R2 (${ohms(r2)}) to a shared top node; R3 (${ohms(r3)}) runs from that node to the shared bottom wire.`,
  };
}

/* ----------------------------- Logic helpers ----------------------------- */

type Expr = { text: string; f: (a: number, b: number, c: number) => number; leaf?: boolean };

function logicExpr(rand: Rng, depth: number): Expr {
  if (depth === 0) {
    const v = pick(rand, ["A", "B", "C"] as const);
    const neg = rand() < 0.35;
    const idx = { A: 0, B: 1, C: 2 }[v];
    const get = (a: number, b: number, c: number) => [a, b, c][idx]!;
    return { text: neg ? `${v}′` : v, f: neg ? (a, b, c) => 1 - get(a, b, c) : get, leaf: true };
  }
  const l = logicExpr(rand, depth - 1);
  const r = logicExpr(rand, rand() < 0.5 ? 0 : depth - 1);
  const wrap = (e: Expr) => (e.leaf ? e.text : `(${e.text})`);
  const op = pick(rand, ["and", "or", "xor", "nand", "nor"] as const);
  switch (op) {
    case "and":
      return { text: `${wrap(l)} · ${wrap(r)}`, f: (a, b, c) => l.f(a, b, c) & r.f(a, b, c) };
    case "or":
      return { text: `${wrap(l)} + ${wrap(r)}`, f: (a, b, c) => l.f(a, b, c) | r.f(a, b, c) };
    case "xor":
      return { text: `${wrap(l)} ⊕ ${wrap(r)}`, f: (a, b, c) => l.f(a, b, c) ^ r.f(a, b, c) };
    case "nand":
      return { text: `(${wrap(l)} · ${wrap(r)})′`, f: (a, b, c) => 1 - (l.f(a, b, c) & r.f(a, b, c)) };
    case "nor":
      return { text: `(${wrap(l)} + ${wrap(r)})′`, f: (a, b, c) => 1 - (l.f(a, b, c) | r.f(a, b, c)) };
  }
}

const bin = (n: number, width = 0) => `${n.toString(2).padStart(width, "0")}₂`;

const COLORS = ["Black", "Brown", "Red", "Orange", "Yellow", "Green", "Blue", "Violet", "Gray", "White"] as const;

export default defineBank({
  event: "circuit-lab",
  name: "Circuit Lab",
  blurb: "DC circuits, diodes, digital logic and the history of electricity. State and National add flip-flops, BJTs and op-amps.",
  topics: [
    { slug: "history", group: "Foundations", label: "History of electricity" },
    { slug: "charge", group: "Foundations", label: "Charge, fields & static" },
    { slug: "quantities", group: "Foundations", label: "Current, voltage, power & energy" },
    { slug: "acdc", group: "Foundations", label: "AC vs DC & electrical safety" },
    { slug: "series-parallel", group: "DC circuits", label: "Series & parallel circuits" },
    { slug: "kirchhoff", group: "DC circuits", label: "Kirchhoff's laws" },
    { slug: "meters", group: "DC circuits", label: "Multimeters & breadboards" },
    { slug: "diodes", group: "Semiconductors", label: "PN junctions, diodes & LEDs" },
    { slug: "logic", group: "Digital logic", label: "Gates & Boolean algebra" },
    { slug: "combinational", group: "Digital logic", label: "Adders, multiplexers & binary" },
    { slug: "sequential", group: "Digital logic", label: "Clocks, timing & flip-flops", level: 2 },
    { slug: "bjt", group: "Semiconductors", label: "BJT transistors", level: 2 },
    { slug: "opamp", group: "Semiconductors", label: "Ideal op-amps", level: 2 },
  ],
  questions: [
    /* ------------------------------- History ------------------------------- */
    mc("history", "Who built the voltaic pile in 1800, the first true battery?", "Alessandro Volta", ["Charles-Augustin de Coulomb", "André-Marie Ampère", "Georg Ohm"], "Volta stacked zinc and copper discs separated by brine-soaked cloth. The volt is named for him."),
    mc("history", "Coulomb measured the force between charges in 1785 using a:", "Torsion balance", ["Leyden jar", "Galvanometer", "Voltaic pile"], "Coulomb's torsion balance measured the tiny twist a charged sphere produced, giving F ∝ q₁q₂/r²."),
    mc("history", "Who published the relationship V = IR in 1827?", "Georg Ohm", ["Gustav Kirchhoff", "Alessandro Volta", "Michael Faraday"], "Ohm's law (1827): current through a conductor is proportional to the voltage across it. The ohm (Ω) is named for him."),
    mc("history", "Which mathematician's 1854 book *The Laws of Thought* became the basis of digital logic?", "George Boole", ["Gustav Kirchhoff", "Heinrich Hertz", "Charles Babbage"], "Boole's algebra of true/false values is the Boolean algebra used to design logic circuits."),
    mc("history", "Who first generated and detected radio waves (1887), confirming Maxwell's electromagnetic waves?", "Heinrich Hertz", ["Guglielmo Marconi", "Michael Faraday", "André-Marie Ampère"], "Hertz produced and detected radio waves in his lab in 1887. Marconi later built practical radio systems. The hertz (Hz) is named for Hertz."),
    mc("history", "Who discovered electromagnetic induction in 1831, the principle behind generators and transformers?", "Michael Faraday", ["Georg Ohm", "Alessandro Volta", "Charles-Augustin de Coulomb"], "Faraday showed a changing magnetic field induces a current in a nearby circuit."),
    mc("history", "Benjamin Franklin is credited with introducing which pair of terms?", "Positive and negative charge", ["Anode and cathode", "Voltage and current", "Electron and proton"], "Franklin described charge as an excess (positive) or deficit (negative) of 'electric fluid'. Faraday introduced anode and cathode."),
    sa("history", "The SI unit of electric charge is named after which scientist?", ["Coulomb", "Charles-Augustin de Coulomb", "Charles Coulomb"], "One coulomb (C) is the charge carried by one ampere in one second.", { distractors: ["Volta", "Ampère", "Faraday"] }),
    mc("history", "Who discovered the electron in 1897?", "J. J. Thomson", ["Ernest Rutherford", "Robert Millikan", "Niels Bohr"], "Thomson's cathode-ray experiments showed the rays were made of tiny negative particles. Millikan later measured their charge."),
    mc("history", "Volta's original pile stacked discs of which two metals, separated by brine-soaked cloth?", "Zinc and copper", ["Iron and lead", "Aluminum and nickel", "Tin and gold"], "Two different metals in an electrolyte make a cell; stacking cells adds their voltages."),
    mc("history", "The unit of current honors the scientist who studied the forces between current-carrying wires:", "André-Marie Ampère", ["James Watt", "Alessandro Volta", "Georg Ohm"], "Ampère founded electrodynamics in the 1820s; the ampere (A) is named for him."),
    mc("history", "Which of these came first?", "Coulomb's law (1785)", ["Volta's pile (1800)", "Ohm's law (1827)", "Hertz's radio waves (1887)"], "Coulomb 1785 → Volta 1800 → Ampère 1820s → Ohm 1827 → Kirchhoff 1845 → Boole 1854 → Hertz 1887."),
    mc("history", "Gustav Kirchhoff stated his current and voltage laws in:", "1845", ["1785", "1800", "1887"], "Kirchhoff published his circuit laws in 1845 as a student, generalizing Ohm's work to networks."),

    /* ------------------------ Charge, fields & static ------------------------ */
    tf("charge", "Like charges attract and opposite charges repel.", false, "It's the reverse: like charges repel, opposite charges attract."),
    mc("charge", "If the distance between two point charges is tripled, the electric force between them becomes:", "1/9 as large", ["1/3 as large", "3 times as large", "9 times as large"], "Coulomb's law is an inverse-square law: F ∝ 1/r², so tripling r divides F by 3² = 9."),
    mc("charge", "If both charges are doubled and the distance stays the same, the force becomes:", "4 times as large", ["2 times as large", "Half as large", "Unchanged"], "F ∝ q₁q₂, so doubling both multiplies F by 2 × 2 = 4."),
    mc("charge", "Electric field lines point:", "Away from positive charges and toward negative charges", ["Toward positive charges and away from negative charges", "In circles around every charge", "Perpendicular to the force on a positive test charge"], "The field points in the direction of the force on a positive test charge: away from + and toward −."),
    mc("charge", "Charging two materials by rubbing them together is called the:", "Triboelectric effect", ["Photoelectric effect", "Piezoelectric effect", "Seebeck effect"], "Rubbing transfers electrons from one material to the other (walking on carpet, a balloon on hair)."),
    mc("charge", "A negatively charged rod is held near (not touching) a neutral metal sphere. The sphere is briefly grounded, then the ground is removed before the rod. The sphere ends up:", "Positively charged", ["Negatively charged", "Neutral", "Positive on one side and negative on the other"], "Charging by induction: the rod pushes electrons out of the sphere to ground; removing the ground traps the deficit, leaving the sphere positive (opposite the rod)."),
    mc("charge", "The electric field unit N/C is equivalent to:", "V/m", ["J/C", "A/m", "Ω·m"], "E = V/d for a uniform field, so N/C = V/m."),
    tf("charge", "Static shocks are more common in dry winter air than in humid summer air.", true, "Moist air and the thin water film on surfaces let charge leak away; dry air lets it build up."),
    mc("charge", "Why is a person inside a metal car fairly safe from a lightning strike?", "The metal body carries the current around the outside of the cabin", ["The rubber tires insulate the car from the ground", "Lightning cannot strike moving objects", "The car's battery absorbs the charge"], "The metal shell acts like a Faraday cage. The tires are irrelevant: lightning has already crossed kilometers of air."),
    mc("charge", "Electronics technicians wear grounded wrist straps to prevent:", "Electrostatic discharge damage to components", ["Electric shock from wall outlets", "Magnetic interference", "Overheating of solder joints"], "Body charge can zap sensitive chips (ESD). A grounded strap bleeds it away slowly."),
    mc("charge", "The elementary charge (the magnitude of an electron's charge) is about:", "1.602 × 10⁻¹⁹ C", ["9.11 × 10⁻³¹ C", "6.022 × 10²³ C", "8.99 × 10⁹ C"], "e = 1.602 × 10⁻¹⁹ C. (9.11 × 10⁻³¹ is the electron's mass in kg; 8.99 × 10⁹ is Coulomb's constant.)"),
    mc("charge", "An object becomes negatively charged when it:", "Gains electrons", ["Loses electrons", "Gains protons", "Loses neutrons"], "In everyday charging only electrons move; protons stay bound in nuclei."),
    tf("charge", "When a balloon is rubbed on hair, the negative charge the balloon gains equals the positive charge the hair is left with.", true, "Charge is conserved: electrons just move from the hair to the balloon."),
    mc("charge", "The main job of a lightning rod is to:", "Give a strike a low-resistance path safely to ground", ["Store the strike's charge for later use", "Repel lightning away from the building", "Stop clouds from becoming charged"], "The rod and its heavy ground cable carry the current around the building instead of through it."),

    /* ------------------ Current, voltage, power & energy ------------------ */
    mc("quantities", "One volt equals one:", "Joule per coulomb", ["Coulomb per second", "Watt per ampere squared", "Ohm per ampere"], "Voltage is energy per unit charge: 1 V = 1 J/C."),
    mc("quantities", "One ampere equals one:", "Coulomb per second", ["Joule per coulomb", "Volt per second", "Watt per volt squared"], "Current is the rate of charge flow: 1 A = 1 C/s."),
    mc("quantities", "One kilowatt-hour of energy equals:", "3.6 × 10⁶ J", ["1,000 J", "3.6 × 10³ J", "6.0 × 10⁴ J"], "1 kWh = 1000 W × 3600 s = 3.6 × 10⁶ J."),
    mc("quantities", "In a metal wire, electrons drift:", "From the negative terminal toward the positive terminal", ["From the positive terminal toward the negative terminal", "Back and forth with no net motion", "At nearly the speed of light"], "Electrons are negative, so they move opposite to conventional current (which is defined + to −). Their drift speed is tiny (fractions of a mm/s)."),
    mc("quantities", "A copper wire is replaced by one twice as long with the same thickness. Its resistance:", "Doubles", ["Halves", "Quadruples", "Stays the same"], "R = ρL/A: resistance is proportional to length."),
    mc("quantities", "A wire is replaced by one with twice the diameter (same length and material). Its resistance becomes:", "One quarter as large", ["Half as large", "Twice as large", "Four times as large"], "Area ∝ diameter², so doubling the diameter quadruples A and divides R = ρL/A by 4."),
    mc("quantities", "The SI unit of resistivity (ρ) is the:", "Ohm-meter (Ω·m)", ["Ohm per meter (Ω/m)", "Siemens (S)", "Ohm per square meter (Ω/m²)"], "From R = ρL/A, ρ = RA/L has units Ω·m²/m = Ω·m."),
    mc("quantities", "A resistor's fourth band is silver. Its tolerance is:", "±10%", ["±5%", "±1%", "±20%"], "Gold = ±5%, silver = ±10%, brown = ±1%."),
    mc("quantities", "In the resistor color code, violet stands for the digit:", "7", ["6", "8", "9"], "Black 0, brown 1, red 2, orange 3, yellow 4, green 5, blue 6, violet 7, gray 8, white 9."),
    mc("quantities", "A battery's rating in mAh (milliamp-hours) measures its:", "Charge capacity", ["Voltage", "Power output", "Internal resistance"], "mA × h is a current times a time, which is charge. Multiply by the voltage to get energy (Wh)."),
    mc("quantities", "As a metal wire heats up, its resistance usually:", "Increases", ["Decreases", "Stays exactly the same", "Drops to zero"], "Hotter atoms vibrate more and scatter electrons more, so resistance rises (an incandescent filament's cold resistance is far lower than its hot resistance)."),
    num("quantities", "A 3,000 mAh phone battery has a nominal voltage of 3.7 V. How much energy does it store, in watt-hours?", 11.1, { unit: "Wh", distractors: ["3.7 Wh", "811 Wh", "11,100 Wh"] }, "Energy = capacity × voltage = 3.0 Ah × 3.7 V = 11.1 Wh."),
    mc("quantities", "Which is NOT a correct formula for electrical power?", "P = IR²", ["P = IV", "P = I²R", "P = V²/R"], "Combine P = IV with V = IR: P = I²R = V²/R. IR² has the wrong units."),
    mc("quantities", "Doubling the voltage across a fixed resistor changes the power it dissipates by a factor of:", "4", ["2", "1/2", "√2"], "P = V²/R, so P scales with the square of the voltage."),
    tf("quantities", "In a metal wire, conventional current and electron flow point in the same direction.", false, "Conventional current is defined as the flow of positive charge (+ to −); electrons flow the opposite way."),

    /* --------------------------- AC vs DC & safety --------------------------- */
    mc("acdc", "What is the frequency of the power grid in the United States?", "60 Hz", ["50 Hz", "120 Hz", "25 Hz"], "North America uses 60 Hz; most of Europe, Asia and Africa use 50 Hz."),
    mc("acdc", "Why is electric power sent over long distances at very high voltage?", "Lower current for the same power means less I²R heating in the lines", ["Higher voltage makes electrons travel faster", "High voltage cannot leak through insulators", "Transformers only work above 100 kV"], "P = IV, so raising V lowers I. Line loss is I²R, so it drops with the square of the current."),
    tf("acdc", "A transformer can step up a steady DC voltage.", false, "Transformers need a changing magnetic flux, which only a changing (AC) current provides."),
    mc("acdc", "In the 'War of the Currents' of the 1880s–90s, who championed DC power distribution?", "Thomas Edison", ["George Westinghouse", "Nikola Tesla", "Alessandro Volta"], "Edison backed DC; Westinghouse and Tesla backed AC, which won because transformers made long-distance transmission practical."),
    mc("acdc", "Today, high-voltage DC (HVDC) transmission is mainly used for:", "Very long lines and undersea cables", ["Household wiring", "Short neighborhood distribution lines", "Powering electric motors in homes"], "Over very long distances and in cables, HVDC avoids some AC losses, so it's used despite needing converter stations."),
    mc("acdc", "Roughly what current through the chest is the commonly quoted threshold for ventricular fibrillation?", "About 100 mA", ["About 1 mA", "About 1 µA", "About 10 mA"], "~1 mA is barely felt, ~10–20 mA can stop you letting go, and ~100 mA across the heart can trigger fibrillation."),
    mc("acdc", "A GFCI outlet trips when it detects:", "A difference between the current going out and the current coming back", ["A voltage above 120 V", "Total current above 15 A", "A plug inserted upside down"], "If a few milliamps (~5 mA) leak to ground, possibly through a person, the outgoing and returning currents differ and the GFCI cuts power."),
    mc("acdc", "A fuse protects a circuit by:", "Melting and opening the circuit when the current is too high", ["Lowering the voltage when the current is too high", "Storing extra charge", "Converting AC to DC"], "The fuse wire heats up (I²R) and melts above its rating. A breaker does the same job but can be reset."),
    mc("acdc", "Why is an electric shock more dangerous with wet skin?", "Wet skin has much lower resistance, so more current flows", ["Water raises the voltage of the source", "Wet skin has higher resistance and heats up", "Water turns DC into AC"], "For the same voltage, I = V/R; wet skin can drop the body's resistance from ~100 kΩ to ~1 kΩ."),
    ms("acdc", "Which of these are DC sources? Select all that apply.", ["Alkaline battery", "Solar cell", "USB port"], ["Household wall outlet", "Power-plant alternator"], "Batteries, solar cells and USB supply direct current. Wall outlets and power-plant alternators supply AC."),
    mc("acdc", "Which device makes it easy to change AC from one voltage to another?", "Transformer", ["Rectifier", "Fuse", "Diode"], "A transformer's turns ratio sets the voltage ratio, which only works with AC."),
    mc("acdc", "Which device converts AC to DC?", "Rectifier", ["Transformer", "Inverter", "Fuse"], "A rectifier (diodes) lets current through in only one direction. An inverter does the reverse (DC → AC)."),
    mc("acdc", "A circuit breaker differs from a fuse because it:", "Can be reset after it trips", ["Works only on DC", "Protects against low voltage", "Has no current rating"], "Both open the circuit on overcurrent; a fuse must be replaced, a breaker is just switched back on."),

    /* ------------------------- Series & parallel ------------------------- */
    tf("series-parallel", "The equivalent resistance of resistors in parallel is always less than the smallest individual resistor.", true, "Each added branch is another path for current, so the total resistance drops below the smallest one."),
    mc("series-parallel", "A third bulb is added in series with two identical bulbs on a battery. The original bulbs:", "Get dimmer", ["Get brighter", "Stay the same", "Go out"], "More series resistance means less current through every bulb."),
    mc("series-parallel", "Adding another bulb in parallel across an ideal battery makes the total current from the battery:", "Increase", ["Decrease", "Stay the same", "Drop to zero"], "Each branch gets the full voltage and draws its own current, so the total current is the sum of more branches. The other bulbs stay just as bright."),
    mc("series-parallel", "A series circuit has a break (an open) in it. The voltage measured across the gap is:", "The full source voltage", ["Zero", "Half the source voltage", "Impossible to measure"], "With no current, no resistor drops any voltage, so the whole source voltage appears across the open."),
    mc("series-parallel", "In a series circuit, one resistor is shorted by a wire. What happens?", "Its voltage drops to zero and the current in the circuit increases", ["Its voltage rises to the full source voltage", "The current drops to zero", "Nothing changes"], "The short has (nearly) zero resistance, so the bypassed resistor gets no voltage and the total resistance falls."),
    mc("series-parallel", "Household outlets are wired in parallel so that:", "Each device gets the full voltage and works independently", ["The current through each device is the same", "Switching one device off turns all of them off", "The total resistance is as large as possible"], "Parallel branches share the same voltage and can be switched independently."),
    mc("series-parallel", "Four 100 Ω resistors in parallel have an equivalent resistance of:", "25 Ω", ["400 Ω", "100 Ω", "4 Ω"], "n equal resistors in parallel: R/n = 100/4 = 25 Ω."),
    mc("series-parallel", "A 2 Ω and a 3 Ω resistor in parallel have an equivalent resistance of:", "1.2 Ω", ["5 Ω", "0.83 Ω", "6 Ω"], "R₁R₂/(R₁ + R₂) = 6/5 = 1.2 Ω. (0.83 is 1/1.2: forgetting to flip the sum of reciprocals.)"),
    mc("series-parallel", "Old-style holiday lights wired in series all go dark when one bulb burns out because:", "The failed bulb opens the only path for current", ["The other bulbs get too much voltage", "The failed bulb shorts the battery", "The voltage across the others doubles"], "A series circuit has a single loop; any break stops the current everywhere."),
    mc("series-parallel", "12 V is applied across a 4 Ω resistor in series with a parallel pair of 6 Ω and 3 Ω. What current flows through the 3 Ω resistor?", "1.33 A", ["0.667 A", "2.00 A", "4.00 A"], "6 ∥ 3 = 2 Ω, total 6 Ω, I = 2 A. The pair gets 2 A × 2 Ω = 4 V, so the 3 Ω carries 4/3 = 1.33 A (and the 6 Ω carries 0.667 A)."),
    tf("series-parallel", "In a series circuit, the largest resistor has the largest voltage drop.", true, "Same current everywhere, so V = IR is largest where R is largest."),
    tf("series-parallel", "In a parallel circuit, the branch with the largest resistance carries the most current.", false, "Same voltage across each branch, so I = V/R is largest in the smallest resistor."),
    mc("series-parallel", "A real battery's terminal voltage drops when it supplies more current because of its:", "Internal resistance", ["Capacitance", "Frequency", "Polarity"], "V_terminal = ε − Ir: the larger the current, the more voltage is lost inside the battery."),

    /* --------------------------- Kirchhoff's laws --------------------------- */
    mc("kirchhoff", "Kirchhoff's current law (KCL) is a statement of conservation of:", "Charge", ["Energy", "Momentum", "Power"], "Charge can't pile up at a node, so current in = current out."),
    mc("kirchhoff", "Kirchhoff's voltage law (KVL) is a statement of conservation of:", "Energy", ["Charge", "Current", "Resistance"], "A charge going around any closed loop ends with the same potential energy it started with, so the voltage rises and drops add to zero."),
    mc("kirchhoff", "Solving a circuit with Kirchhoff's laws, a branch current comes out negative. This means:", "It flows opposite to the direction you assumed", ["You made an arithmetic error", "The branch has negative resistance", "No current flows in that branch"], "Pick any direction to start; a negative answer just means the real current goes the other way."),
    num("kirchhoff", "A loop contains a 12 V battery and three resistors. Two of them drop 5 V and 4 V. What is the voltage across the third resistor?", 3, { unit: "V", distractors: ["9 V", "21 V", "1 V"] }, "KVL: 12 − 5 − 4 − V₃ = 0, so V₃ = 3 V."),
    num("kirchhoff", "At a node, currents of 2 A and 3 A flow in, and 1.5 A flows out on one wire. How much current flows out on the only other wire?", 3.5, { unit: "A", distractors: ["6.5 A", "0.5 A", "5 A"] }, "KCL: 2 + 3 = 1.5 + I, so I = 3.5 A."),
    tf("kirchhoff", "Kirchhoff's voltage law applies only to circuits with a single battery.", false, "KVL holds around every closed loop in any circuit, which is exactly why it's needed for multi-source circuits."),
    mc("kirchhoff", "When writing a KVL equation, crossing a battery from its − terminal to its + terminal counts as:", "A rise of +ε", ["A drop of −ε", "Zero", "A drop of −IR"], "Going from − to + inside a source raises the potential by its emf."),
    mc("kirchhoff", "When writing a KVL equation, crossing a resistor in the same direction as its assumed current counts as:", "A drop of −IR", ["A rise of +IR", "Zero", "A rise of +ε"], "Current flows from higher to lower potential through a resistor, so moving with it is a drop."),

    /* ------------------------ Multimeters & breadboards ------------------------ */
    mc("meters", "To measure the voltage across a resistor, connect the meter:", "In parallel with the resistor", ["In series with the resistor", "Across the battery only", "With the circuit turned off"], "A voltmeter reads the potential difference between two points, so it goes across (in parallel with) the part."),
    mc("meters", "To measure the current through a resistor, the meter must be:", "In series, so the current passes through it", ["In parallel with the resistor", "Connected across the battery", "Set to resistance mode"], "Break the circuit and let the current flow through the ammeter, which has very low resistance."),
    mc("meters", "To measure a resistor's resistance accurately, you should:", "Turn the power off and take the resistor out of the circuit", ["Measure it while current is flowing", "Put the meter in series with it", "Measure across the battery"], "An ohmmeter supplies its own small current; outside voltage spoils the reading and parallel paths in the circuit change it."),
    mc("meters", "A multimeter's continuity mode is most useful for:", "Checking whether two points are connected", ["Measuring a battery's voltage", "Measuring current", "Finding an LED's color"], "It beeps when there's a low-resistance path, which is great for finding broken wires and checking breadboard connections."),
    mc("meters", "In diode-test mode, a good silicon diode connected in the forward direction reads about:", "0.5–0.7 V", ["0 V", "5 V", "OL in both directions"], "The meter shows the forward voltage drop. Reversed, it reads OL (open). LEDs read higher (around 1.8–3 V) and may glow faintly."),
    mc("meters", "On a standard breadboard, which holes are connected internally?", "Each short row of five holes on one side of the center trench", ["Every hole in a long column across the trench", "No holes; you must add jumper wires", "All holes in the board"], "Each group of five is one node; the trench separates the two halves. The long edge rails are separate power buses."),
    mc("meters", "Chips (ICs) are placed across the center trench of a breadboard so that:", "Each pin is in its own row", ["The chip stays cool", "All the pins are shorted together", "The power rails reach the chip"], "If a chip sat along one row, opposite pins would be shorted together."),
    tf("meters", "On every breadboard, the power rails run unbroken along the full length.", false, "Many boards split the rails in the middle. Check with continuity mode or ask the supervisor (the rules allow it)."),
    mc("meters", "What happens if you connect a multimeter in current mode directly across a battery?", "It nearly shorts the battery, which can blow the meter's fuse", ["It reads the battery's voltage", "It reads zero", "It measures the battery's internal resistance safely"], "An ammeter has very low resistance, so across a source it draws a huge current."),
    mc("meters", "An ideal voltmeter has:", "Infinite resistance", ["Zero resistance", "The same resistance as the circuit", "Resistance equal to 1 Ω"], "It must draw no current, so it doesn't disturb the circuit it measures. An ideal ammeter has zero resistance."),
    mc("meters", "In resistance mode, a multimeter reads \"OL\" across a component. This most likely means:", "An open circuit, or a resistance above the meter's range", ["A short circuit", "A dead meter battery", "A resistance of exactly 0 Ω"], "OL (overload) means the resistance is too large to measure on this range — often a break."),

    /* ------------------------- Diodes & LEDs ------------------------- */
    mc("diodes", "The forward voltage of a typical silicon diode is about:", "0.7 V", ["0.3 V", "1.8 V", "3.3 V"], "Silicon ≈ 0.6–0.7 V. Germanium and Schottky diodes ≈ 0.2–0.3 V. LEDs are higher."),
    mc("diodes", "On a real diode, the painted band marks the:", "Cathode", ["Anode", "Gate", "Base"], "The band matches the bar in the symbol: the cathode, where conventional current leaves."),
    mc("diodes", "On a new LED, the longer leg is the:", "Anode (+)", ["Cathode (−)", "Gate", "Emitter"], "Long leg = anode (+). The cathode is the shorter leg, on the flat side of the case."),
    mc("diodes", "p-type silicon is made by doping with an element like:", "Boron", ["Phosphorus", "Arsenic", "Germanium"], "Boron has 3 valence electrons, leaving 'holes'. Phosphorus and arsenic (5 valence electrons) make n-type."),
    mc("diodes", "n-type silicon has extra free electrons because it is doped with:", "Phosphorus", ["Boron", "Gallium", "Aluminum"], "Phosphorus has 5 valence electrons; the 5th is free to conduct. Boron, gallium and aluminum make p-type."),
    mc("diodes", "At a PN junction, the zone with almost no free charge carriers is the:", "Depletion region", ["Breakdown region", "Saturation region", "Active region"], "Electrons and holes near the junction recombine, leaving fixed ions and a built-in voltage."),
    mc("diodes", "Zener diodes are designed to be used:", "In reverse breakdown, as a voltage reference", ["Only in forward bias, to emit light", "As amplifiers", "To store charge"], "A Zener breaks down at a precise reverse voltage and holds it nearly constant."),
    mc("diodes", "A full-wave bridge rectifier uses how many diodes?", "4", ["1", "2", "6"], "Four diodes steer both halves of the AC wave the same way through the load."),
    mc("diodes", "Which LED color typically has the highest forward voltage?", "Blue", ["Red", "Yellow", "Infrared"], "Higher-energy (shorter-wavelength) light needs a bigger band gap: blue and white ~3.0–3.3 V vs red ~1.8–2.0 V."),
    mc("diodes", "A solar cell is essentially:", "A large PN junction that produces current when light creates electron–hole pairs", ["A tiny battery that stores sunlight", "A resistor whose value changes with light", "A transformer for light"], "Absorbed photons free electrons and holes, which the junction's field sweeps apart, driving a current."),
    mc("diodes", "Why shouldn't two different LEDs share one resistor in parallel?", "Their forward voltages differ, so one hogs the current", ["Parallel LEDs always short the supply", "LEDs only work in series", "The resistor would need to be twice as large"], "The LED with the lower forward voltage takes most of the current. Use a separate resistor for each, or put them in series."),
    mc("diodes", "Schottky and germanium diodes have a forward voltage of about:", "0.2–0.3 V", ["0.7 V", "1.8–2.0 V", "3.0–3.3 V"], "Lower than silicon's ~0.7 V, which is why Schottky diodes are used where voltage loss matters."),
    mc("diodes", "An LED emits light when:", "Electrons and holes recombine at the junction", ["The diode is reverse biased", "Current heats a filament", "Its depletion region widens"], "Each recombination releases energy roughly equal to the band gap as a photon."),
    tf("diodes", "A reverse-biased silicon diode conducts freely once the reverse voltage passes 0.7 V.", false, "Reverse biased, it blocks until its breakdown voltage, which is usually tens of volts or more (except Zeners designed for lower values)."),
    mc("diodes", "The arrow in a diode's schematic symbol points:", "In the direction conventional current can flow (anode to cathode)", ["In the direction electrons flow", "Toward the anode", "Toward the higher voltage"], "Forward current flows along the arrow, into the bar (cathode)."),

    /* ------------------------ Gates & Boolean algebra ------------------------ */
    mc("logic", "A NAND gate outputs 0 only when:", "Both inputs are 1", ["Both inputs are 0", "The inputs differ", "Either input is 0"], "NAND = NOT AND: AND gives 1 only for 1,1, so NAND gives 0 only there."),
    mc("logic", "An XOR gate outputs 1 when:", "The inputs differ", ["Both inputs are 1", "Both inputs are 0", "At least one input is 1"], "Exclusive OR: one or the other, but not both."),
    mc("logic", "A NOR gate outputs 1 only when:", "Both inputs are 0", ["Both inputs are 1", "The inputs differ", "At least one input is 1"], "NOR = NOT OR: OR gives 0 only for 0,0, so NOR gives 1 only there."),
    mc("logic", "By De Morgan's law, (A · B)′ equals:", "A′ + B′", ["A′ · B′", "A + B", "(A + B)′"], "Break the bar and change the sign: NOT (A AND B) = (NOT A) OR (NOT B)."),
    mc("logic", "By De Morgan's law, (A + B)′ equals:", "A′ · B′", ["A′ + B′", "A · B", "(A · B)′"], "NOT (A OR B) = (NOT A) AND (NOT B)."),
    mc("logic", "Which gates are 'universal' (can build any logic function by themselves)?", "NAND and NOR", ["AND and OR", "XOR and XNOR", "NOT and buffer"], "With only NAND gates (or only NOR gates) you can make NOT, AND and OR, and therefore anything."),
    mc("logic", "A + A·B simplifies to:", "A", ["B", "A·B", "A + B"], "Absorption: A + AB = A(1 + B) = A."),
    mc("logic", "A + A′B simplifies to:", "A + B", ["A", "A′ + B", "B"], "A + A′B = (A + A′)(A + B) = A + B."),
    mc("logic", "A · A′ equals:", "0", ["1", "A", "A′"], "A variable and its complement are never both 1."),
    mc("logic", "How do you make a NOT gate from a single NAND gate?", "Tie both inputs together", ["Ground one input", "Connect one input to the output", "Leave one input floating"], "A NAND A = (A · A)′ = A′. (Tying one input to logic 1 also works.)"),
    mc("logic", "Which NAND-only circuit computes A OR B?", "(A NAND A) NAND (B NAND B)", ["(A NAND B) NAND (A NAND B)", "A NAND B", "(A NAND B) NAND A"], "A NAND A = A′ and B NAND B = B′; then (A′ · B′)′ = A + B by De Morgan. (A NAND B) NAND (A NAND B) is AND."),
    mc("logic", "How many rows does a truth table for 4 inputs have?", "16", ["8", "4", "32"], "Each input doubles the rows: 2⁴ = 16."),
    mc("logic", "An XNOR gate outputs 1 when:", "Both inputs are the same", ["The inputs differ", "Both inputs are 1 only", "Either input is 1"], "XNOR is the complement of XOR: it's an equality detector."),
    mc("logic", "A circuit's output is 1 only when A = 1 and B = 0. Its Boolean expression is:", "A · B′", ["A′ · B", "A + B′", "A ⊕ B"], "Sum of products: one row with output 1 → A AND (NOT B)."),
    mc("logic", "A·B + A·B′ simplifies to:", "A", ["B", "A·B", "1"], "Factor out A: A(B + B′) = A · 1 = A."),
    mc("logic", "A Karnaugh map is used to:", "Simplify a Boolean expression by grouping adjacent 1s", ["Measure propagation delay", "Convert binary to decimal", "Find an op-amp's gain"], "Neighboring cells differ by one variable, so grouping them eliminates that variable."),

    /* -------------------- Adders, multiplexers & binary -------------------- */
    mc("combinational", "A half adder's outputs are:", "Sum = A ⊕ B, Carry = A · B", ["Sum = A · B, Carry = A ⊕ B", "Sum = A + B, Carry = A · B", "Sum = A ⊕ B, Carry = A + B"], "1 + 1 = 10₂: sum bit 0 (XOR), carry 1 (AND)."),
    mc("combinational", "A full adder's sum output is:", "A ⊕ B ⊕ C_in", ["A · B · C_in", "A + B + C_in", "(A ⊕ B) · C_in"], "The sum bit is 1 when an odd number of the three inputs are 1."),
    mc("combinational", "A 2:1 multiplexer has Y = S′A + SB. When S = 1, the output Y equals:", "B", ["A", "0", "A · B"], "S = 1 kills the S′A term and passes B."),
    mc("combinational", "A decoder with 3 input lines can drive how many outputs?", "8", ["3", "6", "9"], "n inputs select one of 2ⁿ outputs: 2³ = 8."),
    num("combinational", "What is 1101₂ in decimal?", 13, { distractors: ["11", "1,101", "15"] }, "1101₂ = 8 + 4 + 0 + 1 = 13."),
    mc("combinational", "What is 0110₂ + 0111₂?", "1101₂", ["1111₂", "1011₂", "0001₂"], "6 + 7 = 13 = 1101₂."),
    mc("combinational", "With 8 bits, the largest whole number you can represent (unsigned) is:", "255", ["256", "127", "8"], "n bits cover 0 to 2ⁿ − 1, so 8 bits reach 2⁸ − 1 = 255."),
    mc("combinational", "A ripple-carry adder is built by:", "Chaining full adders so each carry-out feeds the next stage's carry-in", ["Connecting half adders in parallel", "Using one multiplexer per bit", "Feeding the sum back into the input"], "The carry 'ripples' from the least significant bit to the most significant, which also makes it slow for long words."),
    mc("combinational", "A chip that lights the right segments of a 7-segment display for a binary input is an example of a:", "Decoder", ["Multiplexer", "Flip-flop", "Comparator"], "It decodes a binary (or BCD) input into the pattern of segment outputs."),
    mc("combinational", "In binary, 1 + 1 equals:", "10₂", ["2₂", "11₂", "0₂"], "1 + 1 = 2 = 10₂: write 0, carry 1."),
    mc("combinational", "A full adder has A = 1, B = 1 and C_in = 1. Its outputs are:", "Sum = 1, C_out = 1", ["Sum = 0, C_out = 1", "Sum = 1, C_out = 0", "Sum = 0, C_out = 0"], "1 + 1 + 1 = 3 = 11₂, so both the sum and the carry are 1."),

    /* ---------------------- Clocks, timing & flip-flops ---------------------- */
    mc("sequential", "On the active clock edge, a D flip-flop's output Q:", "Takes the value of D", ["Toggles", "Resets to 0", "Holds its value no matter what D is"], "D for 'data' (or 'delay'): Q copies D at the edge and holds it until the next edge."),
    mc("sequential", "A JK flip-flop with J = K = 1 will, on each clock edge:", "Toggle", ["Set to 1", "Reset to 0", "Hold"], "J = K = 1 is the toggle condition, which fixes the SR latch's invalid state."),
    mc("sequential", "For an SR latch built from two NOR gates, which input combination is invalid?", "S = 1, R = 1", ["S = 0, R = 0", "S = 1, R = 0", "S = 0, R = 1"], "Both outputs would be forced to 0 (no longer complements), and releasing both at once gives an unpredictable result."),
    mc("sequential", "Chaining T flip-flops (T = 1), each feeding the next one's clock, makes a:", "Binary counter where each stage halves the frequency", ["Multiplexer", "Shift register that doubles the frequency", "Half adder"], "Each stage toggles once per two input pulses, dividing the frequency by 2."),
    mc("sequential", "Propagation delay is:", "The time from an input change to the resulting output change", ["The time a clock signal is high", "The time a capacitor takes to charge", "The delay before power-on reset"], "Gates take nanoseconds to respond; the slowest path sets how fast you can clock a circuit."),
    mc("sequential", "Rise time is usually measured between:", "10% and 90% of the signal swing", ["0% and 100% of the swing", "50% and 100% of the swing", "One clock edge and the next"], "Using 10–90% avoids the slow, ill-defined tails at the start and end of the edge."),
    mc("sequential", "A clock's duty cycle is:", "The fraction of each period that the signal is high", ["The number of cycles per second", "The time between rising edges", "The voltage of the high level"], "Duty cycle = time high ÷ period; a symmetric square wave is 50%."),
    mc("sequential", "Two signals that should change together arrive at slightly different times, making the output briefly flicker. This is called a:", "Glitch caused by a race condition", ["Metastable reset", "Duty-cycle error", "Clock division"], "Unequal path delays create a race; the momentary wrong output is a glitch (hazard)."),
    mc("sequential", "In an SR latch with S = 0 and R = 0, the output:", "Holds its previous state", ["Is set to 1", "Is reset to 0", "Is invalid"], "No set or reset command means the cross-coupled gates keep whatever they stored."),
    mc("sequential", "A 4-bit ripple counter counts from 0 up to what value before rolling over?", "15", ["16", "4", "8"], "4 bits cover 0 to 2⁴ − 1 = 15."),
    mc("sequential", "What limits the maximum clock frequency of a synchronous circuit?", "The slowest (longest-delay) path between flip-flops", ["The number of flip-flops", "The supply voltage only", "The duty cycle"], "Signals must settle before the next clock edge, so the clock period must exceed the worst path delay."),

    /* ---------------------------- BJT transistors ---------------------------- */
    mc("bjt", "The three terminals of a bipolar junction transistor are:", "Base, collector, emitter", ["Gate, drain, source", "Anode, cathode, gate", "Input, output, ground"], "Gate, drain and source belong to field-effect transistors (MOSFETs)."),
    mc("bjt", "In an NPN transistor's symbol, the arrow on the emitter points:", "Out of the transistor", ["Into the transistor", "Toward the collector", "There is no arrow on an NPN"], "The arrow shows conventional emitter current: out for NPN, in for PNP ('Not Pointing iN')."),
    mc("bjt", "For a silicon NPN transistor that is on, V_BE is about:", "0.7 V", ["0.2 V", "5 V", "0 V"], "The base–emitter junction is a forward-biased silicon diode."),
    mc("bjt", "In the active region, collector current and base current are related by:", "I_C = β I_B", ["I_B = β I_C", "I_C = I_B + β", "I_C = I_B / β"], "β (h_FE) is the current gain, typically 50–300."),
    mc("bjt", "The emitter current of a BJT equals:", "I_B + I_C", ["I_C − I_B", "β I_C", "I_B only"], "KCL: everything entering through the base and collector leaves through the emitter."),
    mc("bjt", "A transistor used as a closed switch (fully on) is operating in:", "Saturation", ["Cutoff", "The active region", "Breakdown"], "In saturation the collector–emitter voltage is small (~0.2 V) and the load gets nearly full voltage."),
    mc("bjt", "A transistor that is fully off (switch open) is in:", "Cutoff", ["Saturation", "The active region", "Forward bias"], "With V_BE below ~0.6 V, almost no base current flows and the collector current is ~0."),
    mc("bjt", "Which region is used to amplify signals?", "Active region", ["Cutoff", "Saturation", "Reverse breakdown"], "Only in the active region is I_C proportional to I_B, giving linear gain."),
    mc("bjt", "An NPN transistor with a pull-up resistor on its collector (output taken at the collector) acts as which logic gate?", "NOT", ["AND", "OR", "Buffer"], "Input high → transistor on → output pulled low; input low → transistor off → output pulled high."),
    mc("bjt", "Two NPN transistors in series between a pull-up resistor and ground (output at the top) form which gate?", "NAND", ["NOR", "AND", "XOR"], "The output goes low only when both transistors are on, i.e. both inputs are high."),
    mc("bjt", "Two NPN transistors in parallel from the output to ground, with a pull-up resistor, form which gate?", "NOR", ["NAND", "OR", "XNOR"], "Either transistor turning on pulls the output low, so the output is high only when both inputs are low."),
    mc("bjt", "The current gain β (h_FE) of a typical small-signal BJT is roughly:", "50–300", ["0.5–1", "1–5", "10,000–50,000"], "It varies a lot between parts and with temperature, which is why good bias circuits don't depend on its exact value."),
    mc("bjt", "In a voltage-divider bias circuit, the two base resistors:", "Set a steady base voltage", ["Limit the collector current directly", "Turn the transistor into a diode", "Set the emitter at 0 V"], "The divider fixes V_B; then V_E = V_B − 0.7 and I_E = V_E/R_E, nearly independent of β."),
    tf("bjt", "A PNP transistor's emitter arrow points into the transistor.", true, "PNP: emitter current flows in. 'Not Pointing iN' is the NPN reminder."),

    /* ------------------------------ Op-amps ------------------------------ */
    mc("opamp", "Which is one of the ideal op-amp rules?", "No current flows into the input terminals", ["The output current is always zero", "The two inputs always differ by 0.7 V", "The gain is exactly 1"], "Ideal inputs have infinite resistance. With negative feedback, the output also drives V₋ to equal V₊."),
    mc("opamp", "With negative feedback, an ideal op-amp adjusts its output so that:", "V₊ = V₋", ["V_out = 0", "V₊ = V_out", "The input current is maximum"], "The huge open-loop gain forces the difference between the inputs to (essentially) zero."),
    mc("opamp", "The gain of an inverting amplifier is:", "−R_f / R_in", ["1 + R_f / R_in", "R_in / R_f", "−(1 + R_f / R_in)"], "V₋ is a virtual ground, so I = V_in/R_in flows on through R_f: V_out = −(R_f/R_in)V_in."),
    mc("opamp", "The gain of a non-inverting amplifier is:", "1 + R_f / R_g", ["−R_f / R_g", "R_f / R_g", "R_g / R_f"], "V₋ = V_in, and V₋ = V_out·R_g/(R_f + R_g), so V_out = (1 + R_f/R_g)V_in."),
    mc("opamp", "An op-amp with its output tied directly to its inverting input (signal into V₊) is a:", "Voltage follower (buffer) with gain 1", ["Comparator", "Inverting amplifier with gain −1", "Summing amplifier"], "V_out = V₋ = V₊ = V_in. It's used to isolate a weak source from a load."),
    mc("opamp", "An op-amp used with no feedback, to tell which input is higher, is a:", "Comparator", ["Voltage follower", "Summing amplifier", "Difference amplifier"], "With no feedback the huge gain slams the output to one rail or the other."),
    mc("opamp", "An inverting amplifier with gain −10 is powered from ±12 V. With 2 V in, the output is about:", "−12 V", ["−20 V", "+12 V", "−2 V"], "The ideal answer would be −20 V, but the output can't go past the supply rail, so it saturates near −12 V."),
    mc("opamp", "An inverting summing amplifier with inputs V₁ through R₁ and V₂ through R₂ gives:", "V_out = −R_f (V₁/R₁ + V₂/R₂)", ["V_out = R_f (V₁ + V₂)", "V_out = −(V₁ + V₂)", "V_out = (1 + R_f/R₁)(V₁ + V₂)"], "Each input pushes a current V/R into the virtual-ground node; the sum flows through R_f."),
    tf("opamp", "An ideal op-amp's output can exceed its supply voltages if the gain is high enough.", false, "The output is limited to (roughly) the supply rails; beyond that it saturates (clips)."),
    mc("opamp", "In an inverting amplifier with V₊ grounded, why does the inverting input sit at about 0 V?", "Negative feedback keeps V₋ equal to V₊ (a 'virtual ground')", ["The input resistor drops all the voltage", "The op-amp shorts V₋ to ground internally", "No voltage is ever applied to it"], "It isn't connected to ground; the feedback just holds it there."),
    mc("opamp", "A difference amplifier with matched resistor ratios outputs:", "(R_f/R_in)(V₂ − V₁)", ["(R_f/R_in)(V₁ + V₂)", "−(V₁ + V₂)", "V₁ · V₂"], "It amplifies only the difference between its inputs."),
  ],
  generators: [
    /* ------------------------------ Quantities ------------------------------ */
    gen("quantities", "ohm", "Ohm's law", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const v = pick(rand, [1.5, 3, 4.5, 5, 6, 9, 12, 24]);
        const r = stdResistor(rand, [1, 2, 3]);
        const i = (v / r) * 1000;
        return { prompt: `A ${v} V source is connected across a ${ohms(r)} resistor. What current flows, in mA?`, value: i, unit: "mA", distractors: [i * 1000, i / 1000, (r / v) * 1000, v * r / 1000], explanation: `I = V/R = ${v} V ÷ ${sigfig(r, 3)} Ω = ${sigfig(i / 1000, 3)} A = ${sigfig(i, 3)} mA.` };
      }
      if (mode === 1) {
        const v = pick(rand, [3, 5, 6, 9, 12, 15, 24]);
        const ima = pick(rand, [2, 4, 5, 8, 10, 15, 20, 25, 40, 50]);
        const r = v / (ima / 1000);
        return { prompt: `A resistor carries ${ima} mA when ${v} V is across it. What is its resistance in ohms?`, value: r, unit: "Ω", distractors: [v / ima, v * ima, (v * ima) / 1000, ima / v], explanation: `R = V/I = ${v} V ÷ ${ima / 1000} A = ${sigfig(r, 3)} Ω. Convert mA to A first.` };
      }
      const ima = pick(rand, [2, 5, 8, 12, 15, 20, 25, 30]);
      const r = stdResistor(rand, [1, 2]);
      const v = (ima / 1000) * r;
      return { prompt: `${ima} mA flows through a ${ohms(r)} resistor. What is the voltage across it?`, value: v, unit: "V", distractors: [ima * r, r / ima, v * 10], explanation: `V = IR = ${ima / 1000} A × ${sigfig(r, 3)} Ω = ${sigfig(v, 3)} V.` };
    }),
    gen("quantities", "power", "Electrical power", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const v = pick(rand, [5, 6, 9, 12, 24, 120]);
        const r = pick(rand, v >= 100 ? [100, 150, 220, 330, 470] : [10, 15, 22, 33, 47, 68, 100]);
        const p = (v * v) / r;
        return { prompt: `What power does a ${r} Ω resistor dissipate with ${v} V across it?`, value: p, unit: "W", distractors: [v / r, v * r, v / (r * r), (v * v) / (r * r)], explanation: `P = V²/R = ${v}² ÷ ${r} = ${sigfig(p, 3)} W.` };
      }
      if (mode === 1) {
        const i = pick(rand, [0.1, 0.2, 0.25, 0.5, 1.5, 2, 3]);
        const r = pick(rand, [4, 8, 10, 12, 22, 47, 100]);
        const p = i * i * r;
        return { prompt: `A current of ${i} A flows through a ${r} Ω resistor. How much power does it dissipate?`, value: p, unit: "W", distractors: [i * r, (i * i) / r, i / r, i * r * r], explanation: `P = I²R = ${i}² × ${r} = ${sigfig(p, 3)} W.` };
      }
      const p = pick(rand, [25, 40, 60, 75, 100, 500, 1000, 1500]);
      const v = pick(rand, [12, 120, 230]);
      const i = p / v;
      return { prompt: `A ${p} W device runs on ${v} V. What current does it draw?`, value: i, unit: "A", distractors: [v / p, p * v, (v * v) / p, i * 1000], explanation: `I = P/V = ${p} ÷ ${v} = ${sigfig(i, 3)} A.` };
    }),
    gen("quantities", "cost", "Cost of electrical energy", (rand) => {
      for (;;) {
        const [name, w] = pick(rand, [["space heater", 1500], ["hair dryer", 1200], ["microwave", 1000], ["TV", 100], ["LED bulb", 9], ["gaming PC", 400], ["refrigerator", 150], ["window air conditioner", 800]] as const);
        const h = pick(rand, [1, 2, 3, 4, 5, 6, 8, 10, 12, 24]);
        const days = pick(rand, [7, 30, 31, 365]);
        const price = pick(rand, [0.1, 0.12, 0.15, 0.16, 0.18, 0.2, 0.25, 0.3]);
        const kwh = (w / 1000) * h * days;
        const cost = kwh * price;
        if (cost < 1) continue;
        return {
          prompt: `A ${w} W ${name} runs ${h} hour${h === 1 ? "" : "s"} a day for ${days} days. Electricity costs $${price.toFixed(2)} per kWh. What does it cost to run?`,
          value: cost,
          tol: Math.max(0.02, 0.006 / cost),
          format: (v) => `$${v < 100 ? v.toFixed(2) : sigfig(v, 3)}`,
          distractors: [w * h * days * price, (w / 1000) * h * price, kwh / price, (w / 1000) * days * price],
          explanation: `Energy = ${w / 1000} kW × ${h} h/day × ${days} days = ${sigfig(kwh, 4)} kWh. Cost = ${sigfig(kwh, 4)} × $${price.toFixed(2)} = $${cost.toFixed(2)}.`,
        };
      }
    }),
    gen("quantities", "battery", "Battery energy and charge time", (rand) => {
      const mah = pick(rand, [2000, 2500, 3000, 3500, 4000, 4500, 5000, 10000, 20000]);
      const v = pick(rand, [3.7, 3.85, 7.4]);
      const wh = (mah / 1000) * v;
      if (rand() < 0.4) return { prompt: `A ${mah.toLocaleString("en-US")} mAh battery has a nominal voltage of ${v} V. How much energy does it store?`, value: wh, unit: "Wh", distractors: [mah * v, mah / 1000 / v, (mah / 1000) * v * 3600, mah / 1000], explanation: `Wh = Ah × V = ${mah / 1000} × ${v} = ${sigfig(wh, 3)} Wh.` };
      const watts = pick(rand, [5, 10, 15, 18, 20, 25, 30, 45, 65]);
      const eff = pick(rand, [0.8, 0.85, 0.9]);
      const hrs = wh / (watts * eff);
      return {
        prompt: `A ${mah.toLocaleString("en-US")} mAh, ${v} V battery is charged from empty by a ${watts} W charger that is ${Math.round(eff * 100)}% efficient. About how many hours does a full charge take?`,
        value: hrs,
        unit: "h",
        distractors: [wh / watts, (wh * eff) / watts, mah / 1000 / watts, (mah / 1000) * watts],
        explanation: `Stored energy = ${mah / 1000} Ah × ${v} V = ${sigfig(wh, 3)} Wh. Useful charging power = ${watts} W × ${eff} = ${sigfig(watts * eff, 3)} W. Time = ${sigfig(wh, 3)} ÷ ${sigfig(watts * eff, 3)} = ${sigfig(hrs, 3)} h.`,
      };
    }),
    gen("quantities", "wire", "Resistance of a wire (R = ρL/A)", (rand) => {
      const len = pick(rand, [5, 10, 20, 25, 50, 100, 200, 500]);
      const d = pick(rand, [0.5, 0.8, 1, 1.2, 1.6, 2, 2.5]);
      const a = Math.PI * (d / 2 / 1000) ** 2;
      const r = (RHO_CU * len) / a;
      return {
        prompt: `What is the resistance of a ${len} m copper wire with a diameter of ${d} mm? (ρ = 1.7 × 10⁻⁸ Ω·m)`,
        value: r,
        unit: "Ω",
        distractors: [(RHO_CU * len) / (Math.PI * (d / 1000) ** 2), (RHO_CU * len) / (Math.PI * (d / 2) ** 2), (RHO_CU * len) / ((d / 1000) ** 2), RHO_CU * len * a],
        explanation: `A = π(d/2)² = π × (${d / 2000} m)² = ${sigfig(a, 3)} m². R = ρL/A = 1.7 × 10⁻⁸ × ${len} ÷ ${sigfig(a, 3)} = ${sigfig(r, 3)} Ω.`,
      };
    }),
    gen("quantities", "color", "Resistor color code", (rand) => {
      const d1 = int(rand, 1, 9);
      const d2 = int(rand, 0, 9);
      const mult = int(rand, 0, 5);
      const tolName = pick(rand, ["gold", "silver", "brown"] as const);
      const tolText = { gold: "±5%", silver: "±10%", brown: "±1%" }[tolName];
      const val = (d1 * 10 + d2) * 10 ** mult;
      const wrongMult = (d1 * 10 + d2) * 10 ** (mult + 1);
      const swapped = (d2 * 10 + d1) * 10 ** mult;
      const otherTol = tolName === "gold" ? "±10%" : "±5%";
      const opts = [`${ohms(wrongMult)} ${tolText}`, `${ohms(val)} ${otherTol}`, `${ohms(Math.max(1, val / 10))} ${tolText}`];
      if (d2 !== 0 && d1 !== d2) opts.unshift(`${ohms(swapped)} ${tolText}`);
      return {
        prompt: `A resistor's bands read ${COLORS[d1]}, ${COLORS[d2]}, ${COLORS[mult]}, ${tolName[0]!.toUpperCase()}${tolName.slice(1)}. What is its value?`,
        answer: `${ohms(val)} ${tolText}`,
        distractors: opts,
        explanation: `Digits ${d1} and ${d2}, multiplier 10${superscript(mult)} (${COLORS[mult]}): ${d1}${d2} × ${10 ** mult} = ${ohms(val)}. A ${tolName} band means ${tolText}.`,
      };
    }),

    /* ------------------------------ Charge ------------------------------ */
    gen("charge", "coulomb", "Coulomb's law", (rand) => {
      const q1 = int(rand, 1, 9);
      const q2 = int(rand, 1, 9);
      const rcm = pick(rand, [2, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50]);
      const f = (K * q1 * 1e-6 * q2 * 1e-6) / (rcm / 100) ** 2;
      const like = rand() < 0.5;
      return {
        prompt: `Two point charges of +${q1} µC and ${like ? "+" : "−"}${q2} µC are ${rcm} cm apart. What is the magnitude of the force between them?`,
        value: f,
        unit: "N",
        distractors: [(K * q1 * 1e-6 * q2 * 1e-6) / (rcm / 100), (K * q1 * q2 * 1e-12) / rcm ** 2, (K * q1 * q2) / (rcm / 100) ** 2, f / 2],
        explanation: `F = kq₁q₂/r² = 8.99 × 10⁹ × (${q1} × 10⁻⁶)(${q2} × 10⁻⁶) ÷ (${rcm / 100} m)² = ${sigfig(f, 3)} N, ${like ? "repulsive (like charges)" : "attractive (opposite charges)"}.`,
      };
    }),
    gen("charge", "field", "Electric field of a point charge", (rand) => {
      const q = int(rand, 1, 9);
      const nano = rand() < 0.5;
      const rcm = pick(rand, [1, 2, 5, 10, 20, 50, 100]);
      const qc = q * (nano ? 1e-9 : 1e-6);
      const e = (K * qc) / (rcm / 100) ** 2;
      return {
        prompt: `What is the electric field strength ${rcm} cm from a ${q} ${nano ? "nC" : "µC"} point charge?`,
        value: e,
        unit: "N/C",
        distractors: [(K * qc) / (rcm / 100), (K * qc) / rcm ** 2, e * (nano ? 1000 : 1 / 1000), e * 4],
        explanation: `E = kQ/r² = 8.99 × 10⁹ × ${q} × 10${nano ? "⁻⁹" : "⁻⁶"} ÷ (${rcm / 100} m)² = ${sigfig(e, 3)} N/C.`,
      };
    }),
    gen("charge", "electrons", "Counting electrons", (rand) => {
      const q = pick(rand, [1, 2, 3.2, 5, 8, 10, 16, 25, 50]);
      const unit = pick(rand, ["nC", "µC", "mC"] as const);
      const qc = q * { nC: 1e-9, "µC": 1e-6, mC: 1e-3 }[unit];
      const n = qc / E_CHARGE;
      return {
        prompt: `How many electrons must be removed from a neutral object to give it a charge of +${q} ${unit}?`,
        value: n,
        unit: "electrons",
        distractors: [qc * E_CHARGE, n * 1000, n / 1000, q / E_CHARGE],
        explanation: `n = Q/e = ${q} × 10${{ nC: "⁻⁹", "µC": "⁻⁶", mC: "⁻³" }[unit]} C ÷ 1.602 × 10⁻¹⁹ C = ${sigfig(n, 3)} electrons.`,
      };
    }),

    /* ------------------------------ AC / DC ------------------------------ */
    gen("acdc", "lineloss", "Transmission line loss", (rand) => {
      for (;;) {
        const pkw = pick(rand, [100, 200, 250, 500, 1000, 2000]);
        const kv = pick(rand, [2.4, 4.8, 7.2, 12, 25, 69, 115]);
        const r = pick(rand, [0.5, 1, 2, 4, 5, 8, 10]);
        const i = pkw / kv;
        const loss = (i * i * r) / 1000;
        if (loss > 0.25 * pkw || loss < 0.0005 * pkw) continue;
        return {
          prompt: `A power plant sends ${pkw} kW over lines with a total resistance of ${r} Ω at ${kv} kV. How much power is lost as heat in the lines, in kW?`,
          value: loss,
          unit: "kW",
          distractors: [((kv * 1000) ** 2 / r) / 1000, (i * r) / 1000, loss * 1000, (i * i * r) / 1e6],
          explanation: `I = P/V = ${pkw * 1000} W ÷ ${kv * 1000} V = ${sigfig(i, 3)} A. Loss = I²R = ${sigfig(i, 3)}² × ${r} = ${sigfig(loss * 1000, 3)} W = ${sigfig(loss, 3)} kW. (Using V²/R with the line voltage is a common mistake: that voltage isn't across the line resistance.)`,
        };
      }
    }),

    /* -------------------------- Series & parallel -------------------------- */
    gen("series-parallel", "equiv", "Equivalent resistance", (rand) => {
      const kind = int(rand, 0, 2);
      const rs = [stdResistor(rand, [1, 2]), stdResistor(rand, [1, 2]), stdResistor(rand, [1, 2])];
      const [a, b, c] = rs as [number, number, number];
      if (kind === 0) {
        const r = par(a, b, c);
        return { prompt: `What is the equivalent resistance of ${ohms(a)}, ${ohms(b)} and ${ohms(c)} in parallel?`, value: r, unit: "Ω", distractors: [a + b + c, 1 / (a + b + c), (a * b * c) / (a + b + c), (a + b + c) / 3], explanation: `1/R = 1/${a} + 1/${b} + 1/${c} = ${sigfig(1 / r, 4)}; R = ${sigfig(r, 3)} Ω (smaller than the smallest resistor).` };
      }
      if (kind === 1) {
        const r = a + par(b, c);
        return { prompt: `A ${ohms(a)} resistor is in series with a parallel pair of ${ohms(b)} and ${ohms(c)}. What is the total resistance?`, value: r, unit: "Ω", distractors: [a + b + c, par(a, b, c), par(a + b, c), a + (b + c) / 2], explanation: `${ohms(b)} ∥ ${ohms(c)} = ${sigfig(par(b, c), 4)} Ω; add ${a} Ω in series: ${sigfig(r, 3)} Ω.` };
      }
      const r = par(a + b, c);
      return { prompt: `${ohms(a)} and ${ohms(b)} are in series, and that pair is in parallel with ${ohms(c)}. What is the equivalent resistance?`, value: r, unit: "Ω", distractors: [a + b + c, a + par(b, c), par(a, b, c), (a + b) * c], explanation: `Series pair: ${a + b} Ω. In parallel with ${c} Ω: (${a + b} × ${c})/(${a + b} + ${c}) = ${sigfig(r, 3)} Ω.` };
    }),
    gen("series-parallel", "combo", "Series-parallel circuit analysis", (rand) => {
      const v = pick(rand, [6, 9, 12, 15, 18, 24]);
      const r1 = pick(rand, [10, 15, 22, 33, 47, 68, 100]);
      const r2 = pick(rand, [22, 33, 47, 56, 68, 82, 100, 150]);
      const r3 = pick(rand, [22, 33, 47, 56, 68, 82, 100, 150, 220]);
      const rp = par(r2, r3);
      const rt = r1 + rp;
      const it = v / rt;
      const vp = it * rp;
      const ask = int(rand, 0, 3);
      const fig = seriesParallelFig(v, r1, r2, r3);
      const base = `The circuit has a ${v} V battery, R₁ = ${r1} Ω, R₂ = ${r2} Ω and R₃ = ${r3} Ω.`;
      const work = `R₂ ∥ R₃ = ${sigfig(rp, 4)} Ω; total = ${sigfig(rt, 4)} Ω; I = ${v}/${sigfig(rt, 4)} = ${sigfig(it * 1000, 4)} mA.`;
      if (ask === 0) return { prompt: `${base} What current flows from the battery, in mA?`, value: it * 1000, unit: "mA", figure: fig, distractors: [(v / (r1 + r2 + r3)) * 1000, (v / r1) * 1000, (v / rp) * 1000, (v / par(r1, r2, r3)) * 1000], explanation: work };
      if (ask === 1) return { prompt: `${base} What is the voltage across R₂?`, value: vp, unit: "V", figure: fig, distractors: [v - vp, v, (v * r2) / (r1 + r2 + r3), v / 2], explanation: `${work} V across the parallel pair = I × ${sigfig(rp, 4)} = ${sigfig(vp, 3)} V (R₂ and R₃ share it).` };
      if (ask === 2) return { prompt: `${base} What current flows through R₃, in mA?`, value: (vp / r3) * 1000, unit: "mA", figure: fig, distractors: [(vp / r2) * 1000, it * 1000, (v / r3) * 1000, (it * 1000) / 2], explanation: `${work} V across R₃ = ${sigfig(vp, 4)} V, so I₃ = ${sigfig(vp, 4)}/${r3} = ${sigfig((vp / r3) * 1000, 3)} mA.` };
      return { prompt: `${base} How much total power does the battery deliver?`, value: v * it, unit: "W", figure: fig, distractors: [(v * v) / (r1 + r2 + r3), v * v / r1, it * it * r1, v * it * 2], explanation: `${work} P = VI = ${v} × ${sigfig(it, 4)} = ${sigfig(v * it, 3)} W.` };
    }),
    gen("series-parallel", "divider", "Voltage divider", (rand) => {
      const vin = pick(rand, [3.3, 5, 9, 12, 15, 24]);
      const r1 = stdResistor(rand, [2, 3]);
      const r2 = stdResistor(rand, [2, 3]);
      const vout = (vin * r2) / (r1 + r2);
      return {
        prompt: `A voltage divider has R₁ = ${ohms(r1)} on top (connected to ${vin} V) and R₂ = ${ohms(r2)} to ground. What is the output voltage across R₂?`,
        value: vout,
        unit: "V",
        distractors: [(vin * r1) / (r1 + r2), (vin * r2) / r1, vin / 2, (vin * r1) / r2],
        explanation: `V_out = V_in × R₂/(R₁ + R₂) = ${vin} × ${r2}/${r1 + r2} = ${sigfig(vout, 3)} V.`,
      };
    }),
    gen("series-parallel", "internal", "Internal resistance", (rand) => {
      const emf = pick(rand, [1.5, 3, 4.5, 6, 9, 12]);
      const r = pick(rand, [0.1, 0.2, 0.5, 0.8, 1, 1.5, 2]);
      const load = pick(rand, [1, 2, 3, 4, 5, 8, 10, 12, 20]);
      const i = emf / (load + r);
      if (rand() < 0.5) return { prompt: `A battery with emf ${emf} V and internal resistance ${r} Ω powers a ${load} Ω load. What is the terminal voltage?`, value: i * load, unit: "V", distractors: [emf, emf - r, (emf * r) / (load + r), emf - emf / load], explanation: `I = ε/(R + r) = ${emf}/${load + r} = ${sigfig(i, 4)} A. V = ε − Ir = ${emf} − ${sigfig(i * r, 3)} = ${sigfig(i * load, 3)} V.` };
      return { prompt: `A battery with emf ${emf} V and internal resistance ${r} Ω powers a ${load} Ω load. What current flows?`, value: i, unit: "A", distractors: [emf / load, emf / r, (emf - r) / load, emf / (load - r)], explanation: `I = ε/(R + r) = ${emf} ÷ (${load} + ${r}) = ${sigfig(i, 3)} A.` };
    }),

    /* ------------------------------ Kirchhoff ------------------------------ */
    gen("kirchhoff", "node", "Current at a node (KCL)", (rand) => {
      const a = between(rand, 0.5, 6, 0.1);
      const b = between(rand, 0.5, 6, 0.1);
      const c = between(rand, 0.2, a + b - 0.3, 0.1);
      const d = round(a + b - c, 2);
      const ma = rand() < 0.5;
      const u = ma ? "mA" : "A";
      const s = (x: number) => (ma ? sigfig(x * 100, 3) : sigfig(x, 3));
      const val = ma ? d * 100 : d;
      return {
        prompt: `At a junction, ${s(a)} ${u} and ${s(b)} ${u} flow in. One other wire carries ${s(c)} ${u} out. How much current flows out through the only remaining wire?`,
        value: val,
        unit: u,
        distractors: [ma ? (a + b + c) * 100 : a + b + c, ma ? (a + b) * 100 : a + b, ma ? Math.abs(c - a) * 100 + 10 : Math.abs(c - a) + 0.1],
        explanation: `KCL: current in = current out. ${s(a)} + ${s(b)} = ${s(c)} + I, so I = ${s(d)} ${u}.`,
      };
    }),
    gen("kirchhoff", "twoloop", "Two-source circuit (KVL + KCL)", (rand) => {
      const e1 = pick(rand, [3, 5, 6, 9, 12]);
      const e2 = pick(rand, [3, 5, 6, 9, 12]);
      const [r1, r2, r3] = [pick(rand, [1, 2, 3, 4, 5]), pick(rand, [1, 2, 3, 4, 6]), pick(rand, [1, 2, 3, 4, 5, 6, 8, 10])].map((k) => k * 1000) as [number, number, number];
      const vn = (e1 / r1 + e2 / r2) / (1 / r1 + 1 / r2 + 1 / r3);
      const i3 = (vn / r3) * 1000;
      return {
        prompt: `In the circuit, E₁ = ${e1} V, E₂ = ${e2} V, R₁ = ${ohms(r1)}, R₂ = ${ohms(r2)} and R₃ = ${ohms(r3)}. What current flows through R₃, in mA?`,
        value: i3,
        unit: "mA",
        figure: twoSourceFig(e1, e2, r1, r2, r3),
        distractors: [((e1 + e2) / (r1 + r2 + r3)) * 1000, (e1 / (r1 + r3) + e2 / (r2 + r3)) * 1000, (e1 / (r1 + r3)) * 1000, ((e1 + e2) / r3) * 1000],
        explanation: `Call the top node voltage V. KCL there: (${e1} − V)/${r1 / 1000}k + (${e2} − V)/${r2 / 1000}k = V/${r3 / 1000}k. Solving gives V = ${sigfig(vn, 4)} V, so I₃ = V/R₃ = ${sigfig(i3, 3)} mA. (Simply adding E₁/(R₁+R₃) and E₂/(R₂+R₃) ignores that each source's current also splits.)`,
      };
    }),

    /* ------------------------------ Meters ------------------------------ */
    gen("meters", "mystery", "Mystery resistor from voltage readings", (rand) => {
      const rk = stdResistor(rand, [2, 3]);
      const rx = stdResistor(rand, [2, 3]);
      const vs = pick(rand, [5, 9, 12]);
      const vx = round((vs * rx) / (rk + rx), 2);
      const vr = round(vs - vx, 2);
      const r = (rk * vx) / vr;
      return {
        prompt: `To find an unknown resistor, you put it in series with a known ${ohms(rk)} resistor across a ${vs} V supply. The meter reads ${vx.toFixed(2)} V across the unknown and ${vr.toFixed(2)} V across the known resistor. What is the unknown resistance in ohms?`,
        value: r,
        unit: "Ω",
        distractors: [(rk * vr) / vx, (rk * vx) / vs, (vs / vx) * rk, rk + vx * 100],
        explanation: `Same current through both: I = ${vr.toFixed(2)}/${rk} A, so R_x = V_x/I = R × V_x/V_R = ${rk} × ${vx.toFixed(2)}/${vr.toFixed(2)} = ${sigfig(r, 3)} Ω.`,
      };
    }),

    /* ------------------------------ Diodes ------------------------------ */
    gen("diodes", "led", "LED current-limiting resistor", (rand) => {
      const [color, vf] = pick(rand, [["red", 2.0], ["yellow", 2.1], ["green", 2.2], ["blue", 3.2], ["white", 3.2]] as const);
      const vs = pick(rand, vf > 3 ? [5, 9, 12] : [3.3, 5, 9, 12]);
      const ima = pick(rand, [10, 15, 20, 25]);
      const r = (vs - vf) / (ima / 1000);
      return {
        prompt: `What series resistor runs a ${color} LED (forward voltage ${vf.toFixed(1)} V) at ${ima} mA from a ${vs} V supply?`,
        value: r,
        unit: "Ω",
        distractors: [vs / (ima / 1000), (vs + vf) / (ima / 1000), vf / (ima / 1000), (vs - vf) / ima],
        explanation: `R = (V_supply − V_f)/I = (${vs} − ${vf.toFixed(1)}) ÷ ${ima / 1000} A = ${sigfig(r, 3)} Ω. Round up to the next standard value so the current stays below ${ima} mA.`,
      };
    }),
    gen("diodes", "string", "LEDs in series", (rand) => {
      const [color, vf] = pick(rand, [["red", 2.0], ["green", 2.2], ["blue", 3.2], ["white", 3.2]] as const);
      const vs = pick(rand, [9, 12, 15, 24]);
      const n = Math.min(int(rand, 2, 5), Math.floor((vs - 1) / vf));
      const ima = pick(rand, [10, 15, 20]);
      const r = (vs - n * vf) / (ima / 1000);
      return {
        prompt: `${n} ${color} LEDs (${vf.toFixed(1)} V each) are wired in series with one resistor across ${vs} V. What resistor gives ${ima} mA?`,
        value: r,
        unit: "Ω",
        distractors: [(vs - vf) / (ima / 1000), vs / (ima / 1000), (vs - n * vf) / (n * ima / 1000), (vs - n * vf) / ima],
        explanation: `Series LEDs add their forward voltages: ${n} × ${vf.toFixed(1)} = ${sigfig(n * vf, 3)} V. R = (${vs} − ${sigfig(n * vf, 3)}) ÷ ${ima / 1000} A = ${sigfig(r, 3)} Ω.`,
      };
    }),
    gen("diodes", "diodecurrent", "Diode circuit current", (rand) => {
      const vs = pick(rand, [3, 5, 6, 9, 12]);
      const r = stdResistor(rand, [1, 2]);
      const n = rand() < 0.6 ? 1 : 2;
      const i = ((vs - 0.7 * n) / r) * 1000;
      return {
        prompt: `${n === 1 ? "A silicon diode is" : "Two silicon diodes are"} forward-biased in series with a ${ohms(r)} resistor across ${vs} V. Using 0.7 V per diode, what current flows, in mA?`,
        value: i,
        unit: "mA",
        distractors: [(vs / r) * 1000, ((vs - 0.7) / r) * 1000 * (n === 1 ? 1.15 : 1), ((vs + 0.7 * n) / r) * 1000, (0.7 / r) * 1000],
        explanation: `The resistor gets V − ${n === 1 ? "0.7" : "1.4"} = ${sigfig(vs - 0.7 * n, 3)} V, so I = ${sigfig(vs - 0.7 * n, 3)} ÷ ${r} = ${sigfig(i, 3)} mA.`,
      };
    }),

    /* ------------------------------ Logic ------------------------------ */
    gen("logic", "minterms", "Evaluate a Boolean expression", (rand) => {
      for (;;) {
        const e = logicExpr(rand, 2);
        let ones = 0;
        const rows: string[][] = [];
        for (let m = 0; m < 8; m++) {
          const a = (m >> 2) & 1;
          const b = (m >> 1) & 1;
          const c = m & 1;
          const f = e.f(a, b, c);
          ones += f;
          rows.push([String(a), String(b), String(c), String(f)]);
        }
        if (ones === 0 || ones === 8 || !/A/.test(e.text) || !/B/.test(e.text)) continue;
        return {
          prompt: `F = ${e.text}. For how many of the 8 combinations of A, B and C is F = 1?`,
          value: ones,
          format: (v) => String(Math.round(v)),
          distractors: [8 - ones, ones + 1, ones - 1, ones + 2],
          explanation: `Work through the truth table (A B C → F):\n${rows.map((r) => `${r[0]}${r[1]}${r[2]} → ${r[3]}`).join(", ")}.\nF = 1 in ${ones} rows.`,
        };
      }
    }),

    /* ------------------------------ Binary ------------------------------ */
    gen("combinational", "todec", "Binary to decimal", (rand) => {
      const bits = int(rand, 5, 8);
      const n = int(rand, 2 ** (bits - 1), 2 ** bits - 1);
      const s = n.toString(2);
      const rev = parseInt([...s].reverse().join(""), 2);
      return {
        prompt: `Convert ${s}₂ to decimal.`,
        value: n,
        format: (v) => String(Math.round(v)),
        distractors: [rev, n - 2 ** (bits - 1) + 2 ** (bits - 2), n + 1, n * 2],
        explanation: `Place values from the right are 1, 2, 4, 8, …: ${[...s].map((c, i) => (c === "1" ? 2 ** (s.length - 1 - i) : 0)).filter(Boolean).join(" + ")} = ${n}.`,
      };
    }),
    gen("combinational", "add", "Binary addition", (rand) => {
      const a = int(rand, 5, 31);
      const b = int(rand, 5, 31);
      const sum = a + b;
      const w = Math.max(a.toString(2).length, b.toString(2).length);
      const wrong = [a ^ b, sum + 1, sum - 1, a | b, sum ^ 4].filter((x) => x !== sum && x > 0);
      return {
        prompt: `Add ${bin(a, w)} + ${bin(b, w)}. Give the result in binary.`,
        answer: bin(sum),
        distractors: [...new Set(wrong.map((x) => bin(x)))],
        explanation: `${bin(a, w)} = ${a} and ${bin(b, w)} = ${b}; ${a} + ${b} = ${sum} = ${bin(sum)}. Remember 1 + 1 = 0 carry 1, and 1 + 1 + 1 = 1 carry 1.`,
      };
    }),
    gen("combinational", "todec2", "Decimal to binary", (rand) => {
      const n = int(rand, 9, 200);
      const s = n.toString(2);
      const wrong = [parseInt([...s].reverse().join(""), 2), n + 1, n - 1, n ^ 2, n ^ 8].filter((x) => x !== n && x > 0);
      return {
        prompt: `Write ${n} in binary.`,
        answer: bin(n),
        distractors: [...new Set(wrong.map((x) => bin(x)))].filter((x) => x !== bin(n)),
        explanation: `Subtract powers of two: ${n} = ${[...s].map((c, i) => (c === "1" ? 2 ** (s.length - 1 - i) : 0)).filter(Boolean).join(" + ")}, so ${n} = ${bin(n)}.`,
      };
    }),

    /* ----------------------------- Sequential ----------------------------- */
    gen("sequential", "clock", "Clock period, frequency and duty cycle", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const t = pick(rand, [2, 4, 5, 8, 10, 20, 25, 40, 50, 100, 250]);
        const ns = rand() < 0.5;
        const f = 1000 / t;
        return { prompt: `A clock signal has a period of ${t} ${ns ? "ns" : "µs"}. What is its frequency in ${ns ? "MHz" : "kHz"}?`, value: f, unit: ns ? "MHz" : "kHz", distractors: [t, 1 / t, f * 1000, f / 1000], explanation: `f = 1/T = 1/(${t} × 10${ns ? "⁻⁹" : "⁻⁶"} s) = ${sigfig(f, 3)} ${ns ? "MHz" : "kHz"}.` };
      }
      if (mode === 1) {
        const f = pick(rand, [1, 2, 4, 5, 8, 10, 16, 20, 25, 50, 100]);
        const t = 1000 / f;
        return { prompt: `What is the period of a ${f} MHz clock, in nanoseconds?`, value: t, unit: "ns", distractors: [f, 1 / f, t / 2, t * 1000], explanation: `T = 1/f = 1/(${f} × 10⁶ Hz) = ${sigfig(t, 3)} ns.` };
      }
      const period = pick(rand, [10, 20, 40, 50, 80, 100, 125, 200]);
      const high = round(period * between(rand, 0.1, 0.9, 0.05), 1);
      const dc = (high / period) * 100;
      return { prompt: `A clock is high for ${high} µs of every ${period} µs period. What is its duty cycle?`, value: dc, unit: "%", distractors: [100 - dc, (high / (period - high)) * 100, ((period - high) / high) * 100], explanation: `Duty cycle = time high / period = ${high}/${period} = ${sigfig(dc, 3)}%.` };
    }),
    gen("sequential", "counter", "Frequency division by flip-flops", (rand) => {
      const n = int(rand, 1, 8);
      const f = pick(rand, [1, 2, 4.096, 8, 10, 12, 16, 32.768, 50, 100]);
      const out = (f * 1000) / 2 ** n;
      return {
        prompt: `A ${f} kHz clock drives a chain of ${n} toggle (T) flip-flop${n > 1 ? "s" : ""}, each clocking the next. What frequency comes out of the last stage, in Hz?`,
        value: out,
        unit: "Hz",
        distractors: [(f * 1000) / n, (f * 1000) / (2 * n), f * 1000 * 2 ** n, (f * 1000) / 2 ** (n + 1)],
        explanation: `Each stage divides by 2, so ${n} stages divide by 2${n > 1 ? "^" + n : ""} = ${2 ** n}: ${f * 1000} Hz ÷ ${2 ** n} = ${sigfig(out, 3)} Hz.`,
      };
    }),
    gen("sequential", "maxclock", "Maximum clock frequency", (rand) => {
      const gates = int(rand, 2, 6);
      const tpd = pick(rand, [2, 3, 5, 8, 10, 12, 15]);
      const tcq = pick(rand, [3, 5, 8, 10]);
      const setup = pick(rand, [2, 3, 5]);
      const total = gates * tpd + tcq + setup;
      const f = 1000 / total;
      return {
        prompt: `Between two flip-flops, the slowest path passes through ${gates} gates with ${tpd} ns delay each. The flip-flop's clock-to-Q delay is ${tcq} ns and its setup time is ${setup} ns. What is the maximum clock frequency, in MHz?`,
        value: f,
        unit: "MHz",
        distractors: [1000 / (gates * tpd), 1000 / (tpd + tcq + setup), 1000 / (gates * tpd + tcq), total],
        explanation: `The clock period must cover the whole path: ${gates} × ${tpd} + ${tcq} + ${setup} = ${total} ns. f_max = 1/${total} ns = ${sigfig(f, 3)} MHz.`,
      };
    }),

    /* ------------------------------- BJT ------------------------------- */
    gen("bjt", "beta", "Transistor current gain", (rand) => {
      const beta = pick(rand, [50, 75, 80, 100, 120, 150, 200, 250, 300]);
      const ib = pick(rand, [5, 8, 10, 12, 15, 20, 25, 30, 40, 50]);
      const ic = (beta * ib) / 1000;
      if (rand() < 0.5) return { prompt: `An NPN transistor in the active region has β = ${beta} and a base current of ${ib} µA. What is the collector current, in mA?`, value: ic, unit: "mA", distractors: [beta * ib, ib / beta, ic + ib / 1000 + 0.5, (beta * ib) / 1e6], explanation: `I_C = βI_B = ${beta} × ${ib} µA = ${beta * ib} µA = ${sigfig(ic, 3)} mA.` };
      const ie = ic + ib / 1000;
      return { prompt: `An NPN transistor in the active region has β = ${beta} and a base current of ${ib} µA. What is the emitter current, in mA?`, value: ie, unit: "mA", sig: 4, tol: 0.002, distractors: [ic * 0.9, ie * 1.1, (beta + 2) * ib / 1000 + 0.05, ib / 1000], explanation: `I_C = βI_B = ${sigfig(ic, 4)} mA, and I_E = I_B + I_C = ${ib / 1000} + ${sigfig(ic, 4)} = ${sigfig(ie, 4)} mA (= (β + 1)I_B).` };
    }),
    gen("bjt", "bias", "Voltage-divider bias", (rand) => {
      for (;;) {
        const vcc = pick(rand, [9, 10, 12, 15, 20]);
        const r1 = pick(rand, [22, 27, 33, 39, 47, 56, 68, 82, 100]);
        const r2 = pick(rand, [4.7, 5.6, 6.8, 8.2, 10, 12, 15, 18, 22]);
        const re = pick(rand, [0.47, 0.56, 0.68, 1, 1.2, 1.5, 2.2]);
        const rc = pick(rand, [1, 1.5, 2.2, 2.7, 3.3, 4.7, 5.6]);
        const vb = (vcc * r2) / (r1 + r2);
        const ve = vb - 0.7;
        const ic = ve / re;
        const vc = vcc - ic * rc;
        if (ve < 0.5 || vc - ve < 1) continue;
        const ask = int(rand, 0, 1);
        const setup = `A voltage-divider-biased NPN amplifier has V_CC = ${vcc} V, R₁ = ${r1} kΩ (top), R₂ = ${r2} kΩ, R_C = ${rc} kΩ and R_E = ${re} kΩ. Assume β is large and V_BE = 0.7 V.`;
        const work = `V_B = ${vcc} × ${r2}/(${r1} + ${r2}) = ${sigfig(vb, 3)} V; V_E = V_B − 0.7 = ${sigfig(ve, 3)} V; I_C ≈ I_E = V_E/R_E = ${sigfig(ic, 3)} mA`;
        if (ask === 0) return { prompt: `${setup} What is the collector current, in mA?`, value: ic, unit: "mA", distractors: [vb / re, (vcc - 0.7) / (rc + re), vb / rc, ic * rc], explanation: `${work}.` };
        return { prompt: `${setup} What is the collector voltage V_C?`, value: vc, unit: "V", distractors: [vcc - (vb / re) * rc, vcc - ic * (rc + re), vb, vcc - ic], explanation: `${work}; V_C = V_CC − I_C R_C = ${vcc} − ${sigfig(ic, 3)} × ${rc} = ${sigfig(vc, 3)} V.` };
      }
    }),

    /* ------------------------------ Op-amps ------------------------------ */
    gen("opamp", "inv", "Inverting amplifier", (rand) => {
      const rin = pick(rand, [1, 2, 4.7, 5, 10, 22]);
      const rf = pick(rand, [10, 20, 47, 50, 100, 220]);
      const vin = pick(rand, [-2, -1, -0.5, -0.25, 0.1, 0.2, 0.25, 0.5, 1, 1.5, 2]);
      const vcc = pick(rand, [9, 12, 15]);
      const ideal = -(rf / rin) * vin;
      const out = Math.max(-vcc, Math.min(vcc, ideal));
      const clipped = out !== ideal;
      return {
        prompt: `An inverting amplifier has R_in = ${rin} kΩ and R_f = ${rf} kΩ, powered from ±${vcc} V. What is V_out for V_in = ${signed(vin)} V? (Assume the output can swing all the way to the rails.)`,
        value: out,
        unit: "V",
        format: (v) => `${signed(v)} V`,
        distractors: clipped ? [ideal, -out, (1 + rf / rin) * vin] : [-ideal, (1 + rf / rin) * vin, -(rin / rf) * vin, ideal * 2],
        explanation: `V_out = −(R_f/R_in)V_in = −(${rf}/${rin}) × ${signed(vin)} = ${signed(ideal)} V.${clipped ? ` That's beyond the ±${vcc} V supply, so the output saturates at about ${signed(out)} V.` : ""}`,
      };
    }),
    gen("opamp", "noninv", "Non-inverting amplifier", (rand) => {
      const rg = pick(rand, [1, 2, 4.7, 10]);
      const rf = pick(rand, [3.3, 4.7, 10, 22, 47]);
      const vin = pick(rand, [0.05, 0.1, 0.2, 0.25, 0.3, 0.5, 0.75, 1]);
      const vcc = 15;
      const ideal = (1 + rf / rg) * vin;
      const out = Math.min(vcc, ideal);
      return {
        prompt: `A non-inverting amplifier has R_f = ${rf} kΩ and R_g = ${rg} kΩ, powered from ±${vcc} V. What is V_out when V_in = ${vin} V?`,
        value: out,
        unit: "V",
        format: (v) => `${signed(v)} V`,
        distractors: [(rf / rg) * vin, -(rf / rg) * vin, (1 + rg / rf) * vin, ideal * 2],
        explanation: `V_out = (1 + R_f/R_g)V_in = (1 + ${rf}/${rg}) × ${vin} = ${sigfig(ideal, 3)} V.${out !== ideal ? ` That exceeds the supply, so the output saturates near ${vcc} V.` : ""}`,
      };
    }),
    gen("opamp", "sum", "Summing amplifier", (rand) => {
      const rf = pick(rand, [10, 20, 47, 100]);
      const r1 = pick(rand, [10, 20, 47, 100]);
      const r2 = pick(rand, [10, 22, 33, 47, 100]);
      const v1 = pick(rand, [0.1, 0.2, 0.5, 1, -0.5, -0.2]);
      const v2 = pick(rand, [0.1, 0.3, 0.5, 0.8, -0.3]);
      const out = -rf * (v1 / r1 + v2 / r2);
      if (Math.abs(out) > 14 || Math.abs(out) < 0.01) return { prompt: `An inverting summing amplifier has R_f = 10 kΩ and two 10 kΩ input resistors. What is V_out for inputs of 0.4 V and ${signed(v2)} V?`, value: -(0.4 + v2), unit: "V", format: (v) => `${signed(v)} V`, distractors: [0.4 + v2, -(0.4 - v2), -2 * (0.4 + v2)], explanation: `With all resistors equal, V_out = −(V₁ + V₂) = −(0.4 + ${signed(v2)}) = ${signed(-(0.4 + v2))} V.` };
      return {
        prompt: `An inverting summing amplifier has R_f = ${rf} kΩ. Input V₁ = ${signed(v1)} V goes through R₁ = ${r1} kΩ and V₂ = ${signed(v2)} V through R₂ = ${r2} kΩ. What is V_out?`,
        value: out,
        unit: "V",
        format: (v) => `${signed(v)} V`,
        distractors: [-out, -(v1 + v2), -rf * (v1 + v2) / ((r1 + r2) / 2), -rf * (v1 / r2 + v2 / r1)],
        explanation: `V_out = −R_f(V₁/R₁ + V₂/R₂) = −${rf}(${signed(v1)}/${r1} + ${signed(v2)}/${r2}) = ${signed(out)} V.`,
      };
    }),
  ],
});
