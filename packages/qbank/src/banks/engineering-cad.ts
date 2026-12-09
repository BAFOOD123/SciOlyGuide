// Engineering CAD, 2027 Division C: read engineering drawings and model parts + an
// assembly in Onshape; scored on part volumes and the assembly center of mass.
// Scope follows content/guides/engineering-cad.md. Append to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, round, shuffle } from "../rng.ts";
import { sigfig } from "../format.ts";

const ortho = {
  src: "/guides/cad-ortho.png",
  alt: "Orthographic projection: a front view, with the top view directly above it and the right-side view to its right, aligned (third-angle projection).",
  credit: "SciOlyGuide (CC0)",
};

export default defineBank({
  event: "engineering-cad",
  name: "Engineering CAD",
  blurb: "Reading engineering drawings, GD&T symbols, Onshape part/assembly modeling, and the volume + center-of-mass scoring (2027).",
  topics: [
    { slug: "event", group: "Event & scoring", label: "Event format & scoring" },
    { slug: "drawings", group: "Drawings", label: "Reading engineering drawings" },
    { slug: "symbols", group: "Drawings", label: "Dimensions & symbols" },
    { slug: "partstudio", group: "Onshape", label: "Part Studios & features" },
    { slug: "assembly", group: "Onshape", label: "Assemblies & mates" },
    { slug: "accuracy", group: "Strategy", label: "Accuracy & competition day" },
  ],
  questions: [
    /* ---------------------- Event ---------------------- */
    mc("event", "Engineering CAD is modeled in:", "Onshape (free education accounts)", ["SolidWorks", "AutoCAD", "Fusion 360"], "Onshape is the event's sponsor and is cloud-based, so partners can work together live."),
    mc("event", "What do you submit before the event?", "Two Onshape account email addresses", ["A finished model", "A resume", "Nothing"], "The supervisor sets up your assignment on those accounts."),
    mc("event", "What are you given at the event?", "A printed set of engineering drawings and a starting Onshape document", ["A finished assembly", "A 3D printer", "Only dimensions"], "The document contains an assembly with some supplied parts."),
    mc("event", "A part's score (IPS) is based on:", "How close your part's volume is to the correct volume", ["Its surface finish", "The number of features you used", "How fast you modeled it"], "IPS = 100 × (1 − |Δvolume|), minimum 0."),
    mc("event", "The assembly score (IAS) is based on:", "The assembly's center of mass (CoM)", ["The total mass only", "The number of mates", "The file size"], "IAS = 100 × (1 − |Δx|/3 − |Δy|/3 − |Δz|/3)."),
    mc("event", "Which detail does NOT affect your part score?", "Fillet orientation or sketch style that doesn't change volume", ["A wrong overall length", "A wrong hole diameter", "Wrong units"], "Only dimensions that change the volume matter for IPS."),
    mc("event", "Why is a center-of-mass component near zero risky for scoring?", "Δ is relative, so a tiny absolute error becomes a huge relative error", ["CoM can't be zero", "It makes the part invisible", "It doubles the score"], "Get the assembly origin and orientation exactly as the drawing specifies."),
    mc("event", "The tiebreaker is:", "Lowest modeling time (start to your last submit)", ["Fewest features", "Alphabetical team name", "Smallest file"], "Only your last submission is graded."),

    /* ---------------------- Drawings ---------------------- */
    mc("drawings", "In third-angle projection (standard in the U.S.), the top view is placed:", "Directly above the front view", ["Below the front view", "To the left", "Behind the front view"], "The right-side view goes to the right. Check the projection symbol in the title block."),
    mc("drawings", "First-angle projection (common in Europe) differs by:", "Flipping the view positions (top view below, etc.)", ["Using color", "Removing hidden lines", "Doubling the scale"], "Always check which projection the drawing uses."),
    mc("drawings", "Hidden features behind a surface are drawn with:", "Dashed (hidden) lines", ["Thick solid lines", "Long-short dash lines", "Red lines"], "Center lines are long-short dashes; visible edges are thick solid."),
    mc("drawings", "Center lines (long-short dashes) mark:", "Axes of holes and lines of symmetry", ["Cut surfaces", "Hidden edges", "Dimensions"], "They help you model symmetrically about the origin."),
    mc("drawings", "A section view (e.g., A-A) shows:", "A cut-away interior, with hatching on the cut surfaces", ["An enlarged small feature", "The 3D isometric", "The title block"], "A detail view instead enlarges a small feature."),
    mc("drawings", "The single most catastrophic drawing-reading error is:", "Using the wrong units (inch vs mm)", ["Misreading a fillet", "Ignoring the isometric", "A wrong line weight"], "Volume off by 25.4³ ≈ 16,387× if you mix them up."),
    mc("drawings", "Before modeling, the best first step is to:", "Figure out the overall shape from all views and pick the simplest base feature", ["Start extruding immediately", "Assign materials first", "Build the assembly first"], "Then list the features (holes, pockets, fillets, patterns) to add."),

    /* ---------------------- Symbols ---------------------- */
    mc("symbols", "The symbol ⌀ means:", "Diameter", ["Radius", "Depth", "Through all"], "R is radius."),
    mc("symbols", "'THRU' on a hole means:", "The hole goes all the way through", ["The hole is blind", "Threaded", "Tapered"], "A blind hole stops at a given depth (↧)."),
    mc("symbols", "'4X ⌀6 THRU' means:", "Four holes, each 6 units in diameter, going all the way through", ["A 4 mm by 6 mm slot", "One hole 46 units wide", "Four 6 mm deep pockets"], "'nX' means the feature repeats n times."),
    mc("symbols", "A counterbore (⌴) is:", "A wider, flat-bottomed recess for a bolt head", ["A cone-shaped recess", "A through hole", "A chamfer"], "A countersink (⌵) is the cone-shaped one for flat-head screws."),
    mc("symbols", "The symbol ↧ indicates:", "Depth", ["Diameter", "Radius", "Chamfer"], "It's followed by the depth of a blind feature."),
    mc("symbols", "'TYP' next to a dimension means:", "Typical — it applies to all similar features", ["Type of material", "A tolerance", "A reference only"], "A dimension in parentheses ( ) is reference-only."),
    mc("symbols", "A chamfer '2 × 45°' is:", "An angled flat cut, 2 units deep at 45°", ["A 2 mm radius round", "A 45 mm hole", "A counterbore"], "Fillets round edges; chamfers bevel them."),

    /* ---------------------- Part Studios ---------------------- */
    mc("partstudio", "A fully defined Onshape sketch is shown by:", "Black lines (blue means under-defined)", ["Red lines", "Green lines", "Dashed lines"], "Add constraints and dimensions until it's black."),
    mc("partstudio", "To model a turned part like a shaft or pulley, the natural feature is:", "Revolve", ["Extrude", "Loft", "Shell"], "Revolve spins a profile around an axis."),
    mc("partstudio", "To hollow out a part you use:", "Shell", ["Rib", "Draft", "Pattern"], "Shell removes material leaving a wall of set thickness."),
    mc("partstudio", "Assigning a material to a part changes:", "Its mass and the assembly's center of mass (not its volume)", ["Its volume", "Its name", "Its units"], "Density affects CoM, not geometry."),
    mc("partstudio", "To check a part's volume you open:", "Mass properties (the scale icon)", ["The sketch panel", "The assembly tab", "The materials list"], "It shows volume, mass and center of mass — check the units."),
    mc("partstudio", "Why name the part exactly as the drawing specifies?", "So the grader can match and score it", ["To save the file", "It changes the volume", "For the tiebreaker only"], "Wrong names mean the grader can't find your part."),
    mc("partstudio", "A quick way to reuse a repeated dimension is to:", "Use a variable (#name) or type math into the dimension field", ["Copy-paste the sketch", "Remodel each time", "Round everything"], "Onshape also converts units if you type 'in' or 'mm'."),

    /* ---------------------- Assembly ---------------------- */
    mc("assembly", "A mate that allows rotation about one axis is a:", "Revolute mate", ["Fastened mate", "Slider mate", "Planar mate"], "Fastened mates allow no motion."),
    mc("assembly", "Mates connect:", "Mate connectors (oriented points on faces, edges or vertices)", ["Whole parts by name", "Sketches", "Materials"], "Use offsets for specified gaps."),
    mc("assembly", "To keep the base part from moving in the assembly, you:", "Fix (ground) it per the drawing's reference", ["Delete its mates", "Hide it", "Assign no material"], "Then mate the other parts to it."),
    mc("assembly", "Leaving a part unconstrained in the assembly usually causes:", "It to sit in the wrong position, hurting the CoM score", ["A volume error", "A naming error", "Nothing"], "Use mates (and mate limits) to put parts where the drawing shows."),
    mc("assembly", "Onshape being cloud-based lets partners:", "Work in the same document simultaneously", ["Share one mouse", "Only work in turns", "Avoid logging in"], "Split the parts, but don't edit the same feature at once."),

    /* ---------------------- Accuracy ---------------------- */
    mc("accuracy", "Only which submission is graded?", "Your last submission", ["Your first submission", "The average of all", "The fastest one"], "Submit early and often; the tiebreaker clock stops at your last submit."),
    mc("accuracy", "Making changes after your final submit:", "Won't be graded (only the last submit counts)", ["Improves your score", "Is required", "Resets the timer favorably"], "Don't tinker after submitting your best version."),
    mc("accuracy", "A dashed line you ignore most likely hides:", "A pocket or hole you need to model", ["A dimension", "A material", "The scale"], "Hidden lines reveal internal features."),
    mc("accuracy", "The recommended hardware for speed is:", "A 3-button mouse (faster rotate/pan than a trackpad)", ["Two keyboards", "A touchscreen only", "A graphics tablet"], "Also arrive fully charged with a charger and WebGL-capable browser."),
    mc("accuracy", "A good time plan in the 50 minutes is to:", "Read the whole packet, divide the parts, and leave ~10 minutes for the assembly and checks", ["Start the assembly first", "Model one perfect part", "Skip reading the packet"], "Re-check every dimension after modeling."),
    mc("accuracy", "The orthographic views are shown. In third-angle projection, the view to the right of the front view is the:", "Right-side view", ["Left-side view", "Bottom view", "Rear view"], "Top view is above; right view is to the right.", { figure: ortho }),
  ],
  generators: [
    gen("event", "ips", "Individual Part Score", (rand) => {
      const correct = pick(rand, [8000, 10000, 12500, 15000, 24000, 32000]);
      const p = pick(rand, [0.02, 0.03, 0.045, 0.05, 0.08, 0.1, 0.15]);
      const sign = rand() < 0.5 ? 1 : -1;
      const your = Math.round(correct * (1 + sign * p));
      const dv = (your - correct) / correct;
      const ips = Math.max(0, 100 * (1 - Math.abs(dv)));
      return {
        prompt: `Your modeled part has a volume of ${your.toLocaleString("en-US")} mm³; the correct volume is ${correct.toLocaleString("en-US")} mm³. What is your Individual Part Score? (IPS = 100 × (1 − |Δvolume|))`,
        value: ips,
        tol: 0.02,
        distractors: [round(100 * Math.abs(dv), 2), round(100 * (1 + Math.abs(dv)), 2), round(100 * (1 - 2 * Math.abs(dv)), 2)],
        explanation: `Δvolume = (${your.toLocaleString("en-US")} − ${correct.toLocaleString("en-US")}) / ${correct.toLocaleString("en-US")} = ${sigfig(dv, 3)}. IPS = 100 × (1 − ${sigfig(Math.abs(dv), 3)}) = ${sigfig(ips, 4)}.`,
      };
    }),
    gen("event", "ias", "Individual Assembly Score", (rand) => {
      const errs = shuffle([0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1], rand).slice(0, 3);
      const [ax, ay, az] = errs as [number, number, number];
      const sum = ax + ay + az;
      const ias = Math.max(0, 100 * (1 - sum / 3));
      const cands = [100 * (1 - sum), 100 * (1 - sum / 2), 100 * (1 - Math.max(ax, ay, az)), ias + 6, ias + 11, ias - 8];
      const seen = new Set<number>([round(ias, 2)]);
      const distractors: number[] = [];
      for (const c of cands) { const r = round(c, 2); if (!seen.has(r)) { seen.add(r); distractors.push(r); } if (distractors.length === 3) break; }
      return {
        prompt: `An assembly's center of mass is off by ${(ax * 100).toFixed(0)}% in x, ${(ay * 100).toFixed(0)}% in y and ${(az * 100).toFixed(0)}% in z. What is the Individual Assembly Score? (IAS = 100 × (1 − |Δx|/3 − |Δy|/3 − |Δz|/3))`,
        value: ias,
        tol: 0.02,
        distractors,
        explanation: `IAS = 100 × (1 − |Δx|/3 − |Δy|/3 − |Δz|/3) = 100 × (1 − (${ax} + ${ay} + ${az})/3) = 100 × (1 − ${sigfig(sum / 3, 3)}) = ${sigfig(ias, 4)}.`,
      };
    }),
    gen("event", "volume", "Part volume from geometry", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const l = pick(rand, [20, 25, 30, 40, 50]);
        const w = pick(rand, [10, 12, 15, 20, 24]);
        const h = pick(rand, [5, 6, 8, 10, 12]);
        const V = l * w * h;
        return { prompt: `A rectangular block is ${l} × ${w} × ${h} mm. What is its volume?`, value: V, unit: "mm³", tol: 0.01, distractors: [2 * (l * w + l * h + w * h), l + w + h, l * w], explanation: `V = l × w × h = ${l} × ${w} × ${h} = ${V.toLocaleString("en-US")} mm³.` };
      }
      if (mode === 1) {
        const r = pick(rand, [4, 5, 6, 8, 10]);
        const h = pick(rand, [10, 15, 20, 25, 30]);
        const V = Math.PI * r * r * h;
        return { prompt: `A cylinder has radius ${r} mm and height ${h} mm. What is its volume? (V = πr²h)`, value: V, unit: "mm³", tol: 0.01, distractors: [Math.PI * r * r, 2 * Math.PI * r * h, Math.PI * (2 * r) ** 2 * h], explanation: `V = πr²h = π × ${r}² × ${h} = ${sigfig(V, 4)} mm³.` };
      }
      const l = pick(rand, [30, 40, 50, 60]);
      const w = pick(rand, [20, 25, 30, 40]);
      const h = pick(rand, [8, 10, 12, 15]);
      const r = pick(rand, [3, 4, 5, 6].filter((x) => 2 * x < w));
      const V = l * w * h - Math.PI * r * r * h;
      return {
        prompt: `A ${l} × ${w} × ${h} mm block has one ⌀${2 * r} mm hole drilled all the way through its thickness (${h} mm). What is the remaining volume? (V = lwh − πr²h)`,
        value: V,
        unit: "mm³",
        tol: 0.01,
        distractors: [l * w * h, l * w * h + Math.PI * r * r * h, l * w * h - Math.PI * (2 * r) ** 2 * h],
        explanation: `Block = ${l}×${w}×${h} = ${(l * w * h).toLocaleString("en-US")} mm³. Hole = πr²h = π×${r}²×${h} = ${sigfig(Math.PI * r * r * h, 4)} mm³. Remaining = ${sigfig(V, 4)} mm³. The ⌀ is a diameter, so r = ${r}.`,
      };
    }),
    gen("accuracy", "units", "Unit conversion traps", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const inch = pick(rand, [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5]);
        const mm = inch * 25.4;
        return { prompt: `A drawing dimension is ${inch} in. What is it in millimeters? (1 in = 25.4 mm)`, value: mm, unit: "mm", tol: 0.01, distractors: [inch / 25.4, inch * 2.54, inch * 254], explanation: `${inch} in × 25.4 mm/in = ${sigfig(mm, 4)} mm.` };
      }
      if (mode === 1) {
        const mm = pick(rand, [10, 20, 25, 50, 100, 12.7]);
        const inch = mm / 25.4;
        return { prompt: `A feature is ${mm} mm. What is it in inches? (1 in = 25.4 mm)`, value: inch, unit: "in", tol: 0.02, distractors: [mm * 25.4, mm / 2.54, mm / 254], explanation: `${mm} mm ÷ 25.4 mm/in = ${sigfig(inch, 4)} in.` };
      }
      const cubeIn = pick(rand, [1, 1.5, 2, 2.5, 3]);
      const factor = 25.4 ** 3;
      const mm3 = cubeIn * factor;
      return { prompt: `A part is ${cubeIn} in³. What is its volume in mm³? (1 in³ = 25.4³ mm³)`, value: mm3, unit: "mm³", tol: 0.01, distractors: [cubeIn * 25.4, cubeIn * 25.4 ** 2, cubeIn / factor], explanation: `1 in³ = 25.4³ = ${Math.round(factor).toLocaleString("en-US")} mm³. ${cubeIn} in³ × ${Math.round(factor).toLocaleString("en-US")} = ${sigfig(mm3, 4)} mm³. Mixing units is the classic CAD disaster.` };
    }),
  ],
});
