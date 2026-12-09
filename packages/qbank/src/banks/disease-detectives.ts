// Disease Detectives, 2027 Division C. Scope follows content/guides/disease-detectives.md; keep them in sync.
// Questions are process-oriented, like the event. Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, num, tf } from "../author.ts";
import { int, pick, shuffle } from "../rng.ts";
import { sigfig } from "../format.ts";
import { svgWrap, text } from "./kit.ts";
import type { Rng } from "../types.ts";

const pct = (x: number, s = 3) => `${sigfig(x * 100, s)}%`;
const two = (a: number, b: number, c: number, d: number, exp = "Exposed", unexp = "Unexposed", ill = "Ill", well = "Not ill") => ({
  head: ["", ill, well, "Total"],
  rows: [
    [exp, a, b, a + b],
    [unexp, c, d, c + d],
  ],
});

/** Epidemic curve as an SVG histogram (bars use currentColor so they read in both themes). */
function epiCurve(counts: number[], unit: string): string {
  const W = 360;
  const H = 190;
  const left = 34;
  const bottom = 30;
  const max = Math.max(...counts, 1);
  const step = max <= 6 ? 1 : max <= 15 ? 2 : max <= 30 ? 5 : 10;
  const top = Math.ceil(max / step) * step;
  const bw = (W - left - 10) / counts.length;
  const y = (v: number) => H - bottom - (v / top) * (H - bottom - 12);
  let body = "";
  for (let v = 0; v <= top; v += step) body += `<path d="M${left} ${y(v)}H${W - 8}" stroke="currentColor" stroke-opacity="0.15"/>` + text(left - 6, y(v) + 4, String(v), "end");
  counts.forEach((c, i) => {
    if (c > 0) body += `<rect x="${left + i * bw + 1}" y="${y(c)}" width="${bw - 2}" height="${y(0) - y(c)}" fill="currentColor" fill-opacity="0.55"/>`;
  });
  body += `<path d="M${left} ${y(0)}H${W - 8}M${left} ${y(0)}V8" stroke="currentColor" stroke-width="1.5"/>`;
  const every = Math.ceil(counts.length / 12);
  counts.forEach((_, i) => {
    if (i % every === 0) body += text(left + i * bw + bw / 2, H - bottom + 15, String(i + 1));
  });
  body += text((W + left) / 2, H - 2, `Onset (${unit})`);
  return svgWrap(W, H, body);
}

type Shape = "point" | "continuous" | "propagated" | "intermittent";
function curveFor(rand: Rng, shape: Shape): number[] {
  const j = () => int(rand, 0, 1);
  if (shape === "point") {
    const peak = pick(rand, [6, 10, 14, 20, 28]);
    const shape1 = [0.1, 0.3, 0.7, 1, 0.65, 0.35, 0.15, 0.05];
    return [0, ...shape1.map((f) => Math.max(0, Math.round(peak * f) + j() - (f < 0.2 ? 1 : 0))), 0, 0];
  }
  if (shape === "continuous") {
    const lvl = pick(rand, [5, 7, 9, 12]);
    const len = int(rand, 6, 9);
    return [0, Math.round(lvl * 0.3), Math.round(lvl * 0.7), ...Array.from({ length: len }, () => lvl + int(rand, -1, 1)), Math.round(lvl * 0.4), 1, 0];
  }
  if (shape === "propagated") {
    const gap = pick(rand, [3, 4]);
    const waves = [1, int(rand, 3, 4), int(rand, 7, 9), int(rand, 13, 17)];
    const out: number[] = [0];
    for (const w of waves) {
      const wave = gap === 3 ? [w, Math.round(w * 0.6), 0] : [Math.round(w * 0.5), w, Math.round(w * 0.4), 0];
      out.push(...wave.map((x, i) => (i === 0 && w === 1 ? 1 : x)));
    }
    return [...out, 0];
  }
  // Irregular gaps and peak heights that never form a steadily growing series (that would look propagated).
  const hs = Array.from({ length: 4 }, () => int(rand, 5, 11));
  if (hs.every((h, i) => i === 0 || h > hs[i - 1]!)) hs.reverse();
  if (hs[3]! >= Math.max(...hs.slice(0, 3))) hs[3] = int(rand, 3, Math.max(4, Math.min(...hs.slice(0, 3))));
  const out: number[] = [0];
  for (const h of hs) out.push(Math.round(h * 0.5), h, Math.round(h * 0.4), ...Array.from({ length: int(rand, 1, 5) }, () => 0));
  return out;
}

const SHAPE_NAME: Record<Shape, string> = {
  point: "Point source",
  continuous: "Continuous common source",
  propagated: "Propagated (person-to-person)",
  intermittent: "Intermittent common source",
};

const FOODS = ["Chicken salad", "Potato salad", "Ham", "Green beans", "Deviled eggs", "Fruit punch", "Rolls", "Cole slaw", "Chocolate cake", "Ice cream", "Turkey", "Spinach dip", "Vanilla pudding", "Lemonade", "Macaroni and cheese"];

const DAYS = ["Fri", "Sat", "Sun", "Mon", "Tue"];
function clock(h: number): string {
  const d = Math.floor(h / 24);
  const hr = ((h % 24) + 24) % 24;
  const day = DAYS[d] ?? "Thu";
  if (hr === 0) return `${day} 12 AM (midnight)`;
  if (hr === 12) return `${day} 12 PM (noon)`;
  return `${day} ${hr % 12} ${hr < 12 ? "AM" : "PM"}`;
}

export default defineBank({
  event: "disease-detectives",
  name: "Disease Detectives",
  blurb: "Epidemiology: surveillance, outbreak investigation, study design, measures of risk, causation, bias, vaccines, herd immunity and prevention.",
  topics: [
    { slug: "basics", group: "Background & surveillance", label: "Epidemiology basics & key terms" },
    { slug: "history", group: "Background & surveillance", label: "History of epidemiology" },
    { slug: "transmission", group: "Background & surveillance", label: "Triad & chain of infection" },
    { slug: "natural", group: "Background & surveillance", label: "Natural history of disease" },
    { slug: "surveillance", group: "Background & surveillance", label: "Surveillance & screening" },
    { slug: "outbreak", group: "Outbreak investigation", label: "Outbreak steps & case definitions" },
    { slug: "epicurves", group: "Outbreak investigation", label: "Epi curves & descriptive epi" },
    { slug: "molecular", group: "Outbreak investigation", label: "Molecular epidemiology" },
    { slug: "studies", group: "Outbreak investigation", label: "Study designs" },
    { slug: "association", group: "Outbreak investigation", label: "Measures of association" },
    { slug: "causation", group: "Outbreak investigation", label: "Causation models", level: 2 },
    { slug: "bias", group: "Outbreak investigation", label: "Bias, confounding & error", level: 2 },
    { slug: "vaccines", group: "Outbreak investigation", label: "Vaccines, R₀ & herd immunity" },
    { slug: "frequency", group: "Patterns & prevention", label: "Measures of frequency" },
    { slug: "prevention", group: "Patterns & prevention", label: "Prevention & control" },
  ],
  questions: [
    /* ---------------------- Basics ---------------------- */
    mc("basics", "The CDC defines epidemiology as the study of the distribution and determinants of health-related states in specified populations, and:", "The application of this study to control health problems", ["The treatment of individual patients", "The discovery of new pathogens", "The development of vaccines"], "Distribution = who, where, when; determinants = why; application = using it to act."),
    mc("basics", "Compared with clinical medicine, public health focuses on:", "Populations", ["Individual patients", "Surgery", "Drug development"], "The epidemiologist's 'patient' is the community."),
    mc("basics", "The usual, constant presence of a disease in an area is:", "Endemic", ["Epidemic", "Pandemic", "Sporadic"], "Hyperendemic means persistently high levels."),
    mc("basics", "More cases of a disease than normally expected in an area over a period of time is a(n):", "Epidemic", ["Endemic", "Cluster", "Sporadic occurrence"], "An outbreak is the same idea, usually in a more limited area."),
    mc("basics", "An epidemic that spreads across several countries or continents is a:", "Pandemic", ["Cluster", "Outbreak", "Endemic"], "COVID-19 and the 1918 influenza are examples."),
    mc("basics", "Cases grouped in place and time that may or may not be more than expected are a:", "Cluster", ["Pandemic", "Epidemic", "Reservoir"], "Investigators first check whether a cluster is truly an excess."),
    mc("basics", "A mosquito that transmits malaria is a:", "Vector", ["Vehicle", "Fomite", "Reservoir"], "Vectors are living carriers, usually arthropods."),
    mc("basics", "A contaminated doorknob that spreads infection is a:", "Fomite", ["Vector", "Reservoir", "Host"], "Fomites are inanimate objects; food and water are vehicles."),
    mc("basics", "The habitat where an infectious agent normally lives and multiplies is its:", "Reservoir", ["Vector", "Portal of exit", "Fomite"], "Reservoirs can be humans, animals or the environment."),
    mc("basics", "A disease that can spread from animals to humans is a:", "Zoonosis", ["Fomite", "Iatrogenic disease", "Nosocomial infection"], "Rabies, West Nile and Lyme disease are zoonoses."),
    mc("basics", "The first case brought to investigators' attention is the:", "Index case", ["Primary case", "Secondary case", "Carrier"], "The primary case is the one that brought the infection into the population; it may not be the index case."),
    mc("basics", "Occasional, irregular cases of a disease are called:", "Sporadic", ["Endemic", "Hyperendemic", "Pandemic"], "Sporadic cases have no consistent pattern."),
    mc("basics", "Indirect protection of unvaccinated people when enough of the population is immune is:", "Herd immunity", ["Passive immunity", "Active immunity", "Cross-immunity"], "The chain of transmission keeps breaking."),

    /* ---------------------- History ---------------------- */
    mc("history", "John Snow (1854) traced a London cholera outbreak to:", "The Broad Street pump", ["Contaminated milk", "Rats", "Bad air (miasma)"], "He mapped deaths and had the pump handle removed. He's called the father of epidemiology."),
    mc("history", "James Lind's 1747 experiment on sailors showed that:", "Citrus fruit cured scurvy", ["Cowpox protected against smallpox", "Handwashing prevented childbed fever", "Pellagra was dietary"], "It's one of the earliest controlled trials."),
    mc("history", "Ignaz Semmelweis reduced deaths from childbed fever by:", "Having doctors wash their hands with chlorinated lime", ["Vaccinating mothers", "Isolating patients", "Boiling water"], "Doctors were carrying infection from autopsies to deliveries (1847)."),
    mc("history", "John Graunt (1662) is known for:", "Analyzing London's Bills of Mortality and making early life tables", ["The first vaccine", "Germ theory", "The Broad Street pump"], "He quantified patterns of death."),
    mc("history", "Joseph Goldberger showed that pellagra was caused by:", "A dietary deficiency (niacin)", ["A bacterium", "A virus", "Contaminated water"], "He tested his hypothesis on prisoners' diets in the 1910s."),
    mc("history", "Doll and Hill's 1950s studies linked:", "Smoking and lung cancer", ["Cholesterol and heart disease", "Asbestos and mesothelioma", "Radon and leukemia"], "They used both case-control and cohort designs."),
    mc("history", "The Framingham Heart Study is a famous example of a:", "Cohort study", ["Case-control study", "Randomized trial", "Ecological study"], "Started in 1948, it identified risk factors like high blood pressure and smoking."),
    mc("history", "Smallpox was eradicated (declared 1980) largely through surveillance and:", "Ring vaccination around cases", ["Mass antibiotic treatment", "Vector control", "Quarantining entire countries"], "The last natural case was in 1977."),
    mc("history", "Who developed the smallpox vaccine using cowpox (1796)?", "Edward Jenner", ["Louis Pasteur", "Robert Koch", "Jonas Salk"], "Vaccine comes from vacca, Latin for cow."),
    mc("history", "Florence Nightingale is known in epidemiology for:", "Statistical graphics (polar area charts) showing preventable soldier deaths", ["Discovering the cholera bacterium", "The first life table", "Koch's postulates"], "She showed most deaths in the Crimean War came from disease, not wounds."),
    mc("history", "Hippocrates' 'Airs, Waters, Places' was important because it:", "Linked disease to environment rather than the supernatural", ["Described the first vaccine", "Introduced statistics", "Identified bacteria"], "He also used the terms endemic and epidemic."),

    /* ---------------------- Transmission ---------------------- */
    mc("transmission", "The three corners of the epidemiologic triad are:", "Agent, host and environment", ["Person, place and time", "Agent, vector and vehicle", "Exposure, outcome and confounder"], "Time is often placed at the center."),
    mc("transmission", "Which is a host factor?", "Age and immune status", ["Crowded housing", "Virulence of the pathogen", "Climate"], "Crowding and climate are environmental; virulence belongs to the agent."),
    mc("transmission", "Put the chain of infection in order:", "Agent → reservoir → portal of exit → mode of transmission → portal of entry → susceptible host", ["Reservoir → agent → portal of entry → mode of transmission → host", "Host → agent → reservoir → portal of exit", "Agent → host → reservoir → vector"], "Control measures break one or more links."),
    mc("transmission", "Coughing on someone within about 1–2 meters is:", "Direct transmission by droplet spread", ["Airborne transmission", "Vehicle-borne transmission", "Vector-borne transmission"], "Droplets fall quickly; droplet nuclei that stay suspended are airborne (indirect)."),
    mc("transmission", "Measles spreading through the air of a room after the infected person left is:", "Airborne (indirect) transmission", ["Direct contact", "Droplet spread", "Vehicle-borne"], "Droplet nuclei can stay suspended for hours."),
    mc("transmission", "When a pathogen must develop or multiply inside a mosquito before it can infect people, the transmission is:", "Biological vector-borne", ["Mechanical vector-borne", "Vehicle-borne", "Direct contact"], "Flies carrying germs on their feet are mechanical vectors."),
    mc("transmission", "Eating food contaminated with Salmonella is:", "Vehicle-borne (indirect) transmission", ["Vector-borne", "Direct contact", "Droplet spread"], "Food, water and blood are vehicles."),
    mc("transmission", "Bed nets against malaria break the chain of infection at the:", "Mode of transmission", ["Reservoir", "Agent", "Portal of exit"], "They block the vector from reaching people."),

    /* ---------------------- Natural history ---------------------- */
    mc("natural", "The time from exposure to the first symptoms of an infectious disease is the:", "Incubation period", ["Latency period", "Infectious period", "Prodrome"], "For chronic diseases, the similar term is latency period."),
    mc("natural", "The 'iceberg' concept means that:", "Reported cases are only a small part of all infections", ["Most infections are severe", "Cold weather spreads disease", "Outbreaks always grow"], "Most infections are mild or inapparent."),
    mc("natural", "'Typhoid Mary' Mallon was an example of a:", "Chronic carrier", ["Incubatory carrier", "Index case only", "Vector"], "She had no symptoms but infected dozens of people as a cook."),
    mc("natural", "Pathologic changes that occur before any symptoms are called:", "Subclinical disease", ["Clinical disease", "Recovery", "Susceptibility"], "Screening tries to find disease at this stage."),
    mc("natural", "Mad cow disease and Creutzfeldt–Jakob disease are caused by:", "Prions (misfolded proteins)", ["Viruses", "Bacteria", "Fungi"], "Prions have no nucleic acid."),
    mc("natural", "A convalescent carrier:", "Keeps shedding the agent after recovering", ["Spreads it before symptoms start", "Never had symptoms", "Is immune and can't spread it"], "Incubatory carriers spread during incubation; chronic carriers shed for a long time."),

    /* ---------------------- Surveillance ---------------------- */
    mc("surveillance", "Public health surveillance is:", "The ongoing, systematic collection, analysis, interpretation and dissemination of health data", ["A one-time survey", "Treatment of cases", "A randomized trial"], "Data must be used for action."),
    mc("surveillance", "Doctors and labs sending required reports of notifiable diseases to the health department is:", "Passive surveillance", ["Active surveillance", "Sentinel surveillance", "Syndromic surveillance"], "Cheap, but cases are underreported."),
    mc("surveillance", "During an outbreak, health workers call every hospital daily to find new cases. This is:", "Active surveillance", ["Passive surveillance", "Syndromic surveillance", "Ecological surveillance"], "More complete, but costly."),
    mc("surveillance", "Tracking emergency department chief complaints and over-the-counter drug sales is:", "Syndromic surveillance", ["Sentinel surveillance", "Passive surveillance", "Lab-based surveillance"], "It picks up signals before diagnoses are confirmed."),
    mc("surveillance", "ILINet, where selected clinics report influenza-like illness, is:", "Sentinel surveillance", ["Passive surveillance", "Active surveillance", "Ecological surveillance"], "A selected group of reporting sites."),
    mc("surveillance", "Measuring SARS-CoV-2 RNA in sewage to track community infection is:", "Wastewater surveillance", ["Sentinel surveillance", "Passive reporting", "Contact tracing"], "It captures infections even in people who aren't tested."),
    mc("surveillance", "The sensitivity of a surveillance system is its ability to:", "Detect the true cases that occur", ["Avoid false alarms", "Report quickly", "Be cheap"], "Predictive value positive is the share of reported cases that are true cases."),
    mc("surveillance", "A screening test's specificity is:", "The proportion of people without the disease who test negative", ["The proportion of people with the disease who test positive", "The chance a positive test is correct", "The disease prevalence"], "Sensitivity = TP/(TP + FN); specificity = TN/(TN + FP)."),
    mc("surveillance", "As disease prevalence falls, the positive predictive value of a test:", "Falls", ["Rises", "Stays the same", "Equals sensitivity"], "With fewer true cases, more positives are false positives."),
    mc("surveillance", "Which is the final step of surveillance?", "Disseminating findings and using them for action", ["Collecting data", "Analyzing data", "Setting objectives"], "Data that aren't used don't protect anyone."),

    /* ---------------------- Outbreak investigation ---------------------- */
    mc("outbreak", "Which step comes right after preparing for field work?", "Establishing the existence of an outbreak", ["Implementing control measures", "Developing hypotheses", "Communicating findings"], "Compare observed cases with expected numbers first."),
    mc("outbreak", "Control and prevention measures should be implemented:", "As early as possible, even before the investigation is complete", ["Only after the source is lab-confirmed", "Only after the final report", "Only if the outbreak keeps growing"], "Protecting people comes first."),
    mc("outbreak", "A case definition includes clinical criteria plus restrictions on:", "Person, place and time", ["Agent, host and environment", "Exposure and outcome", "Sensitivity and specificity"], "It should not include the suspected exposure being tested."),
    mc("outbreak", "Early in an outbreak, investigators often use a loose case definition to:", "Find as many potential cases as possible (high sensitivity)", ["Exclude unlikely cases (high specificity)", "Prove the source", "Save time"], "Later, a stricter definition improves specificity for analytic studies."),
    mc("outbreak", "A case with typical symptoms and an epidemiologic link but no lab test is usually classified as:", "Probable", ["Confirmed", "Possible", "Not a case"], "Confirmed cases have lab verification."),
    mc("outbreak", "A line listing has:", "One row per case, with columns for variables like age, sex, onset and exposures", ["One row per exposure", "Only lab results", "A map of cases"], "It's the basic data table of an outbreak."),
    mc("outbreak", "Why shouldn't the suspected exposure be part of the case definition?", "It would make it impossible to test whether the exposure is associated with illness", ["It makes the definition too long", "Exposures are confidential", "It lowers sensitivity"], "Every case would be exposed by definition."),
    mc("outbreak", "Which is a strong, specific control recommendation after a restaurant norovirus outbreak?", "Exclude ill food workers until 48 hours after symptoms end, disinfect with bleach, and retrain on handwashing", ["Tell people to be careful", "Close all restaurants in the city", "Give everyone antibiotics"], "Specific actions (what, who, how) earn the most credit. Antibiotics don't work on viruses."),

    /* ---------------------- Epi curves ---------------------- */
    mc("epicurves", "An epi curve with a sharp rise and fall, with all cases within one incubation period, suggests:", "A point-source outbreak", ["Propagated spread", "Continuous common source", "Endemic disease"], "Everyone was exposed at about the same time."),
    mc("epicurves", "A curve that rises and then plateaus until a contaminated water supply is fixed indicates a:", "Continuous common-source outbreak", ["Point-source outbreak", "Propagated outbreak", "Sporadic pattern"], "Cases keep coming while exposure continues."),
    mc("epicurves", "Successively larger peaks about one incubation period apart suggest:", "Propagated (person-to-person) spread", ["A point source", "A continuous common source", "Seasonal variation"], "Each generation of cases infects the next."),
    mc("epicurves", "A norovirus outbreak at a buffet followed by cases among family members is a:", "Mixed epidemic", ["Pure point-source outbreak", "Continuous common source", "Sporadic outbreak"], "A point source plus secondary person-to-person spread."),
    mc("epicurves", "In a point-source outbreak, the likely exposure time can be estimated by counting back from the peak by the:", "Average (median) incubation period", ["Maximum incubation period", "Minimum incubation period", "Infectious period"], "You can also count back from the first case by the minimum and from the last by the maximum."),
    mc("epicurves", "Epi curves are usually drawn as:", "Histograms of cases by time of onset", ["Pie charts by age", "Line graphs of deaths", "Scatter plots of exposure"], "The x-axis unit should be about a quarter to a third of the incubation period."),
    mc("epicurves", "John Snow's map of cholera deaths is an example of a:", "Spot map", ["Epi curve", "Choropleth map of rates", "Line listing"], "Spot maps show where each case lived; rate maps account for population."),
    mc("epicurves", "Why are area maps of rates often better than spot maps?", "They account for differences in population size", ["They show exact addresses", "They are easier to draw", "They show time of onset"], "Many cases in a big city may still be a low rate."),
    mc("epicurves", "Descriptive epidemiology organizes data by:", "Person, place and time", ["Agent, host and environment", "Cases and controls", "Exposure and outcome"], "It helps generate hypotheses."),
    mc("epicurves", "On a logarithmic y-axis, a straight rising line means cases are:", "Growing at a constant rate (exponentially)", ["Growing by the same number each day", "Constant", "Falling"], "Equal steps on a log scale are equal ratios."),

    /* ---------------------- Molecular ---------------------- */
    mc("molecular", "PulseNet is a CDC network that:", "Compares DNA fingerprints of foodborne bacteria to find multistate outbreaks", ["Tracks influenza-like illness", "Monitors vaccine side effects", "Maps vector populations"], "It covers Salmonella, E. coli O157, Listeria and more."),
    mc("molecular", "In PFGE, isolates with matching band patterns are:", "Likely from the same source", ["Certainly from different sources", "Always harmless", "Viruses"], "It uses rare-cutting enzymes and alternating electric fields."),
    mc("molecular", "Whole genome sequencing has replaced PFGE in PulseNet mainly because it:", "Distinguishes isolates more precisely", ["Is faster to read by eye", "Requires no computers", "Works only on viruses"], "Isolates differing by only a few SNPs are closely related."),
    mc("molecular", "Two Salmonella isolates from different states differ by 2 SNPs across their whole genomes. This suggests they:", "Probably share a recent common source", ["Are different species", "Can't be compared", "Came from different outbreaks"], "Very few differences means close relatedness."),

    /* ---------------------- Study designs ---------------------- */
    mc("studies", "In a cohort study, participants are grouped by:", "Exposure, then followed to see who develops disease", ["Disease, then asked about past exposure", "Random assignment to exposure", "Population averages"], "Cohort studies measure incidence and relative risk."),
    mc("studies", "A case-control study starts by selecting people based on:", "Whether they have the disease", ["Whether they were exposed", "Random assignment", "Their community"], "Then it compares past exposures between cases and controls."),
    mc("studies", "Which measure of association goes with a case-control study?", "Odds ratio", ["Relative risk", "Attack rate", "Incidence rate"], "Case-control studies can't calculate incidence, so they can't give a true RR."),
    mc("studies", "Which design is best for studying a rare disease?", "Case-control", ["Prospective cohort", "Randomized controlled trial", "Cross-sectional survey"], "You can gather all the cases available, quickly and cheaply."),
    mc("studies", "Which design can study several outcomes of one exposure?", "Cohort", ["Case-control", "Case report", "Ecological"], "Follow the exposed and unexposed and watch for any outcome."),
    mc("studies", "The 'gold standard' design for testing an intervention is the:", "Randomized controlled trial", ["Cohort study", "Case-control study", "Cross-sectional study"], "Randomization balances known and unknown confounders."),
    mc("studies", "A survey measuring smoking and asthma at the same time in a population is a:", "Cross-sectional study", ["Cohort study", "Case-control study", "Clinical trial"], "It measures prevalence but can't show which came first."),
    mc("studies", "Comparing countries' average sugar intake with their diabetes rates is an:", "Ecological study", ["Cohort study", "Case-control study", "Randomized trial"], "Beware the ecological fallacy: group patterns may not hold for individuals."),
    mc("studies", "Everyone at a wedding reception (120 guests) can be interviewed. Which design fits best?", "Retrospective cohort", ["Case-control", "Ecological", "Randomized trial"], "In a small, well-defined group, calculate attack rates for everyone."),
    mc("studies", "Cases of Salmonella are scattered across a large city with no obvious shared event. Which design fits best?", "Case-control", ["Retrospective cohort", "Randomized trial", "Case series only"], "The population at risk is poorly defined."),
    mc("studies", "Which is a weakness of cohort studies?", "Loss to follow-up and high cost for rare diseases", ["Recall bias is unavoidable", "They can't show time order", "They can't calculate incidence"], "Prospective cohorts can take decades."),
    mc("studies", "A test-negative design for vaccine effectiveness enrolls people who:", "Were tested for the disease; cases test positive and controls test negative", ["Were randomized to vaccine or placebo", "Live in the same household", "Were never tested"], "It's a type of case-control study."),

    /* ---------------------- Association ---------------------- */
    mc("association", "A relative risk of 1.0 means:", "No association between exposure and disease", ["The exposure causes the disease", "The exposure is protective", "The study is invalid"], "RR > 1: risk factor; RR < 1: protective."),
    mc("association", "An odds ratio of 0.4 suggests the exposure is:", "Protective", ["A strong risk factor", "Unrelated", "A confounder"], "Exposed people had lower odds of disease."),
    mc("association", "The 95% confidence interval for a relative risk is 0.8 to 3.1. The association is:", "Not statistically significant, because the interval includes 1", ["Significant, because the RR is above 1", "Protective", "Proven causal"], "An interval that includes 1 is compatible with no effect."),
    mc("association", "A narrow confidence interval means:", "The estimate is precise", ["The effect is large", "The study is unbiased", "The result is not significant"], "Larger samples give narrower intervals."),
    mc("association", "The odds ratio approximates the relative risk when:", "The disease is rare", ["The disease is common", "The sample is small", "There is confounding"], "With few cases, odds and risks are nearly equal."),
    mc("association", "In a food-history table, the most likely culprit food has:", "A high attack rate among eaters, a low one among non-eaters, and accounts for most cases", ["The most people eating it", "The highest attack rate among non-eaters", "The fewest cases"], "Look at RR and at how many cases are explained."),
    mc("association", "Attributable risk (risk difference) is:", "The attack rate in the exposed minus the attack rate in the unexposed", ["The ratio of attack rates", "ad/bc", "1 − RR"], "It shows how much disease the exposure adds."),
    num("association", "Potato salad eaters: 40 ill of 50. Non-eaters: 5 ill of 50. What is the relative risk?", 8, { tol: 0.01, distractors: ["0.8", "4", "70"] }, "AR eaters = 40/50 = 80%; AR non-eaters = 5/50 = 10%. RR = 0.80/0.10 = 8.0."),
    num("association", "100 cases and 200 controls. 60 cases and 40 controls ate a suspect food. What is the odds ratio?", 6, { tol: 0.01, distractors: ["1.5", "3", "0.17"] }, "a = 60, b = 40, c = 40, d = 160. OR = (60 × 160)/(40 × 40) = 6.0."),

    /* ---------------------- Causation ---------------------- */
    mc("causation", "Which Bradford Hill criterion is the only one that is required?", "Temporality (cause before effect)", ["Strength", "Consistency", "Specificity"], "An effect can't come before its cause."),
    mc("causation", "More cigarettes per day leading to higher lung cancer risk illustrates which Bradford Hill criterion?", "Biological gradient (dose–response)", ["Analogy", "Specificity", "Coherence"], "A dose–response pattern supports causation."),
    mc("causation", "Which Bradford Hill criterion is generally considered the weakest?", "Specificity", ["Temporality", "Strength", "Consistency"], "Many causes have many effects (smoking causes several diseases)."),
    mc("causation", "Many studies in different populations finding the same association supports:", "Consistency", ["Strength", "Plausibility", "Analogy"], "Replication makes chance or bias less likely."),
    mc("causation", "Koch's postulates fail for many diseases because:", "Of asymptomatic carriers and microbes that can't be grown in pure culture", ["They require statistics", "They only apply to chronic disease", "They require randomized trials"], "Viruses and multifactorial diseases don't fit them."),
    mc("causation", "Evans's postulates (1976) update Koch's by adding:", "Epidemiological criteria, like higher incidence in the exposed and exposure preceding disease", ["The need for pure culture", "Electron microscopy", "Dose–response only"], "They also include the host immune response and prevention reducing disease."),
    mc("causation", "In Rothman's sufficient-component cause model ('causal pies'), a necessary cause is:", "A component that appears in every sufficient cause", ["Any single component", "A cause that is sufficient alone", "A confounder"], "For example, the TB bacterium is necessary for tuberculosis but not sufficient."),
    mc("causation", "Directed acyclic graphs (DAGs) help epidemiologists decide:", "Which variables to adjust for as confounders", ["How large a sample to collect", "Which vaccine to use", "When to declare an outbreak"], "They also show colliders and mediators that shouldn't be adjusted for."),
    mc("causation", "GRADE rates:", "The certainty of a body of evidence", ["The severity of a disease", "The quality of a single lab test", "Vaccine coverage"], "RCTs start high; observational studies start low; ratings move up or down."),

    /* ---------------------- Bias ---------------------- */
    mc("bias", "Cases of a birth defect remember medications they took in pregnancy more thoroughly than controls. This is:", "Recall bias", ["Selection bias", "Confounding", "Random error"], "A type of information bias common in case-control studies."),
    mc("bias", "Workers often appear healthier than the general population because sick people can't work. This is the:", "Healthy worker effect (selection bias)", ["Recall bias", "Interviewer bias", "Confounding"], "The comparison group differs systematically."),
    mc("bias", "Coffee drinking appears linked to lung cancer, but coffee drinkers smoke more. Smoking is a:", "Confounder", ["Effect modifier", "Mediator", "Source of recall bias"], "It's associated with both the exposure and the disease and isn't on the causal path."),
    mc("bias", "Which methods control confounding in the design of a study?", "Randomization, restriction and matching", ["Stratification and adjustment", "Larger sample sizes", "Blinding the data analyst"], "Stratification and adjustment control it in the analysis."),
    mc("bias", "Random error can be reduced by:", "Increasing the sample size", ["Matching", "Randomization", "Blinding"], "Bias, unlike random error, isn't fixed by bigger samples."),
    mc("bias", "After stratifying by age, the RR is 2.0 in both young and old groups, but the crude RR is 3.5. This shows:", "Confounding by age", ["Effect modification by age", "No confounding", "Recall bias"], "Similar stratum RRs that differ from the crude RR mean confounding."),
    mc("bias", "After stratifying by sex, the RR is 1.0 in men but 4.0 in women. This shows:", "Effect modification (interaction) by sex", ["Confounding by sex", "Selection bias", "Random error only"], "Report stratum-specific results instead of a single summary."),
    mc("bias", "An interviewer probes cases more deeply about exposures than controls. This is:", "Interviewer bias", ["Recall bias", "Selection bias", "Confounding"], "Standardized questionnaires and blinding interviewers help."),
    mc("bias", "Direct age standardization lets you compare two populations' death rates by:", "Applying each population's age-specific rates to the same standard population", ["Using only the youngest age group", "Dividing deaths by births", "Removing elderly people from the data"], "It removes the effect of different age structures."),
    mc("bias", "Hospital-based controls can cause selection bias because:", "Hospital patients may have exposures related to their own illnesses", ["They are too healthy", "They are always younger", "They can't be interviewed"], "Controls should come from the same source population as cases."),

    /* ---------------------- Vaccines ---------------------- */
    mc("vaccines", "Vaccine efficacy and vaccine effectiveness differ in that:", "Efficacy is measured in randomized trials; effectiveness in real-world use", ["Efficacy uses the OR; effectiveness uses the RR", "They use different formulas", "Effectiveness is always higher"], "Both use VE = (ARU − ARV)/ARU."),
    mc("vaccines", "Unvaccinated attack rate 20%, vaccinated 2%. What is the vaccine effectiveness?", "90%", ["18%", "10%", "98%"], "VE = (20 − 2)/20 = 90%."),
    mc("vaccines", "R₀ is the average number of secondary cases from one case in:", "A fully susceptible population", ["A fully vaccinated population", "One household", "The current population"], "Rₜ (effective R) reflects actual immunity and interventions."),
    mc("vaccines", "A disease has R₀ = 5. What is its herd immunity threshold?", "80%", ["20%", "50%", "95%"], "HIT = 1 − 1/R₀ = 1 − 1/5 = 0.80."),
    mc("vaccines", "Why does measles need ~93–95% immunity for herd protection?", "Its R₀ is very high (about 12–18)", ["Its vaccine is weak", "It mutates quickly", "It has an animal reservoir"], "Higher R₀ → higher threshold."),
    mc("vaccines", "An outbreak will shrink when:", "The effective reproduction number R is below 1", ["R₀ is above 1", "R equals R₀", "The incubation period is long"], "Each case causes fewer than one new case on average."),
    mc("vaccines", "Isolation and quarantine differ in that:", "Isolation separates sick people; quarantine restricts exposed people who aren't sick", ["Isolation is for exposed people; quarantine is for the sick", "They are the same", "Quarantine is voluntary; isolation is not"], "A common test trap."),
    mc("vaccines", "In the vaccine screening method, VE is estimated by comparing:", "The proportion of cases vaccinated with the proportion of the population vaccinated", ["Attack rates in two randomized groups", "Odds of vaccination in cases and test-negative controls", "Antibody levels"], "It's quick but needs accurate coverage data."),
    mc("vaccines", "Giving antibiotics to close contacts of a meningococcal case is:", "Post-exposure prophylaxis", ["Isolation", "Tertiary prevention", "Ring vaccination"], "It protects susceptible hosts after exposure."),

    /* ---------------------- Frequency ---------------------- */
    mc("frequency", "Incidence measures:", "New cases in a population over a period", ["All existing cases at one time", "Deaths among cases", "Cases per household"], "Prevalence counts all existing cases."),
    mc("frequency", "Prevalence ≈ incidence × duration. A new treatment keeps people alive longer without curing them. Prevalence will:", "Increase", ["Decrease", "Stay the same", "Equal incidence"], "Cases last longer, so more exist at any time."),
    mc("frequency", "The case-fatality rate measures a disease's:", "Severity: the proportion of cases who die", ["Incidence", "Prevalence", "Transmissibility"], "Deaths from the disease ÷ cases of the disease."),
    mc("frequency", "Infant mortality rate uses which denominator?", "Live births", ["Total population", "Children under 5", "Pregnancies"], "Infant deaths (under 1 year) per 1,000 live births."),
    mc("frequency", "'Males per 100 females' is a:", "Ratio", ["Proportion", "Rate", "Incidence"], "In a ratio the numerator isn't part of the denominator."),
    mc("frequency", "What distinguishes a true rate from a proportion?", "A rate includes time in its denominator", ["A rate is always multiplied by 100", "A rate can't exceed 1", "A proportion includes time"], "For example, cases per person-year."),
    mc("frequency", "When people are followed for different lengths of time, incidence is best measured as:", "Cases per person-time (incidence rate)", ["Attack rate", "Point prevalence", "Proportionate mortality"], "Person-time adds up each person's time at risk."),
    mc("frequency", "Years of potential life lost (YPLL) gives more weight to:", "Deaths at younger ages", ["Deaths at older ages", "All deaths equally", "Non-fatal illness"], "It sums (reference age − age at death)."),
    mc("frequency", "Proportionate mortality is:", "Deaths from a cause divided by all deaths", ["Deaths from a cause divided by the population", "Deaths divided by cases", "Deaths per 1,000 live births"], "It doesn't measure risk in the population."),
    mc("frequency", "The secondary attack rate is:", "Cases among contacts of primary cases ÷ total susceptible contacts", ["All cases ÷ population", "Deaths ÷ cases", "New cases ÷ old cases"], "It measures person-to-person spread, such as in households."),

    /* ---------------------- Prevention ---------------------- */
    mc("prevention", "Vaccination is which level of prevention?", "Primary", ["Secondary", "Tertiary", "Primordial"], "It prevents disease before it starts."),
    mc("prevention", "Mammograms and Pap tests are:", "Secondary prevention", ["Primary prevention", "Tertiary prevention", "Primordial prevention"], "Screening finds disease early."),
    mc("prevention", "Cardiac rehabilitation after a heart attack is:", "Tertiary prevention", ["Secondary prevention", "Primary prevention", "Quaternary prevention"], "It reduces complications and disability from existing disease."),
    mc("prevention", "Building walkable neighborhoods so obesity risk factors never develop is:", "Primordial prevention", ["Primary prevention", "Secondary prevention", "Tertiary prevention"], "It targets the conditions that create risk factors."),
    mc("prevention", "Avoiding unnecessary tests and overtreatment is called:", "Quaternary prevention", ["Tertiary prevention", "Primordial prevention", "Secondary prevention"], "It protects patients from harm caused by medical care."),
    mc("prevention", "Zero cases of a disease worldwide, permanently, with no further control needed, is:", "Eradication", ["Elimination", "Containment", "Control"], "Only smallpox (and rinderpest in animals) have been eradicated."),
    mc("prevention", "Measles was declared eliminated in the U.S. in 2000. Elimination means:", "No continuous transmission in a region, though imported cases still occur", ["The virus no longer exists anywhere", "Nobody gets measles", "The vaccine is no longer needed"], "Eradication is worldwide; elimination is regional."),
    mc("prevention", "In Frieden's health impact pyramid, the interventions with the largest population impact are:", "Socioeconomic factors at the base", ["Counseling and education at the top", "Clinical interventions", "Long-lasting protective interventions"], "Counseling has the smallest population impact per effort."),
    mc("prevention", "Rates fall after a new program, but they were already falling at the same pace before it. The best conclusion is:", "The decline may reflect a secular trend, not the program", ["The program clearly worked", "The program made things worse", "The data are wrong"], "Compare with the prior trend or a comparison area."),
    ms("prevention", "Which are examples of primary prevention? Select all that apply.", ["Wearing a bike helmet", "Chlorinating drinking water", "Measles vaccination"], ["Blood pressure screening", "Physical therapy after a stroke"], "Screening is secondary; rehabilitation is tertiary."),
    mc("prevention", "A sudden apparent drop in cases right after a new case definition is adopted is most likely due to:", "A change in what counts as a case (an artifact)", ["The intervention working", "Herd immunity", "Regression to the mean"], "Always check for changes in definitions or reporting."),
  ],
  generators: [
    gen("association", "twobytwo", "Attack rates, RR and attributable risk", (rand) => {
      const n1 = pick(rand, [40, 50, 60, 75, 80, 100, 120]);
      const n0 = pick(rand, [30, 40, 50, 60, 80, 100]);
      const a = Math.round(n1 * pick(rand, [0.35, 0.45, 0.6, 0.7, 0.8]));
      const c = Math.max(1, Math.round(n0 * pick(rand, [0.05, 0.08, 0.1, 0.15, 0.2])));
      const b = n1 - a;
      const d = n0 - c;
      const ar1 = a / n1;
      const ar0 = c / n0;
      const rr = ar1 / ar0;
      const food = pick(rand, FOODS);
      const ask = pick(rand, ["ar1", "rr", "rd", "arp"] as const);
      const table = two(a, b, c, d, `Ate ${food.toLowerCase()}`, "Didn't eat it");
      const q = { ar1: "What is the attack rate among people who ate it?", rr: "What is the relative risk?", rd: "What is the attributable risk (risk difference), in percentage points?", arp: "What percentage of illness among eaters is attributable to eating it (attributable risk percent)?" }[ask];
      const base = `In a retrospective cohort study of a picnic, people were asked whether they ate ${food.toLowerCase()}. ${q}`;
      if (ask === "ar1") return { prompt: base, table, value: ar1 * 100, unit: "%", tol: 0.01, distractors: [(a / (a + c)) * 100, ar0 * 100, (a / (n1 + n0)) * 100], explanation: `Attack rate = ill exposed ÷ all exposed = ${a}/${n1} = ${pct(ar1)}.` };
      if (ask === "rr") return { prompt: base, table, value: rr, tol: 0.01, format: (x) => sigfig(x, 3), distractors: [(a * d) / (b * c), 1 / rr, ar1 - ar0], explanation: `AR(ate) = ${a}/${n1} = ${pct(ar1)}; AR(didn't) = ${c}/${n0} = ${pct(ar0)}. RR = ${sigfig(ar1, 3)}/${sigfig(ar0, 3)} = ${sigfig(rr, 3)}. Eaters were ${sigfig(rr, 3)} times as likely to get sick.` };
      if (ask === "rd") return { prompt: base, table, value: (ar1 - ar0) * 100, unit: "%", tol: 0.01, distractors: [rr, (ar1 + ar0) * 100, ((ar1 - ar0) / ar1) * 100], explanation: `Risk difference = ${pct(ar1)} − ${pct(ar0)} = ${sigfig((ar1 - ar0) * 100, 3)} percentage points.` };
      const arp = ((rr - 1) / rr) * 100;
      return { prompt: base, table, value: arp, unit: "%", tol: 0.01, distractors: [(ar1 - ar0) * 100, (1 / rr) * 100, (rr - 1) * 100], explanation: `RR = ${sigfig(rr, 3)}. AR% = (RR − 1)/RR × 100 = ${sigfig(arp, 3)}%, equivalently (AR₁ − AR₀)/AR₁.` };
    }),
    gen("association", "oddsratio", "Odds ratio from a case-control study", (rand) => {
      const cases = pick(rand, [40, 50, 60, 80, 100, 120]);
      const controls = cases * pick(rand, [1, 2, 3]);
      const a = Math.round(cases * pick(rand, [0.3, 0.45, 0.6, 0.7, 0.8]));
      const b = Math.max(1, Math.round(controls * pick(rand, [0.1, 0.2, 0.25, 0.3, 0.4, 0.5])));
      const c = cases - a;
      const d = controls - b;
      const or = (a * d) / (b * c);
      const exp = pick(rand, ["Swam at the lake", "Ate at Restaurant X", "Drank raw milk", "Visited the petting zoo", "Ate sprouts", "Used the hot tub"]);
      return {
        prompt: `A case-control study of a Campylobacter outbreak asked about one exposure (counts in the table). What is the odds ratio?`,
        table: { head: ["", "Cases", "Controls"], rows: [[exp, a, b], ["Not exposed", c, d]] },
        value: or,
        tol: 0.01,
        format: (x) => sigfig(x, 3),
        distractors: [a / cases / (b / controls), (b * c) / (a * d), (a * b) / (c * d)],
        explanation: `OR = ad/bc = (${a} × ${d})/(${b} × ${c}) = ${sigfig(or, 3)}. ${or > 1 ? "Cases had higher odds of the exposure." : "The exposure looks protective."} (Don't compute an RR from a case-control study.)`,
      };
    }),
    gen("association", "culprit", "Find the culprit food", (rand) => {
      const foods = shuffle(FOODS, rand).slice(0, 5);
      const culprit = pick(rand, foods);
      const total = pick(rand, [60, 80, 100, 120]);
      const rows: (string | number)[][] = [];
      let best = "";
      let bestRR = 0;
      let second = 0;
      for (const f of foods) {
        const ate = Math.round(total * (0.35 + rand() * 0.45));
        const not = total - ate;
        const arA = f === culprit ? 0.55 + rand() * 0.3 : 0.2 + rand() * 0.25;
        const arN = f === culprit ? 0.03 + rand() * 0.08 : 0.15 + rand() * 0.25;
        const ia = Math.max(1, Math.round(ate * arA));
        const ina = Math.max(1, Math.round(not * arN));
        const rr = ia / ate / (ina / not);
        if (rr > bestRR) {
          second = bestRR;
          bestRR = rr;
          best = f;
        } else if (rr > second) second = rr;
        rows.push([f, ia, ate - ia, `${sigfig((ia / ate) * 100, 2)}%`, ina, not - ina, `${sigfig((ina / not) * 100, 2)}%`]);
      }
      return {
        prompt: `${total} people attended a banquet, and many developed vomiting and diarrhea. Based on the food-specific attack rates in the table, which food is the most likely vehicle?`,
        table: { head: ["Food", "Ate: ill", "Ate: well", "Ate: AR", "Didn't eat: ill", "Didn't eat: well", "Didn't eat: AR"], rows },
        answer: best,
        distractors: foods.filter((f) => f !== best),
        explanation: `${best} has the highest relative risk (${sigfig(bestRR, 3)}): a high attack rate among eaters and a low one among non-eaters. Compare each food's AR(ate) ÷ AR(didn't eat); the next highest RR is only ${sigfig(second, 3)}.`,
      };
    }),
    gen("vaccines", "ve", "Vaccine effectiveness", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const aru = pick(rand, [0.1, 0.15, 0.2, 0.25, 0.3, 0.4]);
        const arv = aru * pick(rand, [0.05, 0.1, 0.2, 0.3, 0.4, 0.5]);
        const ve = (aru - arv) / aru;
        return { prompt: `During a mumps outbreak, the attack rate was ${pct(aru)} among unvaccinated students and ${pct(arv)} among vaccinated students. What is the vaccine effectiveness?`, value: ve * 100, unit: "%", tol: 0.01, distractors: [(aru - arv) * 100, (arv / aru) * 100, ((aru - arv) / arv) * 100], explanation: `VE = (ARU − ARV)/ARU = (${pct(aru)} − ${pct(arv)})/${pct(aru)} = ${pct(ve)}. Equivalently, 1 − RR.` };
      }
      if (mode === 1) {
        const nv = pick(rand, [200, 300, 400, 500]);
        const nu = pick(rand, [50, 80, 100, 120]);
        const iu = Math.round(nu * pick(rand, [0.2, 0.3, 0.4, 0.5]));
        const iv = Math.max(1, Math.round(nv * pick(rand, [0.02, 0.03, 0.05, 0.08])));
        const ve = 1 - iv / nv / (iu / nu);
        return { prompt: `In a school influenza outbreak, use the table to calculate the vaccine effectiveness.`, table: two(iv, nv - iv, iu, nu - iu, "Vaccinated", "Unvaccinated", "Ill", "Well"), value: ve * 100, unit: "%", tol: 0.01, distractors: [(1 - iv / iu) * 100, (iv / nv / (iu / nu)) * 100, (iu / nu - iv / nv) * 100], explanation: `ARV = ${iv}/${nv} = ${pct(iv / nv)}; ARU = ${iu}/${nu} = ${pct(iu / nu)}. VE = 1 − ARV/ARU = ${pct(ve)}.` };
      }
      const or = pick(rand, [0.1, 0.15, 0.2, 0.3, 0.35, 0.4, 0.5, 0.6]);
      return { prompt: `A test-negative case-control study finds an odds ratio of ${or} for vaccination among cases vs. test-negative controls. Estimate the vaccine effectiveness.`, value: (1 - or) * 100, unit: "%", tol: 0.01, distractors: [or * 100, (1 / or) * 10, (1 - or) * 50], explanation: `VE ≈ (1 − OR) × 100% = (1 − ${or}) × 100% = ${sigfig((1 - or) * 100, 3)}%.` };
    }),
    gen("vaccines", "herd", "R₀ and herd immunity", (rand) => {
      const mode = int(rand, 0, 2);
      const [dis, r0] = pick(rand, [["measles", 15], ["measles", 12], ["pertussis", 14], ["polio", 6], ["mumps", 5], ["rubella", 6], ["a new influenza strain", 1.5], ["smallpox", 5], ["a novel virus", 3], ["diphtheria", 7], ["a norovirus strain", 4]] as const);
      const hit = 1 - 1 / r0;
      if (mode === 0) return { prompt: `If ${dis} has an R₀ of ${r0}, what is the herd immunity threshold?`, value: hit * 100, unit: "%", tol: 0.01, distractors: [(1 / r0) * 100, (1 - 1 / (r0 * 2)) * 100, Math.min(99, r0 * 10)], explanation: `HIT = 1 − 1/R₀ = 1 − 1/${r0} = ${pct(hit)}.` };
      if (mode === 1) {
        const ve = pick(rand, [0.85, 0.9, 0.93, 0.95, 0.97]);
        const vc = hit / ve;
        return { prompt: `${dis.charAt(0).toUpperCase() + dis.slice(1)} has R₀ = ${r0}, and the vaccine is ${Math.round(ve * 100)}% effective. What vaccination coverage is needed to reach herd immunity?`, value: vc * 100, unit: "%", tol: 0.01, format: (x) => (x > 100 ? `${sigfig(x, 3)}% (more than everyone!)` : `${sigfig(x, 3)}%`), distractors: [hit * 100, hit * ve * 100, (1 / r0 / ve) * 100], explanation: `HIT = 1 − 1/${r0} = ${pct(hit)}. Coverage = HIT ÷ VE = ${pct(hit)} ÷ ${ve} = ${sigfig(vc * 100, 3)}%.${vc > 1 ? " That's over 100%, so vaccination alone can't reach herd immunity with this vaccine." : ""}` };
      }
      const imm = pick(rand, [0.3, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95]);
      const R = r0 * (1 - imm);
      return { prompt: `${dis.charAt(0).toUpperCase() + dis.slice(1)} has R₀ = ${r0}. If ${Math.round(imm * 100)}% of the population is immune, what is the effective reproduction number R?`, value: R, tol: 0.01, format: (x) => sigfig(x, 3), distractors: [r0 * imm, r0 - imm, r0 / (1 - imm)], explanation: `R = R₀ × (fraction susceptible) = ${r0} × ${sigfig(1 - imm, 2)} = ${sigfig(R, 3)}. ${R > 1 ? "R > 1, so the outbreak can grow." : "R < 1, so the outbreak will shrink."}` };
    }),
    gen("frequency", "rates", "Rates and proportions", (rand) => {
      const mode = int(rand, 0, 6);
      if (mode === 0) {
        const pop = pick(rand, [12000, 25000, 48000, 80000, 150000]);
        const cases = int(rand, 20, 400);
        return { prompt: `A county of ${pop.toLocaleString("en-US")} people reports ${cases} new cases of Lyme disease in one year. What is the incidence per 100,000 people?`, value: (cases / pop) * 1e5, unit: "per 100,000", tol: 0.01, distractors: [(cases / pop) * 1e3, (cases / pop) * 1e4, (pop / cases) * 100], explanation: `Incidence = ${cases}/${pop.toLocaleString("en-US")} × 100,000 = ${sigfig((cases / pop) * 1e5, 3)} per 100,000 per year.` };
      }
      if (mode === 1) {
        const inc = pick(rand, [2, 5, 8, 10, 20]);
        const dur = pick(rand, [0.5, 2, 3, 5, 10, 15]);
        return { prompt: `A chronic disease has an incidence of ${inc} per 1,000 per year and lasts an average of ${dur} years. Estimate its prevalence per 1,000 (assume steady state and low prevalence).`, value: inc * dur, unit: "per 1,000", tol: 0.01, distractors: [inc / dur, inc + dur, dur / inc], explanation: `Prevalence ≈ incidence × duration = ${inc} × ${dur} = ${sigfig(inc * dur, 3)} per 1,000.` };
      }
      if (mode === 2) {
        const cases = int(rand, 40, 600);
        const deaths = Math.max(1, Math.round(cases * pick(rand, [0.01, 0.02, 0.05, 0.1, 0.15, 0.3])));
        const pop = pick(rand, [50000, 100000, 250000]);
        return { prompt: `In a city of ${pop.toLocaleString("en-US")}, there were ${cases} cases of Legionnaires' disease and ${deaths} deaths from it. What is the case-fatality rate?`, value: (deaths / cases) * 100, unit: "%", tol: 0.01, distractors: [(deaths / pop) * 1e5, (cases / pop) * 100, (deaths / (cases + deaths)) * 100], explanation: `CFR = deaths from the disease ÷ cases = ${deaths}/${cases} = ${sigfig((deaths / cases) * 100, 3)}%. The city's population isn't used.` };
      }
      if (mode === 3) {
        const births = pick(rand, [8000, 12500, 20000, 45000]);
        const deaths = Math.round(births * pick(rand, [0.004, 0.006, 0.008, 0.012]));
        const pop = births * pick(rand, [60, 80, 90]);
        return { prompt: `A state with ${pop.toLocaleString("en-US")} residents had ${births.toLocaleString("en-US")} live births and ${deaths} deaths of infants under 1 year old. What is the infant mortality rate per 1,000 live births?`, value: (deaths / births) * 1000, unit: "per 1,000", tol: 0.01, distractors: [(deaths / pop) * 1000, (deaths / births) * 100, (deaths / pop) * 1e5], explanation: `IMR = infant deaths ÷ live births × 1,000 = ${deaths}/${births} × 1,000 = ${sigfig((deaths / births) * 1000, 3)}.` };
      }
      if (mode === 4) {
        const hh = pick(rand, [10, 12, 15, 20, 25]);
        const members = hh * pick(rand, [3, 4, 5]);
        const sec = int(rand, 4, Math.round((members - hh) * 0.5));
        return { prompt: `Norovirus was brought into ${hh} households by one person each (the primary cases). The households have ${members} members in total, including the primary cases. ${sec} other household members became ill. What is the secondary attack rate?`, value: (sec / (members - hh)) * 100, unit: "%", tol: 0.01, distractors: [(sec / members) * 100, ((sec + hh) / members) * 100, (hh / members) * 100], explanation: `SAR = secondary cases ÷ susceptible contacts = ${sec}/(${members} − ${hh}) = ${sec}/${members - hh} = ${sigfig((sec / (members - hh)) * 100, 3)}%. Exclude the primary cases from the denominator.` };
      }
      if (mode === 5) {
        const ppl = pick(rand, [200, 400, 500, 1000]);
        const yrs = pick(rand, [2, 3, 4, 5]);
        const lost = Math.round(ppl * pick(rand, [0.1, 0.2, 0.25]));
        const pt = ppl * yrs - Math.round(lost * yrs * 0.5);
        const cases = int(rand, 8, 60);
        return { prompt: `A cohort of ${ppl} workers was followed for up to ${yrs} years, contributing ${pt.toLocaleString("en-US")} person-years at risk. ${cases} developed asthma. What is the incidence rate per 1,000 person-years?`, value: (cases / pt) * 1000, unit: "per 1,000 person-years", tol: 0.01, distractors: [(cases / ppl) * 1000, (cases / (ppl * yrs)) * 1000, (cases / pt) * 100], explanation: `Incidence rate = cases ÷ person-time = ${cases}/${pt} × 1,000 = ${sigfig((cases / pt) * 1000, 3)} per 1,000 person-years.` };
      }
      const all = pick(rand, [800, 1200, 2500, 4000]);
      const cause = Math.round(all * pick(rand, [0.05, 0.12, 0.2, 0.28]));
      const pop = all * pick(rand, [80, 120]);
      return { prompt: `A region of ${pop.toLocaleString("en-US")} people had ${all.toLocaleString("en-US")} deaths in a year, ${cause} of them from heart disease. What is the proportionate mortality for heart disease?`, value: (cause / all) * 100, unit: "%", tol: 0.01, distractors: [(cause / pop) * 1e5, (all / pop) * 1000, (cause / pop) * 100], explanation: `Proportionate mortality = deaths from the cause ÷ all deaths = ${cause}/${all} = ${sigfig((cause / all) * 100, 3)}%.` };
    }),
    gen("frequency", "ypll", "Years of potential life lost", (rand) => {
      const ref = pick(rand, [65, 75]);
      const ages = Array.from({ length: int(rand, 5, 7) }, () => int(rand, 1, 90));
      const v = ages.reduce((s, a) => s + Math.max(0, ref - a), 0);
      return {
        prompt: `The ages at death of people who died of injuries in a small county last year are listed in the table. Using a reference age of ${ref}, what is the total YPLL?`,
        table: { head: ["Death", "Age at death"], rows: ages.map((a, i) => [i + 1, a]) },
        value: v,
        unit: "years",
        tol: 0.001,
        format: (x) => `${sigfig(x, 4)} years`,
        distractors: [ages.reduce((s, a) => s + (ref - a), 0), ref * ages.length - ages.filter((a) => a < ref).reduce((s, a) => s + a, 0) + 5, ages.reduce((s, a) => s + Math.max(0, 75 + 65 - ref - a), 0)],
        explanation: `YPLL = Σ(${ref} − age) for deaths before ${ref}: ${ages.map((a) => (a < ref ? `(${ref} − ${a})` : `0 [${a}]`)).join(" + ")} = ${v}. Deaths at or after ${ref} contribute 0.`,
      };
    }),
    gen("surveillance", "screening", "Sensitivity, specificity & predictive values", (rand) => {
      const mode = int(rand, 0, 1);
      if (mode === 0) {
        const D = pick(rand, [50, 80, 100, 120, 200]);
        const H = pick(rand, [400, 500, 800, 900, 1000]);
        const tp = Math.round(D * pick(rand, [0.8, 0.85, 0.9, 0.95]));
        const tn = Math.round(H * pick(rand, [0.85, 0.9, 0.95, 0.98]));
        const fn = D - tp;
        const fp = H - tn;
        const ask = pick(rand, ["sens", "spec", "ppv", "npv"] as const);
        const v = { sens: tp / D, spec: tn / H, ppv: tp / (tp + fp), npv: tn / (tn + fn) }[ask];
        const name = { sens: "sensitivity", spec: "specificity", ppv: "positive predictive value", npv: "negative predictive value" }[ask];
        const wrong = [tp / D, tn / H, tp / (tp + fp), tn / (tn + fn)].filter((x) => Math.abs(x - v) > 0.005);
        return {
          prompt: `A new rapid strep test is compared with throat culture (the gold standard), as shown in the table. What is the test's ${name}?`,
          table: { head: ["", "Disease (culture +)", "No disease (culture −)"], rows: [["Test +", tp, fp], ["Test −", fn, tn]] },
          value: v * 100,
          unit: "%",
          tol: 0.01,
          distractors: [...wrong.map((x) => x * 100), (1 - v) * 100],
          explanation: `Sensitivity = TP/(TP + FN) = ${tp}/${D} = ${pct(tp / D)}; specificity = TN/(TN + FP) = ${tn}/${H} = ${pct(tn / H)}; PPV = TP/(TP + FP) = ${tp}/${tp + fp} = ${pct(tp / (tp + fp))}; NPV = TN/(TN + FN) = ${tn}/${tn + fn} = ${pct(tn / (tn + fn))}.`,
        };
      }
      const prev = pick(rand, [0.001, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2]);
      const se = pick(rand, [0.9, 0.95, 0.99]);
      const sp = pick(rand, [0.9, 0.95, 0.98, 0.99]);
      const N = 100000;
      const tp = N * prev * se;
      const fp = N * (1 - prev) * (1 - sp);
      const ppv = tp / (tp + fp);
      return { prompt: `A screening test has ${Math.round(se * 100)}% sensitivity and ${Math.round(sp * 100)}% specificity. It's used in a population where ${sigfig(prev * 100, 2)}% have the disease. What is the positive predictive value?`, value: ppv * 100, unit: "%", tol: 0.015, distractors: [se * 100, sp * 100, prev * se * 100], explanation: `Imagine 100,000 people: ${sigfig(N * prev, 4)} have the disease → ${sigfig(tp, 4)} true positives. ${sigfig(N * (1 - prev), 5)} don't → ${sigfig(fp, 4)} false positives. PPV = ${sigfig(tp, 4)}/(${sigfig(tp, 4)} + ${sigfig(fp, 4)}) = ${pct(ppv)}. Low prevalence means many positives are false.` };
    }, 2),
    gen("epicurves", "shape", "Read the epidemic curve", (rand) => {
      const shape = pick(rand, ["point", "continuous", "propagated", "intermittent"] as const);
      const counts = curveFor(rand, shape);
      const unit = shape === "point" ? pick(rand, ["6-hour periods", "4-hour periods"]) : "days";
      const [illness, setting] = pick(rand, [
        ["gastroenteritis", "in a town"],
        ["hepatitis A", "in a county"],
        ["diarrheal illness", "at a summer camp"],
        ["respiratory illness", "at a school"],
        ["shigellosis", "in a daycare network"],
        ["vomiting illness", "on a cruise ship"],
        ["Legionnaires' disease", "among hotel guests"],
        ["measles-like rash illness", "in a community"],
      ] as const);
      return {
        prompt: `The graph shows cases of ${illness} ${setting}, by time of onset. Which pattern does the epidemic curve show?`,
        figure: { svg: epiCurve(counts, unit), alt: `Histogram of cases by onset (${unit}). Counts in order: ${counts.join(", ")}.` },
        answer: SHAPE_NAME[shape],
        distractors: (Object.keys(SHAPE_NAME) as Shape[]).filter((s) => s !== shape).map((s) => SHAPE_NAME[s]),
        explanation: {
          point: "A single sharp peak that rises and falls within about one incubation period: everyone was exposed at about the same time.",
          continuous: "Cases rise and then stay on a plateau, because exposure is ongoing; they drop once the source is removed.",
          propagated: "A series of progressively taller peaks, about one incubation period apart: each generation of cases infects the next.",
          intermittent: "Irregular, separate peaks with gaps: the source contaminates people on and off.",
        }[shape],
      };
    }),
    gen("epicurves", "exposure", "Estimate the exposure time", (rand) => {
      const [mn, med, mx] = pick(rand, [[1, 3, 6], [6, 12, 24], [12, 33, 48], [24, 36, 72], [8, 14, 22], [2, 4, 8]] as const);
      const expo = pick(rand, [12, 13, 18, 19, 20]) + 24 * pick(rand, [0, 1]);
      const peak = expo + med;
      const ans = clock(expo);
      const ds = [clock(peak - mn), clock(peak - mx), clock(peak - 2 * med), clock(peak), clock(expo - 12)].filter((x) => x !== ans);
      return {
        prompt: `In a point-source outbreak, onsets peaked around ${clock(peak)}. Assume the agent's incubation period is ${mn}–${mx} hours (median ${med} hours). When did exposure most likely occur?`,
        answer: ans,
        distractors: [...new Set(ds)].slice(0, 4),
        explanation: `Count back the median incubation period from the peak: ${clock(peak)} − ${med} h = ${ans}. Using the minimum or maximum from the peak gives the wrong time; those are used from the first and last cases.`,
      };
    }, 2),
    gen("bias", "standardize", "Direct age standardization", (rand) => {
      const stdY = pick(rand, [600, 700, 800]);
      const stdO = 1000 - stdY;
      const rY = pick(rand, [1, 2, 3, 4]);
      const rO = pick(rand, [10, 15, 20, 30, 40]);
      const v = (rY * stdY + rO * stdO) / 1000;
      const popY = pick(rand, [2000, 3000, 6000]);
      const popO = pick(rand, [1000, 2000, 4000, 5000]);
      const crude = (rY * popY + rO * popO) / (popY + popO);
      return {
        prompt: `Town A's death rates are ${rY} per 1,000 for people under 65 (population ${popY.toLocaleString("en-US")}) and ${rO} per 1,000 for people 65 and older (population ${popO.toLocaleString("en-US")}). Using a standard population of ${stdY} under 65 and ${stdO} aged 65+ (per 1,000), what is Town A's age-adjusted death rate per 1,000?`,
        value: v,
        unit: "per 1,000",
        tol: 0.01,
        distractors: [crude, (rY + rO) / 2, (rY * stdO + rO * stdY) / 1000],
        explanation: `Apply A's rates to the standard: (${rY} × ${stdY} + ${rO} × ${stdO}) ÷ 1,000 = ${sigfig(v, 3)} per 1,000. (A's crude rate, ${sigfig(crude, 3)}, depends on its own age mix.)`,
      };
    }, 3),
  ],
});
