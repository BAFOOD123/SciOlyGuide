// Designer Genes, 2027 Division C. Scope follows content/guides/designer-genes.md; keep them in sync.
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, num, tf } from "../author.ts";
import { int, pick, shuffle } from "../rng.ts";
import { sigfig } from "../format.ts";
import { fraction } from "./kit.ts";
import type { Rng } from "../types.ts";

/* ------------------------------ genetic code ------------------------------ */
const AAS = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
const B = "UCAG";
const CODE: Record<string, string> = {};
for (let i = 0; i < 64; i++) CODE[B[i >> 4]! + B[(i >> 2) & 3]! + B[i & 3]!] = AAS[i]!;
const THREE: Record<string, string> = { A: "Ala", R: "Arg", N: "Asn", D: "Asp", C: "Cys", Q: "Gln", E: "Glu", G: "Gly", H: "His", I: "Ile", L: "Leu", K: "Lys", M: "Met", F: "Phe", P: "Pro", S: "Ser", T: "Thr", W: "Trp", Y: "Tyr", V: "Val" };
const SENSE = Object.keys(CODE).filter((c) => CODE[c] !== "*" && c !== "AUG");
const STOPS = ["UAA", "UAG", "UGA"];
/** Translate from the first AUG until a stop; returns "Met-Phe-…". */
function translate(rna: string): string {
  const start = rna.indexOf("AUG");
  if (start < 0) return "(no start codon)";
  const out: string[] = [];
  for (let i = start; i + 3 <= rna.length; i += 3) {
    const aa = CODE[rna.slice(i, i + 3)];
    if (aa === undefined || aa === "*") break;
    out.push(THREE[aa] ?? aa);
  }
  return out.join("-");
}
const COMP: Record<string, string> = { A: "T", T: "A", G: "C", C: "G", U: "A" };
const rev = (s: string) => [...s].reverse().join("");
const compDNA = (s: string) => [...s].map((c) => COMP[c]).join("");
const triplets = (s: string) => s.match(/.{1,3}/g)!.join(" ");

/* ------------------------------ genotype math ------------------------------ */
type G = 0 | 1 | 2; // dominant allele count
/** Offspring distribution [P(0), P(1), P(2)] dominant alleles for one gene. */
function offspring(a: G, b: G): [number, number, number] {
  const pa = a / 2;
  const pb = b / 2;
  return [(1 - pa) * (1 - pb), pa * (1 - pb) + (1 - pa) * pb, pa * pb];
}
const geno = (g: G, L: string) => (g === 2 ? L + L : g === 1 ? L + L.toLowerCase() : L.toLowerCase() + L.toLowerCase());

interface Epi {
  name: string;
  ratio: string;
  setup: string;
  genes: [string, string];
  pheno: (a: G, b: G) => string;
  phenos: string[];
}
const EPI: Epi[] = [
  { name: "recessive epistasis", ratio: "9:3:4", setup: "In Labrador retrievers, B (black) is dominant to b (chocolate), but ee dogs are yellow regardless of the B gene.", genes: ["B", "E"], pheno: (b, e) => (e === 0 ? "yellow" : b > 0 ? "black" : "chocolate"), phenos: ["black", "chocolate", "yellow"] },
  { name: "duplicate recessive epistasis (complementary genes)", ratio: "9:7", setup: "In sweet peas, flowers are purple only if a plant has at least one dominant allele of both C and P; otherwise they're white.", genes: ["C", "P"], pheno: (c, p) => (c > 0 && p > 0 ? "purple" : "white"), phenos: ["purple", "white"] },
  { name: "dominant epistasis", ratio: "12:3:1", setup: "In summer squash, any W allele makes the fruit white. In ww plants, Y gives yellow fruit and yy gives green fruit.", genes: ["W", "Y"], pheno: (w, y) => (w > 0 ? "white" : y > 0 ? "yellow" : "green"), phenos: ["white", "yellow", "green"] },
  { name: "duplicate dominant epistasis", ratio: "15:1", setup: "In shepherd's purse, seed capsules are triangular if a plant has a dominant allele of A or B (or both); only aabb plants have ovate capsules.", genes: ["A", "B"], pheno: (a, b) => (a > 0 || b > 0 ? "triangular" : "ovate"), phenos: ["triangular", "ovate"] },
  { name: "dominant suppression", ratio: "13:3", setup: "In chickens, C allows colored feathers, but the dominant inhibitor I blocks color. Only iiC_ birds are colored; all others are white.", genes: ["I", "C"], pheno: (i, c) => (i === 0 && c > 0 ? "colored" : "white"), phenos: ["colored", "white"] },
];

/** Binomial coefficient. */
function choose(n: number, k: number): number {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

function threePointData(rand: Rng) {
  const letters = shuffle(["A", "B", "C"], rand);
  const [x, y, z] = letters as [string, string, string]; // true order x–y–z
  const N = pick(rand, [1000, 2000]);
  const d1 = pick(rand, [0.06, 0.08, 0.1, 0.12, 0.15, 0.18, 0.2]);
  const d2 = pick(rand, [0.05, 0.07, 0.09, 0.11, 0.14, 0.16]);
  const coc = pick(rand, [0.4, 0.5, 0.6, 0.7, 0.8, 1]);
  const dco = Math.max(2, Math.round(d1 * d2 * N * coc));
  const s1 = Math.round(d1 * N) - dco;
  const s2 = Math.round(d2 * N) - dco;
  const par = N - s1 - s2 - dco;
  const split = (n: number) => {
    const a = Math.round(n * (0.45 + rand() * 0.1));
    return [a, n - a] as const;
  };
  // Parental haplotype: true = dominant allele.
  const h1: Record<string, boolean> = { [x]: rand() < 0.5, [y]: rand() < 0.5, [z]: rand() < 0.5 };
  const hap = (from1: Record<string, boolean>) => ["A", "B", "C"].map((g) => ((from1[g] ? h1[g] : !h1[g]) ? g : g.toLowerCase())).join("");
  const comp = (m: Record<string, boolean>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, !v]));
  const classes: { kind: string; g: Record<string, boolean>; n: number }[] = [];
  const add = (kind: string, m: Record<string, boolean>, n: number) => {
    const [a, b] = split(n);
    classes.push({ kind, g: m, n: a }, { kind, g: comp(m), n: b });
  };
  add("parental", { [x]: true, [y]: true, [z]: true }, par);
  add("sco1", { [x]: true, [y]: false, [z]: false }, s1);
  add("sco2", { [x]: true, [y]: true, [z]: false }, s2);
  add("dco", { [x]: true, [y]: false, [z]: true }, dco);
  const rows = shuffle(classes, rand).map((c) => [hap(c.g), c.n] as [string, number]);
  const rx = (s1 + dco) / N;
  const ry = (s2 + dco) / N;
  return { x, y, z, N, s1, s2, dco, par, rows, rx, ry, coc: dco / (rx * ry * N) };
}

export default defineBank({
  event: "designer-genes",
  name: "Designer Genes",
  blurb: "Mendelian, population and molecular genetics plus lab techniques: crosses, pedigrees, mapping, Hardy–Weinberg, replication, gene expression, PCR, cloning and CRISPR.",
  topics: [
    { slug: "mendel", group: "Mendelian genetics", label: "Mendel's laws & probability" },
    { slug: "patterns", group: "Mendelian genetics", label: "Beyond simple dominance" },
    { slug: "epistasis", group: "Mendelian genetics", label: "Epistasis", level: 2 },
    { slug: "pedigrees", group: "Mendelian genetics", label: "Pedigrees" },
    { slug: "mapping", group: "Mendelian genetics", label: "Linkage & gene mapping", level: 2 },
    { slug: "meiosis", group: "Cell division", label: "Mitosis & meiosis" },
    { slug: "chromosomes", group: "Cell division", label: "Nondisjunction & karyotypes" },
    { slug: "vdj", group: "Cell division", label: "V(D)J & class switching", level: 3 },
    { slug: "popgen", group: "Population genetics", label: "Hardy–Weinberg & evolution" },
    { slug: "quant", group: "Population genetics", label: "Quantitative traits & heritability", level: 2 },
    { slug: "molevo", group: "Population genetics", label: "Gene duplication & phylogenies" },
    { slug: "dna", group: "DNA", label: "DNA structure & organization" },
    { slug: "replication", group: "DNA", label: "Replication & telomeres" },
    { slug: "repair", group: "DNA", label: "Mutation & repair" },
    { slug: "transcription", group: "Gene expression", label: "Transcription" },
    { slug: "regulation", group: "Gene expression", label: "Regulation & epigenetics" },
    { slug: "translation", group: "Gene expression", label: "RNA processing & translation" },
    { slug: "mobile", group: "Gene expression", label: "Mobile genetic elements", level: 2 },
    { slug: "pcr", group: "Techniques", label: "PCR & sequencing" },
    { slug: "cloning", group: "Techniques", label: "Cloning & expression" },
    { slug: "knockouts", group: "Techniques", label: "Knockouts, knockdowns & CRISPR" },
    { slug: "genomics", group: "Techniques", label: "Genomics techniques", level: 2 },
  ],
  questions: [
    /* ---------------------- Mendel ---------------------- */
    mc("mendel", "Mendel's law of segregation corresponds to which event in meiosis?", "Homologous chromosomes separating in anaphase I", ["Sister chromatids separating in anaphase II", "Crossing over in prophase I", "DNA replication in S phase"], "Each gamete receives one allele of each gene."),
    mc("mendel", "Independent assortment holds for two genes only if they are:", "On different chromosomes or far apart on the same one", ["Close together on the same chromosome", "Both dominant", "On the X chromosome"], "Linked genes tend to be inherited together."),
    mc("mendel", "What phenotypic ratio does a dihybrid testcross (AaBb × aabb) give for unlinked genes?", "1:1:1:1", ["9:3:3:1", "3:1", "1:2:1"], "Each of the four gamete types from AaBb is equally likely."),
    mc("mendel", "In AaBbCc × AaBbCc, what is P(aaB_Cc)?", "3/32", ["1/64", "9/64", "3/16"], "1/4 × 3/4 × 1/2 = 3/32. Multiply probabilities gene by gene."),
    mc("mendel", "Two carriers of a recessive disease have an unaffected child. What is the probability that this child is a carrier?", "2/3", ["1/2", "1/4", "3/4"], "Among unaffected outcomes (AA, Aa, aA), two of three are carriers."),
    mc("mendel", "How many different gametes can an AaBbCcDd individual make (genes unlinked)?", "16", ["8", "4", "32"], "2ⁿ for n heterozygous genes: 2⁴ = 16."),
    mc("mendel", "What phenotypic ratio results from a trihybrid cross (AaBbCc × AaBbCc)?", "27:9:9:9:3:3:3:1", ["9:3:3:1", "1:2:1:2:4:2:1:2:1", "3:1"], "(3:1)³ expanded."),
    num("mendel", "Two carriers of a recessive disorder have 4 children. What is the probability that exactly 2 are affected?", 54 / 256, { tol: 0.01, display: "54/256 ≈ 0.211", distractors: ["1/16", "9/256", "3/8"] }, "C(4,2) × (1/4)² × (3/4)² = 6 × 1/16 × 9/16 = 54/256 ≈ 0.211."),
    mc("mendel", "The sum rule of probability applies to outcomes that are:", "Mutually exclusive (either/or)", ["Independent (both/and)", "Conditional", "Linked"], "Use the product rule for independent events that must all happen."),

    /* ---------------------- Patterns ---------------------- */
    mc("patterns", "A person with blood type AB shows both A and B antigens. This is:", "Codominance", ["Incomplete dominance", "Epistasis", "Pleiotropy"], "ABO also shows multiple alleles (Iᴬ, Iᴮ, i)."),
    mc("patterns", "Crossing two yellow mice (Aʸa × Aʸa) gives a 2:1 ratio of yellow to non-yellow. This shows that:", "AʸAʸ is lethal", ["Yellow is recessive", "The genes are linked", "Yellow is sex-linked"], "The 1:2:1 genotype ratio loses its AʸAʸ class, leaving 2 yellow : 1 non-yellow."),
    mc("patterns", "Marfan syndrome, in which one gene affects the eyes, skeleton and heart, is an example of:", "Pleiotropy", ["Epistasis", "Polygenic inheritance", "Codominance"], "One gene, many effects."),
    mc("patterns", "Two deaf parents, each homozygous for a recessive deafness allele, have only hearing children. This shows:", "Complementation: their mutations are in different genes", ["Their mutations are in the same gene", "Deafness is dominant", "Incomplete penetrance"], "Each child gets a working copy of both genes."),
    mc("patterns", "Prader–Willi and Angelman syndromes, caused by the same chromosome 15 deletion inherited from different parents, illustrate:", "Genomic imprinting", ["Maternal inheritance", "Sex-limited traits", "Anticipation"], "Expression depends on which parent passed on the allele."),
    mc("patterns", "Some people with a dominant polydactyly allele have normal hands. This is called:", "Incomplete penetrance", ["Variable expressivity", "Codominance", "Epistasis"], "Expressivity is the degree to which the trait appears in those who show it."),
    mc("patterns", "Mitochondrial disorders are passed:", "From mothers to all of their children", ["From fathers to all sons", "From fathers to all daughters", "Only to sons"], "The egg supplies essentially all mitochondria."),
    mc("patterns", "Pattern baldness is more common in males because it is:", "Sex-influenced", ["Y-linked", "Sex-limited", "Mitochondrial"], "Same genotype, different expression by sex. Sex-limited traits (milk yield) appear in only one sex."),
    mc("patterns", "In snapdragons, red (RR) × white (WW) gives all pink. The F₂ phenotypic ratio is:", "1 red : 2 pink : 1 white", ["3 red : 1 white", "9:3:3:1", "All pink"], "With incomplete dominance, phenotype ratio equals genotype ratio."),

    /* ---------------------- Epistasis ---------------------- */
    mc("epistasis", "Two black Labradors (BbEe × BbEe) mate. What fraction of puppies are yellow?", "1/4", ["3/16", "1/16", "9/16"], "ee puppies (1/4) are yellow regardless of B. The ratio is 9 black : 3 chocolate : 4 yellow."),
    mc("epistasis", "A 9:7 ratio in a dihybrid cross suggests:", "Duplicate recessive epistasis (complementary genes in one pathway)", ["Dominant epistasis", "Recessive epistasis", "Two unlinked genes with no interaction"], "Both genes need a dominant allele, as in two enzyme steps of a pigment pathway."),
    mc("epistasis", "A 12:3:1 ratio is typical of:", "Dominant epistasis", ["Recessive epistasis", "Duplicate dominant epistasis", "Dominant suppression"], "Summer squash color: W masks the Y gene."),
    mc("epistasis", "A 15:1 ratio is typical of:", "Duplicate dominant epistasis", ["Dominant suppression", "Recessive epistasis", "Incomplete dominance"], "Either dominant allele gives the same phenotype; only aabb differs."),
    mc("epistasis", "A 13:3 ratio is typical of:", "Dominant suppression", ["Dominant epistasis", "Duplicate recessive epistasis", "Codominance"], "Chicken feathers: I blocks color, so only iiC_ birds are colored."),
    mc("epistasis", "Epistasis differs from dominance because it involves:", "Interaction between alleles of different genes", ["Interaction between alleles of the same gene", "Genes on the X chromosome", "Environmental effects"], "Dominance is within one gene."),

    /* ---------------------- Pedigrees ---------------------- */
    mc("pedigrees", "Two unaffected parents have an affected child. Which modes of inheritance remain possible?", "Autosomal recessive or X-linked recessive", ["Autosomal dominant", "X-linked dominant", "Y-linked"], "Dominant traits need an affected parent (barring new mutations). X-linked recessive needs an affected son with a carrier mother."),
    mc("pedigrees", "Two affected parents have an unaffected child. The trait is most likely:", "Dominant", ["Recessive", "Mitochondrial", "Y-linked"], "Both parents must be heterozygous and passed on the recessive normal allele."),
    mc("pedigrees", "An affected father passes a trait to all his daughters and none of his sons. The trait is most likely:", "X-linked dominant", ["X-linked recessive", "Y-linked", "Autosomal recessive"], "Daughters get his X; sons get his Y."),
    mc("pedigrees", "Father-to-son transmission rules out:", "X-linked inheritance", ["Autosomal dominant inheritance", "Autosomal recessive inheritance", "Y-linked inheritance"], "Fathers give sons a Y, not an X."),
    mc("pedigrees", "A trait appears mostly in males, skips generations and passes through unaffected mothers. It is most likely:", "X-linked recessive", ["Y-linked", "Autosomal dominant", "Mitochondrial"], "Hemophilia and red-green color blindness are examples."),
    mc("pedigrees", "In a pedigree, a half-filled symbol usually means:", "A carrier", ["An affected individual", "A deceased individual", "An adopted individual"], "Squares are males, circles females, filled symbols affected."),
    mc("pedigrees", "A double horizontal line between two individuals in a pedigree indicates:", "A consanguineous mating (relatives)", ["Twins", "Divorce", "Adoption"], "Cousin marriages raise the chance of autosomal recessive disorders."),
    mc("pedigrees", "A woman's brother has hemophilia (X-linked recessive), and her parents are unaffected. What is the chance that she is a carrier?", "1/2", ["1/4", "2/3", "1"], "Her mother must be a carrier; the woman got one of her mother's two X's."),

    /* ---------------------- Mapping ---------------------- */
    mc("mapping", "1% recombination frequency equals:", "1 map unit (1 centimorgan)", ["1 megabase", "1 gene", "100 base pairs"], "Map distance is based on crossover frequency, not physical length."),
    mc("mapping", "Why can recombination frequency never exceed 50%?", "Unlinked genes assort independently, giving 50% recombinants at most", ["Chromosomes can only cross over once", "Crossing over is lethal above 50%", "Half the gametes die"], "Multiple crossovers between far-apart genes average out to 50%."),
    mc("mapping", "In a testcross of a dihybrid, the two most numerous offspring classes are the:", "Parental types", ["Recombinant types", "Double crossovers", "Lethal types"], "Recombinants require a crossover between the genes."),
    mc("mapping", "In a three-point testcross, the two least numerous classes are:", "Double crossovers", ["Parentals", "Single crossovers in the larger interval", "Wild type"], "Two crossovers at once are rare."),
    mc("mapping", "How do you identify the middle gene in a three-point cross?", "It is the one whose alleles are switched between the parental and double-crossover classes", ["It has the most dominant alleles", "It's always listed second", "It appears in the most recombinants"], "A double crossover swaps only the middle gene relative to the parental combination."),
    mc("mapping", "Interference is calculated as:", "1 − coefficient of coincidence", ["Observed doubles × expected doubles", "RF₁ + RF₂", "1 / coefficient of coincidence"], "Coincidence = observed double crossovers ÷ expected (RF₁ × RF₂ × total)."),
    mc("mapping", "Map distances over long intervals are usually underestimates because:", "Double crossovers restore the parental combination and go unseen", ["Long chromosomes don't cross over", "Recombinants die", "Linkage increases with distance"], "That's why adding shorter intervals gives a better estimate."),
    mc("mapping", "Who made the first genetic map, using Drosophila X-linked genes (1913)?", "Alfred Sturtevant", ["Thomas Hunt Morgan", "Gregor Mendel", "Barbara McClintock"], "He was an undergraduate in Morgan's fly lab."),

    /* ---------------------- Meiosis ---------------------- */
    mc("meiosis", "Crossing over happens during:", "Prophase I (pachytene)", ["Metaphase I", "Prophase II", "Anaphase II"], "Homologs are synapsed by the synaptonemal complex."),
    mc("meiosis", "Homologous chromosomes separate during:", "Anaphase I", ["Anaphase II", "Anaphase of mitosis", "Telophase II"], "Sister chromatids separate in anaphase II and in mitosis."),
    mc("meiosis", "Mitosis produces:", "Two genetically identical diploid cells", ["Four different haploid cells", "Two haploid cells", "Four identical diploid cells"], "Meiosis makes four genetically different haploid cells."),
    mc("meiosis", "What holds sister chromatids together until anaphase?", "Cohesin", ["Separase", "Kinetochore", "Synaptonemal complex"], "Separase cuts cohesin at anaphase."),
    mc("meiosis", "In meiosis I, shugoshin's role is to:", "Protect centromeric cohesin so sister chromatids stay together", ["Cut cohesin along chromosome arms", "Form chiasmata", "Attach microtubules to kinetochores"], "This lets homologs separate in meiosis I while sisters wait for meiosis II."),
    mc("meiosis", "About how many chromosome combinations can independent assortment produce in human gametes?", "2²³ ≈ 8.4 million", ["23 × 2 = 46", "2⁴⁶", "23² = 529"], "Each of 23 pairs can orient either way, before counting crossing over."),
    mc("meiosis", "Chiasmata first become visible during:", "Diplotene", ["Leptotene", "Zygotene", "Metaphase II"], "Prophase I: leptotene, zygotene, pachytene, diplotene, diakinesis."),
    mc("meiosis", "Plant cells divide their cytoplasm using a:", "Cell plate", ["Cleavage furrow", "Contractile ring", "Spindle pole"], "Animal cells pinch with a cleavage furrow."),

    /* ---------------------- Chromosomes ---------------------- */
    mc("chromosomes", "Nondisjunction in meiosis I produces:", "Four abnormal gametes (two n+1, two n−1)", ["Two abnormal and two normal gametes", "Four normal gametes", "One abnormal gamete"], "In meiosis II, only two of the four are abnormal."),
    mc("chromosomes", "Turner syndrome's karyotype is:", "45,X", ["47,XXY", "47,XXX", "47,XYY"], "It's the only viable human monosomy."),
    mc("chromosomes", "Klinefelter syndrome's karyotype is:", "47,XXY", ["45,X", "47,XYY", "47,XX,+21"], "Affected individuals are male."),
    mc("chromosomes", "Familial Down syndrome can be caused by a:", "Robertsonian translocation between chromosomes 14 and 21", ["Deletion of 5p", "Inversion of chromosome 9", "Philadelphia chromosome"], "Carriers are balanced but can pass on extra chromosome 21 material."),
    mc("chromosomes", "The Philadelphia chromosome, t(9;22), creates the BCR-ABL fusion and causes:", "Chronic myeloid leukemia", ["Down syndrome", "Cri-du-chat syndrome", "Huntington's disease"], "Imatinib (Gleevec) targets the BCR-ABL kinase."),
    mc("chromosomes", "Cri-du-chat syndrome results from:", "A deletion on chromosome 5p", ["Trisomy 13", "Trisomy 18", "An extra X"], "Named for the cat-like cry of affected infants."),
    mc("chromosomes", "A chromosome with its centromere very near one end is:", "Acrocentric", ["Metacentric", "Submetacentric", "Holocentric"], "Human chromosomes 13, 14, 15, 21 and 22 are acrocentric."),
    mc("chromosomes", "A pericentric inversion:", "Includes the centromere", ["Excludes the centromere", "Moves a segment to another chromosome", "Deletes the centromere"], "A paracentric inversion is all on one arm."),
    mc("chromosomes", "Trisomy 18 is:", "Edwards syndrome", ["Patau syndrome", "Down syndrome", "Klinefelter syndrome"], "Trisomy 13 is Patau syndrome."),

    /* ---------------------- V(D)J ---------------------- */
    mc("vdj", "V(D)J recombination is carried out by the enzymes:", "RAG1 and RAG2", ["AID", "Cre recombinase", "Telomerase"], "They cut at recombination signal sequences, following the 12/23 rule."),
    mc("vdj", "Which enzyme starts both class switch recombination and somatic hypermutation?", "Activation-induced cytidine deaminase (AID)", ["RAG1", "TdT", "Ku70"], "AID deaminates cytosines in switch and variable regions."),
    mc("vdj", "Class switching changes an antibody's:", "Constant region (class), keeping the same antigen specificity", ["Variable region", "Antigen specificity", "Light chain only"], "IgM → IgG, IgA or IgE."),
    mc("vdj", "Terminal deoxynucleotidyl transferase (TdT) adds diversity by:", "Adding random nucleotides at the junctions", ["Mutating the constant region", "Splicing exons", "Joining heavy and light chains"], "These N-nucleotides need no template."),
    mc("vdj", "The ends cut during V(D)J recombination are joined by:", "Non-homologous end joining", ["Homology-directed repair", "Mismatch repair", "Nucleotide excision repair"], "That's why defects in NHEJ cause severe immunodeficiency."),
    mc("vdj", "D segments are found in:", "Heavy chains (and TCR β/δ), but not antibody light chains", ["Light chains only", "Both heavy and light chains", "Neither chain"], "Light chains join V to J directly."),
    tf("vdj", "V(D)J recombination happens in the germline, so it is passed to offspring.", false, "It's somatic, happening only in developing B and T cells."),

    /* ---------------------- Population genetics ---------------------- */
    mc("popgen", "Which is NOT an assumption of Hardy–Weinberg equilibrium?", "Natural selection acts on the population", ["No mutation", "Random mating", "Large population size"], "Hardy–Weinberg assumes no selection, mutation, migration or drift, and random mating."),
    mc("popgen", "In a population, 16% of people show a recessive trait. What fraction are heterozygous?", "0.48", ["0.16", "0.24", "0.36"], "q² = 0.16 → q = 0.4, p = 0.6, 2pq = 0.48."),
    mc("popgen", "The founder effect is a form of:", "Genetic drift", ["Natural selection", "Gene flow", "Mutation"], "A small founding group carries a random sample of alleles (Ellis–van Creveld syndrome in the Amish)."),
    mc("popgen", "Northern elephant seals and cheetahs have very low genetic diversity because of:", "Population bottlenecks", ["Gene flow", "Heterozygote advantage", "High mutation rates"], "Their populations crashed to a few individuals."),
    mc("popgen", "Gene flow between populations tends to:", "Make them more similar", ["Make them more different", "Increase drift", "Reduce population size"], "Migration mixes alleles."),
    mc("popgen", "The sickle-cell allele stays common in malaria regions because of:", "Heterozygote advantage", ["Genetic drift", "Founder effect", "Directional selection against heterozygotes"], "Heterozygotes resist malaria and rarely suffer sickle-cell disease."),
    mc("popgen", "Inbreeding changes a population by:", "Increasing homozygosity without changing allele frequencies", ["Changing allele frequencies directly", "Increasing heterozygosity", "Introducing new alleles"], "Rare recessive disorders appear more often."),
    mc("popgen", "Selection for an intermediate phenotype (like human birth weight) is:", "Stabilizing selection", ["Directional selection", "Disruptive selection", "Sexual selection"], "Disruptive selection favors both extremes."),
    mc("popgen", "For an X-linked recessive trait with allele frequency q, the fraction of affected males is:", "q", ["q²", "2pq", "p²"], "Males have one X, so their phenotype frequency equals q."),
    mc("popgen", "If a genotype's relative fitness is 0.8, its selection coefficient is:", "0.2", ["0.8", "1.8", "1.25"], "The selection coefficient is s = 1 − w = 1 − 0.8 = 0.2."),
    mc("popgen", "The ultimate source of new alleles is:", "Mutation", ["Genetic drift", "Natural selection", "Gene flow"], "Other forces only change frequencies of existing alleles (gene flow brings them in from elsewhere)."),

    /* ---------------------- Quantitative ---------------------- */
    mc("quant", "If 1/64 of an F₂ shows one parent's extreme phenotype, how many additive genes are involved?", "3", ["2", "4", "6"], "1/4ⁿ = 1/64 → n = 3, giving 2n + 1 = 7 phenotype classes."),
    mc("quant", "Narrow-sense heritability (h²) is:", "V_A / V_P", ["V_G / V_P", "V_E / V_P", "V_A / V_G"], "Broad-sense H² = V_G / V_P includes dominance and epistasis."),
    mc("quant", "Which type of heritability predicts the response to selection?", "Narrow-sense (h²)", ["Broad-sense (H²)", "Environmental variance", "Realized variance"], "Only additive variance is reliably passed from parent to offspring."),
    mc("quant", "Population mean 100; selected parents' mean 120; offspring mean 108. What is the realized heritability?", "0.40", ["0.08", "0.60", "0.20"], "S = 20, R = 8, h² = R/S = 0.40."),
    mc("quant", "A heritability of 0.8 for height in a population means:", "80% of the variation in height in that population is due to genetic differences", ["80% of each person's height is due to genes", "Height can't be affected by environment", "80% of children are as tall as their parents"], "Heritability describes variation in a population in one environment, not individuals."),
    mc("quant", "Differences between identical twins raised apart are due to:", "Environment", ["Genes", "Dominance", "Epistasis"], "They share all their genes."),
    mc("quant", "With n additive genes (two alleles each), how many phenotype classes are there?", "2n + 1", ["2ⁿ", "3ⁿ", "n²"], "From zero to 2n 'contributing' alleles."),

    /* ---------------------- Molecular evolution ---------------------- */
    mc("molevo", "Human α-globin and β-globin are:", "Paralogs", ["Orthologs", "Analogs", "Pseudogenes"], "They arose by gene duplication within one lineage."),
    mc("molevo", "Human β-globin and mouse β-globin are:", "Orthologs", ["Paralogs", "Analogs", "Transposons"], "They diverged when the species split."),
    mc("molevo", "A duplicated gene copy that gains a new function has undergone:", "Neofunctionalization", ["Subfunctionalization", "Nonfunctionalization", "Concerted evolution"], "Subfunctionalization splits the original jobs; nonfunctionalization makes a pseudogene."),
    mc("molevo", "A clade (monophyletic group) includes:", "An ancestor and all of its descendants", ["An ancestor and some descendants", "Organisms without their common ancestor", "Only living species"], "Paraphyletic groups leave some descendants out (e.g., 'reptiles' without birds)."),
    mc("molevo", "Rotating branches around a node on a phylogenetic tree:", "Doesn't change the relationships shown", ["Changes which taxa are sister groups", "Re-roots the tree", "Makes it paraphyletic"], "Only the branching pattern matters."),
    mc("molevo", "Maximum parsimony chooses the tree that:", "Requires the fewest evolutionary changes", ["Has the highest probability under a model", "Groups taxa by overall similarity", "Is rooted at the outgroup"], "Maximum likelihood and Bayesian methods use explicit substitution models."),
    mc("molevo", "Bootstrapping in phylogenetics is used to:", "Measure support for each branch", ["Root the tree", "Align sequences", "Choose the outgroup"], "Columns are resampled many times to see how often each clade reappears."),
    mc("molevo", "Mitochondria are thought to descend from endosymbiotic:", "α-proteobacteria", ["Cyanobacteria", "Archaea", "Spirochetes"], "Chloroplasts descend from cyanobacteria."),
    mc("molevo", "Gene trees can differ from species trees because of:", "Horizontal gene transfer and incomplete lineage sorting", ["Rotating branches", "Bootstrapping", "Using an outgroup"], "Different genes can have different histories."),

    /* ---------------------- DNA ---------------------- */
    mc("dna", "Which bases are purines?", "Adenine and guanine", ["Cytosine and thymine", "Adenine and thymine", "Cytosine and uracil"], "Purines have two rings; pyrimidines (C, T, U) have one."),
    mc("dna", "G–C base pairs are held together by:", "3 hydrogen bonds", ["2 hydrogen bonds", "1 hydrogen bond", "Covalent bonds"], "A–T pairs have 2, so GC-rich DNA melts at higher temperatures."),
    mc("dna", "If a double-stranded DNA sample is 30% adenine, what percentage is guanine?", "20%", ["30%", "40%", "70%"], "A = T = 30%, so G + C = 40% and G = 20% (Chargaff's rules)."),
    mc("dna", "Phosphodiester bonds link:", "The 3′ OH of one sugar to the 5′ phosphate of the next", ["Base to base", "The 5′ OH to the 3′ phosphate of the same nucleotide", "Sugar to base"], "This gives each strand 5′ and 3′ ends."),
    mc("dna", "B-DNA has about how many base pairs per turn?", "10.5", ["3.6", "20", "147"], "It's right-handed and about 2 nm wide."),
    mc("dna", "About how many base pairs wrap around one nucleosome core?", "~147", ["~10", "~1,000", "~30"], "Around a histone octamer of two each of H2A, H2B, H3 and H4."),
    mc("dna", "Heterochromatin is:", "Densely packed and mostly transcriptionally silent", ["Loosely packed and active", "Found only in bacteria", "Always acetylated"], "Euchromatin is loose and active. The Barr body is facultative heterochromatin."),
    mc("dna", "Whose X-ray diffraction photograph (Photo 51) was key to Watson and Crick's model?", "Rosalind Franklin", ["Erwin Chargaff", "Linus Pauling", "Barbara McClintock"], "Taken in Franklin's lab with Raymond Gosling (1952)."),
    mc("dna", "Bacterial DNA gyrase is a:", "Topoisomerase that relieves supercoiling", ["Helicase", "Primase", "Ligase"], "Fluoroquinolone antibiotics target it."),
    mc("dna", "DNA-binding proteins mostly read the base sequence through the:", "Major groove", ["Minor groove", "Sugar-phosphate backbone", "Hydrogen bonds between strands"], "The major groove exposes more distinctive chemical groups."),

    /* ---------------------- Replication ---------------------- */
    mc("replication", "The Meselson–Stahl experiment showed that DNA replication is:", "Semiconservative", ["Conservative", "Dispersive", "Random"], "Using ¹⁵N/¹⁴N density in cesium chloride gradients (1958)."),
    mc("replication", "Why is the lagging strand made in Okazaki fragments?", "Polymerase can only add to a 3′ end, so it must work away from the fork on that strand", ["The lagging strand is damaged", "Primase can't work on it", "Helicase unwinds it in pieces"], "Each fragment starts from a new RNA primer."),
    mc("replication", "In E. coli, which enzyme removes RNA primers and fills the gaps?", "DNA polymerase I", ["DNA polymerase III", "Primase", "Ligase"], "Ligase then seals the nicks."),
    mc("replication", "In eukaryotes, which polymerase mainly synthesizes the leading strand?", "Pol ε", ["Pol δ", "Pol α", "Pol III"], "Pol δ handles the lagging strand; Pol α–primase makes primers."),
    mc("replication", "PCNA is the eukaryotic:", "Sliding clamp", ["Helicase", "Primase", "Single-strand binding protein"], "Its bacterial counterpart is the β clamp."),
    mc("replication", "Eukaryotic origins are licensed in G1 when ORC, Cdc6 and Cdt1 load:", "The MCM2–7 helicase", ["PCNA", "Telomerase", "Pol δ"], "CDK and DDK activate it in S phase to form the CMG helicase."),
    mc("replication", "Telomerase is a:", "Reverse transcriptase that carries its own RNA template", ["DNA-dependent RNA polymerase", "Topoisomerase", "Helicase"], "It adds TTAGGG repeats to the 3′ overhang in humans."),
    mc("replication", "Normal somatic cells stop dividing after a limited number of divisions (the Hayflick limit) because:", "Their telomeres shorten each division", ["They run out of nucleotides", "Their DNA becomes methylated", "Their origins are used up"], "Stem cells, germ cells and most cancers keep telomerase active."),
    mc("replication", "Proofreading by DNA polymerase uses its:", "3′→5′ exonuclease activity", ["5′→3′ exonuclease activity", "Ligase activity", "Helicase activity"], "Mismatch repair then raises fidelity to about 1 error per 10⁹–10¹⁰."),
    mc("replication", "In E. coli mismatch repair, MutH tells the new strand from the old one because the new strand:", "Is not yet methylated at GATC sites", ["Has RNA primers", "Has thymine dimers", "Is shorter"], "Dam methylase marks the parent strand."),
    mc("replication", "Bacterial replication ends when forks meet at Ter sites bound by:", "Tus", ["DnaA", "SSB", "Gyrase"], "Tus acts as a one-way gate."),

    /* ---------------------- Repair & mutation ---------------------- */
    mc("repair", "UVB light mainly damages DNA by causing:", "Pyrimidine (thymine) dimers", ["Double-strand breaks", "Frameshifts", "Depurination"], "These are repaired by nucleotide excision repair."),
    mc("repair", "Xeroderma pigmentosum is caused by defects in:", "Nucleotide excision repair", ["Mismatch repair", "Homologous recombination", "Telomerase"], "Patients are extremely sensitive to sunlight."),
    mc("repair", "Which double-strand break repair pathway is accurate but works only in S and G2?", "Homology-directed repair", ["Non-homologous end joining", "Base excision repair", "Photoreactivation"], "It uses the sister chromatid as a template."),
    mc("repair", "Ethidium bromide and acridine orange cause:", "Frameshift mutations by intercalating between base pairs", ["Thymine dimers", "Transitions only", "Double-strand breaks"], "That's why EtBr is handled carefully in labs."),
    mc("repair", "A change from a purine to a pyrimidine is a:", "Transversion", ["Transition", "Frameshift", "Silent mutation"], "Transitions swap purine↔purine or pyrimidine↔pyrimidine."),
    mc("repair", "A substitution that changes a codon to UAG is a:", "Nonsense mutation", ["Missense mutation", "Silent mutation", "Frameshift"], "UAG is a stop codon."),
    mc("repair", "The sickle-cell mutation (Glu → Val in β-globin) is a:", "Missense mutation", ["Nonsense mutation", "Frameshift", "Silent mutation"], "A single A→T substitution."),
    mc("repair", "CFTR ΔF508 deletes 3 nucleotides. It causes:", "An in-frame deletion of one amino acid", ["A frameshift", "A nonsense mutation", "A silent mutation"], "Deletions in multiples of 3 keep the reading frame."),
    mc("repair", "Huntington's disease getting worse in later generations is called:", "Anticipation", ["Penetrance", "Imprinting", "Epistasis"], "CAG repeats expand as they're passed on."),
    mc("repair", "BRCA1 and BRCA2 function in:", "Homology-directed repair of double-strand breaks", ["Mismatch repair", "Nucleotide excision repair", "Telomere maintenance"], "Loss raises breast and ovarian cancer risk."),
    mc("repair", "Base excision repair begins with enzymes called:", "DNA glycosylases", ["Helicases", "Topoisomerases", "Recombinases"], "They remove single damaged bases (oxidized, deaminated, alkylated)."),
    mc("repair", "Why does a frameshift usually do more damage than a missense mutation?", "It changes every codon downstream and usually creates an early stop", ["It always deletes the start codon", "It only affects introns", "It changes the DNA backbone"], "A missense mutation changes just one amino acid."),

    /* ---------------------- Transcription ---------------------- */
    mc("transcription", "The mRNA sequence matches the:", "Coding (sense) strand, with U for T", ["Template strand", "Both strands", "Neither strand"], "RNA polymerase reads the template strand."),
    mc("transcription", "In bacteria, promoter recognition is done by the:", "σ (sigma) factor", ["Rho factor", "TFIID", "Shine–Dalgarno sequence"], "It recognizes the −10 (TATAAT) and −35 (TTGACA) boxes."),
    mc("transcription", "Eukaryotic RNA polymerase II transcribes:", "mRNA (and most snRNAs and miRNAs)", ["Most rRNA", "tRNA and 5S rRNA", "Mitochondrial DNA"], "Pol I makes most rRNA; Pol III makes tRNA and 5S rRNA."),
    mc("transcription", "Which general transcription factor binds the TATA box?", "TFIID (via its TBP subunit)", ["TFIIH", "TFIIB", "σ factor"], "TFIIH unwinds DNA and phosphorylates the Pol II CTD."),
    mc("transcription", "Rho-independent termination in bacteria uses:", "A GC-rich hairpin followed by a run of U's", ["A protein that chases RNA polymerase", "A poly(A) signal", "A stop codon"], "The hairpin stalls polymerase and the weak U–A pairs let the RNA go."),
    mc("transcription", "Phosphorylating serine 5 of the Pol II C-terminal domain signals:", "The switch from initiation to elongation", ["Termination", "Splicing only", "Export from the nucleus"], "TFIIH does this."),
    tf("transcription", "RNA polymerase needs a primer to begin synthesis.", false, "Unlike DNA polymerase, it starts chains on its own."),

    /* ---------------------- Regulation ---------------------- */
    mc("regulation", "The lac operon is turned on when:", "Lactose is present and glucose is low", ["Glucose is high", "Lactose is absent", "Tryptophan is high"], "Allolactose releases the repressor; CAP-cAMP activates when glucose is low."),
    mc("regulation", "The trp operon is:", "Repressible: high tryptophan turns it off", ["Inducible by lactose", "Always on", "Controlled only by CAP"], "Tryptophan acts as a corepressor; attenuation fine-tunes it."),
    mc("regulation", "Enhancers are:", "Cis-acting DNA elements that can work far away and in either orientation", ["Trans-acting proteins", "RNAs that degrade mRNA", "Parts of the ribosome"], "Mediator loops them to the promoter."),
    mc("regulation", "Histone acetylation generally:", "Opens chromatin and increases transcription", ["Condenses chromatin and silences genes", "Methylates DNA", "Cuts DNA"], "HATs add acetyl groups; HDACs remove them."),
    mc("regulation", "DNA methylation at CpG islands in a promoter usually:", "Silences the gene", ["Activates the gene", "Causes mutations", "Has no effect"], "It's a key epigenetic mark in imprinting and X inactivation."),
    mc("regulation", "Which histone mark is associated with active promoters?", "H3K4me3", ["H3K9me3", "H3K27me3", "DNA methylation"], "H3K9me3 and H3K27me3 mark repressed chromatin."),
    mc("regulation", "X inactivation in female mammals is initiated by the RNA:", "XIST", ["miRNA-21", "tRNA", "snRNA U1"], "XIST coats the X it comes from."),
    mc("regulation", "A riboswitch is:", "An mRNA region that changes shape when it binds a small molecule, switching expression", ["A protein that binds DNA", "A ribosome-binding drug", "A type of intron"], "Mostly in bacterial 5′ UTRs."),
    mc("regulation", "In a yeast two-hybrid screen, a reporter gene turns on when:", "The bait and prey proteins interact, bringing Gal4's DNA-binding and activation domains together", ["The bait binds DNA by itself", "The prey is degraded", "Two plasmids recombine"], "False positives and negatives are possible."),
    mc("regulation", "Zinc fingers, leucine zippers and helix-turn-helix are:", "DNA-binding motifs of transcription factors", ["Types of introns", "Ribosome components", "Histone modifications"], "Trans-acting factors bind cis-acting elements."),

    /* ---------------------- Translation & processing ---------------------- */
    mc("translation", "The 5′ cap on eukaryotic mRNA is:", "7-methylguanosine joined by a 5′–5′ triphosphate", ["A poly(A) tail", "An AUG codon", "A Shine–Dalgarno sequence"], "It protects the mRNA and is needed for export and translation."),
    mc("translation", "Introns almost always begin and end with:", "GU at the 5′ end and AG at the 3′ end", ["AUG and UAA", "AG and GU", "Poly(A)"], "A branch-point A attacks the 5′ splice site, forming a lariat."),
    mc("translation", "Alternative splicing allows:", "One gene to encode several proteins", ["Introns to be translated", "DNA to be edited", "Two genes to fuse"], "Different exon combinations make different isoforms."),
    mc("translation", "Which codons are stop codons?", "UAA, UAG, UGA", ["AUG, UAA, UGA", "UUU, UAA, UAG", "UGG, UAG, UGA"], "AUG is the start codon (Met)."),
    mc("translation", "Peptide bonds are formed by:", "rRNA in the large ribosomal subunit (a ribozyme)", ["Aminoacyl-tRNA synthetase", "EF-Tu", "The small subunit's proteins"], "Peptidyl transferase activity belongs to the rRNA."),
    mc("translation", "Bacterial ribosomes find the start codon using the:", "Shine–Dalgarno sequence pairing with 16S rRNA", ["5′ cap", "Kozak sequence", "Poly(A) tail"], "Eukaryotic ribosomes scan from the cap to the first AUG in a Kozak context."),
    mc("translation", "A new aminoacyl-tRNA enters the ribosome at the:", "A site", ["P site", "E site", "Cap"], "A = aminoacyl, P = peptidyl, E = exit."),
    mc("translation", "Which enzyme attaches the correct amino acid to each tRNA?", "Aminoacyl-tRNA synthetase", ["Peptidyl transferase", "RNA polymerase III", "Reverse transcriptase"], "Each has proofreading to keep errors low."),
    mc("translation", "Wobble pairing at the third codon position explains why:", "Fewer than 61 tRNAs can read all sense codons", ["There are 3 stop codons", "AUG is the start codon", "Proteins fold"], "Many tRNAs recognize more than one codon."),
    mc("translation", "Eukaryotic ribosomes are:", "80S (40S + 60S)", ["70S (30S + 50S)", "80S (50S + 30S)", "60S (40S + 20S)"], "Svedberg units don't add simply."),
    mc("translation", "Nonsense-mediated decay destroys mRNAs that:", "Contain a premature stop codon", ["Lack introns", "Have a long poly(A) tail", "Are bound by miRNAs"], "It protects cells from truncated proteins."),
    mc("translation", "MicroRNAs regulate genes mainly by:", "Guiding RISC to complementary mRNAs to block translation or degrade them", ["Binding promoters", "Splicing introns", "Methylating DNA"], "siRNAs work similarly and usually cleave the target."),

    /* ---------------------- Mobile elements ---------------------- */
    mc("mobile", "DNA transposons move by:", "Cut and paste, using transposase", ["Copy and paste through an RNA intermediate", "Infecting new cells", "Homologous recombination only"], "Retrotransposons copy and paste through RNA with reverse transcriptase."),
    mc("mobile", "About 17% of the human genome consists of:", "LINE-1 retrotransposons", ["Alu elements", "DNA transposons", "Protein-coding exons"], "Alu SINEs make up about 10%; coding exons are only ~1–2%."),
    mc("mobile", "Alu elements are:", "SINEs that rely on LINE machinery to move", ["Autonomous DNA transposons", "Retroviruses", "Bacterial plasmids"], "They lack their own reverse transcriptase."),
    mc("mobile", "Barbara McClintock discovered transposons (Ac/Ds) by studying:", "Kernel color in maize", ["Eye color in Drosophila", "Pea seed shape", "Bacteriophage"], "She won the 1983 Nobel Prize."),
    mc("mobile", "A retrovirus differs from an LTR retrotransposon mainly because it has:", "An env gene, letting it leave the cell and infect others", ["Reverse transcriptase", "Long terminal repeats", "Integrase"], "HIV is a retrovirus with gag, pol and env."),
    mc("mobile", "Insertion of a DNA transposon typically leaves a:", "Target site duplication", ["Thymine dimer", "Poly(A) tail", "Deletion of the whole chromosome"], "Short flanking repeats mark where it inserted."),

    /* ---------------------- PCR & sequencing ---------------------- */
    mc("pcr", "The three steps of a PCR cycle, in order, are:", "Denaturation (~95 °C), annealing (~55 °C), extension (72 °C)", ["Annealing, denaturation, extension", "Extension, annealing, denaturation", "Denaturation, extension, annealing"], "Annealing is usually 3–5 °C below the primers' melting temperature."),
    mc("pcr", "Taq polymerase is used in PCR because it:", "Is heat-stable", ["Has no error rate", "Doesn't need primers", "Works on RNA"], "From Thermus aquaticus, a hot-spring bacterium."),
    mc("pcr", "Mg²⁺ is included in a PCR buffer because it:", "Is a required cofactor for DNA polymerase", ["Denatures DNA", "Acts as a primer", "Stains the product"], "Too much reduces fidelity."),
    mc("pcr", "In Sanger sequencing, chain termination happens because ddNTPs lack:", "A 3′ OH group", ["A phosphate", "A base", "A 5′ phosphate"], "No 3′ OH means no next phosphodiester bond."),
    mc("pcr", "In RT-qPCR, a lower Ct value means:", "More starting template", ["Less starting template", "A longer product", "Contamination"], "It takes fewer cycles to cross the threshold."),
    mc("pcr", "Illumina sequencing produces:", "Short, very accurate reads from bridge-amplified clusters", ["Long reads from single molecules through a pore", "Reads from chain-terminating ddNTPs", "Reads up to a million bases long"], "Nanopore gives long single-molecule reads and detects methylation directly."),
    mc("pcr", "Which technology can read DNA methylation directly from native DNA?", "Nanopore sequencing", ["Sanger sequencing", "Standard PCR", "Agarose gel electrophoresis"], "Modified bases change the ionic current."),
    mc("pcr", "Error-prone PCR is used to:", "Make random mutants for directed evolution", ["Sequence genomes", "Quantify RNA", "Remove primers"], "Conditions like Mn²⁺ and unequal dNTPs lower fidelity."),
    mc("pcr", "DNA runs toward which electrode in gel electrophoresis?", "The positive electrode (anode)", ["The negative electrode (cathode)", "Neither; it stays in the well", "Whichever is closer"], "DNA's phosphate backbone is negative; small fragments run farthest."),

    /* ---------------------- Cloning ---------------------- */
    mc("cloning", "Which feature lets you select bacteria that took up a plasmid?", "An antibiotic resistance gene", ["The multiple cloning site", "The T7 promoter", "The origin of replication"], "Only transformed cells grow on antibiotic plates."),
    mc("cloning", "In blue–white screening, white colonies usually contain:", "A plasmid with an insert disrupting lacZα", ["No plasmid", "An empty plasmid", "Mutated bacteria"], "An intact lacZα makes β-galactosidase, which turns X-gal blue."),
    mc("cloning", "Gibson assembly joins fragments using:", "Overlapping ends, a 5′ exonuclease, polymerase and ligase", ["Type IIS restriction enzymes", "Recombinase sites", "Blunt-end ligation only"], "It's seamless and needs no restriction sites."),
    mc("cloning", "Golden Gate assembly works because type IIS enzymes like BsaI:", "Cut outside their recognition site, making custom overhangs", ["Cut in the middle of their site", "Make blunt ends", "Need no ATP"], "The sites are removed from the final product."),
    mc("cloning", "EcoRI cuts G^AATTC. This produces:", "Sticky ends with 5′ AATT overhangs", ["Blunt ends", "3′ overhangs", "No overhangs"], "Matching sticky ends make ligation efficient."),
    mc("cloning", "Transient transfection of mammalian cells gives expression that:", "Lasts days and isn't inherited", ["Is permanent", "Integrates into the genome", "Requires lentivirus"], "Stable lines need integration plus selection (puromycin or G418)."),
    mc("cloning", "Which promoter is commonly used for high expression in mammalian cells?", "CMV", ["T7", "lac", "Pribnow box"], "T7 is used for E. coli expression."),
    mc("cloning", "Electroporation introduces DNA into cells by:", "Brief electric pulses that open pores in the membrane", ["Heat shock", "Viral infection", "Restriction digestion"], "Heat shock is the other common bacterial method."),

    /* ---------------------- Knockouts ---------------------- */
    mc("knockouts", "A knockout differs from a knockdown because a knockout:", "Disrupts the gene permanently at the DNA level", ["Lowers mRNA levels temporarily", "Adds an extra copy", "Only works in bacteria"], "Knockdowns (like RNAi) leave some protein."),
    mc("knockouts", "If knocking out gene X removes a phenotype, gene X is:", "Necessary for the phenotype", ["Sufficient for the phenotype", "Unrelated to the phenotype", "Epistatic to all genes"], "Sufficiency is shown by expressing the gene and producing the phenotype."),
    mc("knockouts", "Adding the gene back to a knockout and restoring the wild-type phenotype (rescue) shows that:", "The phenotype was caused by losing that gene, not off-target effects", ["The gene is sufficient", "The knockout failed", "The gene is dominant"], "Rescue is the gold-standard control."),
    mc("knockouts", "Cas9 is directed to its target by a guide RNA and requires an adjacent:", "PAM sequence (NGG)", ["loxP site", "TATA box", "Shine–Dalgarno sequence"], "No PAM, no cut."),
    mc("knockouts", "A Cas9 cut repaired by NHEJ usually causes:", "Small insertions or deletions that knock out the gene", ["Precise edits from a template", "No change", "Duplication of the gene"], "HDR with a donor template gives precise edits."),
    mc("knockouts", "A conditional knockout in only liver cells could be made with:", "Cre-Lox, with Cre expressed from a liver-specific promoter", ["RNAi in all cells", "A whole-body CRISPR knockout", "Error-prone PCR"], "Cre cuts between loxP sites flanking the 'floxed' gene."),
    mc("knockouts", "CRISPRi uses a catalytically dead Cas9 to:", "Block transcription of a gene (knockdown)", ["Cut DNA", "Activate transcription", "Delete chromosomes"], "dCas9 fused to a repressor sits on the gene without cutting."),
    mc("knockouts", "Why might a researcher choose a knockdown over a knockout?", "The gene is essential, so a knockout would be lethal", ["Knockdowns are permanent", "Knockdowns have no off-target effects", "Knockouts can't be made in mice"], "Knockdowns also allow partial or temporary reduction."),
    mc("knockouts", "RNAi silences genes when siRNA loaded into RISC:", "Cleaves complementary mRNA through Argonaute", ["Cuts the gene's DNA", "Methylates the promoter", "Blocks DNA replication"], "Off-target effects are possible."),

    /* ---------------------- Genomics ---------------------- */
    mc("genomics", "ChIP-seq identifies:", "Where a specific protein binds across the genome", ["3D contacts between distant DNA regions", "Gene expression in single cells", "The sequence of a single gene"], "It needs a good antibody against the protein."),
    mc("genomics", "Hi-C is used to map:", "3D genome organization (TADs, loops, compartments)", ["Protein binding sites", "mRNA levels", "Methylation only"], "Nearby DNA ends are ligated and sequenced as pairs."),
    mc("genomics", "The first step of ChIP-seq is usually:", "Crosslinking proteins to DNA with formaldehyde", ["Reverse transcription", "Bridge amplification", "Ligation of biotin-filled ends"], "Then shearing, immunoprecipitation, reversing crosslinks and sequencing."),
    mc("genomics", "An advantage of single-cell RNA-seq over bulk RNA-seq is that it:", "Reveals differences between cell types in a mixed sample", ["Is cheaper", "Has no dropouts", "Keeps cells' spatial positions"], "Bulk RNA-seq averages over all cells."),
    mc("genomics", "RNA-seq libraries usually enrich mRNA by:", "Poly(A) selection or rRNA depletion", ["Crosslinking", "Immunoprecipitation", "Bisulfite treatment"], "rRNA would otherwise dominate the reads."),
  ],
  generators: [
    gen("mendel", "multihybrid", "Multi-gene probabilities", (rand) => {
      for (;;) {
        const n = pick(rand, [3, 3, 4]);
        const letters = ["A", "B", "C", "D"].slice(0, n);
        const pa = letters.map(() => pick(rand, [1, 1, 1, 2, 0] as G[]));
        const pb = letters.map(() => pick(rand, [1, 1, 1, 2, 0] as G[]));
        const want = letters.map(() => pick(rand, ["dom", "rec", "het", "any"] as const));
        if (want.every((w) => w === "any")) continue;
        let v = 1;
        const parts: string[] = [];
        const label: string[] = [];
        letters.forEach((L, k) => {
          const [p0, p1, p2] = offspring(pa[k]!, pb[k]!);
          const w = want[k];
          const p = w === "dom" ? p1 + p2 : w === "rec" ? p0 : w === "het" ? p1 : 1;
          v *= p;
          label.push(w === "dom" ? `${L}_` : w === "rec" ? L.toLowerCase() + L.toLowerCase() : w === "het" ? L + L.toLowerCase() : "__");
          if (w !== "any") parts.push(fraction(p));
        });
        if (v === 0 || v === 1) continue;
        const pg = (gs: G[]) => gs.map((g, k) => geno(g, letters[k]!)).join("");
        return {
          prompt: `Genes ${letters.join(", ")} assort independently, with complete dominance. In the cross ${pg(pa)} × ${pg(pb)}, what fraction of offspring are ${label.join("")}? (_ means either allele.)`,
          value: v,
          tol: 0.005,
          format: (x) => fraction(x, 4096),
          distractors: [v * 2, v / 2, 1 - v, v * 3],
          explanation: `Work gene by gene and multiply: ${parts.join(" × ")} = ${fraction(v, 4096)}.${label.includes("__") ? " A '__' gene doesn't matter, so its probability is 1." : ""}`,
        };
      }
    }),
    gen("mendel", "binomial", "Binomial probability for families", (rand) => {
      const [p, setup] = pick(rand, [
        [1 / 4, "Two carriers of an autosomal recessive disorder"],
        [1 / 2, "An affected heterozygote (dominant disorder) and an unaffected partner"],
        [3 / 4, "Two parents heterozygous for a dominant trait"],
      ] as const);
      const n = pick(rand, [3, 4, 5, 6]);
      const k = int(rand, 1, n - 1);
      const v = choose(n, k) * p ** k * (1 - p) ** (n - k);
      const trait = p === 3 / 4 ? "show the dominant trait" : "are affected";
      return {
        prompt: `${setup} have ${n} children. What is the probability that exactly ${k} of them ${trait}?`,
        value: v,
        tol: 0.01,
        format: (x) => sigfig(x, 3),
        distractors: [p ** k * (1 - p) ** (n - k), choose(n, k) * p ** (n - k) * (1 - p) ** k, p ** k],
        explanation: `Binomial: C(${n},${k}) × (${fraction(p)})^${k} × (${fraction(1 - p)})^${n - k} = ${choose(n, k)} × ${sigfig(p ** k, 4)} × ${sigfig((1 - p) ** (n - k), 4)} = ${sigfig(v, 3)}. Don't forget the C(n,k) orderings.`,
      };
    }, 2),
    gen("epistasis", "epicross", "Epistasis crosses", (rand) => {
      for (;;) {
        const e = pick(rand, EPI);
        const [L1, L2] = e.genes;
        const dihybrid = rand() < 0.6;
        const pa: [G, G] = dihybrid ? [1, 1] : [pick(rand, [0, 1, 2] as G[]), pick(rand, [0, 1, 2] as G[])];
        const pb: [G, G] = dihybrid ? [1, 1] : [pick(rand, [0, 1, 2] as G[]), pick(rand, [0, 1, 2] as G[])];
        const d1 = offspring(pa[0], pb[0]);
        const d2 = offspring(pa[1], pb[1]);
        const probs: Record<string, number> = {};
        for (const a of [0, 1, 2] as G[]) for (const b of [0, 1, 2] as G[]) probs[e.pheno(a, b)] = (probs[e.pheno(a, b)] ?? 0) + d1[a] * d2[b];
        const target = pick(rand, e.phenos);
        const v = probs[target] ?? 0;
        if (v === 0 || v === 1) continue;
        const pg = (g: [G, G]) => geno(g[0], L1) + geno(g[1], L2);
        const others = e.phenos.filter((p) => p !== target).map((p) => probs[p] ?? 0);
        return {
          prompt: `${e.setup} What fraction of offspring from ${pg(pa)} × ${pg(pb)} will be ${target}?`,
          value: v,
          tol: 0.005,
          format: (x) => fraction(x),
          distractors: [...others, 9 / 16, 3 / 16, 1 / 16, 1 / 4],
          explanation: `${e.name.charAt(0).toUpperCase() + e.name.slice(1)}${dihybrid ? ` gives a ${e.ratio} ratio in a dihybrid cross` : ""}. Offspring: ${e.phenos.map((p) => `${p} ${fraction(probs[p] ?? 0)}`).join(", ")}. So ${target} = ${fraction(v)}.`,
        };
      }
    }),
    gen("mapping", "twopoint", "Two-point mapping", (rand) => {
      const N = pick(rand, [400, 500, 800, 1000, 1200]);
      const rf = pick(rand, [0.04, 0.08, 0.12, 0.17, 0.22, 0.28, 0.35, 0.42]);
      const rec = Math.round(N * rf);
      const par = N - rec;
      const p1 = Math.round(par * (0.46 + rand() * 0.08));
      const r1 = Math.round(rec * (0.42 + rand() * 0.16));
      const coupling = rand() < 0.5;
      const [P1, P2, R1, R2] = coupling ? ["AaBb", "aabb", "Aabb", "aaBb"] : ["Aabb", "aaBb", "AaBb", "aabb"];
      const rows = shuffle([
        [P1, p1],
        [P2, par - p1],
        [R1, r1],
        [R2, rec - r1],
      ] as [string, number][], rand);
      const v = (rec / N) * 100;
      return {
        prompt: `A dihybrid is testcrossed to aabb, giving the offspring in the table. How far apart are genes A and B, in map units?`,
        table: { head: ["Offspring genotype", "Number"], rows },
        value: v,
        unit: "cM",
        tol: 0.01,
        distractors: [(par / N) * 100, (rec / N) * 50, (rec / par) * 100],
        explanation: `The two largest classes (${P1}, ${P2}) are parental, so the dihybrid was in ${coupling ? "coupling (AB/ab)" : "repulsion (Ab/aB)"}. Recombinants = ${r1} + ${rec - r1} = ${rec}. RF = ${rec}/${N} = ${sigfig(v, 3)}% = ${sigfig(v, 3)} cM.`,
      };
    }),
    gen("mapping", "threepoint", "Three-point testcross", (rand) => {
      const d = threePointData(rand);
      const ask = pick(rand, ["xy", "yz", "xz", "coc"] as const);
      const v = ask === "xy" ? d.rx * 100 : ask === "yz" ? d.ry * 100 : ask === "xz" ? (d.rx + d.ry) * 100 : d.coc;
      const q = ask === "xy" ? `What is the map distance between ${d.x} and ${d.y}, in cM?` : ask === "yz" ? `What is the map distance between ${d.y} and ${d.z}, in cM?` : ask === "xz" ? `What is the map distance between ${d.x} and ${d.z}, adding the two intervals, in cM?` : "What is the coefficient of coincidence?";
      return {
        prompt: `A triple heterozygote (genes A, B and C) is testcrossed to abc/abc. The offspring are in the table. ${q}`,
        table: { head: ["Offspring (from the heterozygote)", "Number"], rows: d.rows },
        value: v,
        unit: ask === "coc" ? undefined : "cM",
        tol: 0.015,
        distractors: ask === "coc" ? [1 - v, d.dco / d.N, v * 2] : ask === "xz" ? [((d.s1 + d.s2) / d.N) * 100, d.rx * 100, d.ry * 100] : [ask === "xy" ? (d.s1 / d.N) * 100 : (d.s2 / d.N) * 100, ask === "xy" ? d.ry * 100 : d.rx * 100, (d.rx + d.ry) * 100],
        explanation: `Parentals are the two largest classes; double crossovers (${d.dco}) are the two smallest. Comparing them, ${d.y} is the gene that switches, so the order is ${d.x}–${d.y}–${d.z}. ${d.x}–${d.y} = (${d.s1} + ${d.dco})/${d.N} = ${sigfig(d.rx * 100, 3)} cM; ${d.y}–${d.z} = (${d.s2} + ${d.dco})/${d.N} = ${sigfig(d.ry * 100, 3)} cM. Expected doubles = ${sigfig(d.rx, 3)} × ${sigfig(d.ry, 3)} × ${d.N} = ${sigfig(d.rx * d.ry * d.N, 3)}; coincidence = ${d.dco}/${sigfig(d.rx * d.ry * d.N, 3)} = ${sigfig(d.coc, 3)} (interference ${sigfig(1 - d.coc, 2)}).`,
      };
    }, 3),
    gen("meiosis", "combos", "Chromosome combinations", (rand) => {
      const [org, n2] = pick(rand, [["a fruit fly", 8], ["a pea plant", 14], ["a mosquito", 6], ["a domestic cat", 38], ["a honeybee queen", 32], ["a tomato plant", 24], ["a corn plant", 20], ["a human", 46]] as const);
      const n = n2 / 2;
      const ask = rand() < 0.6 ? "gametes" : "zygotes";
      const v = ask === "gametes" ? 2 ** n : 4 ** n;
      return {
        prompt: `${org.charAt(0).toUpperCase() + org.slice(1)} has 2n = ${n2}. Ignoring crossing over, how many different ${ask === "gametes" ? "chromosome combinations can independent assortment produce in its gametes" : "zygote chromosome combinations can two such parents produce (independent assortment plus random fertilization)"}?`,
        value: v,
        sig: 4,
        tol: 0.001,
        distractors: ask === "gametes" ? [2 ** n2, n * 2, n ** 2] : [2 ** n, 2 ** n * 2, 8 ** n],
        explanation: `n = ${n} pairs. Gametes: 2ⁿ = 2^${n} = ${sigfig(2 ** n, 4)}.${ask === "zygotes" ? ` Zygotes: (2ⁿ)² = 4^${n} = ${sigfig(v, 4)}.` : ""}`,
      };
    }),
    gen("popgen", "hw", "Hardy–Weinberg", (rand) => {
      const mode = int(rand, 0, 3);
      if (mode === 0) {
        const N = pick(rand, [400, 900, 1600, 2500, 3600, 10000, 40000]);
        const q = 1 / Math.sqrt(N);
        const v = 2 * (1 - q) * q;
        return { prompt: `An autosomal recessive disorder affects 1 in ${N.toLocaleString("en-US")} newborns. Assuming Hardy–Weinberg equilibrium, what fraction of the population are carriers?`, value: v, tol: 0.01, format: (x) => `${sigfig(x, 3)} (about 1 in ${Math.round(1 / x)})`, distractors: [q, 2 / N, q * q * 2], explanation: `q² = 1/${N} → q = ${sigfig(q, 3)}, p = ${sigfig(1 - q, 3)}. Carriers = 2pq = ${sigfig(v, 3)}, about 1 in ${Math.round(1 / v)}.` };
      }
      if (mode === 1) {
        const dom = pick(rand, [0.51, 0.64, 0.75, 0.84, 0.91, 0.96, 0.99]);
        const q = Math.sqrt(1 - dom);
        const ask = pick(rand, ["p", "het", "homdom"] as const);
        const v = ask === "p" ? 1 - q : ask === "het" ? 2 * q * (1 - q) : (1 - q) ** 2;
        const what = ask === "p" ? "the frequency of the dominant allele (p)" : ask === "het" ? "the frequency of heterozygotes" : "the frequency of homozygous dominant individuals";
        return { prompt: `In a population at Hardy–Weinberg equilibrium, ${Math.round(dom * 100)}% of individuals show the dominant phenotype. What is ${what}?`, value: v, tol: 0.01, format: (x) => sigfig(x, 3), distractors: [Math.sqrt(dom), dom, 1 - dom, dom * dom].filter((x) => Math.abs(x - v) > 0.01), explanation: `Recessive phenotype = q² = ${sigfig(1 - dom, 2)}, so q = ${sigfig(q, 3)} and p = ${sigfig(1 - q, 3)}. p² = ${sigfig((1 - q) ** 2, 3)}, 2pq = ${sigfig(2 * q * (1 - q), 3)}. Answer: ${sigfig(v, 3)}. (Don't take the square root of the dominant phenotype frequency.)` };
      }
      if (mode === 2) {
        const q = pick(rand, [0.02, 0.04, 0.05, 0.08, 0.1, 0.12]);
        const ask = pick(rand, ["female", "carrier"] as const);
        const v = ask === "female" ? q * q : 2 * q * (1 - q);
        return { prompt: `${Math.round(q * 100)}% of males in a population have an X-linked recessive form of color blindness. Assuming equilibrium, what fraction of females are ${ask === "female" ? "color-blind" : "carriers"}?`, value: v, tol: 0.01, format: (x) => sigfig(x, 3), distractors: ask === "female" ? [q, q / 2, 2 * q * (1 - q)] : [q, q * q, 1 - q], explanation: `In males, frequency of the trait = q = ${q}. Females: affected = q² = ${sigfig(q * q, 3)}; carriers = 2pq = ${sigfig(2 * q * (1 - q), 3)}.` };
      }
      const AA = int(rand, 120, 400);
      const Aa = int(rand, 100, 400);
      const aa = int(rand, 20, 200);
      const N = AA + Aa + aa;
      const p = (2 * AA + Aa) / (2 * N);
      return { prompt: `A population has ${AA} AA, ${Aa} Aa and ${aa} aa individuals. What is the frequency of allele A?`, value: p, tol: 0.005, format: (x) => sigfig(x, 3), distractors: [AA / N, (AA + Aa) / N, Math.sqrt(AA / N)], explanation: `p = (2 × AA + Aa) / (2N) = (2 × ${AA} + ${Aa}) / (2 × ${N}) = ${2 * AA + Aa}/${2 * N} = ${sigfig(p, 3)}.` };
    }),
    gen("quant", "heritability", "Heritability & selection", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const mu = pick(rand, [50, 80, 100, 120, 200]);
        const S = pick(rand, [5, 8, 10, 12, 15, 20, 25]);
        const h2 = pick(rand, [0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75]);
        const R = h2 * S;
        if (rand() < 0.5) return { prompt: `A population's mean trait value is ${mu}. Breeders select parents with a mean of ${mu + S}, and their offspring average ${sigfig(mu + R, 4)}. What is the realized (narrow-sense) heritability?`, value: h2, tol: 0.01, format: (x) => sigfig(x, 3), distractors: [S / R / 10, R / (mu + S), 1 - h2], explanation: `S = ${mu + S} − ${mu} = ${S}; R = ${sigfig(mu + R, 4)} − ${mu} = ${sigfig(R, 3)}. h² = R/S = ${sigfig(h2, 3)}.` };
        return { prompt: `A trait has h² = ${h2} and a population mean of ${mu}. If parents with a mean of ${mu + S} are selected, what mean do you expect in their offspring?`, value: mu + R, tol: 0.002, format: (x) => sigfig(x, 4), distractors: [mu + S, mu + S * (1 - h2), mu + h2], explanation: `R = h²S = ${h2} × ${S} = ${sigfig(R, 3)}. Offspring mean = ${mu} + ${sigfig(R, 3)} = ${sigfig(mu + R, 4)}.` };
      }
      const VA = pick(rand, [10, 12, 20, 25, 30, 40]);
      const VD = pick(rand, [2, 4, 5, 8, 10]);
      const VI = pick(rand, [0, 1, 2, 3]);
      const VE = pick(rand, [10, 15, 20, 30, 40, 50]);
      const VP = VA + VD + VI + VE;
      const broad = mode === 1;
      const v = broad ? (VA + VD + VI) / VP : VA / VP;
      return {
        prompt: `For a trait, V_A = ${VA}, V_D = ${VD}, V_I = ${VI} and V_E = ${VE}. What is the ${broad ? "broad-sense heritability (H²)" : "narrow-sense heritability (h²)"}?`,
        value: v,
        tol: 0.01,
        format: (x) => sigfig(x, 3),
        distractors: broad ? [VA / VP, (VA + VD + VI) / VE, VE / VP] : [(VA + VD + VI) / VP, VA / (VA + VD + VI), VA / VE],
        explanation: `V_P = V_A + V_D + V_I + V_E = ${VP}. ${broad ? `H² = V_G/V_P = ${VA + VD + VI}/${VP}` : `h² = V_A/V_P = ${VA}/${VP}`} = ${sigfig(v, 3)}.`,
      };
    }),
    gen("quant", "polygenic", "Counting additive genes", (rand) => {
      const n = pick(rand, [2, 3, 4, 5]);
      const trait = pick(rand, ["ear length in corn", "kernel color in wheat", "plant height", "fruit weight in tomatoes", "flower length in tobacco", "seed weight in beans"]);
      const mode = int(rand, 0, 2);
      if (mode === 2) {
        const total = 4 ** n * pick(rand, [2, 3, 4, 5]);
        const ext = total / 4 ** n;
        return { prompt: `Pure-breeding lines differing in ${trait} are crossed and the F₁ is self-crossed. Of ${total.toLocaleString("en-US")} F₂ plants, ${ext} match the low parent's value. Assuming additive genes of equal effect, how many genes are involved?`, value: n, tol: 0.001, format: (x) => sigfig(x, 3), distractors: [n * 2, n + 1, Math.max(1, n - 1)], explanation: `Fraction like one parent = ${ext}/${total} = 1/${4 ** n} = (1/4)ⁿ, so n = ${n}.` };
      }
      if (mode === 0) return { prompt: `Two pure-breeding lines differing in ${trait} (an additive trait) are crossed, and the F₁ is self-crossed. 1 in ${4 ** n} F₂ plants is as extreme as one parent. How many genes control the trait?`, value: n, tol: 0.001, format: (x) => sigfig(x, 3), distractors: [n * 2, 2 * n + 1, n + 1], explanation: `The fraction like one parent is (1/4)ⁿ. 4ⁿ = ${4 ** n} → n = ${n}.` };
      return { prompt: `${trait.charAt(0).toUpperCase() + trait.slice(1)} is controlled by ${n} additive genes, each with two alleles. How many phenotype classes appear in the F₂ of a cross between the two extreme pure lines?`, value: 2 * n + 1, tol: 0.001, format: (x) => sigfig(x, 3), distractors: [2 ** n, 3 ** n, 2 * n], explanation: `Plants can carry 0 to ${2 * n} contributing alleles: 2n + 1 = ${2 * n + 1} classes.` };
    }),
    gen("dna", "chargaff", "Chargaff's rules", (rand) => {
      const [base, pct] = [pick(rand, ["A", "T", "G", "C"] as const), pick(rand, [12, 15, 18, 21, 23, 27, 29, 31, 34, 36])];
      const pair: Record<string, string> = { A: "T", T: "A", G: "C", C: "G" };
      const other = base === "A" || base === "T" ? pick(rand, ["G", "C"]) : pick(rand, ["A", "T"]);
      const v = 50 - pct;
      return {
        prompt: `A double-stranded DNA sample is ${pct}% ${base}. What percentage is ${other}?`,
        value: v,
        unit: "%",
        tol: 0.001,
        distractors: [pct, 100 - pct, 100 - 2 * pct],
        explanation: `${base} = ${pair[base]} = ${pct}%, so ${base} + ${pair[base]} = ${2 * pct}%. The remaining ${100 - 2 * pct}% is split equally between the other pair: ${other} = ${v}%.`,
      };
    }),
    gen("dna", "complement", "Complementary strands", (rand) => {
      for (;;) {
      const len = pick(rand, [6, 7, 8]);
      const s = Array.from({ length: len }, () => pick(rand, ["A", "T", "G", "C"])).join("");
      const c = compDNA(s);
      const right = `5′-${rev(c)}-3′`;
      const opts = [right, `5′-${c}-3′`, `5′-${rev(s)}-3′`, `5′-${s}-3′`];
      if (new Set(opts).size < 4) continue;
      return { prompt: `What is the complementary strand of 5′-${s}-3′, written 5′ to 3′?`, answer: right, distractors: opts.slice(1), explanation: `Pair each base (A–T, G–C) to get 3′-${c}-5′. Strands are antiparallel, so written 5′→3′ it's ${right}.` };
      }
    }),
    gen("translation", "translate", "Transcribe and translate", (rand) => {
      const k = int(rand, 3, 5);
      const body = Array.from({ length: k }, () => pick(rand, SENSE));
      const rna = "AUG" + body.join("") + pick(rand, STOPS);
      const ans = translate(rna);
      const fromTemplate = rand() < 0.5;
      const dna = rna.replace(/U/g, "T");
      const tmpl = compDNA(dna); // template written 3′→5′ aligned with the mRNA
      const lead = Array.from({ length: 3 }, () => pick(rand, ["C", "G", "U"])).join("");
      const prompt = fromTemplate
        ? `The template strand of a gene reads 3′-${triplets(tmpl)}-5′. What peptide does it encode?`
        : `Translate this mRNA: 5′-${lead} ${triplets(rna)}-3′`;
      const shift = translate(rna.slice(0, 3) + rna.slice(4));
      const wrong1 = translate(compDNA(rna).replace(/T/g, "U").replace(/^UAC/, "AUG"));
      const mutate = () => {
        const j = int(rand, 1, k);
        const alt = pick(rand, SENSE.filter((c) => CODE[c] !== CODE[body[j - 1]!]));
        return translate("AUG" + body.map((c, i) => (i === j - 1 ? alt : c)).join("") + "UAA");
      };
      const ds = [shift, wrong1, mutate(), mutate(), ans.split("-").slice(0, -1).join("-") + "-Stop"];
      return {
        prompt,
        answer: ans,
        distractors: [...new Set(ds.filter((d) => d && d !== ans && !d.startsWith("(")))].slice(0, 4),
        explanation: fromTemplate
          ? `The mRNA is complementary to the template: 5′-${triplets(rna)}-3′. Reading from AUG: ${ans}, then a stop codon.`
          : `Start at the first AUG and read triplets: ${triplets(rna)} → ${ans}, then stop.`,
      };
    }),
    gen("pcr", "copies", "PCR amplification", (rand) => {
      const n0 = pick(rand, [1, 2, 5, 10, 50, 100, 1000]);
      const c = pick(rand, [10, 15, 20, 25, 30, 35]);
      const v = n0 * 2 ** c;
      return { prompt: `A PCR starts with ${n0} copies of a target sequence. Assuming perfect doubling, how many copies are there after ${c} cycles?`, value: v, distractors: [n0 * 2 * c, n0 * c ** 2, n0 * 2 ** (c - 1)], explanation: `N = N₀ × 2ⁿ = ${n0} × 2^${c} = ${sigfig(v, 3)}.` };
    }),
    gen("pcr", "ddct", "qPCR fold change (ΔΔCt)", (rand) => {
      const refC = pick(rand, [16, 17, 18, 19, 20]);
      const refT = refC + pick(rand, [-0.5, 0, 0.5]);
      const tgtC = pick(rand, [22, 24, 25, 26, 28]);
      const dd = pick(rand, [-4, -3, -2.5, -2, -1, 1, 2, 3]);
      const tgtT = tgtC + (refT - refC) + dd;
      const fold = 2 ** -dd;
      return {
        prompt: `In RT-qPCR, the control sample has Ct = ${tgtC} for the target gene and ${refC} for the reference gene. The treated sample has Ct = ${tgtT} for the target and ${refT} for the reference. What is the fold change in target expression (treated vs control)?`,
        value: fold,
        format: (x) => `${sigfig(x, 3)}-fold`,
        tol: 0.01,
        distractors: [2 ** dd, fold * 2, fold / 2],
        explanation: `ΔCt(control) = ${tgtC} − ${refC} = ${tgtC - refC}; ΔCt(treated) = ${tgtT} − ${refT} = ${sigfig(tgtT - refT, 3)}. ΔΔCt = ${sigfig(dd, 3)}. Fold change = 2^−ΔΔCt = ${sigfig(fold, 3)} (${fold > 1 ? "up-regulated" : "down-regulated"}).`,
      };
    }, 2),
  ],
});
