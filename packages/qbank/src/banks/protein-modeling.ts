// Protein Modeling, 2027 Division C: influenza hemagglutinin, PDB 3UBE chain A residues 153–252.
// Structure facts below come from the 3UBE PDB file itself (SEQRES/ATOM, HELIX, SHEET, SSBOND records and
// ligand contacts measured within 4 Å). 3UBE numbers HA1 in the H3 scheme (note insertion codes like 133A).
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, shuffle } from "../rng.ts";
import { sigfig } from "../format.ts";

const levels = { src: "/guides/pm-levels.png", alt: "Diagram of the four levels of protein structure stacked vertically: Primary (a chain of amino acid names from N-terminus to C-terminus), Secondary (a β-sheet of three strands and an α-helix), Tertiary (highlighted: one folded chain with blue β-sheets and red helices), and Quaternary (three identical folded monomers assembled together).", credit: "Thomas Shafee, Wikimedia Commons (CC BY 4.0)" };
const flu = { src: "/guides/pm-influenza.png", alt: "Diagram of an influenza virion. Spikes labeled hemagglutinin (HA) and neuraminidase (NA) stud the envelope; matrix proteins M1 and M2 sit in the membrane; inside are eight colored gene segments labeled PB2, PB1, PA, HA, NP, NA, M and NS, and a viral ribonucleoprotein complex with polymerase subunits and nucleoprotein.", credit: "Mostafa et al., Viruses 2018 (CC BY 4.0)" };

/** Chain A residues 153–252 of 3UBE, read from the file's α-carbons. */
const SEQ = "WLVKKGNSYPKLSKSYINDKGKEVLVLWGIHHPSTSADQQSLYQNADTYVFVCSSRYSKKFKPEIAICPKVRDQEGRMNYYWTLVEPGDKITFEATGNLV";
const START = 153;
const HELICES: [number, number][] = [[187, 196]];
const STRANDS: [number, number][] = [[151, 153], [164, 169], [175, 184], [202, 205], [210, 213], [229, 237], [242, 247], [251, 254]];
const ssOf = (n: number) => (HELICES.some(([a, b]) => n >= a && n <= b) ? "α-helix" : STRANDS.some(([a, b]) => n >= a && n <= b) ? "β-strand" : "Loop (coil)");

const AA: Record<string, [three: string, name: string, cls: "hydrophobic" | "polar" | "acidic" | "basic" | "cysteine"]> = {
  A: ["Ala", "Alanine", "hydrophobic"], V: ["Val", "Valine", "hydrophobic"], L: ["Leu", "Leucine", "hydrophobic"], I: ["Ile", "Isoleucine", "hydrophobic"],
  P: ["Pro", "Proline", "hydrophobic"], F: ["Phe", "Phenylalanine", "hydrophobic"], M: ["Met", "Methionine", "hydrophobic"], W: ["Trp", "Tryptophan", "hydrophobic"],
  G: ["Gly", "Glycine", "hydrophobic"], S: ["Ser", "Serine", "polar"], T: ["Thr", "Threonine", "polar"], N: ["Asn", "Asparagine", "polar"], Q: ["Gln", "Glutamine", "polar"],
  Y: ["Tyr", "Tyrosine", "polar"], D: ["Asp", "Aspartate (aspartic acid)", "acidic"], E: ["Glu", "Glutamate (glutamic acid)", "acidic"], K: ["Lys", "Lysine", "basic"],
  R: ["Arg", "Arginine", "basic"], H: ["His", "Histidine", "basic"], C: ["Cys", "Cysteine", "cysteine"],
};
const COLOR: Record<string, string> = { hydrophobic: "Yellow (hydrophobic)", polar: "White (hydrophilic)", acidic: "Red (acidic)", basic: "Blue (basic)", cysteine: "Green (cysteine)" };
/** Unambiguous letters for color questions (Gly and Tyr are classified differently in different schemes). */
const CLEAR = "AVLIPFMWSTNQDEKRHC";

export default defineBank({
  event: "protein-modeling",
  name: "Protein Modeling",
  blurb: "Protein structure and folding, amino acids, influenza hemagglutinin (PDB 3UBE, residues 153–252), the physical model and JUDE visualization.",
  topics: [
    { slug: "aminoacids", group: "Protein structure", label: "Amino acids" },
    { slug: "levels", group: "Protein structure", label: "Levels of structure" },
    { slug: "folding", group: "Protein structure", label: "Folding forces & stability" },
    { slug: "flu", group: "Hemagglutinin", label: "Influenza & infection" },
    { slug: "ha", group: "Hemagglutinin", label: "HA structure & receptor binding", level: 2 },
    { slug: "fragment", group: "Hemagglutinin", label: "The 3UBE 153–252 fragment", level: 2 },
    { slug: "model", group: "Model & tools", label: "Building the model & legend" },
    { slug: "jude", group: "Model & tools", label: "JUDE / Jmol visualization" },
  ],
  questions: [
    /* ---------------------- Amino acids ---------------------- */
    mc("aminoacids", "Every amino acid has an amino group, a carboxyl group, a hydrogen and an R group attached to the:", "Alpha carbon", ["Beta carbon", "Carbonyl carbon", "Nitrogen"], "The R group (side chain) determines its chemistry."),
    mc("aminoacids", "Which two amino acids are acidic (negatively charged at pH 7)?", "Aspartate (D) and glutamate (E)", ["Lysine (K) and arginine (R)", "Serine (S) and threonine (T)", "Asparagine (N) and glutamine (Q)"], "Red on the model."),
    mc("aminoacids", "Which amino acids are basic (positively charged or able to be)?", "Lysine (K), arginine (R) and histidine (H)", ["Aspartate and glutamate", "Leucine and isoleucine", "Serine and cysteine"], "Blue on the model."),
    mc("aminoacids", "The one-letter code W stands for:", "Tryptophan", ["Tyrosine", "Valine", "Glutamine"], "Y is tyrosine; Q is glutamine."),
    mc("aminoacids", "The one-letter code Q stands for:", "Glutamine", ["Glutamate", "Lysine", "Asparagine"], "E is glutamate; N is asparagine."),
    mc("aminoacids", "The one-letter code K stands for:", "Lysine", ["Potassium", "Leucine", "Cysteine"], "L is leucine."),
    mc("aminoacids", "The one-letter code F stands for:", "Phenylalanine", ["Phosphoserine", "Fluorine", "Tyrosine"], "\"F\" from its \"Ph\" sound."),
    mc("aminoacids", "Which amino acid has a side chain that is just a hydrogen atom?", "Glycine", ["Alanine", "Proline", "Serine"], "It's the most flexible residue and isn't chiral."),
    mc("aminoacids", "Which amino acid's side chain bonds back to its own backbone nitrogen, making a rigid ring that breaks helices?", "Proline", ["Glycine", "Tryptophan", "Histidine"], "Proline is often found in turns and loops."),
    mc("aminoacids", "Which amino acid contains a thiol (–SH) group that can form disulfide bonds?", "Cysteine", ["Methionine", "Serine", "Threonine"], "Methionine has sulfur too, but as a thioether that can't form disulfides."),
    mc("aminoacids", "Which amino acid's side chain has a pKa near 6, so its charge changes near physiological pH?", "Histidine", ["Lysine", "Arginine", "Aspartate"], "That makes it common in enzyme active sites."),
    mc("aminoacids", "Which amino acid has the largest side chain?", "Tryptophan", ["Glycine", "Alanine", "Serine"], "Its indole ring system has two fused rings."),
    mc("aminoacids", "On the 3D Molecular Designs color scheme, hydrophobic side chains are colored:", "Yellow", ["Blue", "Red", "White"], "Hydrophilic white, acidic red, basic blue, cysteine green."),
    mc("aminoacids", "Where do hydrophobic side chains usually sit in a folded, water-soluble protein?", "Buried in the core, away from water", ["On the surface, touching water", "Only in the N-terminus", "Only in loops"], "Charged and polar side chains tend to face the water."),
    mc("aminoacids", "Asparagine and glutamine differ from aspartate and glutamate in that they have:", "Amide groups instead of carboxylic acid groups, so they are polar but uncharged", ["Extra carbons only", "Positive charges", "Sulfur atoms"], "N and Q are polar; D and E are acidic."),
    mc("aminoacids", "Which amino acids are aromatic?", "Phenylalanine, tyrosine and tryptophan", ["Alanine, valine and leucine", "Lysine, arginine and histidine only", "Serine, threonine and cysteine"], "Histidine's imidazole ring is aromatic too."),

    /* ---------------------- Levels ---------------------- */
    mc("levels", "The primary structure of a protein is:", "Its amino acid sequence, held by peptide bonds", ["Its α-helices and β-sheets", "Its overall 3D shape", "How its subunits assemble"], "Written from the N-terminus to the C-terminus."),
    mc("levels", "Secondary structure is stabilized mainly by:", "Hydrogen bonds between backbone C=O and N–H groups", ["Disulfide bonds", "Peptide bonds", "Ionic bonds between side chains"], "Side chains aren't needed for the basic H-bond pattern."),
    mc("levels", "In an α-helix, each backbone C=O hydrogen-bonds to the N–H of the residue:", "Four residues later (i to i + 4)", ["Next to it (i + 1)", "Two later (i + 2)", "Ten later (i + 10)"], "That's what makes the helix compact."),
    mc("levels", "An α-helix has how many residues per turn?", "3.6", ["2", "10", "1"], "The rise is about 0.15 nm per residue, or ~0.54 nm per turn."),
    mc("levels", "Natural α-helices are:", "Right-handed", ["Left-handed", "Either equally often", "Flat"], "L-amino acids favor the right-handed helix."),
    mc("levels", "In a β-sheet, the side chains:", "Alternate above and below the sheet", ["All point the same direction", "Point into the center of a helix", "Are absent"], "Each strand is extended and pleated."),
    mc("levels", "β-strands that run in opposite directions form a(n):", "Antiparallel β-sheet", ["Parallel β-sheet", "α-helix", "Random coil"], "Antiparallel sheets have more nearly straight hydrogen bonds."),
    mc("levels", "Tertiary structure is:", "The overall 3D fold of a single polypeptide chain", ["The amino acid sequence", "Local helices and sheets", "The assembly of several chains"], "Held by side-chain interactions.", { figure: levels }),
    mc("levels", "Hemagglutinin's quaternary structure is a:", "Trimer of HA1–HA2 monomers", ["Monomer", "Dimer", "Tetramer"], "Three identical units form the spike."),
    mc("levels", "The backbone can rotate freely around which bonds?", "The φ (N–Cα) and ψ (Cα–C) bonds", ["The peptide (C–N) bond", "Disulfide bonds", "Hydrogen bonds"], "The peptide bond is planar due to partial double-bond character."),
    mc("levels", "A Ramachandran plot shows:", "Which combinations of φ and ψ angles are allowed", ["Amino acid frequencies", "Hydrophobicity along a sequence", "Protein mass versus charge"], "Helix and sheet residues cluster in distinct regions."),
    mc("levels", "A peptide bond forms between:", "The carboxyl group of one amino acid and the amino group of the next, releasing water", ["Two side chains", "Two amino groups", "Two cysteines"], "It's a condensation (dehydration) reaction."),
    mc("levels", "Which level of structure is lost when a protein is denatured by heat?", "Secondary, tertiary and quaternary, but not primary", ["Primary only", "All four levels", "Quaternary only"], "Heat doesn't break peptide bonds."),
    mc("levels", "In the diagram, the highlighted level shows:", "One chain folded into its overall 3D shape (tertiary structure)", ["The amino acid sequence (primary structure)", "Three chains assembled (quaternary structure)", "Isolated helices and strands (secondary structure)"], "Tertiary structure combines helices and sheets into a single folded chain.", { figure: levels }),

    /* ---------------------- Folding ---------------------- */
    mc("folding", "The main driving force of protein folding is:", "The hydrophobic effect", ["Disulfide bonds", "Peptide bond formation", "Gravity"], "Burying nonpolar side chains frees ordered water, increasing entropy."),
    mc("folding", "A salt bridge is an ionic interaction between:", "An acidic and a basic side chain", ["Two hydrophobic side chains", "Two cysteines", "Water and a backbone N–H"], "For example, Asp–Lys or Glu–Arg."),
    mc("folding", "Disulfide bonds are:", "Covalent S–S bonds between two cysteines", ["Hydrogen bonds between serines", "Ionic bonds between lysines", "Van der Waals contacts"], "Common in secreted and surface proteins like HA."),
    mc("folding", "Molecular chaperones:", "Help proteins fold correctly and prevent aggregation", ["Cut proteins into pieces", "Add amino acids to proteins", "Carry proteins out of the cell only"], "For example, Hsp70 and GroEL."),
    mc("folding", "Which treatment would NOT normally denature a protein?", "Gentle cooling to 4 °C", ["Boiling", "Strong acid", "Detergent"], "Cold storage preserves most proteins."),
    mc("folding", "Why are disulfide bonds rare in proteins inside the cytoplasm?", "The cytoplasm is a reducing environment", ["The cytoplasm has no cysteine", "Disulfides need light", "They are too strong"], "They form in the oxidizing ER and outside the cell."),
    mc("folding", "Misfolded proteins that aggregate are linked to diseases such as:", "Alzheimer's and prion diseases", ["Influenza", "Diabetes type 1 only", "Scurvy"], "Amyloid fibrils are rich in β-sheet."),
    mc("folding", "The weakest individual interactions in a folded protein, but important in large numbers, are:", "Van der Waals forces", ["Disulfide bonds", "Peptide bonds", "Salt bridges"], "They come from close packing in the core."),
    mc("folding", "Anfinsen's experiments with ribonuclease showed that:", "A protein's sequence contains the information for its 3D structure", ["Proteins fold randomly", "Chaperones are always required", "Disulfide bonds are permanent"], "The denatured enzyme refolded on its own."),

    /* ---------------------- Flu ---------------------- */
    mc("flu", "The 'H' and 'N' in H1N1 refer to:", "Hemagglutinin and neuraminidase", ["Helix and nucleus", "Histidine and asparagine", "Host and nucleotide"], "The two major surface glycoproteins."),
    mc("flu", "Hemagglutinin's job in infection is to:", "Bind sialic acid on host cells and fuse viral and host membranes", ["Release new virions by cutting sialic acid", "Copy the viral genome", "Form the capsid"], "Neuraminidase does the releasing."),
    mc("flu", "Neuraminidase helps the virus by:", "Cleaving sialic acid so new virions can be released and spread", ["Binding sialic acid", "Fusing membranes", "Replicating RNA"], "Oseltamivir (Tamiflu) blocks neuraminidase."),
    mc("flu", "HA is made as HA0 and must be:", "Cleaved by host proteases into HA1 and HA2 to become fusion-competent", ["Folded into a dimer", "Glycosylated in the nucleus", "Bound to neuraminidase"], "Cleavage exposes HA2's fusion peptide."),
    mc("flu", "Membrane fusion by HA is triggered by:", "The low pH inside the endosome", ["High temperature in the lungs", "Binding of antibodies", "Neuraminidase activity"], "Acid causes a dramatic conformational change in HA2."),
    mc("flu", "Antigenic drift is:", "Gradual point mutations in HA and NA that let the virus evade immunity", ["Swapping whole gene segments between strains", "Loss of the viral envelope", "A change in host species only"], "It's why seasonal vaccines are updated."),
    mc("flu", "Antigenic shift is:", "Reassortment of gene segments producing a new subtype, which can cause pandemics", ["Small mutations over time", "Neuraminidase inhibition", "Loss of hemagglutinin"], "The 2009 H1N1 virus was a reassortant of swine, avian and human genes."),
    mc("flu", "The influenza genome consists of:", "Eight segments of negative-sense RNA", ["One segment of double-stranded DNA", "Two segments of positive-sense RNA", "Circular DNA"], "Segments make reassortment possible.", { figure: flu }),
    mc("flu", "In the diagram, how many gene segments does the influenza virion carry?", "8", ["2", "6", "11"], "PB2, PB1, PA, HA, NP, NA, M and NS.", { figure: flu }),
    mc("flu", "Influenza enters the host cell by:", "Receptor-mediated endocytosis", ["Direct injection like a phage", "Phagocytosis only", "Passing through the cell membrane by diffusion"], "Then HA fuses the viral and endosomal membranes."),
    mc("flu", "The M2 protein is a(n):", "Proton channel that acidifies the virion interior", ["Receptor-binding protein", "Polymerase", "Capsid protein"], "Amantadine blocks M2."),
    mc("flu", "Most neutralizing antibodies against influenza target:", "The HA1 globular head, near the receptor-binding site", ["The HA2 stalk only", "The viral RNA", "The polymerase"], "That's also where drift mutations accumulate."),

    /* ---------------------- HA & receptor binding ---------------------- */
    mc("ha", "Human-adapted influenza HAs prefer sialic acid linked to galactose by a(n):", "α2,6 linkage", ["α2,3 linkage", "β1,4 linkage", "Peptide bond"], "α2,6-linked receptors dominate the human upper airway."),
    mc("ha", "Avian influenza HAs prefer:", "α2,3-linked sialic acid", ["α2,6-linked sialic acid", "Heparan sulfate", "No receptor"], "Common in bird intestinal tracts."),
    mc("ha", "The receptor-binding site of HA lies in:", "The HA1 globular head", ["The HA2 stalk", "The transmembrane region", "The fusion peptide"], "Residues 153–252 are part of HA1."),
    mc("ha", "Structural elements framing HA's receptor-binding site include:", "The 130-loop, 150-loop, 190-helix and 220-loop", ["The fusion peptide and transmembrane helix", "The HA2 long helix only", "The N- and C-termini"], "Named for H3 residue numbering."),
    mc("ha", "In H1 hemagglutinins, which positions (H3 numbering) are key determinants of human versus avian receptor preference?", "190 and 225", ["14 and 137", "52 and 277", "98 and 153"], "Asp190 and Asp225 favor α2,6 (human-type) binding."),
    mc("ha", "Why do structural papers often use H3 numbering?", "So equivalent residues line up across HA subtypes", ["Because H3 is the only real subtype", "To avoid insertion codes", "Because the PDB requires it"], "Different subtypes have different lengths."),
    mc("ha", "The 2009 pandemic H1N1 virus arose from:", "Reassortment of swine, avian and human influenza genes", ["A single point mutation in seasonal H1", "A laboratory strain", "An H5N1 bird virus directly"], "It spread rapidly because few people were immune."),
    mc("ha", "The reference paper for the 2027 model (Xu et al., 2012) studied:", "How the 2009 pandemic HA recognizes human-type receptors", ["Neuraminidase drug resistance", "HA2 fusion peptides only", "Influenza B"], "Published in the Journal of Virology."),
    mc("ha", "The ligand in 3UBE is LSTc, which is:", "A human-type glycan with α2,6-linked sialic acid", ["An antiviral drug", "An avian-type α2,3 glycan", "A fatty acid"], "Sialic acid–galactose–N-acetylglucosamine–galactose."),
    mc("ha", "Glycans attached to HA (glycosylation) are usually linked to which amino acid?", "Asparagine (N-linked)", ["Glycine", "Cysteine", "Proline"], "At sequons N-X-S/T, where X isn't proline."),

    /* ---------------------- Fragment ---------------------- */
    mc("fragment", "In the 3UBE file, the only α-helix within residues 153–252 of chain A spans:", "Residues 187–196 (the 190-helix)", ["Residues 153–170", "Residues 220–230", "Residues 240–252"], "The HELIX record reads THR A 187 to GLN A 196."),
    mc("fragment", "Mostly, the 153–252 fragment's secondary structure is:", "β-strands and loops, with one short α-helix", ["Almost all α-helix", "Entirely random coil", "A single long β-strand"], "The HA1 head is a β-rich jelly-roll-like fold."),
    mc("fragment", "Which cysteines lie within residues 153–252 of chain A?", "Cys205 and Cys220", ["Cys14 and Cys137", "Cys52 and Cys277", "There are none"], "They should be colored green on the model."),
    mc("fragment", "Which residue of the fragment is the conserved aromatic residue at the base of the binding pocket that contacts sialic acid?", "Trp153", ["Lys222", "Asp190", "Gly228"], "Its ring packs against the sialic acid."),
    ms("fragment", "Which residues in 153–252 come within 4 Å of the bound sialic acid in 3UBE chain A? Select all that apply.", ["Trp153", "His183", "Leu194", "Gln226"], ["Lys165", "Glu241", "Phe230"], "Measured from the file: Trp153, His183, Leu194 and Gln226 all contact the sialic acid of the LSTc glycan."),
    mc("fragment", "Residues Asp225 and Lys222 in the fragment contact the galactose of the receptor and help set:", "Human-type (α2,6) receptor preference", ["Avian-type (α2,3) preference", "The fusion peptide", "Disulfide bonding"], "Position 225 is one of the key specificity residues."),
    mc("fragment", "On the model, residue 183 (His) should be colored:", "Blue (basic)", ["Red (acidic)", "Yellow (hydrophobic)", "Green (cysteine)"], "Histidine is basic; it sits in the binding pocket."),
    mc("fragment", "At the model scale of 2 cm per amino acid, how long is the backbone of the 100-residue fragment (153–252)?", "About 200 cm", ["About 50 cm", "About 100 cm", "About 2 cm"], "100 residues × 2 cm = 200 cm."),

    /* ---------------------- Model ---------------------- */
    mc("model", "The 2027 model's scale is:", "2 cm per amino acid", ["1 cm per amino acid", "2 cm per turn of helix", "1 inch per residue"], "So residues 153–252 make about 200 cm of backbone."),
    mc("model", "The model backbone represents the:", "Alpha-carbon trace of the chain", ["Every atom of every residue", "Only the side chains", "The DNA that codes for it"], "One mark per residue on the backbone material."),
    mc("model", "The backbone should mostly be colored:", "Gray", ["Red", "By rainbow from N to C", "Green"], "Side-chain markers carry the property colors."),
    mc("model", "Which is NOT allowed for the backbone?", "A 3D-printed backbone", ["Mini-Toobers", "12-gauge house wire", "Hand-folded Modeling Ties"], "3D-printed features (like a receptor) are fine, but not the backbone itself."),
    mc("model", "On the model, a side chain's property color is placed on the:", "Alpha carbon", ["End of the side chain", "Backbone midpoint between residues", "Legend only"], "So the core-versus-surface pattern is visible along the chain."),
    mc("model", "The Model Description Legend's three columns are:", "What is displayed? / How is it displayed? / Why is it displayed?", ["Residue / Color / Number", "Primary / Secondary / Tertiary", "Name / Date / Team"], "The 'why' column earns the interpretation points."),
    mc("model", "The whole model must fit within:", "50 × 50 × 50 cm", ["30 × 30 × 30 cm", "1 × 1 × 1 m", "20 × 20 × 20 cm"], "And be sturdy enough to pick up and rotate."),
    mc("model", "To fold an α-helix in the backbone material, you should:", "Wrap the marked segment around a cylinder so it coils right-handed at ~3.6 residues per turn", ["Lay it flat in a zig-zag", "Leave it straight", "Coil it left-handed"], "A marker or dowel works as the cylinder."),
    mc("model", "Which feature best explains structure–function and would earn national-level points?", "Side chains showing interactions that stabilize the fold or grip the receptor", ["Extra backbone length", "A colorful stand", "The team's name in large letters"], "National rubric rewards stabilizing interactions."),
    mc("model", "What is impounded in Protein Modeling?", "The pre-built model and its legend", ["Only the legend", "The notes sheet", "The laptop"], "They're turned in before the exam."),

    /* ---------------------- JUDE ---------------------- */
    mc("jude", "JUDE is:", "A free browser-based molecular viewer (a Jmol environment)", ["A 3D printer", "A protein database", "A folding algorithm"], "Jmol User Design Environment."),
    mc("jude", "During the event, which websites may you use?", "Only JUDE", ["Any protein database", "JUDE and Wikipedia", "Any site with a PDB viewer"], "Using other sites is not allowed."),
    mc("jude", "To show only the backbone fold of secondary structure in JUDE, you'd use the:", "Cartoon/ribbon display", ["Spacefill display", "Only the ligand view", "Label-everything view"], "Helices appear as coils or cylinders and strands as arrows."),
    mc("jude", "To see which residues contact the sialic acid ligand, you would:", "Select the ligand and display residues within a few ångströms of it", ["Color the whole protein by chain", "Hide all ligands", "Switch to primary structure"], "JUDE can show the chemical environment around a group."),
    mc("jude", "Coloring a structure 'by property' in JUDE shows:", "Hydrophobic, polar, acidic and basic residues in different colors", ["Each chain a different color", "Secondary structure types", "B-factors"], "Useful for planning the model's side-chain colors."),
    mc("jude", "A spacefill (CPK) display represents atoms as:", "Spheres sized to their van der Waals radii", ["Thin lines", "Ribbons", "Single points"], "It shows the molecule's surface and packing."),
    mc("jude", "In Jmol, to display residues 153 to 252 of chain A, you would select:", "153-252:A (by residue number and chain)", ["All atoms", "Only HETATM groups", "Chain B"], "Then apply a display style to the selection."),
    mc("jude", "β-strands are drawn in cartoon mode as:", "Flat arrows pointing toward the C-terminus", ["Coiled cylinders", "Thin tubes only", "Spheres"], "α-helices are coils or cylinders."),
  ],
  generators: [
    gen("aminoacids", "code", "Amino acid codes & properties", (rand) => {
      const letter = pick(rand, [...CLEAR]);
      const [three, name, cls] = AA[letter]!;
      const mode = int(rand, 0, 3);
      if (mode === 0) {
        const others = shuffle(Object.entries(AA).filter(([l]) => l !== letter), rand);
        return { prompt: `Which amino acid has the one-letter code ${letter}?`, answer: `${name} (${three})`, distractors: others.slice(0, 3).map(([, [t, n]]) => `${n} (${t})`), explanation: `${letter} = ${three} = ${name}.` };
      }
      if (mode === 1) {
        const others = shuffle(Object.entries(AA).filter(([, v]) => v[0] !== three), rand);
        return { prompt: `What is the one-letter code for ${name} (${three})?`, answer: letter, distractors: [...new Set(others.map(([l]) => l))].slice(0, 3), explanation: `${name} (${three}) is written ${letter}.` };
      }
      if (mode === 2) {
        return { prompt: `On the 3D Molecular Designs color scheme, how is ${name} (${three}) shown?`, answer: COLOR[cls]!, distractors: shuffle(Object.values(COLOR).filter((c) => c !== COLOR[cls]), rand).slice(0, 3), explanation: `${name} is ${cls}, so it's colored ${COLOR[cls]!.toLowerCase()}.` };
      }
      const loc = cls === "hydrophobic" ? "Buried in the hydrophobic core" : cls === "cysteine" ? "Often paired in a disulfide bond" : "On the surface, in contact with water";
      const wrong = cls === "hydrophobic" ? ["On the surface, in contact with water", "Always in the active site", "Only at the N-terminus"] : ["Buried in the hydrophobic core", "Only in α-helices", "Never near other side chains"];
      return { prompt: `Where in a folded, water-soluble protein would you most expect to find ${name} (${three})?`, answer: loc, distractors: wrong, explanation: `${name} is ${cls}. ${cls === "hydrophobic" ? "Nonpolar side chains cluster away from water." : cls === "cysteine" ? "Cysteines often form stabilizing S–S bonds." : "Charged and polar side chains favor the water-facing surface."}` };
    }),
    gen("fragment", "residue", "Read the fragment sequence", (rand) => {
      const i = int(rand, 0, SEQ.length - 1);
      const num = START + i;
      const letter = SEQ[i]!;
      const [three, name, cls] = AA[letter]!;
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const others = shuffle(Object.entries(AA).filter(([l]) => l !== letter), rand);
        return { prompt: `In the 3UBE fragment (chain A, starting at residue 153), residue ${num} is ${three}. What is its one-letter code?`, answer: letter, distractors: [...new Set(others.map(([l]) => l))].slice(0, 3), explanation: `Residue ${num} is ${name} (${three}), written ${letter}.` };
      }
      if (mode === 1 && CLEAR.includes(letter)) {
        return { prompt: `On the model, what color should the side chain of residue ${num} (${three}) be?`, answer: COLOR[cls]!, distractors: shuffle(Object.values(COLOR).filter((c) => c !== COLOR[cls]), rand).slice(0, 3), explanation: `Residue ${num} is ${name}, which is ${cls}: ${COLOR[cls]!.toLowerCase()}.` };
      }
      const ss = ssOf(num);
      return { prompt: `In the 3UBE structure, what secondary structure is residue ${num} (${three}${num}) part of?`, answer: ss, distractors: ["α-helix", "β-strand", "Loop (coil)", "3₁₀-helix", "β-turn"].filter((s) => s !== ss).slice(0, 3), explanation: `From the file's HELIX/SHEET records, residue ${num} is in ${ss === "Loop (coil)" ? "a loop" : `${ss === "α-helix" ? "the 187–196 helix" : "a β-strand"}`}. The fragment's only α-helix is residues 187–196; the rest is β-strands and loops.` };
    }, 2),
    gen("levels", "helix", "α-helix geometry", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const turns = pick(rand, [2, 3, 4, 5, 6]);
        return { prompt: `An α-helix makes ${turns} complete turns. About how many residues long is it? (3.6 residues per turn)`, value: turns * 3.6, unit: "residues", tol: 0.02, distractors: [turns * 4, turns * 3, turns / 3.6], explanation: `${turns} turns × 3.6 residues/turn = ${sigfig(turns * 3.6, 3)} residues.` };
      }
      if (mode === 1) {
        const res = pick(rand, [9, 11, 18, 22, 36]);
        return { prompt: `An α-helix is ${res} residues long. About how long is it along its axis? (rise ≈ 0.15 nm per residue)`, value: res * 0.15, unit: "nm", tol: 0.02, distractors: [res * 0.54, res * 0.34, res * 0.15 / 10], explanation: `Length ≈ ${res} × 0.15 nm = ${sigfig(res * 0.15, 3)} nm. (0.54 nm per 3.6-residue turn.)` };
      }
      const res = pick(rand, [7, 10, 14, 20, 25]);
      return { prompt: `In an α-helix ${res} residues long, how many backbone i → i+4 hydrogen bonds form?`, value: res - 4, unit: "", tol: 0.001, distractors: [res, res - 1, res / 4], explanation: `Each residue i H-bonds to i+4, so residues 1 through ${res - 4} each donate one: ${res} − 4 = ${res - 4} bonds.` };
    }),
    gen("folding", "charge", "Side-chain interactions", (rand) => {
      const pairs: [string, string, string][] = [["Asp (D)", "Lys (K)", "salt bridge (ionic bond)"], ["Glu (E)", "Arg (R)", "salt bridge (ionic bond)"], ["Cys (C)", "Cys (C)", "disulfide bond"], ["Ser (S)", "Asn (N)", "hydrogen bond"], ["Leu (L)", "Ile (I)", "hydrophobic (van der Waals) contact"], ["Asp (D)", "Arg (R)", "salt bridge (ionic bond)"], ["Lys (K)", "Glu (E)", "salt bridge (ionic bond)"], ["Glu (E)", "His (H)", "salt bridge (ionic bond)"], ["Thr (T)", "Gln (Q)", "hydrogen bond"], ["Ser (S)", "Asp (D)", "hydrogen bond"], ["Val (V)", "Phe (F)", "hydrophobic (van der Waals) contact"], ["Ala (A)", "Leu (L)", "hydrophobic (van der Waals) contact"], ["Tyr (Y)", "Glu (E)", "hydrogen bond"], ["Ile (I)", "Val (V)", "hydrophobic (van der Waals) contact"]];
      const [a, b, kind] = pick(rand, pairs);
      const opts = ["salt bridge (ionic bond)", "disulfide bond", "hydrogen bond", "hydrophobic (van der Waals) contact"];
      return { prompt: `Two side chains in a folded protein, ${a} and ${b}, are close together. What interaction would most likely form between them?`, answer: kind, distractors: shuffle(opts.filter((o) => o !== kind), rand).slice(0, 3), explanation: `${a} and ${b}: ${kind === "salt bridge (ionic bond)" ? "one is acidic (negative) and one is basic (positive), so they attract." : kind === "disulfide bond" ? "two cysteine thiols can be oxidized into a covalent S–S bond." : kind === "hydrogen bond" ? "both are polar and can share a hydrogen bond." : "both are nonpolar and pack together in the core."}` };
    }),
  ],
});