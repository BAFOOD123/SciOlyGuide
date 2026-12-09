// Botany, 2027 Division C. Scope follows content/guides/botany.md; keep them in sync.
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, num, tf } from "../author.ts";
import { int, pick, round } from "../rng.ts";
import { sigfig } from "../format.ts";
import { fraction, signed } from "./kit.ts";

const stemImg = {
  src: "/guides/bot-stem-xs.jpg",
  alt: "Stained cross section of a young woody stem at 100× magnification: a pale central pith, a broad blue ring of radially arranged wood cells with growth rings, and pink-purple outer tissues with wedge-shaped regions.",
  credit: "Tgru001, Wikimedia Commons",
};

/* Mendel's seven pea traits: [dominant phenotype, recessive phenotype, letter]. */
/* [dominant adjective, recessive adjective, letter, dominance statement] */
const TRAITS = [
  ["tall", "dwarf", "T", "tall (T) is dominant to dwarf (t)"],
  ["round-seeded", "wrinkled-seeded", "R", "round seeds (R) are dominant to wrinkled seeds (r)"],
  ["yellow-seeded", "green-seeded", "Y", "yellow seeds (Y) are dominant to green seeds (y)"],
  ["purple-flowered", "white-flowered", "P", "purple flowers (P) are dominant to white flowers (p)"],
  ["inflated-podded", "constricted-podded", "I", "inflated pods (I) are dominant to constricted pods (i)"],
  ["green-podded", "yellow-podded", "G", "green pods (G) are dominant to yellow pods (g)"],
  ["axial-flowered", "terminal-flowered", "A", "axial flowers (A) are dominant to terminal flowers (a)"],
] as const;

type Geno = 0 | 1 | 2; // number of dominant alleles
const genoText = (g: Geno, L: string) => (g === 2 ? L + L : g === 1 ? L + L.toLowerCase() : L.toLowerCase() + L.toLowerCase());
/** P(offspring has ≥1 dominant allele) and P(heterozygous) for one gene. */
function oneGene(a: Geno, b: Geno) {
  const pa = a / 2;
  const pb = b / 2;
  const dd = pa * pb;
  const het = pa * (1 - pb) + (1 - pa) * pb;
  const rr = (1 - pa) * (1 - pb);
  return { dom: dd + het, rec: rr, het, homDom: dd };
}

export default defineBank({
  event: "botany",
  name: "Botany",
  blurb: "Plant cells and organs, transport, photosynthesis, hormones, nutrition, life cycles, diversity, evolution and applied botany.",
  topics: [
    { slug: "cells", group: "Structure", label: "Plant cells, tissues & meristems" },
    { slug: "roots", group: "Structure", label: "Roots" },
    { slug: "stems", group: "Structure", label: "Stems & wood" },
    { slug: "leaves", group: "Structure", label: "Leaves" },
    { slug: "transport", group: "Physiology", label: "Water & sugar transport" },
    { slug: "photosynthesis", group: "Physiology", label: "Photosynthesis" },
    { slug: "c4cam", group: "Physiology", label: "C₃, C₄ & CAM", level: 2 },
    { slug: "hormones", group: "Physiology", label: "Hormones & tropisms" },
    { slug: "photoperiod", group: "Physiology", label: "Photoperiodism & phytochrome", level: 2 },
    { slug: "nutrition", group: "Physiology", label: "Mineral nutrition" },
    { slug: "lifecycles", group: "Reproduction", label: "Alternation of generations" },
    { slug: "flowers", group: "Reproduction", label: "Flowers & pollination" },
    { slug: "seeds", group: "Reproduction", label: "Seeds, fruits & dispersal" },
    { slug: "diversity", group: "Diversity", label: "Classification & plant families" },
    { slug: "evolution", group: "Diversity", label: "Evolution & paleobotany" },
    { slug: "ecology", group: "Applied", label: "Ecology & cycles" },
    { slug: "genetics", group: "Applied", label: "Genetics & GMOs" },
    { slug: "applied", group: "Applied", label: "Food, horticulture & diseases" },
    { slug: "medicine", group: "Applied", label: "Biochemistry & medicine" },
    { slug: "history", group: "Applied", label: "History of botany" },
  ],
  questions: [
    /* ---------------------- Cells & tissues ---------------------- */
    mc("cells", "Plant cells are connected to their neighbors through channels called:", "Plasmodesmata", ["Desmosomes", "Gap junctions", "Stomata"], "Plasmodesmata pass through cell walls and link cytoplasm (the symplast)."),
    mc("cells", "The primary cell wall is made mainly of:", "Cellulose", ["Chitin", "Lignin", "Peptidoglycan"], "Cellulose microfibrils in a matrix of hemicellulose and pectin. Lignin stiffens secondary walls."),
    mc("cells", "The middle lamella that glues neighboring plant cells together is rich in:", "Pectin", ["Lignin", "Suberin", "Starch"], "Pectin is the 'glue' that also makes jam set."),
    mc("cells", "Which plastid stores starch?", "Amyloplast", ["Chromoplast", "Chloroplast", "Leucoplast that stores oil (elaioplast)"], "Amyloplasts also act as statoliths in root caps. Chromoplasts hold fruit and petal pigments."),
    mc("cells", "The membrane around the central vacuole is the:", "Tonoplast", ["Plasmalemma", "Thylakoid", "Middle lamella"], "The vacuole holds water, ions and pigments and keeps the cell turgid."),
    mc("cells", "Which ground tissue has thin walls, stays alive, and does photosynthesis and storage?", "Parenchyma", ["Collenchyma", "Sclerenchyma", "Xylem"], "Parenchyma is the generalist tissue."),
    mc("cells", "The 'strings' in celery are made of:", "Collenchyma", ["Parenchyma", "Sclereids", "Tracheids"], "Collenchyma has unevenly thickened walls that give flexible support to growing parts."),
    mc("cells", "The gritty texture of pears comes from:", "Sclereids (stone cells)", ["Collenchyma", "Starch grains", "Trichomes"], "Sclereids are short sclerenchyma cells with thick lignified walls."),
    mc("cells", "Which meristems let grass regrow after mowing?", "Intercalary meristems", ["Apical meristems", "Vascular cambium", "Cork cambium"], "They sit at the base of grass leaves and at nodes, below the mower blade."),
    mc("cells", "Secondary growth (increase in girth) comes from the:", "Vascular cambium and cork cambium", ["Apical meristems", "Intercalary meristems", "Pericycle only"], "These lateral meristems add wood, secondary phloem and periderm."),
    mc("cells", "Water-conducting xylem cells (tracheids and vessel elements) are, at maturity:", "Dead, hollow tubes", ["Living cells with nuclei", "Living cells without nuclei", "Packed with chloroplasts"], "Their cytoplasm dies away to leave a lignified pipe."),
    mc("cells", "Sieve-tube elements in phloem depend on neighboring:", "Companion cells", ["Guard cells", "Tracheids", "Root hairs"], "Sieve-tube elements are alive but lack a nucleus; companion cells run their metabolism."),
    ms("cells", "Which structures are found in plant cells but not animal cells? Select all that apply.", ["Cell wall", "Chloroplasts", "Large central vacuole"], ["Mitochondria", "Ribosomes", "Golgi apparatus"], "Plant cells have mitochondria too. They respire all the time."),

    /* ---------------------- Roots ---------------------- */
    mc("roots", "The Casparian strip is located in the:", "Endodermis", ["Epidermis", "Pericycle", "Cortex"], "Its waxy suberin band blocks water moving through walls, forcing it through a membrane so the plant controls what enters."),
    mc("roots", "Lateral roots form from the:", "Pericycle", ["Endodermis", "Root cap", "Epidermis"], "They grow outward through the cortex from this layer just inside the endodermis."),
    mc("roots", "In which root zone do root hairs appear?", "Zone of maturation", ["Zone of cell division", "Zone of elongation", "Root cap"], "Order from the tip: root cap → division → elongation → maturation."),
    mc("roots", "A cross section of a dicot root typically shows xylem arranged:", "In an X or star shape in the center", ["As scattered bundles", "In a ring around a central pith", "Only near the epidermis"], "Monocot roots have a ring of xylem and phloem around a central pith."),
    mc("roots", "Mangrove pneumatophores are roots that:", "Grow upward out of mud to take in air", ["Store starch", "Prop up the trunk", "Absorb water from fog"], "Waterlogged mud has little oxygen."),
    mc("roots", "A sweet potato is a:", "Storage root", ["Stem tuber", "Bulb", "Rhizome"], "A potato is a stem tuber (its eyes are buds); a sweet potato is a root."),
    mc("roots", "The root cap senses gravity using:", "Statoliths (starch-filled amyloplasts)", ["Phytochrome", "Guard cells", "Root hairs"], "Statoliths settle to the bottom of cells, signaling which way is down."),
    mc("roots", "Mycorrhizae are mutualisms in which fungi supply plants with:", "Phosphorus and water in exchange for sugar", ["Nitrogen gas in exchange for oxygen", "Sugar in exchange for minerals", "Protection from herbivores only"], "About 80–90% of plants form mycorrhizae."),
    mc("roots", "Legume root nodules contain nitrogen-fixing bacteria of the genus:", "Rhizobium", ["Agrobacterium", "Bacillus", "Escherichia"], "They turn N₂ into ammonia in exchange for sugar."),
    mc("roots", "Corn prop roots that grow from the stem are examples of:", "Adventitious roots", ["Taproots", "Haustoria", "Pneumatophores"], "Adventitious roots grow from stems or leaves rather than from the primary root."),

    /* ---------------------- Stems ---------------------- */
    mc("stems", "A stem cross section with vascular bundles scattered throughout the ground tissue is from a:", "Monocot", ["Eudicot", "Gymnosperm", "Fern"], "Eudicot stems have their bundles in a ring."),
    mc("stems", "Pinching off a plant's terminal bud makes it bushier because it removes:", "The auxin source that suppressed side buds (apical dominance)", ["The source of cytokinin", "All gibberellin", "The plant's ethylene"], "With less auxin coming down, axillary buds grow."),
    mc("stems", "In wood, the large, thin-walled cells of each annual ring form in:", "Spring (early wood)", ["Late summer (late wood)", "Winter", "Fall, after leaf drop"], "Dense late wood next to the following spring's wood makes the ring boundary visible."),
    mc("stems", "Heartwood is:", "Older, darker xylem that no longer conducts water", ["Active, water-conducting xylem", "Secondary phloem", "The vascular cambium"], "Sapwood is the younger, active xylem."),
    mc("stems", "In a woody stem, 'bark' includes everything outside the:", "Vascular cambium", ["Cork cambium", "Pith", "Heartwood"], "Bark = secondary phloem + periderm."),
    mc("stems", "A potato is a modified:", "Stem (tuber)", ["Root", "Leaf", "Fruit"], "Its 'eyes' are axillary buds."),
    mc("stems", "Strawberry runners are:", "Stolons", ["Rhizomes", "Corms", "Tendrils"], "Stolons run along the soil surface and root at nodes; rhizomes grow underground."),
    mc("stems", "An onion bulb is made mostly of:", "Fleshy leaves on a short stem", ["Swollen root tissue", "A swollen underground stem", "A fruit"], "A corm (crocus) is mostly swollen stem."),
    mc("stems", "Ginger and iris spread by:", "Rhizomes", ["Stolons", "Bulbs", "Corms"], "Rhizomes are horizontal underground stems."),
    mc("stems", "Dendrochronology dates wood using:", "Annual growth rings", ["Carbon-14 only", "Leaf scars", "Lenticels"], "Matching ring-width patterns builds chronologies thousands of years long."),
    mc("stems", "Cactus pads (cladodes) are modified:", "Stems", ["Leaves", "Roots", "Flowers"], "The spines are the modified leaves."),
    mc("stems", "In the stem pictured, what is the pale tissue in the very center?", "Pith", ["Heartwood", "Vascular cambium", "Cortex"], "Pith is parenchyma in the center of stems; here it's surrounded by rings of wood (secondary xylem).", { figure: stemImg }),
    mc("stems", "In the stem pictured, the wide blue-stained ring of cells in radial rows, with visible growth rings, is:", "Secondary xylem (wood)", ["Secondary phloem", "Cortex", "Periderm"], "The vascular cambium adds a ring of wood each growing season; the phloem and bark lie outside it.", { figure: stemImg }),
    mc("stems", "The stem pictured shows growth rings and a cambium. It is most likely a:", "Woody eudicot stem", ["Monocot stem", "Dicot root", "Fern rhizome"], "Annual rings require secondary growth from a vascular cambium, found in woody eudicots and gymnosperms, not monocots.", { figure: stemImg }),

    /* ---------------------- Leaves ---------------------- */
    mc("leaves", "Most photosynthesis in a typical leaf happens in the:", "Palisade mesophyll", ["Spongy mesophyll", "Upper epidermis", "Bundle sheath of C₃ plants"], "Column-shaped palisade cells are packed with chloroplasts just under the upper epidermis."),
    mc("leaves", "The air spaces of the spongy mesophyll are mainly for:", "Gas exchange", ["Water storage", "Sugar transport", "Support"], "CO₂ diffuses in through stomata and around the loosely packed cells."),
    mc("leaves", "In most leaves, the stomata are concentrated on the:", "Lower epidermis", ["Upper epidermis", "Petiole", "Veins"], "This reduces water loss. Floating water-lily leaves have them on top."),
    mc("leaves", "Guard cells open a stoma when they:", "Take up K⁺, then water, and swell", ["Lose K⁺ and water", "Make starch", "Receive abscisic acid"], "Light and low CO₂ trigger K⁺ uptake; ABA closes stomata in drought."),
    mc("leaves", "In a leaf vein, xylem is usually found:", "Toward the upper side, with phloem below", ["Toward the lower side, with phloem above", "Only in the midrib", "Mixed randomly with phloem"], "Veins are continuous with stem bundles, which have xylem toward the center."),
    mc("leaves", "A leaf divided into leaflets that all attach at one point is:", "Palmately compound", ["Pinnately compound", "Simple", "Whorled"], "Pinnate leaflets attach along a central axis (rachis)."),
    mc("leaves", "Poinsettia's red 'petals' are actually:", "Bracts (modified leaves)", ["Sepals", "Petals", "Stamens"], "The true flowers are small and yellow in the center."),
    mc("leaves", "Which feature would you expect in a xerophyte (a plant adapted to dry places)?", "Sunken stomata and a thick cuticle", ["Large air spaces (aerenchyma)", "Stomata only on the upper surface", "Thin, broad leaves"], "Hydrophytes have aerenchyma and upper-surface stomata."),
    mc("leaves", "Compared with sun leaves, shade leaves are:", "Thinner and broader", ["Thicker and smaller", "Covered in hairs", "Without chloroplasts"], "They maximize light capture where light is limited."),
    mc("leaves", "Pea tendrils are modified:", "Leaves (leaflets)", ["Stems", "Roots", "Flowers"], "Grape tendrils are modified stems, so check the plant."),

    /* ---------------------- Transport ---------------------- */
    mc("transport", "The cohesion–tension theory explains:", "How water rises in xylem", ["How sugar moves in phloem", "How stomata open", "How roots grow toward gravity"], "Transpiration pulls a continuous water column held together by hydrogen bonds."),
    mc("transport", "Water moves from regions of:", "Higher (less negative) water potential to lower (more negative) water potential", ["Lower to higher water potential", "Higher to lower solute concentration", "Lower to higher pressure always"], "Soil → root → stem → leaf → air, down the water potential gradient."),
    mc("transport", "Adding solutes to water makes its water potential:", "More negative", ["More positive", "Zero", "Unchanged"], "Ψs = −iCRT; solutes lower the free energy of water."),
    mc("transport", "The pressure-flow hypothesis explains movement of:", "Sugar in phloem from source to sink", ["Water in xylem", "Minerals into root hairs", "CO₂ into leaves"], "Loading sugar at the source draws in water, building pressure that drives sap to sinks."),
    mc("transport", "Which is a sugar sink in spring for a deciduous tree?", "Developing leaves and buds", ["Mature leaves in full sun", "Air", "Xylem"], "In spring, stored starch in roots becomes a source, and growing buds are sinks."),
    mc("transport", "Guttation (water drops at leaf edges at night) is caused by:", "Root pressure", ["Transpiration pull", "Dew", "Phloem leaking"], "Roots keep pumping ions in at night, and water follows."),
    mc("transport", "Water moving through cell walls and intercellular spaces follows the:", "Apoplast", ["Symplast", "Tonoplast", "Phloem"], "The symplast is the cytoplasm connected by plasmodesmata. The Casparian strip blocks the apoplast."),
    mc("transport", "Which conditions increase transpiration?", "Bright light, warm temperature, wind and low humidity", ["Darkness and high humidity", "Cold, still, humid air", "Closed stomata"], "Each one steepens the water vapor gradient or opens stomata."),
    mc("transport", "The main sugar transported in phloem is:", "Sucrose", ["Glucose", "Starch", "Cellulose"], "Sucrose is a non-reducing sugar, so it travels safely."),
    mc("transport", "A potometer measures:", "The rate of water uptake (approximately transpiration)", ["Photosynthesis rate", "Sugar concentration in phloem", "Root pressure only"], "A bubble moving in a capillary tube shows how fast the shoot is drawing up water."),
    tf("transport", "Phloem sap can move both up and down a plant.", true, "It moves from sources to sinks, which can be above or below."),

    /* ---------------------- Photosynthesis ---------------------- */
    mc("photosynthesis", "The O₂ released in photosynthesis comes from:", "Water", ["CO₂", "Glucose", "RuBP"], "Photosystem II splits water; isotope experiments with ¹⁸O showed this."),
    mc("photosynthesis", "The light-dependent reactions take place in the:", "Thylakoid membranes", ["Stroma", "Cytoplasm", "Mitochondria"], "The Calvin cycle runs in the stroma."),
    mc("photosynthesis", "Which molecules carry energy from the light reactions to the Calvin cycle?", "ATP and NADPH", ["O₂ and glucose", "ADP and NADP⁺", "CO₂ and water"], "ADP and NADP⁺ go back to the thylakoids to be recharged."),
    mc("photosynthesis", "The reaction-center chlorophyll of Photosystem II is:", "P680", ["P700", "P870", "P450"], "PSI's is P700. Electrons flow PSII → ETC → PSI → NADP⁺."),
    mc("photosynthesis", "The enzyme that fixes CO₂ onto RuBP is:", "RuBisCO", ["PEP carboxylase", "ATP synthase", "Amylase"], "RuBisCO is probably the most abundant protein on Earth."),
    mc("photosynthesis", "ATP synthase in the thylakoid membrane is powered by:", "An H⁺ gradient (chemiosmosis)", ["Direct sunlight", "NADPH", "The Calvin cycle"], "H⁺ is pumped into the thylakoid lumen and flows back out through ATP synthase."),
    mc("photosynthesis", "Leaves look green because chlorophyll:", "Reflects green light and absorbs mostly blue and red", ["Absorbs green light", "Emits green light", "Absorbs all visible light"], "Chlorophyll a's absorption peaks are in the blue and red."),
    mc("photosynthesis", "Carotenoids are accessory pigments that:", "Widen the range of light absorbed and protect against excess light", ["Fix CO₂", "Split water", "Make up the cell wall"], "They give the yellow and orange colors seen in fall."),
    mc("photosynthesis", "Engelmann's experiment, with algae and aerobic bacteria, produced the first:", "Action spectrum of photosynthesis", ["Absorption spectrum of chlorophyll", "Evidence that O₂ comes from water", "Measurement of transpiration"], "Bacteria crowded around algal regions lit by red and blue light, where most O₂ was released."),
    mc("photosynthesis", "The light compensation point is the light level at which:", "Photosynthesis equals respiration (net gas exchange is zero)", ["Photosynthesis reaches its maximum", "Stomata close", "Chlorophyll is destroyed"], "Above it, the plant gains sugar; the light saturation point is where rate stops rising."),
    mc("photosynthesis", "Photorespiration happens when:", "RuBisCO binds O₂ instead of CO₂", ["Plants respire at night", "PSII is damaged by light", "Stomata open too wide"], "It wastes energy and fixed carbon, especially when it's hot and stomata are closed."),
    mc("photosynthesis", "How many turns of the Calvin cycle produce one net G3P?", "3", ["1", "6", "12"], "Each turn fixes one CO₂, and G3P has 3 carbons."),
    mc("photosynthesis", "In cyclic electron flow, electrons from PSI return to the electron transport chain. This produces:", "ATP but no NADPH or O₂", ["NADPH but no ATP", "O₂ and NADPH", "Glucose directly"], "It tops up ATP, since the Calvin cycle needs more ATP than NADPH (3:2)."),
    tf("photosynthesis", "Plants carry out cellular respiration only at night.", false, "Mitochondria respire all the time; in light, photosynthesis usually outpaces it."),

    /* ---------------------- C3, C4, CAM ---------------------- */
    mc("c4cam", "The first stable product of carbon fixation in C₄ plants is:", "Oxaloacetate (4 carbons)", ["3-phosphoglycerate (3 carbons)", "Glucose (6 carbons)", "RuBP (5 carbons)"], "PEP carboxylase fixes CO₂ onto PEP in mesophyll cells."),
    mc("c4cam", "C₄ plants separate initial CO₂ fixation and the Calvin cycle:", "In space: mesophyll cells and bundle sheath cells", ["In time: night and day", "They don't separate them", "Between roots and leaves"], "This 'Kranz anatomy' concentrates CO₂ around RuBisCO."),
    mc("c4cam", "CAM plants open their stomata:", "At night", ["Only at noon", "All day and night", "Never"], "They store CO₂ as malic acid in vacuoles at night and use it by day with stomata closed."),
    mc("c4cam", "Which is a C₄ plant?", "Corn (maize)", ["Wheat", "Rice", "Soybean"], "Sugarcane, sorghum and crabgrass are also C₄."),
    mc("c4cam", "Which is a CAM plant?", "Pineapple", ["Corn", "Wheat", "Oak"], "Cacti, agave and jade plants are also CAM."),
    mc("c4cam", "Why does PEP carboxylase help C₄ plants in hot, dry weather?", "It doesn't bind O₂, so CO₂ can be captured even when stomata are partly closed", ["It splits water faster", "It makes more chlorophyll", "It works only at night"], "RuBisCO in the bundle sheath gets a CO₂-rich environment, so photorespiration is rare."),
    mc("c4cam", "Kranz anatomy refers to:", "A ring of bundle sheath cells around each vein, surrounded by mesophyll", ["Sunken stomata", "Layers of palisade cells", "Spines instead of leaves"], "'Kranz' is German for wreath."),
    mc("c4cam", "A leaf's malic acid content is highest at dawn and lowest at dusk. The plant is most likely:", "CAM", ["C₃", "C₄", "Not photosynthetic"], "CAM plants store malic acid overnight and use it up during the day."),
    mc("c4cam", "At cool temperatures and moderate light, C₃ plants often outperform C₄ plants because:", "The C₄ pathway costs extra ATP", ["C₃ plants have more stomata", "C₄ plants can't photosynthesize when cool", "RuBisCO stops working in C₄ plants"], "Concentrating CO₂ isn't free; it pays off only when photorespiration would be high."),

    /* ---------------------- Hormones ---------------------- */
    mc("hormones", "Phototropism (bending toward light) is caused by:", "Auxin moving to the shaded side and elongating those cells", ["Auxin moving to the lit side", "Ethylene released in light", "Cytokinin in the root"], "Cells on the shaded side grow longer, so the shoot bends toward the light."),
    mc("hormones", "Which hormone ripens fruit and is a gas?", "Ethylene", ["Auxin", "Gibberellin", "Abscisic acid"], "One ripening apple can ripen a whole bag."),
    mc("hormones", "Which hormone closes stomata during drought?", "Abscisic acid (ABA)", ["Ethylene", "Gibberellin", "Cytokinin"], "ABA is the stress hormone; it also maintains seed dormancy."),
    mc("hormones", "Which hormone triggers amylase production in germinating cereal seeds?", "Gibberellin", ["Auxin", "Ethylene", "Abscisic acid"], "Amylase breaks down the endosperm's starch for the embryo."),
    mc("hormones", "Cytokinins mainly promote:", "Cell division and growth of side buds, and delay aging", ["Fruit ripening", "Stomatal closing", "Leaf drop"], "They work against auxin in apical dominance."),
    mc("hormones", "The herbicide 2,4-D is a synthetic:", "Auxin", ["Gibberellin", "Cytokinin", "Ethylene"], "It makes broadleaf weeds grow uncontrollably and die."),
    mc("hormones", "Gardeners dip cuttings in rooting powder, which contains:", "Auxin", ["Ethylene", "Abscisic acid", "Gibberellin"], "Auxin promotes adventitious root formation."),
    mc("hormones", "Growers spray gibberellins on grapes to:", "Produce larger, seedless grapes on longer stems", ["Ripen them faster", "Make them drop early", "Keep them dormant"], "Gibberellins promote elongation."),
    mc("hormones", "A tendril coiling around a support is an example of:", "Thigmotropism", ["Phototropism", "Gravitropism", "Nastic movement"], "A response to touch."),
    mc("hormones", "Mimosa (sensitive plant) folding its leaves when touched is a:", "Nastic movement", ["Tropism", "Photoperiodic response", "Gravitropism"], "Nastic movements don't depend on the stimulus's direction; turgor changes drive them."),
    mc("hormones", "Leaf abscission (leaf drop) is promoted by:", "Ethylene", ["Cytokinin", "Gibberellin", "Auxin from the leaf blade"], "Falling auxin from an aging leaf lets ethylene trigger the abscission layer."),
    mc("hormones", "Strigolactones are hormones that:", "Control branching and signal mycorrhizal fungi", ["Ripen fruit", "Close stomata", "Break seed dormancy in cereals"], "Parasitic witchweed (Striga) seeds also use them as a germination cue."),
    mc("hormones", "Who isolated auxin by collecting it in agar blocks from oat coleoptile tips (1928)?", "Frits Went", ["Charles Darwin", "Gregor Mendel", "Melvin Calvin"], "The Darwins (1880) had shown the tip senses light."),

    /* ---------------------- Photoperiodism ---------------------- */
    mc("photoperiod", "Photoperiodic plants actually measure the length of the:", "Night (uninterrupted darkness)", ["Day", "Total light received", "Temperature cycle"], "A short flash of light during the night resets the measurement."),
    mc("photoperiod", "Phytochrome switches from Pr to Pfr when it absorbs:", "Red light (~660 nm)", ["Far-red light (~730 nm)", "Blue light", "Green light"], "Far-red light converts Pfr back to Pr; Pfr also slowly reverts in darkness."),
    mc("photoperiod", "A short-day plant flowers when nights are:", "Longer than its critical night length", ["Shorter than its critical night length", "Exactly 12 hours", "Any length"], "Short-day plants are really long-night plants (poinsettia, chrysanthemum)."),
    mc("photoperiod", "A short-day plant is given long nights, but each night is interrupted by a flash of red light. It will:", "Not flower", ["Flower", "Flower only if the flash is far-red", "Die"], "The red flash breaks the long night into two short ones."),
    mc("photoperiod", "A night interrupted by red light, then immediately far-red light, acts like:", "An uninterrupted night", ["An interrupted night", "Continuous light", "A day"], "The last flash wins: far-red converts Pfr back to Pr."),
    mc("photoperiod", "Which is a day-neutral plant?", "Tomato", ["Poinsettia", "Spinach", "Chrysanthemum"], "Day-neutral plants flower regardless of night length."),
    mc("photoperiod", "Which is a long-day plant?", "Spinach", ["Poinsettia", "Chrysanthemum", "Tomato"], "Long-day (short-night) plants include spinach and iris."),
    mc("photoperiod", "Vernalization is:", "A requirement for a long cold period before flowering", ["Flowering triggered by long days", "Seed germination in light", "Dropping leaves in fall"], "Winter wheat must be exposed to winter cold to flower."),
    mc("photoperiod", "The signal that travels from leaves to the shoot tip to start flowering (florigen) is now known to be:", "The FT protein", ["Auxin", "Ethylene", "Sucrose"], "FT is made in leaves under inductive photoperiods and moves through the phloem."),

    /* ---------------------- Nutrition ---------------------- */
    mc("nutrition", "Yellowing (chlorosis) that starts in older leaves suggests a deficiency of a(n):", "Mobile nutrient such as nitrogen", ["Immobile nutrient such as iron", "Micronutrient only", "Excess of water"], "Mobile nutrients move from old leaves to new ones, so old leaves show symptoms first."),
    mc("nutrition", "Which element sits at the center of the chlorophyll molecule?", "Magnesium", ["Iron", "Nitrogen", "Potassium"], "Mg deficiency causes chlorosis between the veins of older leaves."),
    mc("nutrition", "Interveinal chlorosis in young leaves points to a deficiency of:", "Iron", ["Magnesium", "Nitrogen", "Potassium"], "Iron is immobile, so young leaves are affected first."),
    mc("nutrition", "Blossom-end rot in tomatoes is linked to a deficiency of:", "Calcium", ["Nitrogen", "Phosphorus", "Sulfur"], "Calcium is immobile and needed for cell walls, so fast-growing fruit tissue suffers."),
    mc("nutrition", "Purple or dark leaves and stunted growth suggest a lack of:", "Phosphorus", ["Potassium", "Calcium", "Iron"], "Phosphorus is needed for ATP, nucleic acids and membranes."),
    mc("nutrition", "Scorched leaf edges on older leaves suggest a lack of:", "Potassium", ["Nitrogen", "Iron", "Boron"], "K⁺ controls stomata and activates enzymes."),
    mc("nutrition", "A fertilizer labeled 10-20-10 contains:", "10% N, 20% P₂O₅, 10% K₂O by weight", ["10 g N, 20 g P, 10 g K per kg", "10% K, 20% N, 10% P", "10 parts water to 20 parts fertilizer"], "N-P-K, with phosphorus and potassium expressed as oxides."),
    ms("nutrition", "Which are macronutrients? Select all that apply.", ["Nitrogen", "Potassium", "Sulfur"], ["Iron", "Zinc", "Boron"], "Macronutrients: C, H, O, N, P, K, Ca, Mg, S. Micronutrients: Fe, Mn, Zn, Cu, B, Mo, Cl, Ni."),
    mc("nutrition", "Sulfur is needed to make which amino acids?", "Cysteine and methionine", ["Glycine and alanine", "Lysine and arginine", "Proline and serine"], "S deficiency yellows young leaves."),

    /* ---------------------- Life cycles ---------------------- */
    mc("lifecycles", "In alternation of generations, the sporophyte makes spores by:", "Meiosis", ["Mitosis", "Fertilization", "Binary fission"], "Spores are haploid; the gametophyte then makes gametes by mitosis."),
    mc("lifecycles", "The green, leafy moss plant you usually see is the:", "Gametophyte (haploid)", ["Sporophyte (diploid)", "Spore", "Zygote"], "The moss sporophyte is the stalk and capsule growing from it."),
    mc("lifecycles", "The dominant, leafy generation of a fern is the:", "Sporophyte", ["Gametophyte", "Prothallus", "Spore"], "The gametophyte is a tiny, heart-shaped prothallus."),
    mc("lifecycles", "Clusters of sporangia on the underside of fern fronds are called:", "Sori", ["Strobili", "Rhizoids", "Antheridia"], "Some sori are covered by a flap called an indusium."),
    mc("lifecycles", "Why do mosses and ferns need water to reproduce?", "Their sperm swim to the egg", ["Their spores germinate only underwater", "Their pollen is carried by water", "They lack roots"], "Seed plants solved this with pollen."),
    mc("lifecycles", "The male gametophyte of a flowering plant is the:", "Pollen grain", ["Anther", "Embryo sac", "Ovule"], "It's just 2–3 cells: a tube cell and a generative cell (which makes two sperm)."),
    mc("lifecycles", "The mature female gametophyte (embryo sac) of most angiosperms has:", "7 cells and 8 nuclei", ["3 cells", "8 cells and 8 nuclei", "1 cell"], "Egg, 2 synergids, 3 antipodals, and a central cell with 2 polar nuclei."),
    mc("lifecycles", "Double fertilization produces:", "A 2n zygote and 3n endosperm", ["Two 2n zygotes", "A 3n zygote and 2n endosperm", "A 2n zygote and 2n endosperm"], "One sperm fertilizes the egg; the other fuses with the two polar nuclei."),
    mc("lifecycles", "Gametophytes are:", "Haploid (n)", ["Diploid (2n)", "Triploid (3n)", "Tetraploid (4n)"], "They make gametes by mitosis."),
    mc("lifecycles", "Bryophytes anchor themselves with:", "Rhizoids", ["True roots", "Rhizomes", "Haustoria"], "They lack true vascular tissue and roots."),

    /* ---------------------- Flowers ---------------------- */
    mc("flowers", "The male parts of a flower (stamens) consist of:", "Anther and filament", ["Stigma, style and ovary", "Sepals and petals", "Ovules and carpels"], "Together the stamens are the androecium."),
    mc("flowers", "The stigma, style and ovary together make up the:", "Carpel (pistil)", ["Stamen", "Corolla", "Calyx"], "The female parts are the gynoecium."),
    mc("flowers", "All of a flower's sepals together are called the:", "Calyx", ["Corolla", "Androecium", "Receptacle"], "All the petals together are the corolla."),
    mc("flowers", "A 'perfect' flower is one that has:", "Both stamens and carpels", ["All four flower parts", "No petals", "Only stamens"], "A complete flower has sepals, petals, stamens and carpels."),
    mc("flowers", "Corn has separate male (tassel) and female (ear) flowers on the same plant. It is:", "Monoecious", ["Dioecious", "Perfect", "Complete"], "Dioecious species (holly, ginkgo) have male and female flowers on separate plants."),
    mc("flowers", "An inferior ovary is located:", "Below where the petals and sepals attach", ["Above where the petals and sepals attach", "Inside the anther", "On a separate plant"], "Apples and cucumbers have inferior ovaries; lilies have superior ones."),
    mc("flowers", "Which features suggest wind pollination?", "Small, dull flowers with lots of light pollen and feathery stigmas", ["Bright red tubular flowers", "Strong scent and nectar", "Large white night-blooming flowers"], "Grasses and oaks are wind-pollinated."),
    mc("flowers", "Red, tubular flowers with lots of nectar and little scent are typically pollinated by:", "Hummingbirds", ["Bees", "Moths", "Wind"], "Birds see red well and have a weak sense of smell."),
    mc("flowers", "Bees can see nectar guides on flowers in:", "Ultraviolet light", ["Infrared light", "Red light", "Polarized light only"], "Bees can't see red but can see UV."),
    mc("flowers", "Large, pale, musky-smelling flowers that open at night are adapted for:", "Bats", ["Hummingbirds", "Bees", "Wind"], "Moths prefer white, sweet-scented night flowers."),
    mc("flowers", "A flower with parts in multiples of 3 most likely belongs to a:", "Monocot", ["Eudicot", "Gymnosperm", "Fern"], "Eudicot flower parts come in 4s or 5s."),

    /* ---------------------- Seeds & fruits ---------------------- */
    mc("seeds", "Botanically, a fruit is a:", "Mature ovary", ["Mature ovule", "Swollen stem", "Any sweet plant part"], "The seeds inside are mature ovules."),
    mc("seeds", "A peach is a(n):", "Drupe", ["Berry", "Pome", "Aggregate fruit"], "A drupe has a hard, stony pit (endocarp) around one seed."),
    mc("seeds", "A raspberry, which forms from many ovaries in one flower, is a(n):", "Aggregate fruit", ["Multiple fruit", "Simple fruit", "Pome"], "Multiple fruits (pineapple, fig) form from many fused flowers."),
    mc("seeds", "A pineapple is a:", "Multiple fruit", ["Aggregate fruit", "Berry", "Drupe"], "Many flowers fuse into one fruit."),
    mc("seeds", "Botanically, a tomato is a:", "Berry", ["Vegetable", "Drupe", "Pome"], "A fleshy fruit from one ovary with many seeds. Grapes are berries too."),
    mc("seeds", "An apple is a pome, which is an accessory fruit because:", "Most of the flesh comes from tissue other than the ovary", ["It has many seeds", "It forms from many flowers", "It has a stony pit"], "The flesh develops from the floral tube (hypanthium)."),
    mc("seeds", "Maple 'helicopters' are a dry fruit called a:", "Samara", ["Legume", "Capsule", "Achene"], "Their wings help wind dispersal."),
    mc("seeds", "In a bean seed, the food for the embryo is stored mainly in the:", "Cotyledons", ["Endosperm", "Seed coat", "Radicle"], "In corn, the endosperm stores the food."),
    mc("seeds", "The first part of the embryo to emerge during germination, becoming the root, is the:", "Radicle", ["Plumule", "Epicotyl", "Cotyledon"], "The plumule becomes the shoot."),
    mc("seeds", "In epigeal germination (as in beans), the cotyledons:", "Are pushed above the ground", ["Stay below the ground", "Never form", "Become the roots"], "Peas and corn germinate hypogeally, leaving cotyledons underground."),
    mc("seeds", "The first step of seed germination is:", "Imbibition (taking up water)", ["Photosynthesis", "Flowering", "Pollination"], "Water activates enzymes; in cereals, gibberellin triggers amylase."),
    mc("seeds", "A grain of wheat or corn (caryopsis) is technically a:", "Dry fruit with the seed coat fused to the fruit wall", ["Seed only", "Berry", "Nut"], "That's why a 'kernel' is a whole fruit."),
    mc("seeds", "Dandelions can make seeds without fertilization. This is called:", "Apomixis", ["Double fertilization", "Vernalization", "Parthenocarpy"], "Parthenocarpy is fruit without seeds (seedless bananas)."),

    /* ---------------------- Diversity ---------------------- */
    mc("diversity", "Which group is the closest living relative of land plants?", "Charophytes (green algae)", ["Red algae", "Brown algae (kelp)", "Cyanobacteria"], "Land plants evolved from freshwater charophyte green algae."),
    mc("diversity", "Plants without true vascular tissue are the:", "Bryophytes (mosses, liverworts, hornworts)", ["Ferns", "Lycophytes", "Gymnosperms"], "Vascular plants are tracheophytes."),
    mc("diversity", "Gymnosperm means:", "Naked seed", ["Hidden seed", "Flowering plant", "Seedless plant"], "Their seeds aren't enclosed in a fruit."),
    ms("diversity", "Which are gymnosperms? Select all that apply.", ["Ginkgo", "Cycads", "Pines"], ["Magnolias", "Ferns", "Horsetails"], "The gymnosperms are conifers, cycads, Ginkgo and gnetophytes."),
    mc("diversity", "Monocots typically have:", "One cotyledon, parallel veins and scattered stem bundles", ["Two cotyledons, net veins and a ring of stem bundles", "One cotyledon and taproots", "Flower parts in multiples of 5"], "Eudicots have two cotyledons, net veins, a ring of bundles and parts in 4s or 5s."),
    mc("diversity", "Eudicot pollen typically has:", "Three openings (tricolpate)", ["One opening", "No openings", "Wings"], "Monocot pollen has a single opening."),
    mc("diversity", "Which family has square stems, opposite leaves and aromatic oils?", "Lamiaceae (mints)", ["Poaceae (grasses)", "Rosaceae (roses)", "Brassicaceae (mustards)"], "Basil, mint and sage are all Lamiaceae."),
    mc("diversity", "A 'flower' that is really a head of many tiny florets belongs to the:", "Asteraceae", ["Fabaceae", "Solanaceae", "Orchidaceae"], "Daisies and sunflowers have ray and disk florets."),
    mc("diversity", "Flowers with 4 petals in a cross shape are typical of the:", "Brassicaceae (mustard family)", ["Rosaceae", "Lamiaceae", "Poaceae"], "Its old name, Cruciferae, means 'cross-bearing'. Includes cabbage and broccoli."),
    mc("diversity", "Tomatoes, potatoes and peppers belong to the:", "Solanaceae (nightshades)", ["Fabaceae", "Rosaceae", "Brassicaceae"], "Many nightshades contain alkaloids."),
    mc("diversity", "Which family is the largest family of flowering plants?", "Orchidaceae", ["Poaceae", "Asteraceae", "Fabaceae"], "With roughly 28,000 species, orchids narrowly beat the Asteraceae."),
    mc("diversity", "Pea-shaped flowers, pods and root nodules point to the:", "Fabaceae (legumes)", ["Poaceae", "Rosaceae", "Asteraceae"], "Beans, peas, peanuts and clover."),
    mc("diversity", "Horsetails (Equisetum) have stems stiffened with:", "Silica", ["Calcium carbonate", "Chitin", "Cork"], "They were once used to scour pots."),
    mc("diversity", "The oldest living lineage of flowering plants is represented by:", "Amborella", ["Magnolia", "Ginkgo", "Arabidopsis"], "Amborella trichopoda is a shrub found only on New Caledonia."),
    mc("diversity", "Cryptogams are plants and algae that:", "Reproduce by spores, not seeds", ["Make seeds in cones", "Make flowers", "Are always parasitic"], "The name means 'hidden reproduction'."),

    /* ---------------------- Evolution ---------------------- */
    mc("evolution", "Which adaptations first let plants survive on dry land?", "A cuticle and stomata", ["Flowers and fruit", "Seeds", "Wood"], "Waterproofing came first; vascular tissue, seeds and flowers came later."),
    mc("evolution", "Cooksonia (~425 million years ago) is among the earliest known:", "Vascular plants", ["Flowering plants", "Seed plants", "Mosses"], "It had simple branching stems with sporangia at the tips and no leaves."),
    mc("evolution", "Most of the world's coal formed from swamp forests of the:", "Carboniferous", ["Cretaceous", "Ordovician", "Neogene"], "Giant lycophytes (Lepidodendron), Calamites and seed ferns."),
    mc("evolution", "Flowering plants appeared and spread rapidly during the:", "Cretaceous", ["Carboniferous", "Silurian", "Permian"], "About 130 million years ago; Archaefructus is an early fossil."),
    mc("evolution", "The Rhynie chert in Scotland preserves:", "Early Devonian land plants and fungi in remarkable cellular detail", ["The first flowers", "Carboniferous coal forests", "Dinosaur-era conifers"], "About 400 million years old, it even shows early mycorrhizae."),
    mc("evolution", "Lycophytes have small leaves with a single vein, called:", "Microphylls", ["Megaphylls", "Cladodes", "Bracts"], "Ferns and seed plants have megaphylls with branching veins."),
    mc("evolution", "Palynology, the study of fossil pollen, is used to:", "Reconstruct past vegetation and climate", ["Date rocks by radioactivity", "Measure tree heights", "Count tree rings"], "Pollen is tough and preserved in lake sediments and peat."),
    mc("evolution", "Permineralized (petrified) wood forms when:", "Minerals fill and replace plant cells", ["Plants are pressed into thin carbon films", "Leaves leave an imprint in mud", "Wood turns into coal"], "Compressions leave carbon films; impressions leave only the shape."),
    mc("evolution", "C₄ grasslands spread widely:", "Within the last ~30 million years, especially ~8 million years ago", ["In the Carboniferous", "Before the first land plants", "In the last 10,000 years only"], "Falling CO₂ and drier climates favored C₄ grasses."),
    mc("evolution", "Polyploidy is important in plant evolution because it can:", "Create a new species in a single generation", ["Prevent all mutations", "Make plants haploid", "Only occur in animals"], "Polyploids often can't breed with their parents. Wheat is hexaploid."),

    /* ---------------------- Ecology ---------------------- */
    mc("ecology", "About what percentage of the energy at one trophic level passes to the next?", "About 10%", ["About 1%", "About 50%", "About 90%"], "Plants themselves capture only around 1% of the sunlight that reaches them."),
    mc("ecology", "Black walnut's juglone, which harms nearby plants, is an example of:", "Allelopathy", ["Mutualism", "Commensalism", "Phototropism"], "Some plants release chemicals that suppress their neighbors."),
    mc("ecology", "Primary succession begins on:", "Bare rock or newly formed land", ["Land cleared by fire", "An abandoned farm field", "A mature forest"], "Lichens and mosses are pioneers; secondary succession starts with soil already present."),
    mc("ecology", "Dodder and mistletoe are:", "Parasitic plants", ["Epiphytes", "Carnivorous plants", "Mycorrhizal fungi"], "They tap into host vascular tissue with haustoria (mistletoe is partly photosynthetic)."),
    mc("ecology", "Spanish moss and many orchids grow on other plants without harming them. They are:", "Epiphytes", ["Parasites", "Saprophytes", "Allelopathic"], "Spanish moss is a bromeliad, not a moss."),
    mc("ecology", "In the nitrogen cycle, converting ammonium to nitrate is:", "Nitrification", ["Nitrogen fixation", "Denitrification", "Ammonification"], "Denitrification returns N₂ to the air; ammonification releases NH₄⁺ from decaying matter."),
    mc("ecology", "Most water moving from land to the atmosphere passes through:", "Plant transpiration", ["Evaporation from lakes", "Sublimation", "Volcanoes"], "Transpiration accounts for the majority of land evapotranspiration."),
    mc("ecology", "Kudzu and purple loosestrife are examples of:", "Invasive species", ["Endangered species", "Keystone natives", "Crops"], "They outcompete native plants."),

    /* ---------------------- Genetics & GMOs ---------------------- */
    mc("genetics", "A cross between two heterozygous pea plants (Tt × Tt) gives what phenotypic ratio?", "3 tall : 1 dwarf", ["1 tall : 1 dwarf", "1 : 2 : 1 tall : medium : dwarf", "All tall"], "The genotypic ratio is 1 TT : 2 Tt : 1 tt."),
    mc("genetics", "A dihybrid cross (RrYy × RrYy) gives what phenotypic ratio?", "9 : 3 : 3 : 1", ["3 : 1", "1 : 1 : 1 : 1", "1 : 2 : 1"], "Independent assortment of two genes."),
    mc("genetics", "Red snapdragons crossed with white snapdragons give pink offspring. This is:", "Incomplete dominance", ["Codominance", "Complete dominance", "Epistasis"], "The F₂ has a 1 red : 2 pink : 1 white ratio."),
    mc("genetics", "Agrobacterium tumefaciens is used to make GMOs because it naturally:", "Transfers DNA from its Ti plasmid into plant cells", ["Kills insects", "Fixes nitrogen", "Makes plants polyploid"], "Scientists replace its tumor genes with useful ones."),
    mc("genetics", "Bt crops are protected from caterpillars by a gene from:", "Bacillus thuringiensis", ["Agrobacterium tumefaciens", "Rhizobium", "Phytophthora infestans"], "The Bt toxin is harmless to people but kills specific insect larvae."),
    mc("genetics", "Golden Rice was engineered to produce:", "β-carotene (provitamin A)", ["Extra protein", "Insecticide", "Iron"], "It targets vitamin A deficiency."),
    mc("genetics", "Which GMO crop saved Hawaii's papaya industry?", "Virus-resistant papaya (against ringspot virus)", ["Bt papaya", "Herbicide-tolerant papaya", "Golden papaya"], "It carries a gene from the virus itself, which triggers resistance."),
    mc("genetics", "Bread wheat is:", "Hexaploid (6 sets of chromosomes)", ["Diploid", "Haploid", "Triploid"], "It arose from hybridization of three ancestral grasses."),
    mc("genetics", "A testcross mates an individual with the dominant phenotype to one that is:", "Homozygous recessive", ["Homozygous dominant", "Heterozygous", "Polyploid"], "If any recessive offspring appear, the unknown parent was heterozygous."),

    /* ---------------------- Applied: food, horticulture, disease ---------------------- */
    mc("applied", "The Irish Potato Famine (1845–49) was caused by:", "Phytophthora infestans, an oomycete (water mold)", ["A fungus causing rust", "Tobacco mosaic virus", "A bacterium causing fire blight"], "Potato late blight; Ireland relied on very few potato varieties."),
    mc("applied", "The first virus ever discovered infects:", "Tobacco (tobacco mosaic virus)", ["Potatoes", "Wheat", "Bananas"], "Discovered in the 1890s by Ivanovsky and Beijerinck."),
    mc("applied", "The American chestnut was nearly wiped out by:", "Chestnut blight, a fungus", ["Dutch elm disease", "Emerald ash borer", "Sudden oak death"], "It arrived in the early 1900s."),
    mc("applied", "The disease triangle says a plant disease needs:", "A susceptible host, a pathogen and a favorable environment", ["Water, light and soil", "A host, a vector and a fungicide", "Heat, humidity and wind"], "Remove any side and the disease can't develop."),
    mc("applied", "Crown gall disease is caused by:", "Agrobacterium tumefaciens", ["Phytophthora", "Erwinia amylovora", "A virus"], "The same bacterium used in genetic engineering."),
    mc("applied", "Fire blight, which blackens apple and pear shoots, is caused by a:", "Bacterium", ["Fungus", "Virus", "Nematode"], "Erwinia amylovora."),
    mc("applied", "Ergot, a fungus that infects rye, is linked historically to:", "'St. Anthony's fire' poisoning", ["The Irish Potato Famine", "Dutch elm disease", "Citrus greening"], "Ergot alkaloids cause convulsions and gangrene."),
    mc("applied", "Which three crops provide most of the world's calories?", "Maize, rice and wheat", ["Potatoes, soybeans and cassava", "Barley, oats and rye", "Sugarcane, bananas and beans"], "Together they're roughly half of human calorie intake."),
    mc("applied", "The Green Revolution, led by Norman Borlaug, relied on:", "Dwarf high-yield wheat and rice, fertilizer and irrigation", ["Genetically engineered crops", "Organic farming only", "Hydroponics"], "Borlaug won the 1970 Nobel Peace Prize."),
    mc("applied", "Maize, beans and squash were domesticated in:", "Mesoamerica", ["The Fertile Crescent", "China", "The Andes"], "The Fertile Crescent gave wheat, barley and lentils; the Andes gave potatoes."),
    mc("applied", "In aquaponics:", "Fish waste fertilizes plants, and plants clean the water for the fish", ["Plants grow in soil under water", "Seaweed is farmed in the ocean", "Plants are grown in air with misted roots"], "Hydroponics uses a nutrient solution without fish."),
    mc("applied", "Grafting joins a:", "Scion (shoot) onto a rootstock", ["Seed onto a cutting", "Leaf onto a root", "Flower onto a fruit"], "Used for apples, citrus and grapes."),
    mc("applied", "The hypersensitive response is a plant defense in which:", "Cells around an infection die to wall off the pathogen", ["The whole plant drops its leaves", "Stomata open wider", "The plant grows faster"], "Systemic acquired resistance (signaled by salicylic acid) then protects the rest of the plant."),

    /* ---------------------- Biochemistry & medicine ---------------------- */
    mc("medicine", "Artemisinin, a key malaria drug, comes from:", "Sweet wormwood (Artemisia annua)", ["Cinchona bark", "Foxglove", "Pacific yew"], "Tu Youyou shared the 2015 Nobel Prize for discovering it."),
    mc("medicine", "Quinine, the first effective malaria treatment, comes from:", "Cinchona bark", ["Willow bark", "Opium poppy", "Madagascar periwinkle"], "Native to the Andes."),
    mc("medicine", "Digoxin, used for heart failure, comes from:", "Foxglove (Digitalis)", ["Pacific yew", "Willow", "Belladonna"], "Too much is toxic."),
    mc("medicine", "Taxol (paclitaxel), a cancer drug, was first found in:", "Pacific yew bark", ["Madagascar periwinkle", "Foxglove", "Cinchona"], "Vincristine and vinblastine come from the Madagascar periwinkle."),
    mc("medicine", "Aspirin was developed from salicylic acid found in:", "Willow bark and meadowsweet", ["Opium poppy", "Coffee", "Foxglove"], "Salicylic acid is also a plant defense hormone."),
    mc("medicine", "Caffeine, nicotine and morphine are all:", "Alkaloids", ["Terpenes", "Phenolics", "Carbohydrates"], "Nitrogen-containing secondary metabolites, often for defense."),
    mc("medicine", "Menthol, natural rubber and taxol are all:", "Terpenes", ["Alkaloids", "Phenolics", "Proteins"], "Terpenes are built from 5-carbon isoprene units."),
    mc("medicine", "Anthocyanins, tannins and lignin are all:", "Phenolic compounds", ["Alkaloids", "Terpenes", "Lipids"], "Anthocyanins color red and blue flowers and fall leaves."),
    mc("medicine", "Suberin, the waterproof polymer in cork and the Casparian strip, is a:", "Lipid-based polymer", ["Protein", "Carbohydrate", "Nucleic acid"], "Cutin, in the cuticle, is similar."),
    mc("medicine", "Phytoremediation means:", "Using plants to remove or contain pollutants", ["Treating plant diseases with medicine", "Breeding plants for medicine", "Using fungicides"], "Sunflowers were used to take up radioactive cesium and strontium near Chernobyl."),
    mc("medicine", "Starch and cellulose are both glucose polymers. The key difference is that:", "Starch has α-linkages and cellulose has β-linkages", ["Cellulose is branched", "Starch contains nitrogen", "Cellulose is made of fructose"], "Most animals can't digest β-linkages without microbes."),

    /* ---------------------- History ---------------------- */
    mc("history", "Who is called the 'father of botany'?", "Theophrastus", ["Linnaeus", "Aristotle", "Mendel"], "A student of Aristotle who wrote Enquiry into Plants (~300 BCE)."),
    mc("history", "Carl Linnaeus's Species Plantarum (1753) is the starting point for:", "Binomial plant names", ["Plant genetics", "Cell theory", "The Calvin cycle"], "Genus + species, like Zea mays."),
    mc("history", "Melvin Calvin worked out the path of carbon in photosynthesis using:", "Radioactive carbon-14", ["Oxygen-18", "Microscopes", "Pea crosses"], "He won the 1961 Nobel Prize in Chemistry."),
    mc("history", "Barbara McClintock discovered transposons ('jumping genes') in:", "Maize", ["Peas", "Arabidopsis", "Wheat"], "She won the 1983 Nobel Prize."),
    mc("history", "Who wrote De Materia Medica, a medical herbal used for about 1,500 years?", "Dioscorides", ["Theophrastus", "Linnaeus", "Hooke"], "A first-century Greek physician."),
    mc("history", "Robert Hooke coined the word 'cell' after looking at:", "Cork", ["Onion skin", "Pond water", "Leaves"], "Published in Micrographia (1665)."),
    mc("history", "Jan Ingenhousz (1779) showed that plants:", "Release 'good air' (oxygen) only in light", ["Absorb nitrogen from air", "Grow toward gravity", "Have cells"], "Building on Priestley's mint-and-mouse experiments."),
    mc("history", "The Svalbard Global Seed Vault is an example of:", "Ex situ conservation of plant genetic diversity", ["A botanical garden", "A GMO research lab", "A herbarium of pressed plants"], "It stores backup copies of seeds from gene banks worldwide."),
  ],
  generators: [
    gen("transport", "solute", "Solute and water potential", (rand) => {
      const [name, i] = pick(rand, [["sucrose", 1], ["glucose", 1], ["NaCl", 2], ["CaCl₂", 3]] as const);
      const c = pick(rand, [0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5]);
      const tc = pick(rand, [20, 22, 25, 27, 30]);
      const T = tc + 273;
      const psiS = -i * c * 0.0831 * T;
      if (rand() < 0.5) {
        return {
          prompt: `What is the solute potential (Ψs) of a ${c} M ${name} solution at ${tc} °C, in bars? (Ψs = −iCRT, R = 0.0831 L·bar/(mol·K))`,
          value: psiS,
          unit: "bar",
          format: (v) => `${signed(v)} bar`,
          distractors: [-psiS, -c * 0.0831 * tc * i, i === 1 ? psiS * 2 : psiS / i],
          explanation: `Ψs = −iCRT = −${i} × ${c} mol/L × 0.0831 × ${T} K = ${signed(psiS)} bar${i > 1 ? ` (${name} splits into ${i} ions, so i = ${i})` : ` (${name} doesn't ionize, so i = 1)`}. Remember to use kelvin.`,
        };
      }
      const psiP = pick(rand, [0.5, 1, 2, 3, 4]);
      const psi = psiS + psiP;
      return {
        prompt: `A plant cell's sap behaves like a ${c} M ${name} solution at ${tc} °C, and its pressure potential is +${psiP} bar. What is the cell's water potential? (Ψ = Ψs + Ψp, Ψs = −iCRT, R = 0.0831 L·bar/(mol·K))`,
        value: psi,
        unit: "bar",
        format: (v) => `${signed(v)} bar`,
        distractors: [psiS - psiP, psiS, -psiS + psiP],
        explanation: `Ψs = −${i} × ${c} × 0.0831 × ${T} = ${signed(psiS)} bar. Ψ = Ψs + Ψp = ${signed(psiS)} + ${psiP} = ${signed(psi)} bar.`,
      };
    }),
    gen("transport", "potometer", "Potometer transpiration rate", (rand) => {
      const d = pick(rand, [0.5, 0.8, 1, 1.2, 1.5, 2]);
      const L = pick(rand, [12, 18, 25, 30, 40, 48, 60, 75]);
      const t = pick(rand, [2, 4, 5, 6, 10, 15]);
      const area = (Math.PI * d * d) / 4;
      const rate = (area * L) / t;
      return {
        prompt: `In a potometer, an air bubble moves ${L} mm along a capillary tube with an internal diameter of ${d} mm in ${t} minutes. What is the rate of water uptake in mm³ per minute?`,
        value: rate,
        unit: "mm³/min",
        distractors: [(Math.PI * d * d * L) / t, ((d / 2) ** 2 * L) / t, (Math.PI * d * L) / t],
        explanation: `Volume = πr²L = π × (${d / 2} mm)² × ${L} mm = ${sigfig(area * L, 3)} mm³. Rate = ${sigfig(area * L, 3)} ÷ ${t} min = ${sigfig(rate, 3)} mm³/min (1 mm³ = 1 µL). Use the radius, not the diameter.`,
      };
    }),
    gen("leaves", "stomata", "Stomatal density", (rand) => {
      const fov = pick(rand, [0.4, 0.45, 0.5]);
      const n = int(rand, 8, 60);
      const area = Math.PI * (fov / 2) ** 2;
      const dens = n / area;
      return {
        prompt: `At 400×, the microscope's field of view is ${fov} mm across. You count ${n} stomata in one field on a leaf peel. What is the stomatal density in stomata per mm²?`,
        value: dens,
        unit: "per mm²",
        tol: 0.03,
        distractors: [n / (Math.PI * fov * fov), n / (fov * fov), n / fov],
        explanation: `Field area = π(d/2)² = π × (${fov / 2})² = ${sigfig(area, 3)} mm². Density = ${n} ÷ ${sigfig(area, 3)} = ${sigfig(dens, 3)} stomata/mm².`,
      };
    }),
    gen("photosynthesis", "calvin", "Calvin cycle bookkeeping", (rand) => {
      const what = pick(rand, ["glucose", "G3P"] as const);
      const n = pick(rand, what === "glucose" ? [1, 2, 3, 5, 10] : [1, 2, 4, 6, 10]);
      const co2 = n * (what === "glucose" ? 6 : 3);
      const ask = pick(rand, ["ATP", "NADPH", "CO₂", "turns"] as const);
      const per = { ATP: 3, NADPH: 2, "CO₂": 1, turns: 1 }[ask];
      const v = co2 * per;
      const label = ask === "turns" ? "turns of the Calvin cycle" : `molecules of ${ask}`;
      const noun = what === "glucose" ? (n === 1 ? "molecule of glucose" : "molecules of glucose") : n === 1 ? "net molecule of G3P" : "net molecules of G3P";
      return {
        prompt: `How many ${label} are needed to make ${n} ${noun}?`,
        value: v,
        sig: 4,
        tol: 0.001,
        format: (x) => sigfig(x, 4),
        distractors: [co2 * (ask === "ATP" ? 2 : ask === "NADPH" ? 3 : 2), v - per, co2 * (ask === "ATP" ? 6 : 4), v + per * 3],
        explanation: `Each CO₂ fixed costs 3 ATP and 2 NADPH, and each turn fixes one CO₂. ${n} ${what} contains ${co2} carbons, so ${co2} CO₂ (${co2} turns): ${co2 * 3} ATP and ${co2 * 2} NADPH. Answer: ${v}.`,
      };
    }),
    gen("photosynthesis", "gross", "Gross vs net photosynthesis", (rand) => {
      const net = pick(rand, [4, 6, 8, 10, 12, 15, 18, 24]);
      const resp = pick(rand, [1, 2, 3, 4, 5, 6]);
      const gross = net + resp;
      const mode = int(rand, 0, 1);
      if (mode === 0) return { prompt: `A leaf disk releases O₂ at ${net} µmol/h in the light and uses O₂ at ${resp} µmol/h in the dark. Assuming respiration is the same in light, what is its gross photosynthesis rate?`, value: gross, unit: "µmol O₂/h", tol: 0.001, format: (x) => `${sigfig(x, 3)} µmol O₂/h`, distractors: [net - resp, net, resp], explanation: `Gross = net + respiration = ${net} + ${resp} = ${gross} µmol O₂/h. The O₂ measured in light is what's left after respiration.` };
      return { prompt: `A plant's gross photosynthesis is ${gross} µmol CO₂/h and its respiration is ${resp} µmol CO₂/h. What is its net CO₂ uptake?`, value: net, unit: "µmol CO₂/h", tol: 0.001, format: (x) => `${sigfig(x, 3)} µmol CO₂/h`, distractors: [gross + resp, gross, resp], explanation: `Net = gross − respiration = ${gross} − ${resp} = ${net} µmol CO₂/h.` };
    }),
    gen("photoperiod", "flowering", "Will it flower?", (rand) => {
      for (;;) {
        const cs = pick(rand, [9, 10, 11, 12, 13, 14]);
        const cl = pick(rand, [9, 10, 11, 12, 13, 14]);
        const dark = pick(rand, [6, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
        const flash = pick(rand, ["none", "none", "R", "R-FR", "R-FR-R"] as const);
        const broken = flash === "R" || flash === "R-FR-R";
        const night = broken ? dark / 2 : dark;
        if (Math.abs(night - cs) < 1 || Math.abs(night - cl) < 1) continue;
        const sdp = night > cs;
        const ldp = night < cl;
        const opts = ["Only the short-day plant", "Only the long-day plant", "Both plants", "Neither plant"];
        const ans = sdp && ldp ? opts[2] : sdp ? opts[0] : ldp ? opts[1] : opts[3];
        const flashText = { none: "", R: ", with a brief flash of red light in the middle of each night", "R-FR": ", with a flash of red light followed immediately by far-red light in the middle of each night", "R-FR-R": ", with flashes of red, then far-red, then red light in the middle of each night" }[flash];
        return {
          prompt: `A short-day plant has a critical night length of ${cs} hours, and a long-day plant has a critical night length of ${cl} hours. Both are grown with ${24 - dark} hours of light and ${dark} hours of darkness${flashText}. Which will flower?`,
          answer: ans,
          distractors: opts.filter((o) => o !== ans),
          explanation: `${broken ? `The last flash is red, so the night is broken into two dark periods of ${night} hours.` : flash === "R-FR" ? "Far-red light reverses the red flash, so the night counts as unbroken: " + dark + " hours." : `The uninterrupted night is ${dark} hours.`} The short-day plant needs a night longer than ${cs} h (${sdp ? "yes" : "no"}); the long-day plant needs a night shorter than ${cl} h (${ldp ? "yes" : "no"}).`,
        };
      }
    }, 2),
    gen("genetics", "cross", "Mendelian cross probabilities", (rand) => {
      for (;;) {
        const two = rand() < 0.45;
        const [t1, t2] = (() => {
          const a = int(rand, 0, TRAITS.length - 1);
          let b = int(rand, 0, TRAITS.length - 2);
          if (b >= a) b++;
          return [TRAITS[a], TRAITS[b]];
        })();
        const g = (): Geno => pick(rand, [0, 1, 1, 2] as Geno[]);
        if (!two) {
          const [a, b] = [g(), g()];
          const r = oneGene(a, b);
          const ask = pick(rand, ["dom", "rec", "het"] as const);
          const v = r[ask];
          if (v === 0 || v === 1) continue;
          const L = t1[2];
          const what = ask === "dom" ? t1[0] : ask === "rec" ? t1[1] : `heterozygous (${L}${L.toLowerCase()})`;
          return {
            prompt: `In peas, ${t1[3]}. A plant with genotype ${genoText(a, L)} is crossed with one that is ${genoText(b, L)}. What fraction of the offspring will be ${what}?`,
            value: v,
            tol: 0.01,
            format: (x) => fraction(x),
            distractors: [1 - v, v / 2, Math.min(1, v * 2), 0.75, 0.5, 0.25],
            explanation: `Parent gametes: ${genoText(a, L)} gives ${L} with probability ${fraction(a / 2)}; ${genoText(b, L)} gives ${L} with probability ${fraction(b / 2)}. P(${ask === "dom" ? `at least one ${L}` : ask === "rec" ? `${L.toLowerCase()}${L.toLowerCase()}` : "one of each"}) = ${fraction(v)}.`,
          };
        }
        const [a1, b1, a2, b2] = [g(), g(), g(), g()];
        const r1 = oneGene(a1, b1);
        const r2 = oneGene(a2, b2);
        const d1 = rand() < 0.5;
        const d2 = rand() < 0.5;
        const p1 = d1 ? r1.dom : r1.rec;
        const p2 = d2 ? r2.dom : r2.rec;
        const v = p1 * p2;
        if (v === 0 || v === 1 || p1 === 1 || p2 === 1) continue;
        const [L1, L2] = [t1[2], t2[2]];
        const pa = genoText(a1, L1) + genoText(a2, L2);
        const pb = genoText(b1, L1) + genoText(b2, L2);
        const ph = `${d1 ? t1[0] : t1[1]} and ${d2 ? t2[0] : t2[1]}`;
        return {
          prompt: `In peas, ${t1[3]}, and ${t2[3]}. The genes assort independently. If ${pa} is crossed with ${pb}, what fraction of the offspring will be ${ph}?`,
          value: v,
          tol: 0.01,
          format: (x) => fraction(x),
          distractors: [p1 + p2 - v, p1, p2, 9 / 16, 3 / 16, 1 / 16],
          explanation: `Treat each gene separately and multiply. P(${d1 ? t1[0] : t1[1]}) = ${fraction(p1)}; P(${d2 ? t2[0] : t2[1]}) = ${fraction(p2)}. ${fraction(p1)} × ${fraction(p2)} = ${fraction(v)}.`,
        };
      }
    }),
    gen("genetics", "chisq", "Chi-square test of a cross", (rand) => {
      const kind = pick(rand, ["3:1", "1:1", "9:3:3:1", "1:2:1"] as const);
      const ratio = { "3:1": [3, 1], "1:1": [1, 1], "9:3:3:1": [9, 3, 3, 1], "1:2:1": [1, 2, 1] }[kind];
      const labels = {
        "3:1": ["Purple flowers", "White flowers"],
        "1:1": ["Tall", "Dwarf"],
        "9:3:3:1": ["Round yellow", "Round green", "Wrinkled yellow", "Wrinkled green"],
        "1:2:1": ["Red", "Pink", "White"],
      }[kind];
      const sum = ratio.reduce((a, b) => a + b, 0);
      const N = pick(rand, [160, 200, 240, 320, 400, 480, 556, 800]);
      const exp = ratio.map((r) => (N * r) / sum);
      const obs = exp.map((e) => Math.max(1, Math.round(e * (1 + (rand() - 0.5) * 0.3))));
      obs[obs.length - 1] += N - obs.reduce((a, b) => a + b, 0);
      if (obs[obs.length - 1] < 1) obs[obs.length - 1] = 1;
      const total = obs.reduce((a, b) => a + b, 0);
      const e2 = ratio.map((r) => (total * r) / sum);
      const chi = obs.reduce((acc, o, k) => acc + (o - e2[k]) ** 2 / e2[k], 0);
      const df = ratio.length - 1;
      const crit = [3.84, 5.99, 7.81][df - 1];
      return {
        prompt: `A cross is expected to give a ${kind} ratio. The offspring counts are in the table. What is the chi-square (χ²) value?`,
        table: { head: ["Phenotype", "Observed"], rows: labels.map((l, k) => [l, obs[k]]) },
        value: chi,
        tol: 0.02,
        format: (x) => sigfig(x, 3),
        distractors: [obs.reduce((acc, o, k) => acc + (o - e2[k]) ** 2 / o, 0), obs.reduce((acc, o, k) => acc + Math.abs(o - e2[k]) / e2[k], 0), chi * df],
        explanation: `Expected (total ${total}): ${e2.map((e) => sigfig(e, 4)).join(", ")}. χ² = Σ(O − E)²/E = ${sigfig(chi, 3)}. With ${df} degree${df > 1 ? "s" : ""} of freedom the critical value at p = 0.05 is ${crit}, so we ${chi > crit ? "reject" : "fail to reject"} the expected ratio.`,
      };
    }, 2),
  ],
});
