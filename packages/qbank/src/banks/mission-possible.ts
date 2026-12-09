// Mission Possible, 2027 Division C: a Rube Goldberg device that starts with a coin,
// runs up to 12 scorable actions, and drops a pack of gum at the target time.
// Scope follows content/guides/mission-possible.md. Append to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, round } from "../rng.ts";
import { sigfig } from "../format.ts";

const levers = {
  src: "/guides/mp-levers.png",
  alt: "The three lever classes: first-class with the fulcrum in the middle, second-class with the load in the middle, and third-class with the effort in the middle.",
  credit: "SciOlyGuide (CC0)",
};

export default defineBank({
  event: "mission-possible",
  name: "Mission Possible",
  blurb: "Simple machines and IMA, the 12 scorable actions, water-timer timing, and the action/start/final scoring (2027).",
  topics: [
    { slug: "rules", group: "Event & rules", label: "Rules, electronics & safety" },
    { slug: "scoring", group: "Scoring", label: "Scoring & tiers" },
    { slug: "start", group: "Mechanisms", label: "Coin-slot start" },
    { slug: "actions", group: "Mechanisms", label: "The 12 scorable actions" },
    { slug: "machines", group: "Physics", label: "Simple machines & IMA" },
    { slug: "timing", group: "Mechanisms", label: "Timing & water timer" },
    { slug: "final", group: "Mechanisms", label: "Final action & ASL" },
    { slug: "design", group: "Building", label: "Design & reliability" },
  ],
  questions: [
    /* ---------------------- Rules ---------------------- */
    mc("rules", "Mission Possible is:", "High score wins", ["Low score wins", "Fastest time wins", "Closest to the target time wins"], "Points come from actions, start, finish, time, size and documentation, minus penalties."),
    mc("rules", "Electricity may be used only:", "In the first 30 seconds of the run", ["The whole run", "Never", "After the first 30 seconds"], "Using electricity after 30 s is −250 and that action doesn't count."),
    mc("rules", "Which is NOT allowed in the device?", "An Arduino or any integrated circuit", ["A 9 V battery", "An IR LED", "A relay"], "No microcontrollers; batteries ≤ 9 V."),
    mc("rules", "The device must fit within:", "80.0 × 80.0 × 80.0 cm during operation", ["100 cm cube", "50 cm cube", "No size limit"], "The top and at least two sides must be open or transparent."),
    mc("rules", "Timing can NOT be powered by:", "Electricity or springs", ["Draining water", "Gravity", "A falling weight"], "Use a water timer or gravity-driven mechanisms for timing."),
    mc("rules", "Eye protection for Mission Possible is:", "Category C (chemical splash goggles), worn at all times", ["Category B", "Category A", "None"], "Several actions use chemicals."),
    mc("rules", "When do you learn the Target Time and Coin Drop Order?", "When setup starts (at check-in)", ["A week before", "You choose them", "After the run"], "Coin order is nickel–dime–quarter or dime–nickel–quarter."),
    mc("rules", "The Regional/Invitational Target Operation Time is:", "60 s", ["90 s", "120 s", "30 s"], "State is 61–90 s; National is 91–120 s."),
    tf("rules", "Open flames are allowed as long as they're in the first 30 seconds.", false, "Open flames are never allowed; neither are hazardous materials like dry ice or liquid nitrogen."),

    /* ---------------------- Scoring ---------------------- */
    mc("scoring", "Each unique scorable action is worth:", "50 points (up to 12 actions, max 600)", ["25 points", "100 points", "10 points"], "Each must be done exactly as described and initiate the next action."),
    mc("scoring", "The Final Action (gum on the tray) is worth:", "250 points", ["50 points", "100 points", "600 points"], "It doesn't count unless the gum can be removed afterward."),
    mc("scoring", "Starting on the quarter (after the dime and nickel fail) is worth:", "200 points", ["25 points", "50 points", "250 points"], "That's why teams design the start to ignore dimes and nickels."),
    mc("scoring", "Running time scores:", "2 points per full second up to the Target Time", ["5 points per second", "1 point per second", "10 points per action"], "You lose 2 per second past the Target Time (0 at 2 × TT)."),
    mc("scoring", "Which triggers a −250 penalty?", "Using electricity after the first 30 seconds", ["Finishing early", "A small device", "A long water timer"], "That action also doesn't count."),
    mc("scoring", "A touch or adjustment during the run costs:", "−25 each (max 3; after the 3rd the device is stopped and time scores 0)", ["−250 each", "Nothing", "−50 each"], "An action completed by a touch doesn't count."),
    mc("scoring", "A solid or liquid leaving the device (other than the ping pong ball in action iv) is:", "−50 (once)", ["−25 per occurrence", "Allowed", "−250"], "Contain your chemicals and parts."),
    mc("scoring", "A Tier 1 device is one that:", "Has no violations", ["Has the highest raw score", "Is the smallest", "Finishes first"], "Tier 2 has unpenalized violations (or any dimension over 82 cm); Tier 3 is late impound, no eye protection, or failing build questions."),

    /* ---------------------- Start ---------------------- */
    mc("start", "The coin slot must be:", "Vertical, on one side, holding one coin at a time", ["Horizontal on top", "Big enough for all three coins", "Hidden inside"], "The supervisor drops coins one at a time."),
    mc("start", "To earn the 200-point quarter start, a common design is:", "A chute with a ~22.5–23 mm gap so dimes and nickels fall through but the wider quarter bridges it", ["A slot that accepts any coin", "A scale that weighs each coin", "A magnet"], "The quarter's 24.26 mm diameter lets it span a gap that drops the smaller coins."),
    mc("start", "Why is triggering by mass alone harder than by diameter?", "The nickel (5.0 g) and quarter (5.67 g) are close in mass", ["Coins have no mass", "The quarter is lighter", "Mass isn't measurable"], "Diameter (17.9 / 21.2 / 24.3 mm) separates them much more clearly."),
    mc("start", "After the run, the coins must be:", "Returned to the supervisor (so they must be retrievable)", ["Kept by the team", "Glued into the device", "Left where they land"], "Not returning them is a competition violation."),

    /* ---------------------- Actions ---------------------- */
    mc("actions", "Action i (vinegar + baking soda balloon) requires the balloon to:", "Expand 20 cm and strike an object originally ≥ 20 cm above it", ["Just inflate a little", "Pop", "Float away"], "The strike triggers the next action."),
    mc("actions", "Action ii must be triggered by:", "A temperature drop (an endothermic reaction)", ["A temperature rise", "A color change", "A loud sound"], "E.g., ammonium nitrate dissolving cools a liquid that contracts or bends a bimetallic strip."),
    mc("actions", "Action iv (first-class lever launches a ping pong ball) requires the ball to:", "Leave the top, travel ≥ 20 cm horizontally, re-enter, and stay in the device", ["Stay on the lever", "Leave the device for good", "Bounce once"], "A 20 cm guide is required at the top."),
    mc("actions", "Action v (infrared beam) needs the IR transmitter and receiver:", "At least 20 cm apart, in the first 30 seconds", ["Touching", "100 cm apart", "After 30 seconds"], "No ICs, so the receiver uses a photodiode with a transistor or relay."),
    mc("actions", "Action vi (inclined plane) requires a > 400 g mass raised ≥ 10 cm with:", "IMA > 2 (length/height > 2, angle under 30°)", ["IMA < 1", "Any incline", "IMA = 1"], "A longer, shallower ramp gives more mechanical advantage."),
    mc("actions", "Action vii (pulley system) requires IMA ≥ 3, meaning:", "At least 3 rope segments support the moving block", ["3 pulleys stacked", "A 3:1 gear", "3 separate ropes"], "Lift a > 400 g mass ≥ 10 cm."),
    mc("actions", "Action ix (gravity-driven screw) must turn the screw:", "At least 2 full rotations (marked), moving an object ≥ 2 cm", ["Half a turn", "10 rotations", "Any amount"], "Gravity, not electricity, drives it."),
    mc("actions", "Action x (Archimedes screw) must:", "Raise a marble ≥ 20 cm, fully visible", ["Lower a marble", "Pump water out", "Spin freely"], "Driven by a falling weight, a pre-set spring, or electricity in the first 30 s."),
    mc("actions", "Action xi (electricity breaks a string) typically uses:", "A nichrome wire heated by a battery to burn through fishing line", ["An open flame", "Scissors", "A magnet"], "First 30 seconds only; no open flame."),
    mc("actions", "A key rule about actions is that each one must:", "Contribute to the Final Action and initiate the next action", ["Run in parallel", "Be a dead end", "Repeat twice"], "Parallel and dead-end actions don't count."),
    mc("actions", "If an action happens out of order versus the ASL:", "All skipped actions score zero", ["Only that action scores zero", "Nothing changes", "The run ends"], "Order must match your Action Sequence List."),
    mc("actions", "Each movable object can be used in:", "At most one scorable action", ["Any number of actions", "Exactly two actions", "Only the final action"], "An object ending one action may start the next, but nothing beyond that."),

    /* ---------------------- Machines ---------------------- */
    mc("machines", "In a first-class lever, the fulcrum is:", "Between the effort and the load", ["At the load end", "At the effort end", "Absent"], "A seesaw or crowbar; its MA can be >1, =1 or <1."),
    mc("machines", "A second-class lever (load in the middle) has a mechanical advantage that is:", "Always greater than 1", ["Always less than 1", "Always equal to 1", "Zero"], "A wheelbarrow or nutcracker."),
    mc("machines", "A third-class lever (effort in the middle) is used to:", "Gain speed and distance (MA always < 1)", ["Multiply force", "Reduce speed", "Change nothing"], "Tweezers, a fishing rod, the human forearm."),
    mc("machines", "The ideal mechanical advantage of an inclined plane is:", "Length ÷ height", ["Height ÷ length", "Length × height", "Weight ÷ length"], "A longer, shallower ramp has a higher IMA."),
    mc("machines", "The IMA of a pulley system equals:", "The number of rope segments supporting the moving block", ["The number of pulleys", "The rope length", "The load weight"], "A block and tackle with 3 supporting strands has IMA 3."),
    mc("machines", "The IMA of a screw is:", "Circumference of the turning handle ÷ pitch", ["Pitch ÷ circumference", "Pitch × radius", "Threads × length"], "A finer pitch (threads closer together) gives a higher IMA."),
    mc("machines", "Actual mechanical advantage is always less than IMA because of:", "Friction", ["Gravity", "Air pressure", "The load's mass"], "Efficiency = AMA ÷ IMA."),
    mc("machines", "Efficiency of a machine equals:", "AMA ÷ IMA", ["IMA ÷ AMA", "AMA × IMA", "Output × input"], "It's always less than 100% for real machines."),
    mc("machines", "The three classes of levers are shown. A wheelbarrow is which class?", "Second class (load in the middle)", ["First class", "Third class", "Not a lever"], "The wheel is the fulcrum, the load sits between it and the handles (effort).", { figure: levers }),

    /* ---------------------- Timing ---------------------- */
    mc("timing", "A water timer works by:", "Water draining into a cup until it's heavy enough to tip or trigger", ["A spring unwinding", "A battery-powered clock", "A falling marble"], "It must run over 10 s, not be a scorable action, and initiate the next action."),
    mc("timing", "The water timer earns:", "1 point per full second it runs before the Target Time", ["2 points per second", "Nothing", "50 points flat"], "So a long water timer is a great way to fill time safely."),
    mc("timing", "At State/National the Target Time varies, so you must:", "Show how the water timer adjusts (a marked fill line or adjustable valve)", ["Use a fixed timer", "Skip the timer", "Add a second battery"], "Build a table of fill level vs time."),
    mc("timing", "To hit the Target Time for the most points, the device should finish:", "Just at or slightly before the Target Time", ["Well before", "Well after", "Exactly at 2 × the Target Time"], "Finishing early leaves points on the table; late costs 2/s."),
    mc("timing", "Because electricity is limited to the first 30 s, you should place:", "The IR beam and string-burning actions early", ["All chemical actions last", "The water timer first", "The gum drop first"], "Electrical actions must happen in the first 30 seconds."),

    /* ---------------------- Final / ASL ---------------------- */
    mc("final", "The Final Action drops:", "A commercially purchased, unaltered 5-stick pack of gum, ≥ 50 cm onto a platform", ["A coin", "A marble", "A ping pong ball"], "You supply the gum."),
    mc("final", "The gum platform is:", "Flat, rigid, unpadded, ≤ 12 × 12 × 0.5 cm, with no sides", ["A padded cup", "A large tray", "Any surface"], "The gum must be the only thing on it, clearly visible."),
    mc("final", "The Final Action doesn't count unless:", "The gum can be reached and removed through an opening on the coin-slot side", ["It bounces twice", "It lands silently", "The run is under time"], "Don't touch the action that releases the gum."),
    mc("final", "The Action Sequence List (ASL) column for a scorable action lists:", "The rule number as a roman numeral (i–xii)", ["The team name", "The point value", "The run time"], "Column 1 is the ordinal matching device labels; column 2 names the object and action."),
    mc("final", "The ASL is worth up to 100 points for:", "Submitted on time, proper format, complete/accurate, and device labeled to match (25 each)", ["A single 100-point bonus", "Nothing", "Neat handwriting"], "Labels on the device must match the ASL."),

    /* ---------------------- Design ---------------------- */
    mc("design", "The best way to build a reliable device is to:", "Build each action as a module and test it 20+ times, then connect them", ["Build it all at once the night before", "Use hair triggers for speed", "Skip testing to save time"], "A module that works 80% of the time will sink the run."),
    mc("design", "Fast setup is rewarded: at State/National you earn 75 points for setting up in:", "≤ 15 minutes", ["≤ 30 minutes", "≤ 5 minutes", "Any time"], "Regional gives 50 points for ≤ 30 minutes."),
    mc("design", "A good reliability practice is to:", "Use pre-measured chemical quantities and labeled reset kits", ["Eyeball the chemicals each run", "Reuse the same wet parts", "Avoid guides and funnels"], "Consistency makes the chain repeatable."),
    mc("design", "The size bonus rewards:", "Being under 80 cm in each dimension (0.1 pt per 0.1 cm under, max 90)", ["Being as large as possible", "Using the most actions", "The heaviest device"], "But don't make it so cramped that setup is hard."),
  ],
  generators: [
    gen("machines", "ima", "Ideal mechanical advantage", (rand) => {
      const mode = int(rand, 0, 3);
      if (mode === 0) {
        const H = pick(rand, [10, 12, 15, 20, 25]);
        const L = pick(rand, [40, 48, 55, 60, 72, 90].filter((x) => x / H > 1.2));
        const ima = L / H;
        return { prompt: `An inclined plane is ${L} cm long and rises ${H} cm. What is its ideal mechanical advantage? (IMA = length ÷ height)`, value: ima, tol: 0.02, distractors: [H / L, L - H, (L * H) / 100], explanation: `IMA = length ÷ height = ${L} ÷ ${H} = ${sigfig(ima, 3)}. ${ima > 2 ? "That's > 2, so it qualifies for action vi." : "Action vi needs IMA > 2."}` };
      }
      if (mode === 1) {
        const eff = pick(rand, [30, 40, 45, 60, 75]);
        const load = pick(rand, [5, 8, 10, 12, 15].filter((x) => x < eff));
        const ima = eff / load;
        return { prompt: `A first-class lever has an effort arm of ${eff} cm and a load arm of ${load} cm. What is its IMA? (IMA = effort arm ÷ load arm)`, value: ima, tol: 0.02, distractors: [load / eff, eff - load, eff + load], explanation: `IMA = effort arm ÷ load arm = ${eff} ÷ ${load} = ${sigfig(ima, 3)}. A longer effort arm multiplies force.` };
      }
      if (mode === 2) {
        const n = pick(rand, [2, 3, 4, 5, 6]);
        return { prompt: `A block-and-tackle pulley system has ${n} rope segments supporting the moving block. What is its IMA?`, value: n, tol: 0.001, distractors: [n - 1, n + 1, n * 2], explanation: `The IMA of a pulley system is the number of supporting rope segments = ${n}. ${n >= 3 ? "That's ≥ 3, so it qualifies for action vii." : "Action vii needs IMA ≥ 3."}` };
      }
      const circ = pick(rand, [60, 75, 90, 120]);
      const pitch = pick(rand, [2, 3, 4, 5]);
      const ima = circ / pitch;
      return { prompt: `A screw is turned by a handle whose circumference is ${circ} mm, and the screw advances ${pitch} mm per turn (its pitch). What is the IMA? (IMA = circumference ÷ pitch)`, value: ima, tol: 0.02, distractors: [pitch / circ, circ - pitch, circ * pitch], explanation: `IMA = circumference ÷ pitch = ${circ} ÷ ${pitch} = ${sigfig(ima, 3)}. A finer pitch gives a larger IMA.` };
    }),
    gen("machines", "efficiency", "Efficiency from AMA and IMA", (rand) => {
      const ima = pick(rand, [2, 2.5, 3, 4, 5, 6]);
      const effPct = pick(rand, [50, 60, 70, 75, 80, 90]);
      const ama = round((effPct / 100) * ima, 2);
      if (rand() < 0.5) {
        return { prompt: `A machine has an IMA of ${ima} and an actual mechanical advantage of ${ama}. What is its efficiency?`, value: (ama / ima) * 100, unit: "%", tol: 0.02, distractors: [(ima / ama) * 100, ama * ima * 10, ama * 100], explanation: `Efficiency = AMA ÷ IMA × 100% = ${ama} ÷ ${ima} × 100% = ${sigfig((ama / ima) * 100, 3)}%.` };
      }
      const outF = pick(rand, [4, 4.5, 5, 6, 8]); // N
      const inF = round(outF / ama, 2);
      return { prompt: `A machine with IMA ${ima} outputs ${outF} N using an input force of ${inF} N. What is its efficiency? (AMA = output/input, efficiency = AMA/IMA)`, value: (outF / inF / ima) * 100, unit: "%", tol: 0.03, distractors: [(inF / outF / ima) * 100, (outF / inF) * 100, (outF / inF) * ima * 100], explanation: `AMA = ${outF} ÷ ${inF} = ${sigfig(outF / inF, 3)}. Efficiency = AMA ÷ IMA × 100% = ${sigfig(outF / inF, 3)} ÷ ${ima} × 100% = ${sigfig((outF / inF / ima) * 100, 3)}%.` };
    }),
    gen("scoring", "timescore", "Running-time points", (rand) => {
      const TT = pick(rand, [60, 70, 80, 90, 100, 110, 120]);
      const finish = round(TT + pick(rand, [-18, -10, -5, 0, 6, 12, 20, 30]), 0);
      let ts: number;
      let how: string;
      if (finish <= TT) {
        ts = 2 * finish;
        how = `It finished early, so you earn 2 × ${finish} = ${ts} (and miss the ${2 * TT - ts} points between ${finish} s and the ${TT} s target).`;
      } else if (finish >= 2 * TT) {
        ts = 0;
        how = `It ran to 2 × the Target Time, so the running-time score is 0.`;
      } else {
        ts = 2 * TT - 2 * (finish - TT);
        how = `2 × ${TT} = ${2 * TT} for reaching the target, minus 2 × ${finish - TT} = ${2 * (finish - TT)} for running over, = ${ts}.`;
      }
      const cands = [2 * finish, 2 * TT, Math.max(2 * TT - (finish - TT), 0), finish, ts + 24, ts + 40, Math.abs(2 * TT - 2 * finish)];
      const seen = new Set<number>([ts]);
      const distractors: number[] = [];
      for (const c of cands) {
        const r = round(c, 0);
        if (!seen.has(r)) { seen.add(r); distractors.push(r); }
        if (distractors.length === 3) break;
      }
      return {
        prompt: `The Target Time is ${TT} s and the device finishes at ${finish} s. How many running-time points does it earn? (2/s up to TT, −2/s past it, 0 at 2×TT)`,
        value: ts,
        tol: 0.001,
        distractors,
        explanation: how,
      };
    }),
    gen("scoring", "actionscore", "Action + start + final points", (rand) => {
      const A = int(rand, 5, 12);
      const [startPts, startDesc] = pick(rand, [[25, "the first coin"], [50, "the second coin"], [200, "the quarter (after the dime and nickel failed)"]] as const);
      const total = 50 * A + startPts + 250;
      return {
        prompt: `A device completes ${A} unique scorable actions, earns its start on ${startDesc}, and completes the Final Action. How many points is that (actions + start + final, ignoring time and documentation)?`,
        value: total,
        tol: 0.001,
        distractors: [50 * A + startPts, 50 * A + 250, total + 50],
        explanation: `Actions: 50 × ${A} = ${50 * A}. Start: ${startPts}. Final Action: 250. Total = ${50 * A} + ${startPts} + 250 = ${total}.`,
      };
    }),
  ],
});
