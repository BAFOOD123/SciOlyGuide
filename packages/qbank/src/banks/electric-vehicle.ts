// Electric Vehicle, 2027 Division C: AA-powered vehicle that pushes a bottle past a
// line, reverses to a target, and hits a target time. Low score wins.
// Scope follows content/guides/electric-vehicle.md. Append to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, round } from "../rng.ts";
import { sigfig } from "../format.ts";

const track = {
  src: "/guides/ev-track.svg",
  alt: "Track layout: a Start Point, a Target Point 5–9 m away, and a Bottle Line 1–3 m beyond the Target, with the water bottle starting on the centerline.",
  credit: "SciOlyGuide (CC0)",
};

export default defineBank({
  event: "electric-vehicle",
  name: "Electric Vehicle",
  blurb: "Scoring strategy, wheel-encoder distance control, path planning and the AA-power rules (2027). Low score wins.",
  topics: [
    { slug: "rules", group: "Event & rules", label: "Rules, power & impound" },
    { slug: "scoring", group: "Scoring", label: "Scoring & strategy" },
    { slug: "drive", group: "Design", label: "Drive & control systems" },
    { slug: "distance", group: "Design", label: "Distance & encoder control" },
    { slug: "pusher", group: "Design", label: "Bottle pusher & path planning" },
    { slug: "straight", group: "Design", label: "Going straight & stopping" },
    { slug: "testing", group: "Competition", label: "Testing & competition day" },
  ],
  questions: [
    /* ---------------------- Rules ---------------------- */
    mc("rules", "What may power the Electric Vehicle?", "Up to 8 AA batteries, 1.2–1.5 V each", ["Any batteries under 12 V", "A single 9 V battery", "AA batteries plus a small spring"], "No lithium or lead-acid; no springs or capacitors that store launch energy."),
    mc("rules", "Which batteries make the vehicle participation-only?", "Lithium or lead-acid batteries", ["NiMH rechargeables", "Alkaline AA", "NiCd AA"], "Only AA cells with manufacturer labels, individually removable, are allowed."),
    mc("rules", "The maximum vehicle size is:", "80.0 cm long × 35.0 cm wide", ["100 cm × 50 cm", "60 cm × 30 cm", "There is no size limit"], "The bottle pusher counts toward the length."),
    mc("rules", "In Electric Vehicle, low or high score wins?", "Low score wins", ["High score wins", "Closest to 100 wins", "Fastest time wins"], "Run Score starts at 100 and you drive it down with good distance, time and bonuses."),
    mc("rules", "The vehicle must be:", "Impounded before the first time slot", ["Shown only at check-in", "Assembled at the event", "Kept with the team at all times"], "Not impounding adds +5,000 to the final score."),
    mc("rules", "When are the Target Distance, Target Time and Bottle Line announced?", "After impound (the same for every team)", ["A week before", "Chosen by each team", "During the second run"], "So the vehicle must handle the whole range of possible targets."),
    mc("rules", "Lasers and cameras are:", "Prohibited anywhere on the vehicle, including in sensors", ["Allowed for alignment only", "Allowed if under 5 mW", "Required for the sighting device"], "Use a non-laser sighting/alignment device."),
    mc("rules", "Remote control or a tether during a run is:", "Not allowed", ["Allowed over Bluetooth", "Allowed over Wi-Fi", "Allowed if under 2.4 GHz"], "You may program a microcontroller between runs, but not control it during a run."),
    mc("rules", "How many scored runs do you make, and how is the score taken?", "2 runs; the best (lowest) run counts", ["1 run only", "3 runs, averaged", "2 runs, added together"], "You have 8 minutes of Event Time for both runs."),
    mc("rules", "A run is started by:", "A vertical motion of an unsharpened #2 pencil", ["Pressing a button on the vehicle", "A remote signal", "The supervisor's whistle"], "Only the pencil may touch the vehicle to actuate it."),
    mc("rules", "Using a kit without the required modifications gives:", "A +50 kit non-modification penalty", ["Disqualification", "A +300 penalty", "No penalty"], "You need at least two documented functional modifications and your own bottle pusher."),
    tf("rules", "You may use an AI tool to adjust your code during your 8 minutes of Event Time.", false, "No AI during Event Time; AI may help with design and programming beforehand."),
    mc("rules", "The Measurement Point (MP) is:", "The rearmost point of the vehicle, ≤ 1.0 cm above the floor", ["The front of the pusher", "The center of mass", "Any point you choose"], "The bottle pusher must be the foremost point."),

    /* ---------------------- Scoring ---------------------- */
    mc("scoring", "The Run Score formula is:", "100 + Distance Score + Time Score + Bonuses + Penalties", ["Distance × Time", "100 − Distance − Time", "Distance + Time only"], "Lower is better."),
    mc("scoring", "Vehicle Distance (MP to Target) is scored at:", "2.0 points per cm", ["1.0 point per cm", "0.5 point per cm", "0.1 point per cm"], "It's the biggest lever, so stopping accuracy matters most."),
    mc("scoring", "Bottle Distance (Bottle Line to the bottle's nearest side) is scored at:", "1.0 point per cm", ["2.0 points per cm", "0.5 point per cm", "10 points per cm"], "Aim to put the bottle just past the line."),
    mc("scoring", "Time Score is:", "0.5 points per second of |Target Time − Run Time|", ["2 points per second", "0.1 points per second", "1 point per 0.5 s"], "Time is cheap to nail with electronics."),
    mc("scoring", "The Bottle Bonus is:", "−20 points if the bottle ends fully beyond the Bottle Line", ["+20 points for crossing", "−50 for touching the line", "−20 for staying behind the line"], "A negative bonus lowers your score, which is good."),
    mc("scoring", "The Pusher Bonus equals:", "(Pusher opening − 35.0 cm) × 1.5 points per cm", ["(35 − opening) × 1.5", "opening × 1.5", "a flat −20"], "A narrower opening gives a bigger negative (better) bonus."),
    mc("scoring", "If the bottle tips over or rides up on the pusher, the Bottle Distance becomes:", "400 cm", ["0 cm", "100 cm", "The actual distance still counts"], "That's a huge penalty (400 points), so keep the bottle upright."),
    mc("scoring", "A failed run is scored with:", "Distance Score 2,500 and Run Time 0.00 s", ["A score of 0", "Participation only", "Just the time penalty"], "So you really want a safe, measurable first run."),
    mc("scoring", "Is a 2 cm improvement in Vehicle Distance worth more than a 3 s improvement in time?", "Yes — 2 cm = 4 points vs 3 s = 1.5 points", ["No, time is worth more", "They're equal", "Only at Nationals"], "Vehicle distance at 2 pt/cm dominates time at 0.5 pt/s."),
    mc("scoring", "Not impounding the vehicle adds:", "+5,000 to the final score", ["+150", "+300", "+50"], "It's catastrophic, so impound carefully."),

    /* ---------------------- Drive ---------------------- */
    mc("drive", "To make a DC motor spin both directions, you use:", "An H-bridge motor driver", ["A single transistor", "A relay only", "A voltage divider"], "Chips like the TB6612FNG or DRV8833 reverse the motor."),
    mc("drive", "A microcontroller is useful mainly because it can:", "Measure distance, control speed for the time target, reverse and brake", ["Add stored energy", "Replace the batteries", "Make the vehicle lighter"], "Arduino, ESP32 or Pi Pico are common choices."),
    mc("drive", "A stepper motor's advantage for this event is:", "Precise open-loop positioning by counting steps", ["It's the lightest option", "It needs no driver", "It never skips steps"], "But it's heavier and power-hungry and can skip steps if overloaded."),
    mc("drive", "8 AA NiMH cells give a nominal voltage of about:", "9.6 V", ["1.2 V", "12 V", "8 V"], "1.2 V × 8. Alkalines start higher (~12 V) but sag under load."),
    mc("drive", "Why do many teams prefer NiMH rechargeable cells?", "They hold voltage more consistently, improving repeatability", ["They're lighter", "They give more voltage", "They last for years on the shelf"], "Always run with fresh, fully charged cells."),
    mc("drive", "A geared DC motor with an encoder gives you:", "Strong, smooth drive with position feedback", ["Open-loop control with no feedback", "Energy storage", "Automatic steering"], "The encoder enables closed-loop (PID) control."),

    /* ---------------------- Distance ---------------------- */
    mc("distance", "The wheel-encoder distance formula is:", "distance = (counts ÷ counts-per-rev) × π × wheel diameter", ["distance = counts × wheel diameter", "distance = counts ÷ (π × diameter)", "distance = counts × π ÷ diameter"], "Each full revolution advances one wheel circumference, π·d."),
    mc("distance", "Why mount the encoder on a non-driven wheel if you can?", "Driven wheels slip, so their rotation misstates distance", ["Non-driven wheels spin faster", "It saves battery", "The rules require it"], "A free-rolling wheel tracks true distance."),
    mc("distance", "Calibrating the 'effective wheel diameter' means:", "Adjusting the diameter in code so predicted distance matches the measured distance", ["Sanding the wheels smaller", "Using a bigger wheel", "Changing the battery"], "Calibrate on the actual floor surface."),
    mc("distance", "PID control in this event is used to:", "Give repeatable speed and precise stops", ["Store energy", "Steer with a laser", "Charge the batteries"], "It corrects error between target and actual position/speed."),
    mc("distance", "Backlash in the gears causes error mainly when the vehicle:", "Reverses direction", ["Accelerates in a straight line", "Sits still", "Brakes gently"], "Take up the slack with a short, slow move."),
    mc("distance", "A good motion plan for a run is:", "Accelerate gently, cruise, decelerate to a precise stop, then reverse carefully", ["Full speed the whole way", "Coast from the start", "Spin the wheels to launch"], "Gentle acceleration avoids wheel slip that fools the encoder."),

    /* ---------------------- Pusher / path ---------------------- */
    mc("pusher", "The Bottle Pusher must be:", "The foremost part of the vehicle, rigid with no moving parts", ["Flexible to grip the bottle", "Behind the front wheels", "Able to lift the bottle"], "Front edges rounded to at least a #2-pencil diameter."),
    mc("pusher", "A V-shaped or curved pusher pocket helps by:", "Guiding an off-center or wobbly bottle to the center", ["Lifting the bottle", "Gripping the bottle tightly", "Making the opening wider"], "The bottle may be slightly out of round, so it must still center."),
    mc("pusher", "The bottle may only be:", "Pushed, staying upright and on the floor", ["Carried in a basket", "Lifted slightly", "Dragged by a hook"], "Only the pusher, inside its measured opening, may touch it."),
    mc("pusher", "Why aim to put the bottle just barely past the Bottle Line?", "You get the −20 bonus with almost no added Bottle Distance points", ["To push it as far as possible", "To avoid the bonus", "Distance past the line is free"], "Each cm past the line still costs 1 point."),
    mc("pusher", "To reach the bottle, the vehicle hits it at speed. You should:", "Accelerate gently before contact and push at a moderate, steady speed", ["Hit it as fast as possible", "Stop just before it", "Reverse into it"], "A hard hit can tip the bottle (400 cm penalty)."),
    mc("pusher", "Contacting the bottle low on its body helps because it:", "Keeps the bottle from tipping", ["Makes it slide farther", "Centers it better", "Is required by rule"], "A high push torques the bottle over."),
    mc("pusher", "After the vehicle stops pushing, the bottle usually:", "Slides a little farther, so you must calibrate a margin", ["Stops instantly", "Rolls backward", "Tips over"], "Test to learn how far it slides on the competition floor."),

    /* ---------------------- Straight / stopping ---------------------- */
    mc("straight", "A sighting/alignment device may NOT:", "Use a laser, or be taped to the floor", ["Be inside the track area", "Be moved behind the Start before the run", "Help you aim at the Target"], "No lasers anywhere; move it out of the way before actuating."),
    mc("straight", "Which most helps the vehicle drive straight?", "A rigid, square chassis with parallel, equal-diameter wheels", ["Soft, mismatched tires", "A high center of mass", "Loose axles"], "A low, stiff center of mass also prevents wobble."),
    mc("straight", "Active braking of a DC motor can be done by:", "Shorting the motor terminals with the H-bridge (or a brief reverse)", ["Cutting power only", "Adding a spring", "Flipping the battery"], "It stops the motor sharply for a precise stop."),
    mc("straight", "Approaching the final stopping point slowly ('creep' phase) improves:", "Stopping precision", ["Top speed", "Battery life", "The pusher bonus"], "Combine with active braking and backlash take-up."),

    /* ---------------------- Testing ---------------------- */
    mc("testing", "You should test across:", "The whole range of targets, on a floor like the competition's", ["Only your best single target", "Only carpet", "Only at full speed"], "5–9 m, 10–20 s, bottle lines 1–3 m, bottle at 2/3/4 m."),
    mc("testing", "A printed settings table at competition should list:", "Encoder counts (or settings) for every possible target distance", ["The scores of other teams", "The rules manual", "Your lunch order"], "Enter the posted values carefully and double-check them."),
    mc("testing", "The first of your two runs should be:", "Safe and measurable, then improve on the second", ["A maximum-risk attempt", "Skipped to save time", "Identical to the second"], "A failed run scores Distance 2,500."),
    mc("testing", "Following the vehicle down the track before being called is:", "A competition violation (+150)", ["Allowed", "A construction violation (+300)", "A failed run"], "Wait until the supervisor calls you."),
    mc("testing", "Run Time is measured from actuation until:", "The vehicle is still for 3 seconds (those 3 s don't count)", ["It first stops", "It crosses the Target", "The supervisor says stop"], "Pauses and oscillations during the run do count."),
    tf("testing", "Running out of Event Time before completing a second run is an automatic Failed Run.", true, "You must make both runs within the 8 minutes."),
    mc("testing", "The vehicle starts each run with its MP:", "Over the Start Point (within about 1 cm), body toward the Target", ["At the Target Point", "At the Bottle Line", "Anywhere in the track"], "The MP is the rearmost point."),
    mc("testing", "The photo shows the track layout. The Bottle Line is:", "1–3 m beyond the Target Point", ["At the Start Point", "Exactly at the Target Point", "Behind the Start"], "The bottle must end fully past it for the −20 bonus.", { figure: track }),
  ],
  generators: [
    gen("scoring", "runscore", "Compute a run score", (rand) => {
      const veh = round(pick(rand, [1.2, 2.5, 4, 6.3, 8, 10, 12.5]), 1);
      const past = rand() < 0.7;
      const botDist = past ? round(pick(rand, [1.5, 2.5, 4, 5, 7.5]), 1) : round(pick(rand, [12, 20, 35]), 0);
      const tgt = pick(rand, [10, 12, 14, 15, 18, 20]);
      const runT = round(tgt + pick(rand, [-1, -0.5, -0.2, 0.11, 0.3, 0.8, 1.2]), 2);
      const opening = pick(rand, [10, 12, 15, 18, 22, 28]);
      const distScore = 2 * veh + 1 * botDist;
      const timeScore = 0.5 * Math.abs(tgt - runT);
      const botBonus = past ? -20 : 0;
      const pushBonus = (opening - 35) * 1.5;
      const total = 100 + distScore + timeScore + botBonus + pushBonus;
      return {
        prompt: `A run: the vehicle MP stops ${veh} cm from the Target; the bottle is ${botDist} cm ${past ? "fully past" : "short of"} the Bottle Line; Run Time ${runT} s vs Target Time ${tgt} s; pusher opening ${opening} cm. What is the Run Score?`,
        value: total,
        tol: 0.01,
        distractors: [100 + distScore + timeScore + botBonus, 100 + distScore + timeScore + botBonus - pushBonus, 100 + veh + botDist + timeScore + botBonus + pushBonus],
        explanation: `Distance = 2(${veh}) + 1(${botDist}) = ${sigfig(distScore, 4)}. Time = 0.5×|${tgt} − ${runT}| = ${sigfig(timeScore, 3)}. Bottle bonus ${past ? "−20 (fully past)" : "0 (not past)"}. Pusher bonus (${opening} − 35)×1.5 = ${sigfig(pushBonus, 3)}. Total = 100 + ${sigfig(distScore, 4)} + ${sigfig(timeScore, 3)} ${botBonus ? "− 20 " : ""}${pushBonus < 0 ? `− ${sigfig(-pushBonus, 3)}` : `+ ${sigfig(pushBonus, 3)}`} = ${sigfig(total, 4)}.`,
      };
    }),
    gen("distance", "encoder", "Wheel-encoder distance", (rand) => {
      const dmm = pick(rand, [40, 50, 60, 65, 70, 32]);
      const cpr = pick(rand, [20, 48, 120, 360, 600]);
      const circ = Math.PI * dmm; // mm per rev
      if (rand() < 0.5) {
        const revs = pick(rand, [15, 24, 40, 55, 80, 100]);
        const counts = revs * cpr;
        const dist = (counts / cpr) * circ; // mm
        return { prompt: `A drive wheel is ${dmm} mm in diameter with a ${cpr} counts-per-rev encoder. After ${counts.toLocaleString("en-US")} counts, how far has the wheel traveled?`, value: dist / 1000, unit: "m", tol: 0.02, distractors: [(counts / cpr) * dmm / 1000, (counts * circ) / 1000, (counts / cpr) * circ / 1000 / Math.PI], explanation: `Revolutions = ${counts.toLocaleString("en-US")} ÷ ${cpr} = ${counts / cpr}. Distance = revs × π × d = ${counts / cpr} × π × ${dmm} mm = ${sigfig(dist, 4)} mm = ${sigfig(dist / 1000, 3)} m.` };
      }
      const Dm = pick(rand, [5, 6, 7, 8, 9]);
      const counts = Math.round((Dm * 1000 / circ) * cpr);
      return { prompt: `You want the vehicle to travel ${Dm}.00 m. Its wheel is ${dmm} mm across with a ${cpr} counts-per-rev encoder. About how many encoder counts is that?`, value: counts, unit: "counts", tol: 0.02, distractors: [Math.round(Dm * 1000 / dmm * cpr), Math.round(Dm * 1000 / circ), Math.round(Dm * 1000 * circ / cpr)], explanation: `Circumference = π × ${dmm} = ${sigfig(circ, 4)} mm. Revolutions = ${Dm * 1000} mm ÷ ${sigfig(circ, 4)} mm = ${sigfig(Dm * 1000 / circ, 3)}. Counts = revs × ${cpr} = ${counts.toLocaleString("en-US")}.` };
    }),
    gen("pusher", "path", "Forward-travel path planning", (rand) => {
      const D = pick(rand, [5, 6, 7, 8]);
      const B = pick(rand, [1, 1.5, 2, 2.5, 3]);
      const Lcm = pick(rand, [30, 40, 50, 60]);
      const dcm = pick(rand, [3, 4, 5, 6]);
      const margin = pick(rand, [2, 3, 5]);
      const fwd = D * 100 + B * 100 - Lcm + dcm + margin; // cm
      return {
        prompt: `Target Distance ${D}.00 m, Bottle Line ${B} m beyond it. Vehicle length MP-to-pusher-front L = ${Lcm} cm, pocket depth d = ${dcm} cm, safety margin ${margin} cm. About how far (cm) should the MP travel forward so the bottle's rear clears the line?`,
        value: fwd,
        unit: "cm",
        tol: 0.02,
        distractors: [D * 100 + B * 100 + Lcm + dcm + margin, D * 100 + B * 100 - Lcm - dcm, D * 100 - B * 100 - Lcm + dcm + margin],
        explanation: `The MP must reach about D + B − L + d + margin = ${D * 100} + ${B * 100} − ${Lcm} + ${dcm} + ${margin} = ${fwd} cm. Then reverse to the Target at ${D * 100} cm. Calibrate the margin for bottle slide.`,
      };
    }),
    gen("distance", "avgspeed", "Average speed for the time target", (rand) => {
      const D = pick(rand, [5, 6, 7, 8, 9]);
      const B = pick(rand, [1, 1.5, 2, 2.5, 3]);
      const fwd = D + B; // approx forward (to line)
      const total = fwd + D; // forward + reverse to target
      const T = pick(rand, [10, 12, 14, 15, 18, 20]);
      const v = total / T;
      return {
        prompt: `A run goes forward about ${sigfig(fwd, 3)} m (to the Bottle Line) then reverses ${D} m to the Target, in a Target Time of ${T} s. What average speed does the whole path require?`,
        value: v,
        unit: "m/s",
        tol: 0.02,
        distractors: [D / T, fwd / T, total / (T / 2)],
        explanation: `Total path ≈ ${sigfig(fwd, 3)} + ${D} = ${sigfig(total, 3)} m. Average speed = distance ÷ time = ${sigfig(total, 3)} ÷ ${T} = ${sigfig(v, 3)} m/s. Real cruise speed is higher because of acceleration, deceleration and the turnaround stop.`,
      };
    }),
    gen("scoring", "distscore", "Distance-score trade-off", (rand) => {
      const veh = pick(rand, [3, 4, 5, 6, 7, 8]);
      const improve = pick(rand, [1, 2, 3].filter((x) => x < veh));
      const vehPts = 2 * veh;
      const savedPts = 2 * improve;
      return {
        prompt: `Your MP stops ${veh} cm from the Target (Vehicle Distance scores 2 pt/cm). If you improve the stop by ${improve} cm, how many points do you save?`,
        value: savedPts,
        unit: "points",
        tol: 0.001,
        distractors: [improve, vehPts, veh + improve],
        explanation: `Vehicle Distance costs 2 pt/cm, so saving ${improve} cm saves 2 × ${improve} = ${savedPts} points. (Your current ${veh} cm costs ${vehPts} points.) That's why the stop is the biggest lever.`,
      };
    }),
  ],
});
