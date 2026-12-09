// Ping Pong Parachute, 2027 Division C: air-pressure bottle rocket lofts a ping pong
// ball on a parachute; longest time aloft wins (without hitting the ceiling).
// Scope follows content/guides/ping-pong-parachute.md. Append to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, round, shuffle } from "../rng.ts";
import { sigfig } from "../format.ts";

const parachute = {
  src: "/guides/ppp-parachute.jpg",
  alt: "A round parachute canopy descending, with shroud lines meeting at the ping pong ball payload below and a small spill hole at the top.",
  credit: "SciOlyGuide (CC0)",
};
const g = 9.81;
const RHO = 1.2; // kg/m³

export default defineBank({
  event: "ping-pong-parachute",
  name: "Ping Pong Parachute",
  blurb: "Air-pressure rocket stability, parachute terminal velocity v = √(2mg/ρC_dA), descent time and the time-aloft scoring with its multipliers (2027).",
  topics: [
    { slug: "rules", group: "Event & rules", label: "Rocket & payload rules" },
    { slug: "scoring", group: "Scoring", label: "Scoring & multipliers" },
    { slug: "flightlog", group: "Scoring", label: "The flight log" },
    { slug: "ascent", group: "Physics", label: "Getting height & stability" },
    { slug: "descent", group: "Physics", label: "Parachute & terminal velocity" },
    { slug: "deployment", group: "Design", label: "Separation & deployment" },
    { slug: "strategy", group: "Competition", label: "Tournament strategy" },
  ],
  questions: [
    /* ---------------------- Rules ---------------------- */
    mc("rules", "The rocket's pressure vessel must be:", "One plastic carbonated-beverage bottle of 1 liter or less", ["Any plastic bottle up to 2 L", "A metal cylinder", "Two bottles taped together"], "Show the bottle's label; the nozzle is about 2.2 cm inside diameter."),
    mc("rules", "What may you do to the pressure-vessel bottle?", "Nothing — no cutting, sanding, heating, glue or paint on it", ["Sand it smooth", "Hot-glue fins to it", "Spray-paint it"], "Attach everything to the bottle with tape only."),
    mc("rules", "The rocket is powered only by:", "Air pressure from the launcher's pump", ["Water and air", "A rubber band", "A chemical reaction"], "No water, other gases, chemicals, explosives, electrical devices or tethers."),
    mc("rules", "Metal on the rocket or payload is:", "Not allowed anywhere", ["Allowed for the nose weight", "Allowed for fins", "Allowed below 10 g"], "Use clay or tape for nose mass instead of metal."),
    mc("rules", "Fins and other parts must be at least:", "5 cm above the bottle's opening", ["1 cm above the opening", "At the very bottom of the bottle", "Level with the nozzle"], "So the rocket fits the launcher."),
    mc("rules", "The ping pong ball must be:", "An unaltered standard ball, attached to the chute with tape only", ["Drilled for shroud lines", "Filled with clay", "Glued to the chute"], "A standard ping pong ball is 2.7 g."),
    mc("rules", "For full credit, the payload must:", "Separate from the rocket", ["Stay attached to the rocket", "Land before the rocket", "Be caught by hand"], "Non-separation applies a ×0.90 multiplier."),
    mc("rules", "Which material is banned anywhere on the rocket?", "Mylar or ultrafilm", ["Thin trash-bag plastic", "Tissue paper", "Tape"], "No Mylar/ultrafilm; chutes use thin plastic film or tissue."),
    mc("rules", "The nose must be shaped so that:", "A standard bottle cap set on it doesn't touch the inside top of the cap", ["It is as pointed as possible", "It is exactly 3.1 cm tall", "It is metal-tipped"], "The tip must be wider than ~3.1 cm or let the cap rest on its sides — rounded or blunt."),
    tf("rules", "You may bring your own manual bike pump with a gauge if it fits the provided launcher.", true, "The supervisor also provides a launcher, pump and gauge."),

    /* ---------------------- Scoring ---------------------- */
    mc("scoring", "You win Ping Pong Parachute by:", "The longest time aloft of the parachute payload from a single launch", ["The highest peak altitude", "The fastest descent", "The lowest pressure used"], "Your other launch is the tiebreaker."),
    mc("scoring", "Timing runs from:", "When the rocket leaves the launcher until the ball and parachute land", ["Apogee to landing", "Launch to apogee", "Separation to landing"], "Three timers; the middle time counts, to 0.01 s."),
    mc("scoring", "Hitting the ceiling on the way up applies a multiplier of:", "×0.25 (and timing stops at contact)", ["×0.90", "×0.85", "×0.70"], "It's catastrophic — choose a pressure that stays safely below the ceiling."),
    mc("scoring", "If the payload does not separate from the rocket, the multiplier is:", "×0.90 (timed until any part of the rocket lands)", ["×0.25", "×0.70", "×1.00"], "Separation is worth that 10%."),
    mc("scoring", "An incomplete flight log gives:", "×0.85 and a capped, supervisor-set pressure", ["×0.25", "no penalty", "disqualification"], "No log at all is ×0.70 (also capped pressure)."),
    mc("scoring", "A best flight of 9.4 s that hit the ceiling on the way up scores:", "9.4 × 0.25 = 2.35 s (timing stopped at contact)", ["9.4 s", "9.4 × 0.90", "0 s"], "A ceiling hit costs 75% of your time."),

    /* ---------------------- Flight log ---------------------- */
    mc("flightlog", "A complete flight log needs data for:", "10+ test flights with at least 5 parameters", ["3 flights with 3 parameters", "1 flight with everything", "20 flights with 2 parameters"], "Three parameters are required; two more are your choice."),
    mc("flightlog", "Which is a REQUIRED flight-log parameter?", "Pressure (psi)", ["Parachute diameter", "Number of shroud lines", "Launch angle"], "Required: pressure, estimated peak height (ft), and time aloft (s)."),
    mc("flightlog", "The best way to justify your pressure choice is:", "A graph of peak height vs pressure with a fitted line", ["A single best flight", "The manufacturer's rating", "A guess based on feel"], "Use it to reach 80–90% of the known ceiling height."),
    mc("flightlog", "You can estimate peak height with:", "A clinometer: h = d × tan θ + eye height", ["A stopwatch alone", "The bottle's volume", "The pump's gauge"], "Or compare against marked wall heights, or film next to a known reference."),

    /* ---------------------- Ascent / stability ---------------------- */
    mc("ascent", "The rocket goes up because:", "Air pushed out the nozzle pushes the rocket the opposite way (Newton's third law)", ["The air inside is lighter than outside", "The pump lifts it", "Heat expands the bottle"], "Air-only rockets get a short, sharp push."),
    mc("ascent", "For a stable rocket, the center of gravity (CG) must be:", "Ahead of the center of pressure (CP), by at least one body diameter", ["Behind the CP", "Exactly at the CP", "At the nozzle"], "This gives weathervane stability so it flies nose-first."),
    mc("ascent", "To move the CG forward for stability, you can:", "Add nose mass (clay or tape) or enlarge the rear fins", ["Add tail mass", "Remove the nose", "Make the fins smaller"], "No metal allowed for the nose weight."),
    mc("ascent", "The swing test checks stability by:", "Tying a string at the CG and swinging the rocket; a stable one flies nose-first", ["Weighing the rocket", "Measuring the pressure", "Dropping it"], "If it tumbles, move the CG forward or enlarge the fins."),
    mc("ascent", "Higher launch pressure generally gives:", "More height (until drag and mass limit it)", ["Less height", "No change in height", "A slower descent"], "Height scales roughly with pressure — a few psi can mean several feet."),
    mc("ascent", "To get the most height, the rocket should be:", "Light, stable and low-drag (smooth nose, tidy fins)", ["Heavy and blunt", "Covered in flapping tape", "As long as possible"], "Nothing should flap in the airflow."),

    /* ---------------------- Descent ---------------------- */
    mc("descent", "The payload descends at terminal velocity, where:", "Drag force balances weight", ["Thrust balances drag", "Lift balances weight", "Pressure balances gravity"], "v_t = √(2mg / (ρ C_d A))."),
    mc("descent", "In v_t = √(2mg/(ρC_dA)), increasing the canopy area A:", "Lowers the descent speed", ["Raises the descent speed", "Has no effect", "Increases the mass"], "A bigger, lighter canopy falls slower and stays up longer."),
    mc("descent", "Doubling the parachute's area changes the descent speed to:", "About 71% of the original (divided by √2)", ["Half the original", "Double the original", "No change"], "Because v_t ∝ 1/√A, doubling A divides the speed by √2 ≈ 1.41."),
    mc("descent", "A standard ping pong ball has a mass of about:", "2.7 g", ["27 g", "0.27 g", "10 g"], "Light parachute materials keep the total mass low."),
    mc("descent", "A good canopy for staying aloft is:", "Big and light — thin plastic film with many thin shroud lines", ["Small and heavy", "Made of Mylar", "A single thick string"], "The ball is centered underneath on equal-length lines."),
    mc("descent", "A small spill hole (vent) at the top of the canopy:", "Reduces swinging for a steadier descent", ["Makes it fall faster on purpose", "Adds lift", "Is required by rule"], "Air spilling evenly steadies the chute."),
    mc("descent", "Time aloft equals:", "Ascent time + descent time", ["Descent time only", "Ascent time only", "Pressure × area"], "You want a quick, full chute opening right at apogee so little height is lost."),

    /* ---------------------- Deployment ---------------------- */
    mc("deployment", "The payload is loaded:", "After the rocket is on the launcher, and may not be touched afterward", ["Before placing the rocket", "At apogee by remote", "Never — it's built in"], "It must then separate on its own."),
    mc("deployment", "A common deployment method is:", "The ball and folded chute sit in a loose cup/cone at the nose and pull free at apogee", ["A spring ejects it", "An electric servo opens a hatch", "A timer burns a string"], "No electrical devices are allowed."),
    mc("deployment", "Most of your flight log and testing should focus on:", "Reliable separation and parachute deployment", ["Painting the rocket", "Measuring the bottle", "The team cheer"], "A chute that opens late or tangles loses height."),
    mc("deployment", "To avoid tangles, you should:", "Fold the chute consistently and keep lines from wrapping", ["Use as few lines as possible", "Wet the chute", "Tie the lines in a knot ball"], "Equal-length lines and consistent folding help."),

    /* ---------------------- Strategy ---------------------- */
    mc("strategy", "Your pressure choice should aim to reach:", "About 80–90% of the known ceiling height", ["Exactly the ceiling height", "As high as the rocket can go", "About half the ceiling"], "A ceiling hit costs 75% of your time."),
    mc("strategy", "A smart two-launch plan is:", "A safer pressure first to lock in a time, then push higher on the second", ["Maximum pressure both times", "Skip the first launch", "Identical launches"], "Conditions and air currents can change between launches."),
    mc("strategy", "Which environmental factor can disturb the flight?", "Air currents from HVAC or doors", ["The color of the ceiling", "The time of day only", "The brand of tape"], "Watch other teams' flights if allowed."),
    mc("strategy", "What should you bring as backups?", "Spare balls, chutes, tape and a backup rocket", ["Only one of everything", "A metal nose cone", "A water supply"], "You may bring up to two rockets, balls and parachutes."),
    mc("strategy", "The photo shows a descending parachute. To maximize time aloft you want the canopy to:", "Open quickly and fully at the top, then descend slowly", ["Open as late as possible", "Stay partly closed", "Descend quickly"], "A late or partial opening wastes height.", { figure: parachute }),
  ],
  generators: [
    gen("descent", "terminal", "Parachute terminal velocity", (rand) => {
      const mg = pick(rand, [3.0, 3.5, 4.0, 4.5, 5.0, 6.0]); // total mass in grams
      const m = mg / 1000;
      const dcm = pick(rand, [40, 45, 50, 55, 60, 70]);
      const A = Math.PI * (dcm / 200) ** 2;
      const Cd = pick(rand, [0.75, 1.0, 1.2, 1.5]);
      const v = Math.sqrt((2 * m * g) / (RHO * Cd * A));
      return {
        prompt: `A parachute payload masses ${mg} g with a ${dcm} cm diameter round canopy (C_d = ${Cd}, air density 1.2 kg/m³). What is its terminal descent speed? (v = √(2mg / ρC_dA))`,
        value: v,
        unit: "m/s",
        tol: 0.03,
        distractors: [v / Math.SQRT2, v / 2, v * Math.sqrt(1000)],
        explanation: `A = π(${dcm / 200} m)² = ${sigfig(A, 3)} m². v = √(2 × ${sigfig(m, 3)} × 9.81 / (1.2 × ${Cd} × ${sigfig(A, 3)})) = ${sigfig(v, 3)} m/s. A bigger, lighter canopy falls slower.`,
      };
    }),
    gen("descent", "descenttime", "Descent time from a height", (rand) => {
      const h = pick(rand, [5, 6, 7, 8, 9, 10]); // m
      const v = pick(rand, [0.4, 0.5, 0.6, 0.75, 0.9, 1.1]); // m/s
      const t = h / v;
      return {
        prompt: `A payload drifts down from a peak height of ${h} m at a steady terminal speed of ${v} m/s. How long does the descent take?`,
        value: t,
        unit: "s",
        tol: 0.02,
        distractors: [h * v, v / h, (2 * h) / v],
        explanation: `Time = height ÷ speed = ${h} ÷ ${v} = ${sigfig(t, 3)} s. Total time aloft also includes the ascent, so a high, slow descent wins.`,
      };
    }),
    gen("descent", "canopy", "Canopy area & speed scaling", (rand) => {
      if (rand() < 0.5) {
        const dcm = pick(rand, [35, 40, 45, 50, 55, 60, 70, 80]);
        const A = Math.PI * (dcm / 200) ** 2;
        return {
          prompt: `A round parachute canopy is ${dcm} cm in diameter. What is its area?`,
          value: A,
          unit: "m²",
          tol: 0.02,
          distractors: [Math.PI * (dcm / 100) ** 2, (dcm / 200) ** 2, (Math.PI * dcm) / 100],
          explanation: `Radius = ${dcm}/2 = ${dcm / 2} cm = ${dcm / 200} m. A = πr² = π(${dcm / 200})² = ${sigfig(A, 3)} m².`,
        };
      }
      const k = pick(rand, [2, 3, 4, 0.5]);
      const v0 = pick(rand, [0.5, 0.6, 0.75, 0.9]);
      const v1 = v0 / Math.sqrt(k);
      return {
        prompt: `A payload descends at ${v0} m/s. If you ${k >= 1 ? `increase` : `decrease`} the canopy area by a factor of ${k >= 1 ? k : "2 (halve it)"}, what is the new terminal speed? (v ∝ 1/√A)`,
        value: v1,
        unit: "m/s",
        tol: 0.02,
        distractors: [v0 / k, v0 * Math.sqrt(k), v0 * k],
        explanation: `v ∝ 1/√A, so multiplying area by ${k} multiplies speed by 1/√${k} = ${sigfig(1 / Math.sqrt(k), 3)}. New speed = ${v0} × ${sigfig(1 / Math.sqrt(k), 3)} = ${sigfig(v1, 3)} m/s.`,
      };
    }),
    gen("scoring", "score", "Score with multipliers", (rand) => {
      const t = round(pick(rand, [4.8, 6.2, 7.5, 8.4, 9.4, 11.3, 13.6]), 2);
      const mults: [number, string][] = [
        [1.0, "a clean flight (separated, complete log, no ceiling hit)"],
        [0.9, "the payload not separating from the rocket"],
        [0.85, "an incomplete flight log"],
        [0.7, "no flight log"],
        [0.25, "hitting the ceiling on the way up"],
      ];
      const choice = pick(rand, mults);
      const mult = choice[0];
      const desc = choice[1];
      const v = round(t * mult, 3);
      const others = shuffle(mults.filter((m) => m[0] !== mult), rand).slice(0, 3).map((m) => round(t * m[0], 3));
      return {
        prompt: `A payload is aloft for ${t} s, but the result reflects ${desc}. What is the scored time?`,
        value: v,
        tol: 0.01,
        distractors: others,
        explanation: `Scored time = raw time × multiplier = ${t} × ${mult} = ${sigfig(v, 4)} s.${mult === 0.25 ? " A ceiling hit (×0.25) also stops timing at contact." : mult === 1 ? " A clean flight keeps the full time." : ""}`,
      };
    }),
  ],
});
