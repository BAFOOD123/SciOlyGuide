// Forensics, 2027 Division C. Scope follows content/guides/forensics.md.
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, round, sample, shuffle } from "../rng.ts";
import { sigfig } from "../format.ts";
import { svgWrap, text } from "./kit.ts";

const massSpec = { src: "/guides/for-mass-spec.png", alt: "Mass spectrum of incensole: relative abundance (%) versus m/z. The tallest peak is at m/z 43. Other labeled peaks: 55, 67, 79, 93, 107, 125, 136, 156, 175, 203, 221, 263, and a final peak at m/z 306.", credit: "Baeten et al., Wikimedia Commons (CC BY-SA 4.0)" };
const prints = { src: "/guides/for-fingerprints.png", alt: "Chart of fingerprint patterns (loops, arches, whorls) and minutiae: ridge ending, spur, double bifurcation, trifurcation, bifurcation, bridge, island ridge, delta and dot.", credit: "Tholarbod, Wikimedia Commons" };

/* ------------------------------ Powders ------------------------------ */
const TESTS = ["Water", "Flame test", "1 M HCl", "Iodine", "Benedict's (hot bath)", "1 M NaOH", "pH"] as const;
const TEST_NAME = ["Water solubility", "Flame test", "Adding 1 M HCl", "Iodine", "Benedict's test", "Adding 1 M NaOH", "pH paper"];
type Powder = [name: string, ...r: string[]];
const NB = "No change";
const POWDERS: Powder[] = [
  ["Sodium acetate", "Soluble", "Yellow-orange", "Vinegar smell", NB, "Stays blue", NB, "≈ 9"],
  ["Sodium chloride", "Soluble", "Yellow-orange", "No reaction", NB, "Stays blue", NB, "≈ 7"],
  ["Sodium hydrogen carbonate", "Soluble", "Yellow-orange", "Fizzes", NB, "Stays blue", NB, "≈ 8"],
  ["Sodium carbonate", "Soluble", "Yellow-orange", "Fizzes", NB, "Stays blue", NB, "≈ 11"],
  ["Lithium chloride", "Soluble (warms)", "Crimson", "No reaction", NB, "Stays blue", NB, "≈ 7"],
  ["Potassium chloride", "Soluble", "Lilac", "No reaction", NB, "Stays blue", NB, "≈ 7"],
  ["Calcium nitrate", "Soluble", "Orange-red", "No reaction", NB, "Stays blue", "White precipitate", "≈ 7"],
  ["Calcium sulfate", "Slightly soluble", "Orange-red", "No reaction", NB, "Stays blue", "Slight cloudiness", "≈ 7"],
  ["Calcium carbonate", "Insoluble", "Orange-red", "Fizzes", NB, "Stays blue", NB, "≈ 9 (suspension)"],
  ["Cornstarch", "Insoluble", "Chars, no color", "No reaction", "Blue-black", "Stays blue", NB, "≈ 7"],
  ["Glucose", "Soluble", "Chars, no color", "No reaction", NB, "Orange-red precipitate", NB, "≈ 7"],
  ["Sucrose", "Soluble", "Chars, no color", "No reaction", NB, "Stays blue", NB, "≈ 7"],
  ["Magnesium sulfate", "Soluble", "No color", "No reaction", NB, "Stays blue", "White precipitate", "≈ 7"],
  ["Boric acid", "Slightly soluble (better hot)", "Green", "No reaction", NB, "Stays blue", NB, "≈ 5"],
  ["Ammonium chloride", "Soluble (cools)", "No color", "No reaction", NB, "Stays blue", "Ammonia smell", "≈ 5"],
];

/* ---------------------------- Chromatograms ---------------------------- */
const DYES = [
  { c: "#2563eb", n: "blue", rf: 0.78 },
  { c: "#dc2626", n: "red", rf: 0.52 },
  { c: "#ca8a04", n: "yellow", rf: 0.9 },
  { c: "#9333ea", n: "purple", rf: 0.28 },
  { c: "#16a34a", n: "green", rf: 0.64 },
  { c: "#db2777", n: "pink", rf: 0.4 },
];
const LANE_NAMES = ["Scene", "Suspect 1", "Suspect 2", "Suspect 3", "Suspect 4"];

function chromatogram(lanes: number[][], frontCm: number, ruler: boolean, labels: string[]): string {
  const cm = 20;
  const y0 = 240;
  const yF = y0 - frontCm * cm;
  const L = ruler ? 54 : 16;
  const laneW = 52;
  const gap = 20;
  let b = "";
  if (ruler) {
    for (let k = 0; k <= frontCm * 2 + 1; k++) {
      const y = y0 - k * (cm / 2);
      b += `<path d="M${L - 10} ${y}h${k % 2 ? 4 : 8}" stroke="currentColor"/>`;
      if (k % 2 === 0) b += text(L - 13, y + 4, String(k / 2), "end");
    }
    b += `<path d="M${L - 10} ${y0}V${y0 - (frontCm + 0.5) * cm}" stroke="currentColor"/>` + text(L - 13, y0 + 18, "cm", "end");
  }
  lanes.forEach((dyes, i) => {
    const x = L + i * (laneW + gap);
    b += `<rect x="${x}" y="${yF - 18}" width="${laneW}" height="${y0 - yF + 34}" rx="2" fill="none" stroke="currentColor" stroke-opacity="0.5"/>`;
    for (const d of dyes) {
      const dye = DYES[d]!;
      b += `<ellipse cx="${x + laneW / 2}" cy="${y0 - dye.rf * frontCm * cm}" rx="11" ry="6" fill="${dye.c}" fill-opacity="0.85"/>`;
    }
    b += `<circle cx="${x + laneW / 2}" cy="${y0}" r="2.5" fill="currentColor"/>`;
    b += text(x + laneW / 2, y0 + 32, labels[i]!);
  });
  const xEnd = L + lanes.length * (laneW + gap) - gap;
  b += `<path d="M${L - 4} ${y0}H${xEnd + 6}" stroke="currentColor" stroke-width="1.2"/>` + text(xEnd + 10, y0 + 4, "origin", "start");
  b += `<path d="M${L - 4} ${yF}H${xEnd + 6}" stroke="currentColor" stroke-dasharray="5 4"/>` + text(xEnd + 10, yF + 4, "solvent front", "start");
  return svgWrap(xEnd + 100, y0 + 44, b);
}

/* ------------------------------- STRs ------------------------------- */
const LOCI: [string, number, number][] = [
  ["D8S1179", 8, 17], ["D21S11", 27, 34], ["D7S820", 7, 13], ["CSF1PO", 7, 13], ["D3S1358", 13, 18], ["TH01", 5, 10],
  ["D13S317", 8, 14], ["D16S539", 8, 13], ["vWA", 14, 20], ["TPOX", 8, 12], ["D18S51", 12, 20], ["D5S818", 9, 13], ["FGA", 19, 26],
];
const gt = (a: number, b: number) => (a === b ? `${a}, ${a}` : `${Math.min(a, b)}, ${Math.max(a, b)}`);

/* ----------------------------- Blood types ----------------------------- */
const GENOS: Record<string, string[]> = { A: ["AA", "AO"], B: ["BB", "BO"], AB: ["AB"], O: ["OO"] };
const phenoOf = (g: string) => (g.includes("A") && g.includes("B") ? "AB" : g.includes("A") ? "A" : g.includes("B") ? "B" : "O");
const CASES = ["In a paternity case,", "In an inheritance dispute,", "In a hospital baby-swap investigation,", "In a kidnapping case,", "In a missing-person case,"];
function possibleFathers(mother: string, child: string): string[] {
  const ok = new Set<string>();
  for (const gm of GENOS[mother]!) for (const gc of GENOS[child]!) for (const f of ["A", "B", "AB", "O"]) for (const gf of GENOS[f]!) {
    for (const am of gm) for (const af of gf) if (phenoOf(am + af) === child && [...gc].sort().join("") === [am, af].sort().join("")) ok.add(f);
  }
  return ["A", "B", "AB", "O"].filter((t) => ok.has(t));
}

/* ------------------------------ Plastics ------------------------------ */
const PLASTICS = [
  { n: "PP (polypropylene, #5)", d: [0.9, 0.91] },
  { n: "HDPE (high-density polyethylene, #2)", d: [0.95, 0.97] },
  { n: "PS (polystyrene, #6)", d: [1.04, 1.06] },
  { n: "PMMA (acrylic, #7)", d: [1.18, 1.19] },
  { n: "PETE (polyethylene terephthalate, #1)", d: [1.38, 1.39] },
] as const;
const LDPE = "LDPE (low-density polyethylene, #4)";
const PVC = "PVC (polyvinyl chloride, #3)";

export default defineBank({
  event: "forensics",
  name: "Forensics",
  blurb: "Powder identification, plastics and fibers, hair, chromatography and mass spectra, fingerprints, DNA, glass, entomology, blood spatter and blood typing.",
  topics: [
    { slug: "powders", group: "Lab analysis", label: "Qualitative analysis of powders" },
    { slug: "polymers", group: "Lab analysis", label: "Plastics" },
    { slug: "fibers", group: "Lab analysis", label: "Fibers" },
    { slug: "hair", group: "Lab analysis", label: "Hair" },
    { slug: "chroma", group: "Lab analysis", label: "Chromatography" },
    { slug: "massspec", group: "Lab analysis", label: "Mass spectrometry", level: 2 },
    { slug: "prints", group: "Physical evidence", label: "Fingerprints" },
    { slug: "dna", group: "Physical evidence", label: "DNA & electrophoresis" },
    { slug: "glass", group: "Physical evidence", label: "Glass" },
    { slug: "insects", group: "Physical evidence", label: "Forensic entomology" },
    { slug: "spatter", group: "Physical evidence", label: "Blood spatter" },
    { slug: "blood", group: "Physical evidence", label: "Blood typing & blood cells" },
    { slug: "trace", group: "Physical evidence", label: "Tracks, soil, pollen & firearms" },
    { slug: "casework", group: "Crime analysis", label: "Crime-scene practice & analysis" },
  ],
  questions: [
    /* ---------------------- Powders ---------------------- */
    mc("powders", "A white powder fizzes in HCl, is insoluble in water and gives an orange-red flame. It is:", "Calcium carbonate", ["Sodium hydrogen carbonate", "Calcium sulfate", "Sodium carbonate"], "Fizzing means carbonate; insoluble plus a calcium flame means CaCO₃."),
    mc("powders", "Which powder turns blue-black with iodine?", "Cornstarch", ["Glucose", "Sucrose", "Calcium sulfate"], "Iodine fits inside the starch amylose helix, giving the blue-black color."),
    mc("powders", "Which of the forensics powders gives a positive Benedict's test?", "Glucose", ["Sucrose", "Cornstarch", "Sodium acetate"], "Glucose is a reducing sugar; sucrose is not (unless hydrolyzed first)."),
    mc("powders", "Sucrose gives a negative Benedict's test because:", "It is a non-reducing sugar with no free aldehyde or ketone group", ["It doesn't dissolve in water", "It is a polymer like starch", "It reacts only with iodine"], "The glycosidic bond ties up both anomeric carbons."),
    mc("powders", "A positive Benedict's test changes from blue to:", "Green, yellow, then orange-red precipitate", ["Colorless", "Purple", "Blue-black"], "The precipitate is copper(I) oxide."),
    mc("powders", "A crimson-red flame indicates:", "Lithium", ["Sodium", "Potassium", "Calcium"], "Calcium is orange-red or brick red; lithium is a deeper crimson."),
    mc("powders", "A lilac (light violet) flame indicates:", "Potassium", ["Lithium", "Boron", "Sodium"], "Sodium's yellow can mask it; view through cobalt blue glass."),
    mc("powders", "Why view a potassium flame test through cobalt blue glass?", "It filters out sodium's yellow, which can mask the lilac", ["It makes the flame hotter", "It turns the flame green", "It protects against UV"], "Even trace sodium contamination produces a strong yellow."),
    mc("powders", "A green flame from one of the 15 powders indicates:", "Boric acid", ["Magnesium sulfate", "Calcium nitrate", "Ammonium chloride"], "Boron gives a bright green flame."),
    mc("powders", "Adding NaOH to a solution and warming it gives a sharp ammonia smell. The powder is:", "Ammonium chloride", ["Magnesium sulfate", "Sodium chloride", "Calcium nitrate"], "NH₄⁺ + OH⁻ → NH₃ + H₂O."),
    mc("powders", "NaOH added to a solution of which powder gives a white precipitate, with no flame color?", "Magnesium sulfate", ["Ammonium chloride", "Sucrose", "Lithium chloride"], "Mg²⁺ + 2OH⁻ → Mg(OH)₂ (white)."),
    mc("powders", "Which two powders fizz in HCl and dissolve in water?", "Sodium hydrogen carbonate and sodium carbonate", ["Calcium carbonate and sodium carbonate", "Sodium acetate and sodium chloride", "Calcium sulfate and calcium nitrate"], "CaCO₃ fizzes too but is insoluble."),
    mc("powders", "How can you tell sodium carbonate from sodium hydrogen carbonate?", "pH: Na₂CO₃ is about 11, NaHCO₃ about 8", ["Flame test", "Iodine test", "Benedict's test"], "Both are sodium salts and both fizz."),
    mc("powders", "Sodium acetate and sodium chloride both give yellow flames. Which observation separates them?", "Sodium acetate smells like vinegar with HCl and is basic", ["Sodium chloride fizzes with HCl", "Sodium acetate turns iodine blue-black", "Sodium chloride is insoluble"], "Acetate + H⁺ → acetic acid (vinegar smell)."),
    mc("powders", "Calcium nitrate and calcium sulfate both give orange-red flames. They differ in:", "Water solubility: the nitrate is very soluble, the sulfate only slightly", ["Iodine test", "Flame color", "Benedict's test"], "CaSO₄ is chalky and dissolves poorly."),
    mc("powders", "Dissolving which powder in water makes the water noticeably colder?", "Ammonium chloride", ["Lithium chloride", "Sodium carbonate", "Calcium nitrate"], "Its dissolution is endothermic. LiCl dissolving is exothermic (warms)."),
    mc("powders", "Which powders char (turn black) when heated?", "Glucose, sucrose and cornstarch", ["Sodium chloride and potassium chloride", "Calcium carbonate and calcium sulfate", "Boric acid and magnesium sulfate"], "Carbohydrates decompose to carbon."),
    mc("powders", "Which powder forms slippery, pearly flakes and is weakly acidic?", "Boric acid", ["Sodium chloride", "Glucose", "Magnesium sulfate"], "Its solution has a pH of about 5."),
    mc("powders", "Which powder's solution is acidic and also gives no flame color?", "Ammonium chloride", ["Sodium acetate", "Sodium carbonate", "Lithium chloride"], "NH₄⁺ is a weak acid."),
    mc("powders", "Cubic crystals visible with a hand lens, a yellow flame and a neutral solution suggest:", "Sodium chloride", ["Sodium acetate", "Sucrose", "Boric acid"], "Halite crystals are cubic."),
    mc("powders", "Why should you dip the flame-test wire in HCl and heat it before each test?", "To clean off residue that could contaminate the next test", ["To make the flame hotter", "To add chloride for the color", "To neutralize the sample"], "Heat until the wire gives no color."),
    mc("powders", "Why should you heat a Benedict's test in the hot water bath for several minutes?", "The reaction is slow, so calling it early can give a false negative", ["Heat makes sucrose a reducing sugar", "To evaporate the water", "To sterilize the sample"], "A common mistake is reading it too soon."),
    tf("powders", "Mixtures of powders appear in Forensics, so each sample may need to be separated first.", false, "The rules say no mixtures; each powder is a single compound."),
    mc("powders", "The gas released when a carbonate reacts with HCl is:", "Carbon dioxide", ["Hydrogen", "Oxygen", "Chlorine"], "CO₃²⁻ + 2H⁺ → H₂O + CO₂."),
    mc("powders", "An efficient first step for 15 unknown powders is to test all of them with iodine and HCl, because:", "These quickly flag starch and the three carbonates", ["They identify every powder", "They are the only safe tests", "Flame tests can't be done first"], "Then flame-test the rest."),

    /* ---------------------- Polymers ---------------------- */
    mc("polymers", "A plastic floats in water but sinks in a 0.92 g/mL solution. It is most likely:", "HDPE", ["PP", "PS", "PETE"], "HDPE ≈ 0.95–0.97 g/cm³. PP (≈ 0.90) would float in 0.92."),
    mc("polymers", "Which plastic has the lowest density?", "Polypropylene (PP)", ["LDPE", "HDPE", "Polystyrene"], "PP ≈ 0.90–0.91 g/cm³."),
    mc("polymers", "A clear, stiff plastic from a water bottle sinks in water. It is likely:", "PETE (#1)", ["HDPE (#2)", "LDPE (#4)", "PP (#5)"], "PETE ≈ 1.38 g/cm³."),
    mc("polymers", "The Beilstein test (a heated copper wire) gives a green flame with which plastic?", "PVC", ["PETE", "Polystyrene", "HDPE"], "Chlorine in PVC forms volatile copper chloride."),
    mc("polymers", "Polystyrene (non-expanded) sinks in water but floats in:", "Salt water of density about 1.1 g/mL", ["Alcohol", "Vegetable oil", "Nothing; it always sinks"], "PS ≈ 1.04–1.06 g/cm³."),
    mc("polymers", "Before reading a density test, you should:", "Remove air bubbles stuck to the plastic", ["Heat the plastic", "Add soap to the plastic", "Cut it into a powder"], "Bubbles make a dense plastic float."),
    mc("polymers", "Resin identification code 2 is:", "HDPE", ["PETE", "PVC", "LDPE"], "1 PETE, 2 HDPE, 3 PVC, 4 LDPE, 5 PP, 6 PS, 7 other."),
    mc("polymers", "Resin code 7 (\"other\") includes:", "Acrylic (PMMA) and polycarbonate", ["Polystyrene", "Polypropylene", "PVC"], "PMMA ≈ 1.18; PC ≈ 1.20 g/cm³."),
    mc("polymers", "A soft, flexible plastic bag film floats in water. It is most likely:", "LDPE (#4)", ["PETE (#1)", "PVC (#3)", "PS (#6)"], "LDPE ≈ 0.92–0.93 g/cm³."),
    mc("polymers", "Burn data shows a plastic burns with a sooty yellow flame and a sweet smell, and it is brittle and crackles when bent. It is:", "Polystyrene", ["HDPE", "PVC", "Polypropylene"], "The sweet smell comes from styrene."),
    mc("polymers", "Polyethylene and polypropylene burn with a blue flame with a yellow tip, drip, and smell like:", "Candle wax", ["Burning hair", "Vinegar", "Bleach"], "They're hydrocarbons, like paraffin."),
    tf("polymers", "In Forensics, competitors burn plastic samples themselves to identify them.", false, "Plastics aren't burned by competitors; the supervisor may provide burn data."),
    mc("polymers", "Which plastic is hard to keep burning and gives an acrid smell of HCl?", "PVC", ["PP", "PETE", "PMMA"], "Chlorine makes it flame-retardant."),
    mc("polymers", "Polymers are:", "Long chains of repeating units called monomers", ["Single small molecules", "Pure metals", "Ionic crystals"], "Polyethylene's monomer is ethylene (ethene)."),

    /* ---------------------- Fibers ---------------------- */
    mc("fibers", "A fiber burns quickly with an afterglow, smells like burning paper and leaves soft gray ash. It is:", "Cotton", ["Wool", "Nylon", "Polyester"], "Cellulose fibers (cotton, linen) burn like paper."),
    mc("fibers", "A fiber smells like burning hair and leaves a crushable black bead. It is:", "An animal fiber like wool or silk", ["A plant fiber", "A synthetic fiber", "A mineral fiber"], "Protein fibers smell like hair."),
    mc("fibers", "A fiber melts and shrinks from the flame, smells like celery, and leaves a hard tan bead. It is:", "Nylon", ["Cotton", "Wool", "Silk"], "Synthetics melt into hard beads."),
    mc("fibers", "A fiber melts, burns with sooty smoke and a sweet smell, and leaves a hard black bead. It is:", "Polyester", ["Nylon", "Linen", "Wool"], "Nylon's bead is tan or gray and smells like celery."),
    mc("fibers", "Under the microscope, cotton looks like:", "A flat, twisted ribbon", ["A rod with scales", "A rod with bamboo-like nodes", "A smooth triangular rod"], "The twists are called convolutions."),
    mc("fibers", "A fiber that looks like bamboo, with nodes along its length, is:", "Linen (flax)", ["Cotton", "Wool", "Nylon"], "Linen is a bast fiber."),
    mc("fibers", "A fiber with visible scales on its surface is:", "Wool", ["Silk", "Polyester", "Cotton"], "Animal hairs have cuticle scales."),
    mc("fibers", "Silk fibers are smooth and fine, with a cross section that is:", "Triangular", ["Flat and twisted", "Round with scales", "Hollow"], "The triangular shape gives silk its sheen."),
    mc("fibers", "Spandex burns and melts, leaving:", "A soft, sticky black residue", ["Soft gray ash", "A crushable bead", "No residue"], "Spandex is a polyurethane."),
    mc("fibers", "Wool and silk are made of:", "Protein", ["Cellulose", "Polyamide made in a factory", "Starch"], "Wool is keratin; silk is fibroin."),
    mc("fibers", "Cotton and linen are made of:", "Cellulose", ["Keratin", "Polyester", "Chitin"], "Plant cell walls."),
    mc("fibers", "Which fiber burns slowly, curls away from the flame and tends to self-extinguish?", "Wool", ["Cotton", "Linen", "Rayon"], "Protein fibers are less flammable."),

    /* ---------------------- Hair ---------------------- */
    mc("hair", "The outer layer of a hair, made of overlapping scales, is the:", "Cuticle", ["Cortex", "Medulla", "Follicle"], "The cortex holds pigment; the medulla is the central core."),
    mc("hair", "Pigment granules in a hair are found in the:", "Cortex", ["Cuticle", "Medulla", "Root sheath only"], "Their distribution helps compare hairs."),
    mc("hair", "Medullary index equals:", "Medulla diameter ÷ hair diameter", ["Hair diameter ÷ medulla diameter", "Cuticle thickness ÷ hair diameter", "Hair length ÷ diameter"], "Human < 1/3; most animals ≥ 1/2."),
    mc("hair", "A hair has a medullary index of 0.6 and a continuous medulla. It most likely came from:", "An animal", ["A human", "A synthetic wig", "A plant"], "Animal hairs usually have indices of 1/2 or more."),
    mc("hair", "Human head hair usually has a medulla that is:", "Absent or fragmented", ["Wide and continuous", "Ladder-like", "Filled with air cells in a lattice"], "Its medullary index is under 1/3."),
    mc("hair", "Human hair has which scale pattern?", "Imbricate (flattened, overlapping)", ["Coronal", "Spinous", "Petal"], "Coronal (crown-like) scales are seen in bats and rodents; spinous in cats and mink."),
    mc("hair", "Crown-like, stacked-cup (coronal) scales are typical of:", "Bats and small rodents", ["Humans", "Horses", "Cows"], "They're rare in larger mammals."),
    mc("hair", "Petal-like, triangular (spinous) scales are typical of:", "Cats, mink and seals", ["Humans", "Bats", "Deer"], "They give the hair a jagged outline."),
    mc("hair", "A hair with an intact root and tissue attached was most likely:", "Pulled out forcibly, and can give nuclear DNA", ["Shed naturally", "Cut with scissors", "Synthetic"], "Naturally shed hairs have club-shaped roots with little tissue."),
    mc("hair", "Shed hair shafts without roots can still be tested for:", "Mitochondrial DNA", ["Nuclear STRs reliably", "Blood type", "Fingerprints"], "Hair shafts contain mtDNA, inherited from the mother."),
    mc("hair", "Which of these is NOT typically used to compare hairs?", "Hair length alone proving identity", ["Scale pattern", "Medulla pattern", "Pigment distribution"], "Hair comparison shows consistency, not unique identity; DNA is needed for that."),

    /* ---------------------- Chromatography ---------------------- */
    mc("chroma", "Rf equals:", "Distance moved by the spot ÷ distance moved by the solvent front", ["Solvent distance ÷ spot distance", "Spot distance × solvent distance", "Spot distance ÷ paper length"], "Both are measured from the origin line, so Rf is between 0 and 1."),
    mc("chroma", "The solvent front moved 8.0 cm and a blue spot moved 5.2 cm. Rf =", "0.65", ["1.54", "2.8", "0.52"], "5.2/8.0 = 0.65."),
    mc("chroma", "A component with a high Rf is more attracted to the:", "Mobile phase (solvent)", ["Stationary phase (paper)", "Origin line", "Beaker"], "It travels with the solvent."),
    mc("chroma", "Why draw the origin line in pencil rather than ink?", "Graphite won't dissolve and run with the solvent", ["Pencil is easier to see", "Ink speeds up the solvent", "Pencil marks absorb the sample"], "Ink would separate along with the sample."),
    mc("chroma", "The sample spots must start above the solvent level so that:", "They don't dissolve into the solvent pool", ["They dry faster", "Rf is larger", "The paper doesn't tear"], "The solvent should rise up to them by capillary action."),
    mc("chroma", "Two inks give the same Rf values. To conclude they could match, they should have been run:", "On the same plate or paper, with the same solvent and conditions", ["On different days with different solvents", "With different paper types", "At different temperatures"], "Rf depends on the stationary phase, solvent and temperature."),
    mc("chroma", "Permanent marker ink usually needs which solvent for chromatography?", "Isopropyl alcohol or acetone", ["Water", "Salt water", "Vinegar"], "Water-soluble inks run in water; permanent inks don't."),
    mc("chroma", "Thin-layer chromatography (TLC) uses a stationary phase of:", "Silica gel or alumina on a plate", ["Filter paper only", "A liquid film", "Activated charcoal in a column"], "TLC is faster with sharper spots than paper."),
    mc("chroma", "The solvent rises up the paper by:", "Capillary action", ["Gravity", "Evaporation", "Electrophoresis"], "Adhesion to the fibers pulls it up."),
    mc("chroma", "When should you stop a chromatography run?", "Before the solvent front reaches the top, marking where it stopped", ["When the solvent reaches the top", "After exactly 1 minute", "When the spots disappear"], "You need the front to calculate Rf."),

    /* ---------------------- Mass spec ---------------------- */
    mc("massspec", "A mass spectrometer sorts ions by:", "Mass-to-charge ratio (m/z)", ["Color", "Boiling point", "Polarity"], "Most ions are +1, so m/z ≈ mass."),
    mc("massspec", "The tallest peak in a mass spectrum, set to 100%, is the:", "Base peak", ["Molecular ion peak", "M+2 peak", "Isotope peak"], "It's the most abundant fragment, not necessarily the molecular ion."),
    mc("massspec", "The molecular ion peak (M⁺) gives the compound's:", "Molar mass", ["Boiling point", "Number of carbons directly", "Melting point"], "It's usually the highest-m/z significant peak."),
    mc("massspec", "M and M+2 peaks in a 3:1 ratio indicate one atom of:", "Chlorine", ["Bromine", "Sulfur", "Nitrogen"], "³⁵Cl : ³⁷Cl ≈ 3 : 1."),
    mc("massspec", "M and M+2 peaks of nearly equal height indicate one atom of:", "Bromine", ["Chlorine", "Fluorine", "Iodine"], "⁷⁹Br : ⁸¹Br ≈ 1 : 1."),
    mc("massspec", "A small M+1 peak comes mainly from:", "Carbon-13", ["Deuterium in the solvent", "Chlorine-37", "Oxygen-18"], "About 1.1% of carbon is ¹³C, so the M+1 height grows with the number of carbons."),
    mc("massspec", "A peak at m/z 77 suggests:", "A phenyl group (C₆H₅⁺)", ["A methyl group", "A carboxyl group", "Chlorine"], "m/z 91 (tropylium, C₇H₇⁺) suggests a benzyl group."),
    mc("massspec", "A loss of 15 from the molecular ion is the loss of:", "A methyl group (CH₃)", ["Water", "OH", "CO"], "Loss of 18 is water; 17 is OH."),
    mc("massspec", "In the mass spectrum pictured, what is the base peak?", "m/z 43", ["m/z 306", "m/z 125", "m/z 263"], "The base peak is the tallest (100%). m/z 306 is the molecular ion.", { figure: massSpec }),
    mc("massspec", "In the mass spectrum pictured, what is the molar mass of the compound?", "306 g/mol", ["43 g/mol", "263 g/mol", "125 g/mol"], "The molecular ion (the highest-m/z significant peak) is at 306.", { figure: massSpec }),
    mc("massspec", "In the spectrum pictured, the peak at m/z 263 corresponds to losing what mass from the molecular ion?", "43 (for example, C₃H₇, an isopropyl group)", ["15 (CH₃)", "18 (H₂O)", "28 (CO)"], "306 − 263 = 43. Incensole does contain an isopropyl group.", { figure: massSpec }),
    mc("massspec", "In Forensics, mass spectra are usually used to:", "Match an unknown to reference spectra of drugs, poisons or accelerants", ["Measure density", "Identify fibers by burning", "Find blood types"], "Spectra are compound fingerprints."),

    /* ---------------------- Fingerprints ---------------------- */
    mc("prints", "The most common fingerprint pattern class is:", "Loops (about 60–65%)", ["Whorls (about 30–35%)", "Arches (about 5%)", "Accidentals"], "Ulnar loops are the most common single pattern."),
    mc("prints", "How many deltas does a loop have?", "One", ["None", "Two", "Three"], "Arches have none; whorls have two or more."),
    mc("prints", "An ulnar loop opens toward the:", "Little finger", ["Thumb", "Wrist", "Fingertip"], "The ulna is on the little-finger side of the forearm."),
    mc("prints", "A whorl in which a line between the two deltas does NOT touch the inner circular ridges is a:", "Central pocket whorl", ["Plain whorl", "Double loop whorl", "Accidental whorl"], "In a plain whorl, the line touches the circles."),
    mc("prints", "A pattern made of two loops forming an S shape is a:", "Double loop whorl", ["Tented arch", "Radial loop", "Plain arch"], "It has two deltas."),
    mc("prints", "An arch with a sharp spike in the middle is a:", "Tented arch", ["Plain arch", "Radial loop", "Accidental whorl"], "Plain arches rise in a gentle wave."),
    mc("prints", "A ridge that splits into two is a:", "Bifurcation", ["Ridge ending", "Island", "Enclosure"], "One splitting into three is a trifurcation."),
    mc("prints", "A ridge that splits and then rejoins, enclosing a space, is a(n):", "Enclosure (lake)", ["Spur", "Bifurcation", "Island"], "A small enclosure is also called an eye."),
    mc("prints", "Ninhydrin develops latent prints on paper by reacting with:", "Amino acids, forming Ruhemann's purple", ["Oils, forming a brown stain", "Salt, forming silver chloride", "Water, forming a polymer"], "It works well on porous surfaces."),
    mc("prints", "Iodine fuming stains latent prints by:", "Dissolving in the oils, giving a temporary yellow-brown print", ["Reacting with amino acids to make purple", "Polymerizing on the ridges", "Reacting with salt"], "Photograph it quickly; it fades."),
    mc("prints", "Superglue (cyanoacrylate) fuming works best on:", "Non-porous surfaces like plastic, glass and metal", ["Paper", "Cardboard", "Unfinished wood"], "The vapor polymerizes on the moisture and residues in the print."),
    mc("prints", "Silver nitrate develops prints by reacting with:", "Chloride from sweat, forming silver chloride that darkens in light", ["Amino acids", "Oils", "Water only"], "Ag⁺ + Cl⁻ → AgCl."),
    mc("prints", "Powder dusting is best for:", "Smooth, non-porous surfaces", ["Paper", "Wet surfaces", "Fabric"], "Small particle reagent is used on wet surfaces."),
    mc("prints", "A print left in wet paint or soft wax is a:", "Plastic print", ["Latent print", "Patent print", "Partial print"], "Patent prints are visible prints left in blood, ink or grease; latent prints are invisible."),
    mc("prints", "A visible fingerprint left in blood is a:", "Patent print", ["Latent print", "Plastic print", "Ghost print"], "Patent prints can be photographed directly."),
    mc("prints", "Friction ridges form before birth where the:", "Dermis meets the epidermis (dermal papillae)", ["Epidermis meets the hypodermis", "Sweat glands open", "Nail bed meets the skin"], "That's why surface cuts heal with the same pattern."),
    tf("prints", "Identical twins have identical fingerprints.", false, "They share DNA but not fingerprints; ridge detail depends on conditions in the womb."),
    mc("prints", "Sweat in latent prints comes mostly from which glands?", "Eccrine glands", ["Apocrine glands", "Sebaceous glands only", "Salivary glands"], "Eccrine sweat contains water, amino acids and salts; oils come from touching the face."),
    mc("prints", "Examiners match fingerprints by comparing:", "The type and position of minutiae", ["Only the pattern class", "Ridge color", "The size of the finger"], "Pattern class alone can't individualize a print."),
    mc("prints", "The fingerprint database maintained by the FBI is called:", "NGI (Next Generation Identification), which replaced IAFIS", ["CODIS", "NIBIN", "AFIS-DNA"], "CODIS is for DNA; NIBIN is for firearms."),
    mc("prints", "In the chart pictured, which pattern class is most common in the population?", "Loops", ["Arches", "Whorls", "All are equally common"], "Loops ~60–65%, whorls ~30–35%, arches ~5%.", { figure: prints }),

    /* ---------------------- DNA ---------------------- */
    mc("dna", "The steps of each PCR cycle, in order, are:", "Denature (~95 °C), anneal primers (~55–65 °C), extend (72 °C)", ["Anneal, denature, extend", "Extend, denature, anneal", "Denature, extend, anneal"], "Taq polymerase works best at 72 °C."),
    mc("dna", "Taq polymerase is used in PCR because it:", "Survives the high denaturing temperature", ["Works only at room temperature", "Cuts DNA at specific sites", "Binds to primers"], "It comes from the hot-spring bacterium Thermus aquaticus."),
    mc("dna", "STRs are:", "Short sequences repeated a variable number of times at a locus", ["Genes for blood type", "Single-base changes", "Mitochondrial genes only"], "People differ in their repeat counts."),
    mc("dna", "How many core STR loci does CODIS use?", "20", ["13", "5", "50"], "It expanded from 13 to 20 in 2017."),
    mc("dna", "In an STR electropherogram, a person who is heterozygous at a locus shows:", "Two peaks", ["One peak", "Three peaks", "No peaks"], "A homozygote shows one taller peak."),
    mc("dna", "An electropherogram shows three or four peaks at several loci. This suggests:", "A mixture from more than one person", ["A homozygous person", "Contamination-free single source", "A mutation at every locus"], "One person can have at most two alleles per locus."),
    mc("dna", "A suspect matches a crime-scene DNA profile only if:", "Every locus matches", ["Most loci match", "At least one locus matches", "The largest peaks match"], "A single mismatch excludes the suspect (barring error)."),
    mc("dna", "In gel electrophoresis, DNA moves toward the:", "Positive electrode, with smaller fragments moving farther", ["Negative electrode, with larger fragments moving farther", "Positive electrode, with larger fragments moving farther", "Negative electrode, with smaller fragments moving farther"], "DNA's phosphate backbone is negative."),
    mc("dna", "Mitochondrial DNA is inherited from:", "The mother only", ["The father only", "Both parents equally", "The grandfather"], "It's useful for hair shafts, bones and old remains."),
    mc("dna", "Which source would NOT usually give nuclear DNA?", "A naturally shed hair shaft without a root", ["Blood", "Saliva on a cup", "Skin cells on a weapon handle"], "Shafts give mtDNA."),
    mc("dna", "Mature human red blood cells contain:", "No nucleus, so no nuclear DNA", ["Two nuclei", "Extra DNA", "Only Y-chromosome DNA"], "DNA in blood comes from white blood cells."),
    mc("dna", "Who developed DNA fingerprinting in 1984?", "Alec Jeffreys", ["Kary Mullis", "Edmond Locard", "Francis Galton"], "Mullis invented PCR."),
    mc("dna", "Y-STR testing is useful for:", "Tracing male lineages and separating male DNA from mixtures", ["Identifying the mother", "Testing hair shafts", "Typing blood"], "The Y chromosome passes father to son."),

    /* ---------------------- Glass ---------------------- */
    mc("glass", "Refractive index equals:", "Speed of light in a vacuum ÷ speed of light in the material", ["Speed in the material ÷ speed in a vacuum", "Density ÷ volume", "Angle of incidence ÷ angle of refraction"], "Light slows down more in higher-n materials."),
    mc("glass", "When a glass fragment is immersed in a liquid with the same refractive index:", "The Becke line disappears and the glass nearly vanishes", ["The Becke line gets brighter", "The glass turns black", "The glass floats"], "This is the immersion method."),
    mc("glass", "As you raise the microscope focus, the Becke line moves:", "Into the medium with the higher refractive index", ["Into the medium with the lower refractive index", "Away from both", "In a circle"], "Use it to tell whether the glass or the liquid has the higher n."),
    mc("glass", "A glass fragment has a refractive index of 1.58. It is most likely:", "Lead (crystal) glass", ["Window glass", "Headlight glass", "Fused quartz"], "Lead glass is about 1.56–1.61."),
    mc("glass", "Window and bottle glass have refractive indices of about:", "1.51–1.52", ["1.33", "1.46", "2.42"], "Headlight glass is about 1.47–1.49."),
    mc("glass", "A bullet passing through a window leaves a cone-shaped crater that is wider on the:", "Exit side", ["Entry side", "Top side", "Both sides equally"], "This tells you which direction the bullet came from."),
    mc("glass", "Two bullet holes are in a window. The cracks from hole B stop at the cracks from hole A. Which was first?", "A", ["B", "They were simultaneous", "Can't be determined"], "A later fracture stops at an existing one."),
    mc("glass", "Cracks that spread outward from the impact point like spokes are:", "Radial fractures", ["Concentric fractures", "Conchoidal fractures", "Spall cracks"], "Concentric fractures circle the impact point."),
    mc("glass", "The 3R rule says that on the edge of a radial crack, the stress lines are at right angles to the:", "Rear (the side opposite the impact)", ["Side where the force hit", "Nearest concentric crack", "Floor"], "Radial cracks, Right angles, Rear."),

    /* ---------------------- Entomology ---------------------- */
    mc("insects", "Which insects usually arrive first on a body, often within minutes?", "Blow flies (Calliphoridae)", ["Dermestid beetles", "Carrion beetles", "Cheese skippers"], "They lay eggs in wounds and natural openings."),
    mc("insects", "Dermestid (hide) beetles are typical of:", "Advanced decay and dry remains", ["The fresh stage", "The first hour after death", "Bloat only"], "They feed on dried skin and tissue."),
    mc("insects", "Rove beetles at a body are usually there to:", "Eat fly eggs and maggots", ["Eat dry skin", "Lay eggs in tissue", "Pollinate plants"], "Predators arrive after the prey."),
    mc("insects", "The oldest insect stage on a body gives a:", "Minimum postmortem interval", ["Exact time of death", "Maximum postmortem interval", "Cause of death"], "Insects could have arrived after death was delayed."),
    mc("insects", "The order of the blow fly life cycle is:", "Egg → 1st, 2nd, 3rd instar larvae → prepupa → pupa → adult", ["Egg → pupa → larva → adult", "Larva → egg → pupa → adult", "Egg → adult → larva → pupa"], "Feeding stops after the 3rd instar, when larvae wander to pupate."),
    mc("insects", "Cold weather makes maggot development:", "Slower, so a body would look 'younger' than it is if you ignored temperature", ["Faster", "Unchanged", "Stop permanently"], "That's why entomologists use accumulated degree hours."),
    mc("insects", "Accumulated degree hours (ADH) are found by:", "Summing (temperature − base threshold) over each hour", ["Multiplying temperature by days", "Adding the high and low temperatures", "Counting hours below freezing"], "Development needs a fixed amount of heat above the base temperature."),
    mc("insects", "Blow flies are generally inactive:", "At night and below about 10 °C", ["During the day", "Above 20 °C", "In sunlight"], "So eggs laid on a body found in the morning were probably laid the day before."),
    mc("insects", "The empty, hardened case left after a fly emerges is the:", "Puparium", ["Instar", "Larval skin", "Egg chorion"], "Empty puparia mean at least one full life cycle has passed."),

    /* ---------------------- Spatter ---------------------- */
    mc("spatter", "A circular bloodstain means the drop hit the surface at:", "90° (straight down)", ["0°", "45°", "30°"], "sin θ = width/length = 1 → 90°."),
    mc("spatter", "The impact angle of a bloodstain is found from:", "sin θ = width ÷ length", ["tan θ = width ÷ length", "cos θ = width ÷ length", "θ = length − width"], "The more elongated the stain, the smaller the angle."),
    mc("spatter", "The narrow tail of an elongated bloodstain points:", "In the direction the drop was traveling", ["Back toward the source", "Straight up", "Toward the floor"], "Trace the long axes backward to find the area of convergence."),
    mc("spatter", "The point in 2D where lines through several stains' long axes meet is the:", "Area of convergence", ["Area of origin", "Void", "Cast-off point"], "Adding height gives the 3D area of origin."),
    mc("spatter", "Fine mist-like spatter under 1 mm is typical of:", "High-velocity events like gunshots", ["Dripping blood", "Blunt force beating", "A swung weapon's cast-off"], "High velocity: > 30 m/s (100 ft/s)."),
    mc("spatter", "Medium-velocity spatter (drops of about 1–4 mm) is typical of:", "Beatings and stabbings", ["Gunshots", "Passive dripping", "Machinery"], "Medium velocity: about 1.5–7.5 m/s."),
    mc("spatter", "A blank area in a spatter pattern where blood should be is a:", "Void, showing something or someone blocked the spatter", ["Transfer stain", "Cast-off pattern", "Swipe"], "The missing object may have been moved."),
    mc("spatter", "Blood flung from a swinging weapon makes a:", "Cast-off pattern", ["Arterial spurt", "Void", "Expirated pattern"], "Counting the trails can estimate the minimum number of blows."),
    mc("spatter", "Blood coughed or breathed out often contains:", "Small air bubbles (expirated pattern)", ["Hair fibers", "Large clots only", "No cells"], "It can look like high-velocity mist."),
    mc("spatter", "A swipe differs from a wipe because in a swipe:", "A bloody object moves blood onto a clean surface", ["An object moves through existing wet blood", "Blood drips from above", "Blood spurts from an artery"], "In a wipe, an object disturbs blood already there."),

    /* ---------------------- Blood ---------------------- */
    mc("blood", "Blood clumps with anti-A serum but not anti-B. Its type is:", "A", ["B", "AB", "O"], "Agglutination means the antigen is present."),
    mc("blood", "Blood clumps with both anti-A and anti-B. Its type is:", "AB", ["O", "A", "B"], "It has both A and B antigens."),
    mc("blood", "Blood clumps with neither anti-A nor anti-B. Its type is:", "O", ["AB", "A", "B"], "Type O has neither antigen."),
    mc("blood", "Type O plasma contains:", "Both anti-A and anti-B antibodies", ["No antibodies", "Only anti-A", "Only anti-B"], "Type AB plasma has neither."),
    mc("blood", "Blood that clumps with anti-D (anti-Rh) serum is:", "Rh positive", ["Rh negative", "Type O", "Type AB"], "About 85% of people are Rh+."),
    mc("blood", "The most common ABO type in the U.S. is:", "O (about 45%)", ["A (about 40%)", "B (about 11%)", "AB (about 4%)"], "AB is the rarest."),
    mc("blood", "Red blood cells that are oval and have a nucleus could come from a:", "Bird", ["Human", "Dog", "Cow"], "Mammal RBCs lack nuclei; birds, reptiles, amphibians and fish have nucleated RBCs."),
    mc("blood", "Oval red blood cells WITHOUT a nucleus are found in:", "Camels and llamas", ["Humans", "Birds", "Frogs"], "They're mammals, so no nucleus, but oval in shape."),
    mc("blood", "Which animals have the largest red blood cells?", "Amphibians", ["Humans", "Goats", "Birds"], "Some salamanders have RBCs tens of micrometers across."),
    mc("blood", "The Kastle–Meyer test for blood turns:", "Pink", ["Blue", "Green", "Black"], "It uses phenolphthalin, oxidized by hydrogen peroxide with hemoglobin's help."),
    mc("blood", "Luminol detects blood by:", "Glowing (chemiluminescence) when catalyzed by the iron in hemoglobin", ["Turning pink", "Clumping red cells", "Fluorescing under red light"], "It works even on cleaned surfaces but is only presumptive."),
    mc("blood", "A precipitin test determines:", "Whether blood is human or from an animal", ["Blood type", "Time since death", "DNA profile"], "Antibodies against human proteins form a precipitate with human blood."),
    mc("blood", "Presumptive tests for blood are:", "Quick screens that can give false positives, so they need confirmation", ["Proof that blood is human", "DNA tests", "Always conclusive"], "Some plant enzymes and metals can react too."),
    mc("blood", "Who discovered the ABO blood groups?", "Karl Landsteiner", ["Alec Jeffreys", "Edmond Locard", "Mathieu Orfila"], "In 1901, earning a Nobel Prize."),

    /* ---------------------- Trace evidence ---------------------- */
    mc("trace", "Tread pattern, size and brand of a shoe are:", "Class characteristics", ["Individual characteristics", "Minutiae", "Striations"], "Class characteristics narrow the pool; cuts and wear can individualize."),
    mc("trace", "A cut in a shoe sole that shows up in a print at the scene is a(n):", "Individual characteristic", ["Class characteristic", "Transfer stain", "Void"], "It can link a print to one specific shoe."),
    mc("trace", "Footwear impressions in soil are usually cast with:", "Dental stone", ["Plaster of Paris only", "Superglue", "Silicone sealant"], "Photograph with a scale first."),
    mc("trace", "Soil color in forensic comparisons is described using a:", "Munsell color chart", ["pH scale", "Wentworth scale", "Mohs scale"], "Texture, minerals, pH and density profiles are also compared."),
    mc("trace", "Pollen is useful forensic evidence because it is:", "Tough, sticks to clothing, and often specific to a place or season", ["Easy to wash off", "The same everywhere", "Visible to the naked eye"], "This field is forensic palynology."),
    mc("trace", "Raised spiral ridges inside a gun barrel are called:", "Lands", ["Grooves", "Striations", "Breech faces"], "Grooves are the cut spaces between them."),
    mc("trace", "The number, width and twist direction of lands and grooves on a bullet are:", "Class characteristics", ["Individual characteristics", "Proof of a specific gun", "Random"], "Fine striations from imperfections are individual."),
    mc("trace", "Firearms examiners compare a scene bullet with a test-fired bullet using a:", "Comparison microscope", ["Mass spectrometer", "Gas chromatograph", "Spectrophotometer"], "It shows both side by side."),
    mc("trace", "The national database of firearm evidence images is:", "NIBIN", ["CODIS", "NGI", "IAFIS"], "Run by the ATF."),
    mc("trace", "Marks left on a cartridge casing include firing pin, breech face, extractor and:", "Ejector marks", ["Land impressions", "Rifling twist", "Muzzle marks"], "They can link casings to one gun."),
    mc("trace", "Locard's exchange principle states that:", "Every contact leaves a trace", ["DNA is unique", "Fingerprints never change", "Evidence must be photographed"], "Edmond Locard, early 1900s."),

    /* ---------------------- Casework ---------------------- */
    mc("casework", "About what fraction of the Forensics score is the written crime analysis?", "About 30%", ["About 5%", "About 50%", "About 75%"], "It's also the tiebreaker."),
    mc("casework", "A strong crime analysis must include:", "Who did it, the evidence against them, and why each other suspect is eliminated", ["Only the culprit's name", "Only a list of tests run", "A drawing of the scene"], "Eliminating every other suspect is often where points are lost."),
    mc("casework", "Chain of custody is:", "A documented record of everyone who handled the evidence", ["The order the crimes happened", "A list of suspects", "A type of fingerprint"], "Breaks in it can make evidence inadmissible."),
    mc("casework", "Physical evidence that matches a suspect only by class characteristics:", "Supports a link but doesn't prove the suspect was there", ["Proves guilt", "Is useless", "Identifies a single person"], "Combine several pieces of evidence."),
    mc("casework", "What eye protection is required in Forensics?", "Category C chemical splash goggles", ["Safety glasses (B)", "None", "A face shield only"], "Plus an apron or lab coat and skin covered neck to wrists to toes."),
    mc("casework", "Forensics allows each competitor a Class III calculator. That means:", "Any stand-alone calculator, including programmable and graphing models", ["Only a four-function calculator", "Only a non-programmable, non-graphing calculator", "A calculator app on a phone or laptop"], "Class I is non-programmable and non-graphing, Class II is non-graphing, Class III allows programmable or graphing calculators. All must be stand-alone devices."),
    mc("casework", "Contaminating a sample is best avoided by:", "Using a clean scoop and well for every test", ["Reusing droppers to save time", "Mixing samples to save reagent", "Testing everything in one test tube"], "Cross-contamination can flip a result."),
    mc("casework", "If two suspects' powders match the scene, the analysis should:", "Use other evidence (fibers, prints, DNA, motive) to separate them", ["Pick one at random", "Accuse both without explanation", "Ignore the powder"], "Weigh all the evidence together."),
  ],
  generators: [
    gen("powders", "unknown", "Identify the powder", (rand) => {
      const target = pick(rand, POWDERS);
      const order = shuffle([0, 1, 2, 3, 4, 5, 6], rand);
      const shown: number[] = [];
      let pool = POWDERS;
      for (const t of order) {
        if (pool.length === 1 && shown.length >= 3) break;
        shown.push(t);
        pool = pool.filter((p) => p[t + 1] === target[t + 1]);
      }
      shown.sort((a, b) => a - b);
      const score = (p: Powder) => shown.filter((t) => p[t + 1] === target[t + 1]).length;
      const others = POWDERS.filter((p) => p !== target).sort((a, b) => score(b) - score(a) || (rand() < 0.5 ? -1 : 1));
      return {
        prompt: "An unknown white powder from the crime scene gives the test results in the table. What is it?",
        table: { head: ["Test", "Result"], rows: shown.map((t) => [TESTS[t]!, target[t + 1]!]) },
        answer: target[0],
        distractors: others.slice(0, 3).map((p) => p[0]),
        explanation: `${target[0]}: ${shown.map((t) => `${TESTS[t]} → ${target[t + 1]}`).join("; ")}. ${others[0]![0]} differs: ${shown.filter((t) => others[0]![t + 1] !== target[t + 1]).map((t) => `${TESTS[t]} would be "${others[0]![t + 1]}"`).join("; ")}.`,
      };
    }),
    gen("powders", "distinguish", "Choose a distinguishing test", (rand) => {
      for (;;) {
        const [a, b] = sample(rand, POWDERS, 2) as [Powder, Powder];
        const diff = [0, 1, 2, 3, 4, 5, 6].filter((t) => a[t + 1] !== b[t + 1] && !(t === 0 && a[1]!.startsWith("Soluble") && b[1]!.startsWith("Soluble")));
        const same = [0, 1, 2, 3, 4, 5, 6].filter((t) => a[t + 1] === b[t + 1]);
        if (diff.length < 1 || same.length < 3) continue;
        const t = pick(rand, diff);
        return {
          prompt: `Which test would distinguish ${a[0].toLowerCase()} from ${b[0].toLowerCase()}?`,
          answer: TEST_NAME[t]!,
          distractors: sample(rand, same, 3).map((s) => TEST_NAME[s]!),
          explanation: `${TEST_NAME[t]}: ${a[0]} → ${a[t + 1]}; ${b[0]} → ${b[t + 1]}. The other tests give the same result for both (${sample(rand, same, 2).map((s) => `${TESTS[s]}: ${a[s + 1]}`).join("; ")}).`,
        };
      }
    }),
    gen("chroma", "rf", "Rf values", (rand) => {
      if (rand() < 0.5) {
        const front = pick(rand, [6, 7.5, 8, 9, 10, 12]);
        const spot = round(front * (0.15 + rand() * 0.75), 1);
        return { prompt: `The solvent front moved ${front} cm from the origin, and a ${pick(rand, ["blue", "red", "yellow", "purple", "green"])} spot moved ${spot} cm. What is its Rf?`, value: round(spot / front, 2), tol: 0.03, format: (x) => x.toFixed(2), distractors: [front / spot > 9 ? 0.95 : front / spot, (front - spot) / front, spot / 10], explanation: `Rf = spot distance ÷ solvent front distance = ${spot}/${front} = ${(spot / front).toFixed(2)}.` };
      }
      const front = pick(rand, [8, 9, 10]);
      const inks = sample(rand, [0, 1, 2, 3, 4, 5], int(rand, 1, 2));
      const lane = inks;
      const d = pick(rand, lane);
      const dye = DYES[d]!;
      const dist = dye.rf * front;
      return {
        prompt: `In the chromatogram, what is the Rf of the ${dye.n} spot? Measure from the origin with the ruler.`,
        figure: { svg: chromatogram([lane], front, true, ["Sample"]), alt: `Paper chromatogram with a centimeter ruler. Origin at 0 cm; solvent front at ${front} cm. Spots: ${lane.map((k) => `${DYES[k]!.n} at ${round(DYES[k]!.rf * front, 1)} cm`).join(", ")}.` },
        value: dye.rf,
        tol: 0.04,
        format: (x) => x.toFixed(2),
        distractors: [round(dist, 1) / 10 === dye.rf ? dye.rf + 0.1 : round(dist, 1) / 10, 1 - dye.rf, Math.min(0.99, dye.rf + 0.15)],
        explanation: `The ${dye.n} spot is about ${round(dist, 1)} cm from the origin and the front is at ${front} cm: Rf = ${round(dist, 1)}/${front} ≈ ${dye.rf.toFixed(2)}.`,
      };
    }),
    gen("chroma", "inkmatch", "Match the ink", (rand) => {
      const n = int(rand, 3, 4);
      const base = sample(rand, [0, 1, 2, 3, 4, 5], int(rand, 2, 3));
      const culprit = int(rand, 1, n);
      const lanes: number[][] = [base];
      for (let s = 1; s <= n; s++) {
        if (s === culprit) { lanes.push(base); continue; }
        let v: number[];
        do {
          const mode = int(rand, 0, 2);
          const extra = [0, 1, 2, 3, 4, 5].filter((k) => !base.includes(k));
          if (mode === 0 && base.length > 1) v = base.filter((k) => k !== pick(rand, base));
          else if (mode === 1 && extra.length) v = [...base, pick(rand, extra)];
          else v = base.map((k) => (k === base[0] && extra.length ? pick(rand, extra) : k));
        } while (lanes.some((l) => [...l].sort().join() === [...v].sort().join()));
        lanes.push(v);
      }
      const labels = LANE_NAMES.slice(0, n + 1);
      return {
        prompt: `Ink from a ransom note (Scene) and pens taken from ${n} suspects were run on the same chromatography paper. Whose pen matches the note?`,
        figure: { svg: chromatogram(lanes, 9, false, labels), alt: `Chromatogram, ${n + 1} lanes. ${lanes.map((l, i) => `${labels[i]}: ${l.map((k) => `${DYES[k]!.n} spot (Rf ${DYES[k]!.rf})`).join(", ")}`).join(". ")}.` },
        answer: `Suspect ${culprit}`,
        distractors: [...Array.from({ length: n }, (_, i) => `Suspect ${i + 1}`).filter((s) => s !== `Suspect ${culprit}`), "None of the suspects"].slice(0, 3),
        explanation: `Only Suspect ${culprit}'s ink separates into exactly the same spots at the same heights as the scene ink (${base.map((k) => DYES[k]!.n).join(", ")}). Each other pen is missing a spot or has an extra or different one.`,
      };
    }),
    gen("spatter", "angle", "Impact angle & height of origin", (rand) => {
      const w = pick(rand, [2, 2.5, 3, 3.5, 4, 5, 6]);
      const r = pick(rand, [0.26, 0.34, 0.42, 0.5, 0.64, 0.71, 0.87]);
      const L = round(w / r, 1);
      const th = (Math.asin(w / L) * 180) / Math.PI;
      if (rand() < 0.55) return { prompt: `A bloodstain is ${w} mm wide and ${L} mm long. What was its impact angle?`, value: th, unit: "°", tol: 0.02, distractors: [(Math.acos(w / L) * 180) / Math.PI, (Math.atan(w / L) * 180) / Math.PI, (w / L) * 90], explanation: `sin θ = width/length = ${w}/${L} = ${sigfig(w / L, 3)} → θ = sin⁻¹(${sigfig(w / L, 3)}) = ${sigfig(th, 3)}°.` };
      const dist = pick(rand, [40, 60, 75, 90, 120, 150]);
      const h = dist * Math.tan((th * Math.PI) / 180);
      return { prompt: `A bloodstain ${w} mm wide and ${L} mm long lies ${dist} cm from the area of convergence. Assuming a straight-line path, how high above the floor was the blood source?`, value: h, unit: "cm", tol: 0.03, distractors: [dist * Math.sin((th * Math.PI) / 180), dist / Math.tan((th * Math.PI) / 180), dist * (w / L)], explanation: `θ = sin⁻¹(${w}/${L}) = ${sigfig(th, 3)}°. Height = distance × tan θ = ${dist} × tan ${sigfig(th, 3)}° = ${sigfig(h, 3)} cm.` };
    }),
    gen("polymers", "density", "Identify a plastic by density", (rand) => {
      const p = pick(rand, PLASTICS);
      const others = PLASTICS.filter((q) => q !== p).map((q) => q.n);
      if (rand() < 0.5) {
        const d = round(p.d[0] + rand() * (p.d[1] - p.d[0]), 3);
        const V = pick(rand, [1.5, 2, 2.5, 3, 4, 5]);
        const m = round(d * V, 2);
        return { prompt: `A plastic chip has a mass of ${m.toFixed(2)} g. Dropped into a graduated cylinder, it raises the water level by ${V} mL (pushed under with a needle). Which plastic is it most likely?`, answer: p.n, distractors: shuffle(others, rand).slice(0, 3), explanation: `Density = ${m.toFixed(2)} g ÷ ${V} mL = ${(m / V).toFixed(2)} g/cm³, matching ${p.n} (${p.d[0]}–${p.d[1]}).` };
      }
      const sols = [0.94, 1.0, 1.1, 1.25];
      if (p.d[1] < 0.94) return { prompt: "A plastic chip floats in an alcohol–water solution of density 0.93 g/mL and is stiff enough to bend back and forth as a hinge. Which plastic is it most likely?", answer: p.n, distractors: [LDPE.replace(" (", " (soft film, ").replace("soft film, low", "low"), PLASTICS[1]!.n, PLASTICS[2]!.n], explanation: "Only PP (≈ 0.90–0.91) and LDPE (≈ 0.92–0.93) float in 0.93; PP is the stiff, hinge-friendly one, while LDPE is soft and flexible." };
      const rows = sols.map((s) => [`${s.toFixed(2)} g/mL`, p.d[0] > s ? "Sinks" : "Floats"]);
      return {
        prompt: "A plastic chip is placed in solutions of known density. Which plastic is it most likely?",
        table: { head: ["Solution", "Result"], rows },
        answer: p.n,
        distractors: shuffle([...others.filter((n) => n !== PLASTICS[0]!.n), LDPE, ...(p.n.startsWith("PETE") ? [] : [PVC])], rand).slice(0, 3),
        explanation: `It sinks in ${sols.filter((s) => p.d[0] > s).map((s) => s.toFixed(2)).join(", ") || "none"} and floats in ${sols.filter((s) => p.d[0] < s).map((s) => s.toFixed(2)).join(", ") || "none"}, so its density is ${p.d[0] > 1.25 ? "above 1.25" : `between ${[...sols].reverse().find((s) => s < p.d[0])} and ${sols.find((s) => s > p.d[0])}`} g/cm³: ${p.n} (${p.d[0]}–${p.d[1]}).${p.n.startsWith("PETE") ? " PVC is dense too; a Beilstein test would separate them." : ""}`,
      };
    }),
    gen("dna", "strmatch", "STR profile matching", (rand) => {
      const loci = sample(rand, LOCI, int(rand, 4, 6));
      const n = int(rand, 3, 4);
      const culprit = int(rand, 1, n);
      const scene = loci.map(([, lo, hi]) => [int(rand, lo, hi), int(rand, lo, hi)] as const);
      const people = Array.from({ length: n }, (_, s) => {
        if (s + 1 === culprit) return scene;
        const prof = scene.map((g) => [...g] as [number, number]);
        const k = int(rand, 0, loci.length - 1);
        const [, lo, hi] = loci[k]!;
        let alt: [number, number];
        do alt = [int(rand, lo, hi), prof[k]![rand() < 0.5 ? 0 : 1]]; while (gt(...alt) === gt(...prof[k]!));
        prof[k] = alt;
        return prof;
      });
      const rows = loci.map(([name], i) => [name, gt(...scene[i]!), ...people.map((p) => gt(...p[i]!))]);
      const miss = people.map((p, s) => loci.findIndex((_, i) => gt(...p[i]!) !== gt(...scene[i]!)) + (s + 1 === culprit ? -100 : 0));
      return {
        prompt: "The table shows STR genotypes (repeat numbers) from blood at the scene and from each suspect. Which suspect could be the source?",
        table: { head: ["Locus", "Scene", ...Array.from({ length: n }, (_, s) => `Suspect ${s + 1}`)], rows },
        answer: `Suspect ${culprit}`,
        distractors: [...Array.from({ length: n }, (_, s) => `Suspect ${s + 1}`).filter((x) => x !== `Suspect ${culprit}`), "None of them"].slice(0, 3),
        explanation: `Suspect ${culprit} matches at every locus. ${people.map((_, s) => (s + 1 === culprit ? "" : `Suspect ${s + 1} is excluded at ${loci[miss[s]!]![0]}.`)).filter(Boolean).join(" ")} A single mismatching locus excludes a person.`,
      };
    }),
    gen("dna", "rmp", "Random match probability", (rand) => {
      const loci = sample(rand, LOCI, 3);
      const freqs = [0.05, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3];
      let p = 1;
      const rows = loci.map(([name, lo, hi]) => {
        const homo = rand() < 0.3;
        const a = int(rand, lo, hi - 1);
        const b = homo ? a : int(rand, a + 1, hi);
        const fa = pick(rand, freqs);
        const fb = homo ? fa : pick(rand, freqs);
        const g = homo ? fa * fa : 2 * fa * fb;
        p *= g;
        return [name, gt(a, b), homo ? `${a}: ${fa}` : `${a}: ${fa}; ${b}: ${fb}`];
      });
      const noTwo = rows.reduce((acc, r) => {
        const f = String(r[2]).match(/: ([\d.]+)/g)!.map((s) => Number(s.slice(2)));
        return acc * (f.length === 1 ? f[0]! * f[0]! : f[0]! * f[1]!);
      }, 1);
      return {
        prompt: "Using the product rule (heterozygote 2pq, homozygote p²), what is the random match probability for this three-locus profile?",
        table: { head: ["Locus", "Genotype", "Allele frequencies"], rows },
        value: p,
        tol: 0.02,
        distractors: [noTwo, p * 100, rows.length === 3 ? p ** (1 / 3) : p / 2],
        explanation: `Multiply the genotype frequencies: ${rows.map((r) => { const f = String(r[2]).match(/: ([\d.]+)/g)!.map((s) => Number(s.slice(2))); return f.length === 1 ? `${f[0]}²` : `2(${f[0]})(${f[1]})`; }).join(" × ")} = ${sigfig(p, 3)} (about 1 in ${sigfig(1 / p, 2)}).`,
      };
    }, 2),
    gen("blood", "typing", "Blood typing results", (rand) => {
      const t = pick(rand, ["A", "B", "AB", "O"]);
      const rh = rand() < 0.75;
      const clumpA = t === "A" || t === "AB";
      const clumpB = t === "B" || t === "AB";
      const ans = `${t}${rh ? "+" : "−"}`;
      const all = ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"].filter((x) => x !== ans);
      const flipD = `${t}${rh ? "−" : "+"}`;
      return {
        prompt: `A blood sample from the ${pick(rand, ["kitchen floor", "door handle", "suspect's sleeve", "broken window", "car seat"])} is tested with antisera. What is its blood type?`,
        table: { head: ["Anti-A", "Anti-B", "Anti-D (Rh)"], rows: [[clumpA ? "Clumps" : "No clumping", clumpB ? "Clumps" : "No clumping", rh ? "Clumps" : "No clumping"]] },
        answer: ans,
        distractors: [flipD, ...shuffle(all.filter((x) => x !== flipD), rand).slice(0, 2)],
        explanation: `Clumping means the antigen is present: ${clumpA ? "A antigen present" : "no A antigen"}, ${clumpB ? "B antigen present" : "no B antigen"}, ${rh ? "Rh (D) present" : "no Rh (D)"} → ${ans}.`,
      };
    }),
    gen("blood", "paternity", "ABO paternity exclusion", (rand) => {
      for (;;) {
        const m = pick(rand, ["A", "B", "AB", "O"]);
        const c = pick(rand, ["A", "B", "AB", "O"]);
        const can = possibleFathers(m, c);
        if (can.length === 0) continue;
        if (can.length === 3) {
          const no = ["A", "B", "AB", "O"].find((t) => !can.includes(t))!;
          return { prompt: `${pick(rand, CASES)} a mother has type ${m} blood and her child has type ${c}. Which man could NOT be the father, based on ABO type alone?`, answer: `A man with type ${no}`, distractors: can.map((t) => `A man with type ${t}`), explanation: `The child's alleles come one from each parent. Mother (${GENOS[m]!.join(" or ")}) and child (${GENOS[c]!.join(" or ")}): the father must supply an allele that fits. Types ${can.join(", ")} can; type ${no} cannot. ABO can exclude a man but never prove paternity.` };
        }
        if (can.length === 1) {
          const yes = can[0]!;
          return { prompt: `${pick(rand, CASES)} a mother has type ${m} blood and her child has type ${c}. Based on ABO type alone, which man could be the father?`, answer: `A man with type ${yes}`, distractors: ["A", "B", "AB", "O"].filter((t) => t !== yes).map((t) => `A man with type ${t}`), explanation: `Mother ${GENOS[m]!.join(" or ")}; child ${GENOS[c]!.join(" or ")}. Only a type ${yes} father can supply the needed allele.` };
        }
      }
    }, 2),
    gen("insects", "adh", "Degree hours & minimum PMI", (rand) => {
      const base = 10;
      if (rand() < 0.5) {
        const T = pick(rand, [16, 18, 20, 22, 24, 25, 28]);
        const need = pick(rand, [1200, 1500, 1800, 2400, 3000, 3600]);
        const h = need / (T - base);
        return { prompt: `A blow fly species needs ${need} accumulated degree hours (ADH) above ${base} °C to reach the 3rd instar. Maggots at that stage are found on a body kept at a steady ${T} °C. What is the minimum time since the eggs were laid?`, value: h / 24, unit: "days", tol: 0.02, distractors: [need / T / 24, h, need / (T + base) / 24], explanation: `Each hour adds ${T} − ${base} = ${T - base} degree hours. ${need} ÷ ${T - base} = ${sigfig(h, 3)} hours = ${sigfig(h / 24, 3)} days.` };
      }
      const temps = Array.from({ length: 6 }, () => pick(rand, [14, 16, 18, 20, 22, 24, 26]));
      const add = temps.map((t) => t - base);
      const k = int(rand, 3, 5);
      const need = add.slice(0, k).reduce((a, b) => a + b, 0) - Math.floor(add[k - 1]! / 2);
      return {
        prompt: `Larvae of a fly that needs ${need} accumulated degree days (ADD, base ${base} °C) to reach the stage found were collected from a body. Daily mean temperatures before discovery are in the table (Day 1 = day the eggs were laid). On which day was that stage first reached?`,
        table: { head: ["Day", ...temps.map((_, i) => String(i + 1))], rows: [["Mean temp (°C)", ...temps]] },
        answer: `Day ${k}`,
        distractors: [k + 1, k - 1, k === 3 ? 6 : k - 2].map((d) => `Day ${d}`),
        explanation: `Daily degree days = mean − ${base}: ${add.join(", ")}. Running total: ${add.map((_, i) => add.slice(0, i + 1).reduce((a, b) => a + b, 0)).join(", ")}. The total first reaches ${need} on Day ${k}.`,
      };
    }),
    gen("massspec", "fragment", "Mass spectrum fragments", (rand) => {
      const losses: [number, string][] = [[15, "CH₃ (methyl)"], [17, "OH (hydroxyl)"], [18, "H₂O (water)"], [29, "C₂H₅ (ethyl) or CHO"], [31, "OCH₃ (methoxy)"], [45, "COOH (carboxyl)"], [77, "C₆H₅ (phenyl)"]];
      if (rand() < 0.75) {
        const [loss, grp] = pick(rand, losses);
        const M = pick(rand, [88, 102, 116, 122, 136, 150, 164, 180]);
        return { prompt: `A compound's molecular ion peak is at m/z ${M}, and a strong peak appears at m/z ${M - loss}. What was most likely lost?`, answer: `${grp}, mass ${loss}`, distractors: shuffle(losses.filter((l) => l[0] !== loss), rand).slice(0, 3).map(([l, g]) => `${g}, mass ${l}`), explanation: `${M} − ${M - loss} = ${loss}, the mass of ${grp}.` };
      }
      const hal = pick(rand, ["Cl", "Br"] as const);
      const M = hal === "Cl" ? pick(rand, [78, 92, 112, 126]) : pick(rand, [108, 122, 156, 170]);
      return { prompt: `A spectrum has a molecular ion at m/z ${M} and a peak at m/z ${M + 2} ${hal === "Cl" ? "about one-third as tall" : "about the same height"}. The compound most likely contains:`, answer: hal === "Cl" ? "One chlorine atom" : "One bromine atom", distractors: hal === "Cl" ? ["One bromine atom", "Two bromine atoms", "One nitrogen atom"] : ["One chlorine atom", "Two chlorine atoms", "One sulfur atom"], explanation: hal === "Cl" ? "³⁵Cl : ³⁷Cl ≈ 3 : 1 gives M : M+2 ≈ 3 : 1." : "⁷⁹Br : ⁸¹Br ≈ 1 : 1 gives M and M+2 of nearly equal height." };
    }, 2),
    gen("dna", "pcr", "PCR copies", (rand) => {
      const start = pick(rand, [1, 2, 5, 10, 50, 100]);
      const n = pick(rand, [10, 15, 20, 25, 30]);
      if (rand() < 0.6) return { prompt: `PCR starts with ${start} cop${start === 1 ? "y" : "ies"} of a target sequence. Assuming perfect doubling, how many copies are there after ${n} cycles?`, value: start * 2 ** n, distractors: [start * 2 * n, start * n ** 2, start * 2 ** (n - 1)], explanation: `Copies = start × 2ⁿ = ${start} × 2^${n} = ${sigfig(start * 2 ** n, 3)}.` };
      const target = pick(rand, [1e6, 1e8, 1e9]);
      const c = Math.ceil(Math.log2(target / start));
      return { prompt: `Starting with ${start} cop${start === 1 ? "y" : "ies"}, what is the minimum number of perfect PCR cycles needed to reach at least ${sigfig(target, 1)} copies?`, value: c, unit: "cycles", tol: 0.001, distractors: [c - 1, c + 1, Math.round(target / start / 1e6) || c + 3], explanation: `Need ${start} × 2ⁿ ≥ ${sigfig(target, 1)} → n ≥ log₂(${sigfig(target / start, 3)}) = ${sigfig(Math.log2(target / start), 3)}, so ${c} cycles.` };
    }),
    gen("hair", "medulla", "Medullary index", (rand) => {
      const hair = pick(rand, [60, 72, 80, 90, 100, 120]);
      const r = pick(rand, [0.1, 0.15, 0.2, 0.25, 0.55, 0.6, 0.7, 0.8]);
      const med = Math.round(hair * r);
      const idx = med / hair;
      return { prompt: `Under the microscope, a hair is ${hair} µm wide and its medulla is ${med} µm wide. What is the medullary index, and is the hair more likely human or animal?`, value: round(idx, 2), tol: 0.03, format: (x) => `${x.toFixed(2)} (${x < 1 / 3 ? "human" : x >= 0.5 ? "animal" : "unclear"})`, distractors: [hair / med > 3 ? (idx < 0.33 ? 0.6 : 0.2) : hair / med, idx < 0.33 ? idx + 0.4 : idx - 0.4, 1 - idx], explanation: `Index = ${med}/${hair} = ${idx.toFixed(2)}. Human hairs are under 1/3; most animal hairs are 1/2 or more, so this is likely ${idx < 1 / 3 ? "human" : "animal"}.` };
    }),
    gen("glass", "glassid", "Glass by refractive index", (rand) => {
      const types: [string, number, number][] = [["Fused quartz (vitreous silica)", 1.458, 1.458], ["Headlight glass", 1.47, 1.49], ["Window or bottle glass", 1.51, 1.52], ["Lead (crystal) glass", 1.56, 1.61]];
      if (rand() < 0.5) {
        const [name, lo, hi] = pick(rand, types);
        const n = round(lo + rand() * (hi - lo), 3);
        return { prompt: `A glass fragment's Becke line disappears in a liquid with refractive index ${n.toFixed(3)}. The glass is most likely:`, answer: name, distractors: types.filter((t) => t[0] !== name).map((t) => t[0]), explanation: `When the Becke line vanishes, n(glass) = n(liquid) = ${n.toFixed(3)}, which fits ${name.toLowerCase()} (${lo === hi ? lo : `${lo}–${hi}`}).` };
      }
      const g = pick(rand, [1.47, 1.48, 1.515, 1.52, 1.58]);
      const liq = pick(rand, [1.46, 1.5, 1.53, 1.55, 1.6].filter((x) => Math.abs(x - g) > 0.005));
      const into = g > liq ? "Into the glass" : "Into the liquid";
      return { prompt: `A glass fragment (n = ${g}) is mounted in oil with n = ${liq}. As you raise the focus, which way does the Becke line move?`, answer: into, distractors: [g > liq ? "Into the liquid" : "Into the glass", "It disappears", "It stays on the edge"], explanation: `The Becke line moves into the higher-index medium when the focus is raised: ${g > liq ? `glass (${g}) > oil (${liq})` : `oil (${liq}) > glass (${g})`}.` };
    }),
  ],
});
