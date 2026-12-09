// Hovercraft, 2027 Division C: air-cushion vehicle carrying ~1 kg of nickels down a
// 185 cm track to a target time. High score wins (Distance 40 + Time 40 + Mass 20).
// Scope follows content/guides/hovercraft.md. Append to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, round } from "../rng.ts";
import { sigfig } from "../format.ts";

const lift = {
  src: "/guides/hover-lift.png",
  alt: "Cross-section of a hovercraft: a lift fan blows air into a plenum chamber under the hull, sealed by a flexible skirt, so a thin cushion of air escapes under the skirt's edge.",
  credit: "SciOlyGuide (CC0)",
};
const g = 9.81;
const TRACK = 185; // cm

export default defineBank({
  event: "hovercraft",
  name: "Hovercraft",
  blurb: "Air-cushion lift (P = W/A), thrust and speed control without ICs, and the Distance + Time + Mass scoring (2027).",
  topics: [
    { slug: "rules", group: "Event & rules", label: "Rules, power & safety" },
    { slug: "scoring", group: "Scoring", label: "Scoring & strategy" },
    { slug: "lift", group: "Physics", label: "Lift, plenum & skirt" },
    { slug: "thrust", group: "Physics", label: "Thrust, speed & control" },
    { slug: "stability", group: "Design", label: "Steering, stability & mass" },
    { slug: "testing", group: "Competition", label: "Testing & competition day" },
  ],
  questions: [
    /* ---------------------- Rules ---------------------- */
    mc("rules", "A hovercraft rides on:", "A cushion of air trapped under the hull", ["Wheels", "Magnetic levitation", "A low-friction sled"], "A lift fan pressurizes a plenum sealed by a skirt."),
    mc("rules", "How far does the hovercraft travel in a run?", "185.0 cm from start to finish", ["100 cm", "240 cm", "1 m"], "The track is at least 240 cm long with a cushioned barrier past the finish."),
    mc("rules", "Timing starts and stops when:", "The front dowel crosses the start line, then the finish line", ["The motors turn on", "The vehicle leaves the block", "The supervisor says go"], "The dowel must be the first part to break each timing beam."),
    mc("rules", "The levitated hovercraft must fit in:", "A 40 × 40 × 40 cm box", ["A 45 × 45 × 45 cm box", "A 30 × 30 × 30 cm box", "Any size under the rail height"], "The width must also stay under 45 cm to fit between the rails."),
    mc("rules", "Which electrical part is NOT allowed?", "An integrated circuit (e.g., a microcontroller)", ["A potentiometer", "A relay", "A capacitor"], "No ICs except those built into a commercial motor; control speed with resistors, gearing and switches."),
    mc("rules", "The battery limit is:", "≤ 12.0 V between any two points, no lithium or lead", ["24 V max", "9 V only", "Any voltage if fused"], "Commercial batteries with original labels only."),
    mc("rules", "Every propeller and impeller must be:", "Shielded so a 3/8″ dowel can't touch it", ["Painted a bright color", "Under 10 cm across", "Mounted at the rear"], "An unshielded fan means participation only."),
    mc("rules", "Each motor must have:", "An accessible, manually operated mechanical switch", ["A fuse", "A microcontroller", "A wireless remote"], "You may not start a motor by plugging in batteries or twisting wires."),
    mc("rules", "The front dowel must be:", "¼″ or larger, within 3.0 cm of the front edge, ≥ 20 cm tall when levitated", ["Metal and 10 cm tall", "At the rear", "Optional"], "It trips the photogates at the 17 ± 2 cm beam height."),
    mc("rules", "Using the optional ramp:", "Halves the Distance Score and zeroes the Mass Score for that run", ["Adds 10 points", "Is required at Nationals", "Has no scoring effect"], "It's a last resort."),
    tf("rules", "A brushless computer fan with built-in electronics is allowed as a lift fan.", true, "Electronics built into a commercial motor are allowed; separate ICs are not."),

    /* ---------------------- Scoring ---------------------- */
    mc("scoring", "In Hovercraft, high or low score wins?", "High score wins", ["Low score wins", "Closest to 50 wins", "Fastest time wins"], "Max 100 = Distance 40 + Time 40 + Mass 20, best of 2 runs."),
    mc("scoring", "A complete run always earns a Distance Score of:", "40", ["20", "0", "It depends on the time"], "Partial distance only applies to incomplete runs."),
    mc("scoring", "The Time Score formula is:", "40 × (1 − |Runtime − Target Time| / Target Time), minimum 0", ["40 × Runtime / Target Time", "40 − |Runtime − Target Time|", "40 × Target Time / Runtime"], "Each 1% time error costs 0.4 points."),
    mc("scoring", "The maximum Mass Score is:", "20 (about 1 kg of nickels)", ["40", "10", "100"], "MS = 4R + 0.1N where R = rolls (half roll = 0.5) and N = loose nickels."),
    mc("scoring", "The full nickel set the supervisor provides is:", "4 full rolls, 1 half roll and 20 loose nickels", ["Just 20 loose nickels", "10 rolls", "A single 1 kg weight"], "4(4.5) + 0.1(20) = 20 points, the max."),
    mc("scoring", "A run is 'incomplete' if the vehicle:", "Stops for 3 s before the finish, or takes longer than 2 × Target Time", ["Touches a rail", "Carries no nickels", "Finishes early"], "Then DS and MS are scaled by (185 − distance from finish)/185 and TS = 0."),
    mc("scoring", "Nickels falling off during a run cause:", "A ×0.8 construction-violation multiplier, and they don't count", ["Immediate disqualification", "A ×0.9 multiplier", "No effect"], "No tape or adhesive on the nickels, and you can't open the rolls."),
    mc("scoring", "Touching or interfering with the vehicle during a run:", "Makes that run score 0", ["Adds a 5-point penalty", "Is allowed to steer it", "Ends the whole event"], "Hands off from launch until the supervisor says so."),
    mc("scoring", "The best overall strategy is to:", "Carry all the nickels and complete every run, then compete on time accuracy", ["Go as fast as possible", "Carry no mass to go faster", "Always use the ramp"], "Distance 40 + Mass 20 are 'free' if you design for them; time is the differentiator."),
    mc("scoring", "Missing impound multiplies the run score by:", "0.7", ["0.8", "0.9", "0.5"], "Construction violations are ×0.8 each; competition violations ×0.9 each."),

    /* ---------------------- Lift ---------------------- */
    mc("lift", "Cushion pressure under a hovercraft equals:", "Weight ÷ footprint area (P = W/A)", ["Weight × area", "Area ÷ weight", "Weight × g"], "Just enough pressure to hold the weight; the rest leaks under the skirt."),
    mc("lift", "A larger footprint area means:", "Lower cushion pressure for the same weight (easier lift)", ["Higher pressure needed", "No change in pressure", "The craft can't levitate"], "Use most of the 40 × 40 cm limit."),
    mc("lift", "The space under the hull where lift air is trapped is the:", "Plenum", ["Duct", "Skirt", "Impeller"], "The skirt seals the plenum's edge."),
    mc("lift", "The flexible seal around the edge of the cushion is the:", "Skirt", ["Plenum", "Dowel", "Rail guide"], "Bag skirts, plenum skirts and momentum curtains are all options."),
    mc("lift", "Roughly what cushion pressure (vs atmosphere) does a Science Olympiad hovercraft need?", "A tiny fraction — around 100 Pa, ~0.1% of atmospheric", ["About atmospheric pressure", "Several atmospheres", "A vacuum"], "A small fan can supply it if the skirt doesn't leak too much."),
    mc("lift", "Why must weight be distributed evenly over the cushion?", "An off-center mass tilts the craft, so it drags on one side and turns", ["To increase top speed", "To reduce battery drain", "The rules require symmetry"], "Keep the center of mass at the center of the cushion."),
    mc("lift", "Air escapes from the cushion:", "Under the edge of the skirt, forming a thin film", ["Through the dowel", "Out the top of the hull", "Only when the craft tips"], "The fan must replace this leaking air continuously."),
    mc("lift", "The photo shows the lift system. The lift fan's job is to:", "Pressurize the plenum so the craft rises off the surface", ["Push the craft forward", "Steer the craft", "Trip the timing beam"], "Thrust comes from a separate propeller.", { figure: lift }),

    /* ---------------------- Thrust / speed ---------------------- */
    mc("thrust", "Forward thrust comes from:", "A propeller or ducted fan pushing air backward (Newton's third law)", ["The lift fan alone", "Gravity", "The skirt"], "Air pushed backward pushes the craft forward."),
    mc("thrust", "A hovercraft's speed in this event is roughly:", "7–31 cm/s (185 cm in 6–26 s)", ["1–2 m/s", "About 10 m/s", "Under 1 cm/s"], "It's slow, so you tune for a precise time, not speed."),
    mc("thrust", "With almost no friction, a constant thrust makes the craft:", "Keep accelerating, which is hard to control", ["Reach a fixed speed instantly", "Stop", "Go backward"], "You need a way to set a steady or timed speed."),
    mc("thrust", "Which is a legal way to set a slower, steadier speed?", "A potentiometer or resistor in series with the thrust motor", ["A microcontroller PWM driver", "A speed-controller chip", "A laser governor"], "No ICs are allowed, so speed control is resistive, mechanical or gearing-based."),
    mc("thrust", "Adding a little deliberate drag (slight skirt or rail contact) helps by:", "Letting the craft reach a steady terminal speed", ["Increasing thrust", "Charging the battery", "Reducing mass"], "Touching the inside of the rails is allowed."),
    mc("thrust", "A non-electric way to end thrust at the right moment is:", "A wind-up timer or a lever-tripped switch that cuts the motor and lets it coast", ["An Arduino timer", "A capacitor discharge chip", "A GPS module"], "Mechanical timing is allowed; chip timers are not."),
    mc("thrust", "Why recheck your speed calibration with fresh batteries?", "Battery voltage drops as cells drain, changing the run time", ["The rules change daily", "Nickels get heavier", "The track shrinks"], "Calibrate with the full nickel load and fresh/charged cells."),

    /* ---------------------- Stability / mass ---------------------- */
    mc("stability", "Rail guides (small low-friction bumpers) help by:", "Letting the craft slide along a rail consistently instead of bouncing", ["Adding thrust", "Lifting the craft higher", "Carrying nickels"], "Bumping rails adds drag and changes timing."),
    mc("stability", "A low center of mass (nickels low and central) mainly:", "Prevents tipping and keeps the craft stable", ["Increases speed", "Improves the time score directly", "Is required by rule"], "Place mass symmetrically around the center of lift."),
    mc("stability", "You must hold the nickel rolls:", "Snugly without tape, in cradles/slots, without opening them", ["Taped down", "Glued in a tray", "Opened and poured in"], "If your vehicle needs tape or opened rolls to carry them, you can't carry that mass."),
    mc("stability", "Aiming for straight, centered travel requires:", "Balanced weight, thrust aligned with the centerline, and a symmetric skirt", ["Maximum thrust", "An offset center of mass", "A heavier front"], "Asymmetry makes it veer into a rail."),
    mc("stability", "The loaded craft must still:", "Fit in the 40 cm cube and levitate properly", ["Weigh under 500 g", "Use the ramp", "Exceed 45 cm wide"], "Test lift with about 1 kg of real nickels."),

    /* ---------------------- Testing ---------------------- */
    mc("testing", "A good calibration curve for Hovercraft plots:", "Speed setting (pot/resistor) vs run time, for the full nickel load", ["Mass vs distance", "Voltage vs temperature", "Time vs score"], "Test every Target Time from 6 to 26 s."),
    mc("testing", "You should test on different surfaces because:", "The event floor varies (tile, gym floor, countertop)", ["The rules require three surfaces", "Nickels behave differently", "It changes the mass score"], "Surface friction changes the run time."),
    mc("testing", "What do you impound?", "The vehicle, spare parts and your calibration notes", ["Only the vehicle", "Nothing — you bring it to the table", "Just the batteries"], "You can't bring papers in later; batteries are stored separately."),
    mc("testing", "When do you learn the Target Time?", "At the start of your competition time", ["A week before", "You choose it", "After both runs"], "Look up your setting, adjust, check, then launch."),
    tf("testing", "You should use run 1 to confirm your calibration on the actual track, then adjust for run 2.", true, "The best of your two runs counts."),
    mc("testing", "Two Class III calculators are:", "Allowed (and worth bringing)", ["Banned", "Required to be programmable", "Shared with other teams"], "Tools aren't impounded, but no lasers."),
  ],
  generators: [
    gen("scoring", "runscore", "Compute a run score", (rand) => {
      const complete = rand() < 0.65;
      const TT = pick(rand, [6, 8, 10, 12, 15, 18, 20, 24, 26]);
      const R = pick(rand, [1, 2, 3, 4, 4.5]);
      const N = pick(rand, [0, 5, 10, 15, 20]);
      const ms0 = Math.min(4 * R + 0.1 * N, 20);
      if (complete) {
        const rt = round(TT + pick(rand, [-2, -1.2, -0.8, 0.5, 1.1, 1.8, 2.5]), 2);
        const ts = Math.max(40 * (1 - Math.abs(rt - TT) / TT), 0);
        const total = 40 + ts + ms0;
        return {
          prompt: `A complete run with Target Time ${TT}.0 s finishes in ${rt} s, carrying ${R} roll${R === 1 ? "" : "s"} (half roll = 0.5) and ${N} loose nickels. What is the run score? (DS + TS + MS)`,
          value: total,
          tol: 0.01,
          distractors: [40 + ts, ts + ms0, 40 + 40 * (Math.abs(rt - TT) / TT) + ms0],
          explanation: `DS = 40 (complete). TS = 40×(1 − |${rt} − ${TT}|/${TT}) = ${sigfig(ts, 4)}. MS = 4(${R}) + 0.1(${N}) = ${sigfig(ms0, 3)}${4 * R + 0.1 * N > 20 ? " capped at 20" : ""}. Total = 40 + ${sigfig(ts, 4)} + ${sigfig(ms0, 3)} = ${sigfig(total, 4)}.`,
        };
      }
      const shortfall = pick(rand, [15, 25, 37, 50, 74, 90]);
      const frac = (TRACK - shortfall) / TRACK;
      const ds = 40 * frac;
      const msI = ms0 * frac;
      const total = ds + 0 + msI;
      return {
        prompt: `An incomplete run stops ${shortfall} cm short of the finish, carrying ${R} roll${R === 1 ? "" : "s"} and ${N} loose nickels. What is the run score? (incomplete: DS and MS scale by (185 − shortfall)/185, TS = 0)`,
        value: total,
        tol: 0.01,
        distractors: [40 + 0 + ms0, ds, 40 * frac + ms0],
        explanation: `Fraction = (185 − ${shortfall})/185 = ${sigfig(frac, 3)}. DS = 40×${sigfig(frac, 3)} = ${sigfig(ds, 3)}. TS = 0. MS = ${sigfig(ms0, 3)}×${sigfig(frac, 3)} = ${sigfig(msI, 3)}. Total = ${sigfig(total, 4)}.`,
      };
    }),
    gen("lift", "pressure", "Cushion pressure", (rand) => {
      const mode = int(rand, 0, 1);
      const kg = pick(rand, [0.6, 0.8, 1.0, 1.2, 1.5, 1.8]);
      const side = pick(rand, [30, 32, 35, 38, 40]);
      const A = (side / 100) ** 2;
      if (mode === 0) {
        const W = kg * g;
        const P = W / A;
        return { prompt: `A ${kg} kg loaded hovercraft has a square footprint ${side} cm on a side. What cushion pressure holds it up? (P = W/A, g = 9.81 m/s²)`, value: P, unit: "Pa", tol: 0.02, distractors: [kg / A, W / (side / 100), W * A], explanation: `W = ${kg} × 9.81 = ${sigfig(W, 3)} N. A = (${side / 100} m)² = ${sigfig(A, 3)} m². P = W/A = ${sigfig(W, 3)} ÷ ${sigfig(A, 3)} = ${sigfig(P, 3)} Pa (about ${sigfig((P / 101325) * 100, 2)}% of atmospheric).` };
      }
      const P = pick(rand, [80, 100, 120, 150, 200]);
      const W = kg * g;
      const Aneed = W / P;
      return { prompt: `A ${kg} kg hovercraft's fan can sustain ${P} Pa of cushion pressure. What minimum footprint area does it need to levitate? (A = W/P, g = 9.81 m/s²)`, value: Aneed, unit: "m²", tol: 0.02, distractors: [kg / P, W * P, P / W], explanation: `W = ${kg} × 9.81 = ${sigfig(W, 3)} N. A = W/P = ${sigfig(W, 3)} ÷ ${P} = ${sigfig(Aneed, 3)} m² (a square about ${sigfig(Math.sqrt(Aneed) * 100, 3)} cm on a side).` };
    }),
    gen("scoring", "timescore", "Time score & error", (rand) => {
      const TT = pick(rand, [6, 8, 10, 12, 15, 18, 20, 24, 26]);
      if (rand() < 0.6) {
        const rt = round(TT + pick(rand, [-2.5, -1.8, -1, -0.4, 0.6, 1.3, 2.2, 2.8]), 2);
        const ts = Math.max(40 * (1 - Math.abs(rt - TT) / TT), 0);
        return { prompt: `Target Time ${TT}.0 s, actual run time ${rt} s. What is the Time Score? (TS = 40(1 − |rt − TT|/TT), min 0)`, value: ts, unit: "pts", tol: 0.02, distractors: [40 * (Math.abs(rt - TT) / TT), 40 - Math.abs(rt - TT), 40 * (1 - Math.abs(rt - TT) / rt)], explanation: `Error = |${rt} − ${TT}| = ${sigfig(Math.abs(rt - TT), 3)} s = ${sigfig((Math.abs(rt - TT) / TT) * 100, 3)}% of TT. TS = 40×(1 − ${sigfig(Math.abs(rt - TT) / TT, 3)}) = ${sigfig(ts, 4)} pts.` };
      }
      const errPct = pick(rand, [1, 2, 3, 5, 8]);
      const loss = 0.4 * errPct;
      return { prompt: `Each 1% error in run time costs 0.4 points of Time Score. How many Time-Score points do you lose with a ${errPct}% time error?`, value: loss, unit: "pts", tol: 0.001, distractors: [errPct, 0.04 * errPct, 4 * errPct], explanation: `Loss = 0.4 × ${errPct} = ${sigfig(loss, 3)} pts. (TS = 40 − 40×error%, so a ${errPct}% error drops TS by ${sigfig(loss, 3)}.)` };
    }),
    gen("scoring", "mass", "Mass score from a nickel load", (rand) => {
      const R = pick(rand, [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5]);
      const N = pick(rand, [4, 8, 10, 12, 16, 20]);
      const raw = 4 * R + 0.1 * N;
      const msv = Math.min(raw, 20);
      return {
        prompt: `A hovercraft carries ${R} nickel roll${R === 1 ? "" : "s"} (a half roll counts as 0.5) and ${N} loose nickels. What is its Mass Score? (MS = 4R + 0.1N, max 20)`,
        value: msv,
        unit: "pts",
        tol: 0.001,
        distractors: [round(4 * R + N, 2), round(4 * R, 2), round(raw + 1.4, 2)],
        explanation: `MS = 4(${R}) + 0.1(${N}) = ${sigfig(4 * R, 3)} + ${sigfig(0.1 * N, 3)} = ${sigfig(raw, 3)}${raw > 20 ? ", capped at the 20-point maximum" : ""}. ${raw >= 20 ? "That's the full mass score." : ""}`,
      };
    }),
    gen("thrust", "speed", "Average speed for a target time", (rand) => {
      const TT = pick(rand, [6, 8, 10, 12, 15, 18, 20, 22, 24, 26]);
      const v = TRACK / TT; // cm/s
      return {
        prompt: `The track is 185.0 cm long. For a Target Time of ${TT}.0 s, what average speed must the hovercraft hold?`,
        value: v,
        unit: "cm/s",
        tol: 0.02,
        distractors: [TT / TRACK * 100, TRACK / TT / 100, TRACK * TT / 100],
        explanation: `Average speed = distance ÷ time = 185 cm ÷ ${TT} s = ${sigfig(v, 3)} cm/s (${sigfig(v / 100, 3)} m/s). The craft starts from rest, so its cruise speed is a bit higher.`,
      };
    }),
  ],
});
