// Wright Stuff, 2027 Division C: rubber-powered indoor airplane trimmed for maximum
// time aloft, with a flight-log bonus. Scope follows content/guides/wright-stuff.md.
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, round } from "../rng.ts";
import { sigfig } from "../format.ts";

export default defineBank({
  event: "wright-stuff",
  name: "Wright Stuff",
  blurb: "Low-sink-rate indoor flight, rubber-motor energy and torque, ceiling strategy, trimming and the flight-log bonus (2027).",
  topics: [
    { slug: "rules", group: "Event & rules", label: "Rules, box & materials" },
    { slug: "scoring", group: "Scoring", label: "Scoring & flight log" },
    { slug: "aero", group: "Physics", label: "Sink rate & wing loading" },
    { slug: "power", group: "Physics", label: "Rubber motor & propeller" },
    { slug: "ceiling", group: "Strategy", label: "Ceiling-height strategy" },
    { slug: "trim", group: "Trimming", label: "Trim & stability" },
    { slug: "testing", group: "Competition", label: "Testing & competition day" },
  ],
  questions: [
    /* ---------------------- Rules ---------------------- */
    mc("rules", "Wright Stuff planes are powered by:", "A wound rubber motor", ["An electric motor", "A CO₂ cartridge", "A hand launch only"], "All power comes from rubber motor(s) that stay attached."),
    mc("rules", "The minimum airframe mass (without the rubber motor) is:", "8.0 g", ["1.5 g", "15 g", "There is no minimum"], "Bring ballast to adjust for scale differences."),
    mc("rules", "The rubber motor mass limit is:", "≤ 1.5 g total per motor/set (including O-rings)", ["≤ 8 g", "≤ 0.5 g", "No limit"], "Up to 6 motors may be checked in and are returned at the start of your flight period."),
    mc("rules", "In flight configuration, the airplane must:", "Fit inside the Measurement Box (a 32.0 × 24.0 × 47.0 cm prism)", ["Weigh under 8 g", "Fold in half", "Fit in a shoebox"], "Only the propeller may be rotated to fit."),
    mc("rules", "After the plane comes out of the box, you may change:", "Nothing about chord, span, length or lifting area", ["The wingspan", "The wing area", "The chord"], "It must already be in full flight configuration inside the box."),
    mc("rules", "Which is NOT allowed?", "A variable-pitch propeller that changes blade angle in flight", ["A bought propeller", "A built propeller", "A freewheeling propeller"], "No mechanisms that change prop diameter or blade angle in flight."),
    mc("rules", "The only banned material is:", "Boron filaments", ["Balsa", "Mylar film", "Carbon fiber"], "Any material except boron filaments; kits can't have pre-glued or pre-covered parts."),
    mc("rules", "Steering the plane during flight is:", "Not allowed — there is no in-flight control", ["Allowed by radio", "Allowed with a rudder servo", "Required"], "You trim it on the ground to fly stable circles."),
    tf("rules", "You may launch the plane while standing on a chair to gain height.", false, "Launch from your hand while standing on the floor; no artificial height aids."),

    /* ---------------------- Scoring ---------------------- */
    mc("scoring", "The Flight Score is:", "Flight Time × Flight-Log Bonus", ["Flight Time + Flight-Log Bonus", "Flight Time ÷ mass", "Turns × Flight Time"], "The better of your two official flights counts."),
    mc("scoring", "A complete flight log multiplies your time by:", "1.2", ["1.1", "2.0", "1.0"], "Partial = ×1.1, none = ×1.0. A complete log is free points."),
    mc("scoring", "How many official flights do you get?", "2 (plus trim flights)", ["1", "3", "Unlimited"], "Declare each launch official or trim beforehand."),
    mc("scoring", "A flight's official time is:", "The median of three timers", ["The fastest timer", "The average of all timers", "The slowest timer"], "Timing runs from hand release to touching the floor (or being called)."),
    mc("scoring", "A complete flight log needs data for:", "10+ test flights with 6+ parameters (3 required + 3 your own)", ["1 flight with all parameters", "5 flights with 2 parameters", "Just the best flight"], "Required: motor size before wind-up, turns (or torque) at launch, and flight time."),
    mc("scoring", "Which is a REQUIRED flight-log parameter?", "Number of turns (or torque) at launch", ["Peak altitude", "Room ceiling height", "Propeller pitch"], "Those three are optional 'additional' parameters."),
    mc("scoring", "If you don't declare a flight before launch, it counts as:", "Official", ["Trim", "Void", "A re-flight"], "Declare 'trim' explicitly if you want a practice flight."),

    /* ---------------------- Aero ---------------------- */
    mc("aero", "To maximize time aloft, the plane should:", "Fly as slowly and efficiently as possible, minimizing sink rate", ["Fly as fast as possible", "Climb and dive repeatedly", "Maximize wing loading"], "Sink rate is how fast it loses altitude."),
    mc("aero", "Wing loading is:", "Weight ÷ wing area", ["Wing area ÷ weight", "Weight × wing area", "Mass × span"], "Low wing loading means slow flight and low sink — hence the big wing and 8 g minimum."),
    mc("aero", "Lower wing loading increases time aloft because:", "It lets the plane fly slower with a lower sink rate", ["It adds thrust", "It stiffens the wing", "It stores more energy"], "Slower descent = more time in the air."),
    mc("aero", "Indoor planes fly at low Reynolds number, so they use:", "Thin, highly cambered airfoils", ["Thick symmetric airfoils", "Flat plates only", "Supersonic airfoils"], "The air 'feels' thick and sticky at these low speeds."),
    mc("aero", "A high lift-to-drag ratio comes from:", "A cambered airfoil, smooth covering and clean construction", ["A heavy fuselage", "A small wing", "Rough surfaces"], "Thin Mylar/plastic film over a balsa frame reduces drag."),
    mc("aero", "Indoor planes fly in slow circles mainly to:", "Stay within the room (and use any rising air)", ["Increase airspeed", "Reduce the wingspan", "Satisfy a rule"], "They're trimmed to turn gently, usually left."),
    mc("aero", "A good indoor plane descends at a sink rate of about:", "A few cm/s", ["1 m/s", "10 m/s", "0 (it never descends)"], "Minimizing weight and drag and flying near minimum-power speed keeps it up longest."),

    /* ---------------------- Power ---------------------- */
    mc("power", "A rubber motor stores energy as you:", "Wind (twist) it, roughly as torque × turns", ["Stretch it only", "Heat it", "Charge it electrically"], "It unwinds to turn the propeller."),
    mc("power", "What drives the propeller's climb, beyond just the number of turns?", "Torque", ["Color of the rubber", "Wing area", "Room temperature"], "High torque at launch gives a strong climb; torque falls as it unwinds."),
    mc("power", "Stretch-winding (stretching the motor ~3–4× while winding) lets you:", "Pack in more turns safely", ["Make the motor lighter", "Increase the wing area", "Avoid using a winder"], "Wind close to the break point for max time, with a margin."),
    mc("power", "The right tools for winding are:", "A geared winder and a torque meter", ["Your fingers only", "A drill at full speed", "A battery"], "The torque meter lets you repeat a known launch torque."),
    mc("power", "A freewheeling or folding propeller helps by:", "Reducing drag after the motor runs out, extending the glide", ["Adding power", "Increasing wing area", "Steering the plane"], "A fixed prop windmills and drags once the rubber is spent."),
    mc("power", "Larger, higher-pitch propellers tend to:", "Turn slowly and efficiently for long flights", ["Spin fast for speed", "Store energy", "Increase wing loading"], "Prop diameter and pitch are tuned to the motor and plane."),
    mc("power", "As the motor unwinds, torque:", "Falls, giving a long gentle cruise and descent", ["Rises steadily", "Stays constant", "Drops to zero instantly"], "The torque curve shapes the whole flight."),

    /* ---------------------- Ceiling ---------------------- */
    mc("ceiling", "Indoor time-aloft is mostly a game of:", "Climbing as high as possible without hitting the ceiling", ["Flying as fast as possible", "Making the tightest circles", "Using the least rubber"], "The announced ceiling height sets your strategy."),
    mc("ceiling", "If the plane rockets up and hits the ceiling, you should:", "Reduce launch torque/turns (or add down-thrust/pitch) for a gentler climb", ["Add more turns", "Increase wing incidence", "Use a smaller wing"], "Too much torque ends the flight early at the ceiling."),
    mc("ceiling", "If the plane never gets near the ceiling, you are:", "Wasting available height — wind more or change the prop/motor", ["Flying optimally", "Breaking a rule", "Too heavy to fly"], "Map turns/torque to peak height for the ceiling in your log."),
    mc("ceiling", "Your flight log helps with ceiling strategy by:", "Mapping turns or torque to peak height for that ceiling", ["Recording other teams' scores", "Timing the propeller", "Measuring humidity"], "Then you pick a winding that climbs to just below the ceiling."),

    /* ---------------------- Trim ---------------------- */
    mc("trim", "Trimming means:", "Adjusting the plane so it flies smooth, stable circles", ["Cutting weight off the wing", "Winding the motor", "Choosing a propeller"], "Change one thing at a time on short test flights."),
    mc("trim", "If the plane dives, a fix is to:", "Add up-elevator / move the CG back (less nose weight)", ["Add nose weight", "Increase wing incidence a lot", "Wind more turns"], "Or reduce wing incidence."),
    mc("trim", "If the plane stalls (nose up, drops, repeats), a fix is to:", "Reduce wing incidence or move the CG forward (add nose weight)", ["Move the CG back", "Add up-elevator", "Remove the stabilizer"], "Stalling is too much nose-up."),
    mc("trim", "The center of gravity on these planes is usually at about:", "50–75% of the wing chord", ["The leading edge", "Behind the tail", "The propeller hub"], "Set it with nose/tail ballast."),
    mc("trim", "Decalage is:", "The difference between wing and stabilizer incidence", ["The wing camber", "The propeller pitch", "The turn radius"], "It's key to pitch stability."),
    mc("trim", "A small amount of down-thrust and side-thrust is used to:", "Tame the powerful climb (right thrust for a typical left circle)", ["Increase top speed", "Add lift", "Slow the propeller"], "It adjusts the thrust line."),
    mc("trim", "Warps in the wings or tail cause:", "Unwanted turns and instability", ["More lift", "Lower sink rate", "Nothing"], "Keep surfaces flat and true."),
    mc("trim", "If the plane spirals into the ground, you should:", "Reduce the turn and check for warps", ["Tighten the turn", "Add nose weight only", "Wind more turns"], "A too-tight spiral loses height fast."),

    /* ---------------------- Testing ---------------------- */
    mc("testing", "You should test in a space with:", "A similar ceiling height to the competition room", ["A much lower ceiling", "No ceiling (outdoors)", "Any height — it doesn't matter"], "The ceiling drives your winding strategy."),
    mc("testing", "A useful flight-log graph is:", "Turns (or launch torque) vs flight time for each motor", ["Score vs team rank", "Wing color vs time", "Mass vs date"], "Also peak height vs turns for your ceiling."),
    mc("testing", "Your first official flight should use:", "A safe winding you know stays below the ceiling", ["Your maximum winding", "No motor", "A broken-in motor near its limit"], "Push a little more on the second flight."),
    mc("testing", "When does your 10-minute flight period start?", "When your motors are returned", ["At impound", "When you enter the room", "At the first launch"], "Declare trim vs official before each launch."),
    tf("testing", "Only participants may handle the plane once in the competition area.", true, "No outside help is allowed."),
  ],
  generators: [
    gen("scoring", "score", "Flight score with log bonus", (rand) => {
      const t = pick(rand, [45, 62, 78, 95, 110, 118, 132, 150, 168]);
      const [bonus, label] = pick(rand, [[1.2, "complete"], [1.1, "partial"], [1.0, "no"]] as const);
      const v = t * bonus;
      return {
        prompt: `Your best official flight is ${t} s and you have a ${label} flight log (${label === "complete" ? "×1.2" : label === "partial" ? "×1.1" : "×1.0"}). What is your Flight Score?`,
        value: v,
        tol: 0.01,
        distractors: [t * (bonus === 1.2 ? 1.1 : 1.2), t + bonus, t * (bonus === 1.0 ? 1.1 : 1.0) === v ? v + 10 : t * (bonus === 1.0 ? 1.1 : 1.0)],
        explanation: `Flight Score = time × log bonus = ${t} × ${bonus} = ${sigfig(v, 4)}. A complete log (×1.2) is the biggest free gain, so always keep one.`,
      };
    }),
    gen("aero", "wingload", "Wing loading", (rand) => {
      const m = pick(rand, [8, 8.5, 9, 9.5, 10, 11]);
      const span = pick(rand, [36, 40, 44, 46]);
      const chord = pick(rand, [10, 11, 12, 13, 14]);
      const areaCm2 = span * chord;
      const areaDm2 = areaCm2 / 100;
      const wl = m / areaDm2;
      return {
        prompt: `An airframe masses ${m} g and its single wing is ${span} cm span × ${chord} cm chord (treat it as a rectangle). What is the wing loading in g/dm²?`,
        value: wl,
        unit: "g/dm²",
        tol: 0.02,
        distractors: [m / areaCm2, (m / areaDm2) * 10, m / span],
        explanation: `Area = ${span} × ${chord} = ${areaCm2} cm² = ${sigfig(areaDm2, 3)} dm². Wing loading = mass ÷ area = ${m} ÷ ${sigfig(areaDm2, 3)} = ${sigfig(wl, 3)} g/dm². Lower is better for long flights.`,
      };
    }),
    gen("aero", "glide", "Glide time from sink rate", (rand) => {
      const hm = pick(rand, [4, 5, 6, 7, 8, 9]); // peak height, m
      const sink = pick(rand, [8, 10, 12, 15, 20]); // cm/s
      const t = (hm * 100) / sink;
      return {
        prompt: `A plane reaches a peak height of ${hm} m, then glides down at a steady sink rate of ${sink} cm/s. How long does the descent take?`,
        value: t,
        unit: "s",
        tol: 0.02,
        distractors: [hm / sink, (hm * 100) * sink, hm * 100 / (sink / 10)],
        explanation: `Convert height: ${hm} m = ${hm * 100} cm. Time = height ÷ sink rate = ${hm * 100} ÷ ${sink} = ${sigfig(t, 3)} s. A low sink rate is what keeps the plane up — real flights add the powered climb and cruise on top of this.`,
      };
    }),
    gen("power", "energy", "Rubber-motor energy", (rand) => {
      const tau = pick(rand, [1.0, 1.5, 2.0, 2.5, 3.0]); // N·mm average torque
      const turns = pick(rand, [800, 1200, 1600, 2000, 2400]);
      const angle = turns * 2 * Math.PI;
      const E = tau * angle; // N·mm·rad = mJ
      return {
        prompt: `A wound rubber motor delivers an average torque of ${tau} N·mm through ${turns.toLocaleString("en-US")} turns. Estimate the energy it releases. (E ≈ torque × total angle, angle = turns × 2π)`,
        value: E,
        unit: "mJ",
        tol: 0.02,
        distractors: [tau * turns, (tau * turns * 2 * Math.PI) / 1000, tau * turns * Math.PI],
        explanation: `Total angle = ${turns.toLocaleString("en-US")} × 2π = ${sigfig(angle, 4)} rad. E ≈ ${tau} N·mm × ${sigfig(angle, 4)} rad = ${sigfig(E, 4)} N·mm = ${sigfig(E, 4)} mJ. More turns and torque store more energy, but the 1.5 g rubber limit caps it.`,
      };
    }),
  ],
});
