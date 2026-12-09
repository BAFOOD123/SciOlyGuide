// Boomilever, 2027 Division C: cantilever structure that holds up to 15 kg at 40–45 cm.
// Scope follows content/guides/boomilever.md. Score = (Load + Bonus) / Mass (grams).
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, round } from "../rng.ts";
import { sigfig } from "../format.ts";
import { signed } from "./kit.ts";

const cantilever = {
  src: "/guides/boom-cantilever.svg",
  alt: "Side view of a cantilever truss: a top tension chord runs out from the wall bolt, a compression member rises from a lower wall contact to the tip, and the load hangs from the tip.",
  credit: "SciOlyGuide (CC0)",
};
const g = 9.81;

export default defineBank({
  event: "boomilever",
  name: "Boomilever",
  blurb: "Cantilever statics, Euler buckling, wood selection and the (Load + Bonus) ÷ Mass scoring strategy (2027).",
  topics: [
    { slug: "rules", group: "Event & rules", label: "Rules, tiers & materials" },
    { slug: "setup", group: "Event & rules", label: "Testing wall & loading setup" },
    { slug: "scoring", group: "Scoring & strategy", label: "Scoring & bonus strategy" },
    { slug: "forces", group: "Physics", label: "Moments, tension & compression" },
    { slug: "buckling", group: "Physics", label: "Buckling & stiffness" },
    { slug: "materials", group: "Physics", label: "Wood properties & stress" },
    { slug: "design", group: "Building", label: "Design, jigs & testing" },
  ],
  questions: [
    /* ---------------------- Rules ---------------------- */
    mc("rules", "A boomilever is best described as a:", "Cantilever: fixed at the wall, loaded at the free end", ["Simply supported beam", "Column in pure compression", "Suspension bridge"], "One end is anchored; the load hangs off the far end."),
    mc("rules", "What materials are allowed in a boomilever?", "Wood and adhesive only", ["Wood, adhesive and tape", "Any wood plus carbon-fiber rod", "Wood, glue and thin wire ties"], "No tape, no plywood/particleboard/bamboo/paper, no coated or soaked wood."),
    mc("rules", "Which wood product is NOT allowed?", "Plywood", ["Balsa", "Basswood", "Spruce"], "Plywood, particleboard, bamboo and paper are banned; solid wood only."),
    mc("rules", "Which adhesive is NOT allowed to hold the structure together?", "Tape of any kind", ["CA (super) glue", "Wood glue", "Epoxy"], "Any glue is fine; tape is never allowed."),
    mc("rules", "A structure that breaks any single construction rule is:", "Tier 2, ranked below every Tier 1 structure", ["Disqualified entirely", "Given a 10% score penalty", "Still Tier 1 if it holds 15 kg"], "Every Tier 2 team ranks below every Tier 1 team regardless of score."),
    mc("rules", "May a boomilever have loose or detachable parts?", "No — it must be a single piece", ["Yes, up to three parts", "Yes, if glued at check-in", "Only the loading hook may detach"], "No loose, separate or detachable parts are allowed."),
    mc("rules", "Eye protection required for Boomilever is:", "Category B (impact-rated, ANSI Z87+)", ["Category A", "Category C (chemical splash)", "None"], "No eye protection means participation-only score."),
    mc("rules", "Can you laminate several thin pieces of wood into one member?", "Yes, you may laminate wood yourself with adhesive", ["No, only single solid pieces are allowed", "Only with epoxy", "Only for the tension chord"], "Laminating is explicitly permitted."),
    mc("rules", "Are there limits on the cross-section size of individual pieces?", "No, there are no cross-section limits", ["Max 6 mm × 6 mm", "Max 3 mm × 3 mm", "Only the compression member is limited"], "You can use any cross-section you like."),
    tf("rules", "Painting or coating the finished boomilever in a thin layer of glue for strength is allowed.", false, "Wood that is painted, soaked or coated is not allowed; use small glue joints."),

    /* ---------------------- Setup ---------------------- */
    mc("setup", "The boomilever hangs from the:", "Mounting Bolt that sticks out from the wall", ["A clamp screwed to the top", "A hook you supply", "Two nails in the structure"], "It rests over the bolt; nothing else may hold it vertically."),
    mc("setup", "The chain centerline (load point) must be:", "40.0–45.0 cm horizontally from the wall", ["Exactly 50 cm from the wall", "30–40 cm from the wall", "Anywhere past 40 cm"], "And within 2.5 cm of the wall's left/right centerline."),
    mc("setup", "Before loading, the bottom of the Loading Block must be:", "Above the horizontal plane through the bolt's centerline", ["Below the bolt line", "Exactly level with the bolt", "Touching the wall"], "If it sags below the bolt line before loading, it's Tier 2."),
    mc("setup", "Wall contact is only allowed:", "On the wall face, outside the two vertical lines (more than 4 cm from center)", ["Anywhere on the wall, including the top edge", "Only on the bolt", "On the sides of the plywood"], "Contact inside the 4 cm lines is Tier 2."),
    mc("setup", "To earn the bonus, the structure may touch the wall only:", "Above the 10 cm line, and it must hold the full 15 kg", ["Above the 20 cm line", "Below the 15 cm line", "At the bolt only"], "Bonus = +7,500 g scored load."),
    mc("setup", "For a non-bonus (base) Tier 1 structure, wall contact must stay:", "Above the 15 cm line", ["Above the 10 cm line", "Below the 20 cm line", "Anywhere outside 4 cm"], "Touching below 15 cm (without meeting bonus terms) is Tier 2."),
    mc("setup", "During loading you may steady the bucket only by:", "Touching the tips of the Bucket Stabilizing Sticks", ["Holding the bucket by hand", "Pushing up on the structure", "Resting the bucket on the table"], "You may never lift or push the load."),
    mc("setup", "The maximum load counted toward your score is:", "15,000 g of sand (plus any bonus)", ["15,100 g", "22,500 g always", "No limit"], "The assembly holds a bit more, but only 15,000 g counts; the bonus adds 7,500 g to the scored figure."),
    mc("setup", "The Mounting Bolt gives how much clearance between the wall and the inside of its head?", "3.0 ± 0.1 cm", ["1.0 cm", "6.0 cm", "10 cm"], "Your hook/slot fits in this 3 cm gap."),
    mc("setup", "Loading stops when:", "The structure fails, something else supports the load, or time runs out", ["Exactly 15 kg is reached", "The bucket is full of sand", "The supervisor says so at 2 minutes"], "Then the bucket, chain and sand are weighed together."),

    /* ---------------------- Scoring ---------------------- */
    mc("scoring", "The boomilever score formula is:", "(Load Supported + Bonus) ÷ Mass", ["Load × Mass", "Mass ÷ Load", "Load − Mass"], "Higher score wins; mass is in grams."),
    mc("scoring", "The first tiebreaker between two Tier 1 structures is:", "Lower structure mass", ["Higher load held", "Closest estimated load", "Earlier check-in"], "Then closest Estimated Load Supported."),
    mc("scoring", "The bonus is worth +7,500 g of scored load. Compared with a base 15 kg hold, that is:", "50% more scored load", ["25% more", "Double the load", "10% more"], "7,500 is half of 15,000, so it adds 50%."),
    mc("scoring", "Why is 'coming in light but breaking at 9 kg' usually a bad strategy?", "Score depends on load held; failing early gives a low numerator that mass savings can't make up", ["It's against the rules", "Light structures are Tier 2", "The bonus is lost automatically"], "Holding full load matters far more than a gram or two of mass."),
    mc("scoring", "A structure that cannot even hold the empty Loading Assembly scores:", "Participation only", ["Tier 2", "Zero but ranked by mass", "Its estimated load"], "It must at least support the loading block to be ranked."),
    tf("scoring", "Between two equally light Tier 1 structures that both held 15 kg with the bonus, the one whose Estimated Load Supported was closest to the actual load wins.", true, "Lower mass is the first tiebreaker; closest estimate is the second."),

    /* ---------------------- Forces ---------------------- */
    mc("forces", "The load hanging at the tip creates a moment about the wall equal to:", "Load × horizontal distance to the wall", ["Load ÷ distance", "Load × mass", "Load × height"], "M = W × L, with L ≈ 42.5 cm."),
    mc("forces", "In the simplest two-member boomilever, the top chord from the bolt to the tip is in:", "Tension", ["Compression", "Pure bending", "Torsion"], "It pulls outward on the bolt."),
    mc("forces", "The member running from the lower wall contact up to the tip is in:", "Compression", ["Tension", "Shear only", "No load"], "It presses into the wall."),
    mc("forces", "Moving the wall contact from 15 cm to 10 cm deep makes the member forces:", "Larger", ["Smaller", "Unchanged", "Zero"], "The moment is the same but the lever arm d between the reactions is shorter, so forces (≈ W·L/d) rise."),
    mc("forces", "Wood is strongest when loaded:", "In tension along the grain", ["In tension across the grain", "In compression across the grain", "In shear along the grain"], "That's why the tension chord can be tiny."),
    mc("forces", "In a boomilever, what usually fails first in the tension chord?", "The glue joints, not the wood itself", ["The wood fibers snap", "The bolt bends", "Nothing — tension never fails"], "Give joints large glue area (gussets, long overlaps)."),
    mc("forces", "The most highly stressed single point is typically:", "The hook/slot where the structure rests on the bolt", ["The middle of the tension chord", "The loading block", "The bucket"], "Builders use a hardwood or laminated block there."),
    mc("forces", "Spreading the two compression feet wide on the wall mainly improves:", "Lateral (sideways) stability", ["Tension chord strength", "The score formula", "The glue cure time"], "A wide base resists twisting and sideways buckling."),

    /* ---------------------- Buckling ---------------------- */
    mc("buckling", "Long, thin compression members usually fail by:", "Buckling sideways", ["Crushing (pure compression)", "Melting", "Tension fracture"], "Euler buckling, not crushing, is the limit for slender members."),
    mc("buckling", "Euler's critical buckling load is P_cr = π²EI/(KL)². Doubling the unbraced length L:", "Cuts the buckling load to about one quarter", ["Halves it", "Doubles it", "Has no effect"], "P_cr ∝ 1/L², so ×2 length → ÷4 load."),
    mc("buckling", "Adding one brace at the midpoint of a pinned compression member:", "Roughly quadruples its buckling load", ["Doubles it", "Halves it", "Leaves it unchanged"], "Unbraced length halves, and P_cr ∝ 1/L²."),
    mc("buckling", "In P_cr = π²EI/(KL)², the symbol E is the wood's:", "Stiffness (Young's modulus)", ["Density", "Tensile strength", "Mass"], "Basswood (~10 GPa) is stiffer than typical balsa (~1–6 GPa)."),
    mc("buckling", "For a rectangular cross-section b × h bending about the horizontal axis, the second moment of area is:", "I = b·h³/12", ["I = b·h/12", "I = b²·h²/12", "I = b·h³/3"], "Depth h matters far more than width because it's cubed."),
    mc("buckling", "For the same amount of wood, which cross-section resists buckling best?", "A hollow box or tube", ["A solid square", "A solid round rod", "A flat strip"], "Moving material away from the center raises I for the same mass."),
    mc("buckling", "The end-condition factor K in Euler's formula is smaller (stronger) when the ends are:", "Fixed rather than pinned", ["Pinned rather than fixed", "Free", "Loaded faster"], "K ≈ 0.5 for fixed ends vs 1.0 for pinned."),
    mc("buckling", "Winning boomilevers use long compression members that are:", "Tied together with a lattice of small braces", ["As thick and solid as possible", "Left completely unbraced to save mass", "Made of plywood"], "Bracing shortens the unbraced length, raising P_cr sharply."),

    /* ---------------------- Materials ---------------------- */
    mc("materials", "Stress in a member equals:", "Force ÷ cross-sectional area", ["Force × area", "Force × length", "Mass ÷ area"], "σ = F/A; compare it with the wood's strength."),
    mc("materials", "To sort balsa for compression members, builders look for wood that is:", "Denser and stiffer", ["The lightest available", "The darkest in color", "The longest grained only"], "Light, flexible balsa is better for bracing."),
    mc("materials", "Two sticks of the same size and species can differ a lot in:", "Density and stiffness", ["Length only", "Chemical formula", "Color only — strength is identical"], "Natural wood varies a lot, so builders weigh and test each stick."),
    mc("materials", "Balsa's tensile strength along the grain is roughly:", "7–20 MPa depending on density", ["0.1 MPa", "200 MPa", "2,000 MPa"], "Denser balsa is stronger."),
    mc("materials", "If a compression member keeps buckling, the best fix is usually to:", "Add bracing to shorten its unbraced length", ["Switch to a lighter stick", "Make it longer", "Add tape"], "You can also increase I, but bracing is the most mass-efficient."),
    mc("materials", "A place on your structure that never fails in testing is:", "A place to remove mass", ["A place to add mass", "Where to add a brace", "The hook"], "Trim mass where it's over-built; add mass where it fails."),

    /* ---------------------- Design ---------------------- */
    mc("design", "A good first boomilever should:", "Hold 15 kg easily (be over-built), then be lightened one change at a time", ["Be as light as possible immediately", "Earn the bonus before holding 15 kg", "Skip testing to save wood"], "Lighten in one place per iteration and record the result."),
    mc("design", "Building every structure on a pinned full-size drawing with wax paper is called using a:", "Jig", ["Gusset", "Chord", "Truss"], "A jig makes each structure identical and repeatable."),
    mc("design", "A testing log should record, for each failure:", "Where it failed and what you'll change next", ["Only the final score", "The weather", "Just the mass"], "Failure location tells you where to add or remove mass."),
    mc("design", "Why bring two or three structures to competition?", "You can only test one; pick the best and keep spares against damage", ["You can test all of them", "To trade with other teams", "The rules require three"], "Transport them in a padded box."),
    mc("design", "Pouring sand slowly and steadily matters because:", "A swinging bucket adds dynamic load that can break the structure early", ["Fast pouring is against the rules", "Slow pouring adds to the score", "It changes the mass"], "Use the stabilizing sticks to keep the bucket still."),
    mc("design", "During setup you should verify the load point is:", "40–45 cm from the wall and within 2.5 cm of center", ["Exactly 42.5 cm and at the far edge", "Below the 10 cm line", "Resting on the table"], "Also check nothing touches inside the 4 cm lines or below the contact limit."),
    ms("design", "Which are good ways to make a compression member hold more load? Select all that apply.", ["Add cross-bracing to shorten the unbraced length", "Use a stiffer (higher-E) or denser stick", "Use a hollow box cross-section for more I"], ["Make the member longer", "Switch to the lightest, floppiest balsa"], "P_cr rises with E, I and shorter L."),
    mc("design", "The photo shows a loaded cantilever truss. The members sloping up from the wall to the tip are mainly in:", "Compression", ["Tension", "Torsion", "No load"], "They push back against the wall; the top chord is in tension.", { figure: cantilever }),
  ],
  generators: [
    gen("scoring", "score", "Boomilever score", (rand) => {
      const bonus = rand() < 0.5;
      const full = rand() < 0.7;
      const load = full ? 15000 : int(rand, 6, 14) * 1000;
      const scored = load + (bonus && full ? 7500 : 0);
      const mass = round(pick(rand, [8, 9.5, 11, 12.4, 14.2, 15, 16.8, 18.1, 22.4]), 1);
      const val = scored / mass;
      return {
        prompt: `A boomilever has a mass of ${mass} g and ${bonus ? "is built for the bonus (contact above the 10 cm line)" : "uses a base design (contact above the 15 cm line)"}. It holds ${load.toLocaleString("en-US")} g of load${bonus && !full ? ", but it did NOT reach the full 15 kg" : ""}. What is its score?`,
        value: val,
        tol: 0.01,
        distractors: [load / mass, scored * mass / 1000, (load + 7500) / mass === val ? val * 0.5 : (load + 7500) / mass],
        explanation: `Score = (Load + Bonus) ÷ Mass. ${bonus && full ? "The bonus adds 7,500 g, so " : bonus && !full ? "The bonus needs the full 15 kg, so it is NOT earned; " : "No bonus applies, so "}scored load = ${scored.toLocaleString("en-US")} g. ${scored.toLocaleString("en-US")} ÷ ${mass} = ${sigfig(val, 4)}.`,
      };
    }),
    gen("forces", "moment", "Moment & reaction forces", (rand) => {
      const Lcm = pick(rand, [40, 41, 42, 42.5, 43, 44, 45]);
      const dcm = pick(rand, [10, 12, 15, 18, 20]);
      const kg = pick(rand, [10, 12, 15]);
      const W = kg * g;
      const L = Lcm / 100;
      const d = dcm / 100;
      const theta = (Math.atan(d / L) * 180) / Math.PI;
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const M = W * L;
        return { prompt: `A ${kg} kg load hangs ${Lcm} cm from the wall. What bending moment does it create about the wall? (g = 9.81 m/s²)`, value: M, unit: "N·m", tol: 0.02, distractors: [kg * L, W * d, W / L], explanation: `M = W × L = (${kg} × 9.81) N × ${L} m = ${sigfig(W, 3)} N × ${L} m = ${sigfig(M, 3)} N·m.` };
      }
      if (mode === 1) {
        const T = (W * L) / d;
        return { prompt: `In a two-member boomilever, a ${kg} kg load acts at ${Lcm} cm from the wall and the compression foot is ${dcm} cm below the bolt. Estimate the tension in the top chord (T ≈ W·L/d). (g = 9.81 m/s²)`, value: T, unit: "N", tol: 0.02, distractors: [(W * d) / L, W * L * d, W], explanation: `The tension and compression reactions are d apart and must supply the moment W·L. T ≈ W·L/d = ${sigfig(W, 3)} × ${L} ÷ ${d} = ${sigfig(T, 3)} N.` };
      }
      const C = W / Math.sin((theta * Math.PI) / 180);
      return { prompt: `A compression member rises at ${sigfig(theta, 3)}° above horizontal to the tip, where a ${kg} kg load acts. What compression force does it carry (C = W/sin θ)? (g = 9.81 m/s²)`, value: C, unit: "N", tol: 0.02, distractors: [W * Math.sin((theta * Math.PI) / 180), W / Math.cos((theta * Math.PI) / 180), W], explanation: `The member's vertical component holds the load: C·sin θ = W, so C = W/sin θ = ${sigfig(W, 3)} ÷ sin ${sigfig(theta, 3)}° = ${sigfig(C, 3)} N.` };
    }),
    gen("buckling", "euler", "Euler buckling load", (rand) => {
      const EGPa = pick(rand, [2, 3, 4, 6, 10]);
      const bmm = pick(rand, [3, 4, 5, 6]);
      const hmm = pick(rand, [3, 4, 5, 6]);
      const Lcm = pick(rand, [15, 20, 25, 30, 35]);
      const K = pick(rand, [0.5, 1]);
      const E = EGPa * 1e9;
      const I = (bmm * 1e-3 * (hmm * 1e-3) ** 3) / 12;
      const L = Lcm / 100;
      const Pcr = (Math.PI ** 2 * E * I) / (K * L) ** 2;
      return {
        prompt: `A ${bmm}×${hmm} mm wood compression member is ${Lcm} cm long with ${K === 0.5 ? "fixed" : "pinned"} ends (K = ${K}). With E = ${EGPa} GPa, estimate its Euler critical load. (I = b·h³/12, P_cr = π²EI/(KL)²)`,
        value: Pcr,
        unit: "N",
        tol: 0.03,
        distractors: [(Math.PI ** 2 * E * ((bmm * 1e-3) ** 3 * (hmm * 1e-3)) / 12) / (K * L) ** 2, Pcr / 4, Pcr * (K === 0.5 ? 4 : 0.25)],
        explanation: `I = b·h³/12 = ${bmm}×${hmm}³/12 mm⁴ = ${sigfig(I * 1e12, 3)}×10⁻¹² m⁴. P_cr = π²·(${EGPa}×10⁹)·(${sigfig(I * 1e12, 3)}×10⁻¹²) ÷ (${K}×${L})² = ${sigfig(Pcr, 3)} N. Orient the member so the larger h resists buckling.`,
      };
    }),
    gen("buckling", "brace", "Bracing & buckling ratio", (rand) => {
      const n = pick(rand, [2, 3, 4]);
      const base = pick(rand, [40, 55, 70, 90, 120]);
      const factor = n * n;
      const improved = base * factor;
      return {
        prompt: `A pinned compression member buckles at ${base} N. You add braces that divide it into ${n} equal unbraced segments. Ignoring the member's own joints, about what load can each segment now take before buckling?`,
        value: improved,
        unit: "N",
        tol: 0.01,
        distractors: [base * n, base / n, base + n * 10],
        explanation: `P_cr ∝ 1/L². Cutting the unbraced length to 1/${n} multiplies the buckling load by ${n}² = ${factor}: ${base} × ${factor} = ${improved} N.`,
      };
    }),
    gen("materials", "stress", "Stress & required area", (rand) => {
      const mode = int(rand, 0, 1);
      const F = pick(rand, [150, 300, 420, 450, 620, 625, 700]);
      if (mode === 0) {
        const bmm = pick(rand, [2, 3, 4, 5]);
        const hmm = pick(rand, [2, 3, 4, 5]);
        const A = bmm * hmm * 1e-6;
        const sigma = F / A / 1e6;
        return { prompt: `A member of cross-section ${bmm}×${hmm} mm carries ${F} N. What is the stress in MPa? (σ = F/A)`, value: sigma, unit: "MPa", tol: 0.02, distractors: [F / (bmm * hmm), F * bmm * hmm, sigma / 10], explanation: `A = ${bmm}×${hmm} = ${bmm * hmm} mm² = ${sigfig(A * 1e6, 3)}×10⁻⁶ m². σ = ${F}/${sigfig(A, 3)} = ${sigfig(sigma, 3)} MPa.` };
      }
      const strength = pick(rand, [8, 12, 16, 20]);
      const Areq = F / (strength * 1e6) * 1e6;
      return { prompt: `Your balsa has a tensile strength of ${strength} MPa. What minimum cross-sectional area (mm²) does a tension chord need to carry ${F} N? (A = F/σ)`, value: Areq, unit: "mm²", tol: 0.02, distractors: [F * strength, F / strength / 10, strength / F * 1e6], explanation: `A = F/σ = ${F} N ÷ (${strength}×10⁶ Pa) = ${sigfig(Areq / 1e6, 3)} m² = ${sigfig(Areq, 3)} mm². Add a safety margin and split it between two chords.` };
    }),
    gen("forces", "estimate", "Contact-depth trade-off", (rand) => {
      const kg = pick(rand, [10, 12, 15]);
      const W = kg * g;
      const Lcm = pick(rand, [40, 41, 42.5, 43, 45]);
      const d1 = pick(rand, [15, 16, 18, 20]);
      const d2 = pick(rand, [8, 9, 10, 12].filter((x) => x < d1));
      const L = Lcm / 100;
      const T1 = (W * L) / (d1 / 100);
      const T2 = (W * L) / (d2 / 100);
      const ratio = T2 / T1;
      return {
        prompt: `A ${kg} kg load acts at ${Lcm} cm from the wall, where the chord tension is T ≈ W·L/d. By what factor does the tension rise when you move the wall contact from ${d1} cm deep up to ${d2} cm deep?`,
        value: ratio,
        tol: 0.01,
        distractors: [d2 / d1, T1 / T2 === ratio ? ratio + 0.3 : T1 / T2, (d1 - d2) / d1 + 1],
        explanation: `T ∝ 1/d, so the ratio is d₁/d₂ = ${d1}/${d2} = ${sigfig(ratio, 3)}. Tension goes from ${sigfig(T1, 3)} N to ${sigfig(T2, 3)} N (about ${Math.round((ratio - 1) * 100)}% more). Shallower contact means larger forces, so a bonus structure must be heavier — but the bonus adds 50% more scored load, so it usually still wins.`,
      };
    }),
  ],
});
