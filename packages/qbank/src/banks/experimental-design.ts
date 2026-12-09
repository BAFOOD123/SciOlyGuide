// Experimental Design, 2027 Division C: scientific method, variables, the checklist, statistics and CER.
// Scope follows content/guides/experimental-design.md. Append new questions to keep ids stable.
import { defineBank, gen, mc, tf } from "../author.ts";
import { int, pick, round, shuffle } from "../rng.ts";
import { sigfig } from "../format.ts";

const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a: number[]) => {
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
};
const mad = (a: number[]) => {
  const m = mean(a);
  return a.reduce((s, x) => s + Math.abs(x - m), 0) / a.length;
};
const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2;
};
const quartile = (sorted: number[], q: number) => {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  return sorted[lo]! + (pos - lo) * (sorted[Math.min(lo + 1, sorted.length - 1)]! - sorted[lo]!);
};

const TOPICS = [
  { iv: "ramp height", ivu: "cm", dv: "distance a marble rolls", dvu: "cm", why: "a higher ramp gives the marble more gravitational potential energy, which becomes kinetic energy" },
  { iv: "drop height", ivu: "cm", dv: "rebound height of a ball", dvu: "cm", why: "a greater drop height stores more gravitational potential energy to convert back into the bounce" },
  { iv: "number of washers", ivu: "washers", dv: "distance a rubber-band car travels", dvu: "cm", why: "more washers store more elastic potential energy in the rubber band" },
  { iv: "pendulum length", ivu: "cm", dv: "period of a pendulum", dvu: "s", why: "a longer pendulum has a longer period (T = 2π√(L/g))" },
  { iv: "mass of salt", ivu: "g", dv: "time for an ice cube to melt", dvu: "s", why: "salt lowers the freezing point, speeding melting" },
  { iv: "cup diameter", ivu: "cm", dv: "time for water to drain", dvu: "s", why: "a wider opening lets water out faster" },
  { iv: "paper-airplane wing area", ivu: "cm²", dv: "flight distance", dvu: "cm", why: "wing area changes the lift and drag on the plane" },
  { iv: "balloon diameter", ivu: "cm", dv: "distance a balloon rocket travels", dvu: "cm", why: "a larger balloon stores more air to push the rocket" },
  { iv: "slope angle", ivu: "degrees", dv: "speed of a toy car at the bottom", dvu: "cm/s", why: "a steeper slope converts more potential energy to kinetic energy" },
  { iv: "number of rubber bands", ivu: "bands", dv: "height a popper jumps", dvu: "cm", why: "more rubber bands store more elastic potential energy" },
  { iv: "amount of baking soda", ivu: "g", dv: "height of foam produced", dvu: "cm", why: "more baking soda reacts with the acid to make more gas" },
];

export default defineBank({
  event: "experimental-design",
  name: "Experimental Design",
  blurb: "The scientific method, variables, the official checklist, graphs, descriptive statistics and Claim–Evidence–Reasoning (2027).",
  topics: [
    { slug: "method", group: "Method", label: "Scientific method & inquiry" },
    { slug: "problem", group: "Method", label: "Problem statements & hypotheses" },
    { slug: "variables", group: "Method", label: "Variables & controls" },
    { slug: "procedure", group: "Design", label: "Materials, procedure & data tables" },
    { slug: "graphs", group: "Design", label: "Graphs" },
    { slug: "stats", group: "Analysis", label: "Descriptive statistics", level: 2 },
    { slug: "cer", group: "Analysis", label: "Claim–Evidence–Reasoning & conclusions" },
    { slug: "scoring", group: "Event", label: "Checklist, scoring & pitfalls" },
  ],
  questions: [
    /* ---------------------- Method ---------------------- */
    mc("method", "The purpose of a controlled experiment is to:", "Test the effect of one variable while holding others constant", ["Prove a hypothesis true", "Collect as much data as possible", "Show what the experimenter already believes"], "Only then can you attribute changes in the DV to the IV."),
    mc("method", "A good scientific question is:", "Testable and measurable", ["Answerable only with an opinion", "Always answered yes or no", "Impossible to measure"], "It must name something you can change and something you can measure."),
    mc("method", "Replication (repeated trials) in an experiment:", "Reduces the effect of random error and lets you estimate variation", ["Changes the independent variable", "Guarantees the hypothesis is correct", "Is only needed once"], "The checklist wants at least 3 trials per level."),
    mc("method", "A theory differs from a hypothesis in that a theory is:", "A well-supported explanation backed by a large body of evidence", ["A guess with no evidence", "Always proven and never changes", "The same as a law"], "A hypothesis is a testable prediction."),
    mc("method", "Which is an example of a qualitative observation?", "The marble left a scuff mark on the floor", ["The marble rolled 42.3 cm", "The ramp was 30 cm high", "There were 5 trials"], "Qualitative = described, not measured with numbers."),
    mc("method", "Accuracy refers to how close a measurement is to the true value, while precision refers to:", "How close repeated measurements are to each other", ["How large the measurement is", "How many trials you did", "How close it is to the mean of all experiments"], "You can be precise but inaccurate."),

    /* ---------------------- Problem & hypothesis ---------------------- */
    mc("problem", "Which is a properly worded problem statement?", "How does ramp height (cm) affect the distance a marble rolls (cm)?", ["Does ramp height affect distance?", "Marbles roll farther from higher ramps.", "What is the best ramp?"], "It names the IV and DV with units and isn't a yes/no question."),
    mc("problem", "What is wrong with the hypothesis 'Ramp height will affect the distance'?", "It gives no direction and no rationale", ["It names the variables", "It is too specific", "It uses the word 'affect'"], "A full hypothesis predicts a direction and explains why."),
    mc("problem", "A complete hypothesis includes a predicted relationship, a direction, and:", "A rationale (the reason behind the prediction)", ["A conclusion", "A data table", "A materials list"], "For example, 'because higher ramps give more potential energy.'"),
    mc("problem", "Which is the best hypothesis?", "If drop height increases, rebound height will increase, because more potential energy is available to the bounce", ["The ball will bounce.", "Drop height and rebound height are related.", "Higher is better."], "Direction plus rationale."),
    mc("problem", "A problem statement should NOT:", "Be answerable with just 'yes' or 'no'", ["Name the independent variable", "Name the dependent variable", "Include units"], "Yes/no questions lose points."),

    /* ---------------------- Variables ---------------------- */
    mc("variables", "The independent variable is:", "The one factor the experimenter deliberately changes", ["The factor that is measured as a result", "A factor kept the same", "The number of trials"], "It goes on the x-axis of the graph."),
    mc("variables", "The dependent variable is:", "The factor that is measured in response", ["The factor deliberately changed", "A factor held constant", "The hypothesis"], "It goes on the y-axis."),
    mc("variables", "Controlled variables are:", "Factors kept the same across trials so they don't affect the results", ["The factors you change", "The measured outcome", "Factors you ignore"], "Also called constants held between levels."),
    mc("variables", "An operational definition of a variable states:", "Exactly how it is measured or changed, with units", ["Why it matters", "What you expect it to do", "Its scientific theory"], "For example, 'ramp height measured in cm from the table to the top of the ramp.'"),
    mc("variables", "The standard of comparison (experimental control) is:", "The baseline condition other levels are compared against", ["The independent variable", "The number of trials", "The graph's scale"], "Often a 'zero' level or a normal condition, and it must be justified."),
    mc("variables", "The checklist asks for at least how many levels of the independent variable (plus the control)?", "4–5", ["1", "2", "10 minimum"], "Well-spaced levels reveal the trend."),
    mc("variables", "In 'the effect of fertilizer amount on plant height,' a controlled variable would be:", "The amount of water each plant gets", ["The amount of fertilizer", "The plant height", "The type of fertilizer being tested"], "Keep everything but the IV the same."),
    mc("variables", "Which is the dependent variable in 'How does string length affect a pendulum's period?'", "The period of the pendulum", ["The string length", "The mass of the bob", "The number of swings counted"], "Period is measured in response to length."),

    /* ---------------------- Procedure ---------------------- */
    mc("procedure", "A good procedure is detailed enough that:", "Another team could repeat the experiment exactly", ["Only your team understands it", "It fits in one sentence", "It lists the results"], "Numbered steps in logical order."),
    mc("procedure", "The materials list should include:", "Every material used, with quantities, and nothing extra", ["Only the most important items", "Items you might use", "No quantities"], "Listing unused materials loses points."),
    mc("procedure", "Setup diagrams should be:", "Clearly labeled, showing the arrangement from useful views", ["Optional decorations", "A photo only", "Drawn without labels"], "At least two views (e.g., before and during) help."),
    mc("procedure", "A raw data table must include:", "All individual trial values with units and labels", ["Only the averages", "Only the graph", "Only the conclusion"], "A separate condensed table shows what you graph, with one sample calculation."),
    mc("procedure", "How many trials per level does the checklist want at minimum?", "3 (5 is better)", ["1", "2", "10"], "More trials reduce random error."),
    mc("procedure", "A 'sample calculation' in the data table shows:", "How one derived value (like a mean) was computed, with units", ["Every calculation for every trial", "The hypothesis", "The error analysis"], "One per derived variable."),

    /* ---------------------- Graphs ---------------------- */
    mc("graphs", "For a continuous independent variable like ramp height, the best graph is:", "A line or scatter graph", ["A bar graph", "A pie chart", "A histogram"], "Bar graphs are for categorical IVs."),
    mc("graphs", "For a categorical independent variable like 'type of surface,' the best graph is:", "A bar graph", ["A line graph", "A scatter plot with a best-fit line", "A pie chart"], "Categories don't have a continuous scale."),
    mc("graphs", "On a graph, the independent variable goes on the:", "x-axis", ["y-axis", "z-axis", "Either axis"], "The dependent variable goes on the y-axis."),
    mc("graphs", "A complete graph must have:", "A title and axis labels with units", ["Only a title", "Only axis labels", "No scale"], "Plus an appropriate, even scale."),
    mc("graphs", "A good graph scale:", "Uses most of the grid with even intervals", ["Crams the data into one corner", "Uses uneven jumps between gridlines", "Always starts at the first data value"], "Spread the data out to show the trend."),
    mc("graphs", "A line of best fit:", "Shows the overall trend without connecting every point", ["Connects each point dot-to-dot", "Must pass through every point", "Is only for bar graphs"], "It summarizes the relationship."),

    /* ---------------------- Stats ---------------------- */
    mc("stats", "The mean is a measure of:", "Central tendency", ["Variation", "Error", "Correlation"], "So are the median and mode."),
    mc("stats", "Which is a measure of variation (spread)?", "Standard deviation", ["Mean", "Median", "Mode"], "Range and mean absolute deviation are others."),
    mc("stats", "The range of a data set is:", "The largest value minus the smallest", ["The middle value", "The most common value", "The average"], "A simple measure of spread."),
    mc("stats", "The median is:", "The middle value when the data are ordered", ["The average of all values", "The most frequent value", "The largest minus the smallest"], "For an even count, average the two middle values."),
    mc("stats", "The mode is:", "The most frequently occurring value", ["The middle value", "The mean", "The spread"], "A data set can have no mode or several."),
    mc("stats", "Sample standard deviation divides the sum of squared deviations by:", "n − 1", ["n", "n + 1", "the mean"], "Dividing by n − 1 (Bessel's correction) gives an unbiased sample estimate."),
    mc("stats", "A larger standard deviation means the data are:", "More spread out", ["More tightly clustered", "More accurate", "Closer to the true value"], "It measures variation, not accuracy."),
    mc("stats", "An outlier is often defined as a value beyond:", "1.5 × IQR below Q1 or above Q3", ["The mean", "Two data points", "The median"], "IQR = Q3 − Q1."),
    mc("stats", "A measurement's result should be reported with:", "No more precision than the measuring tool allows (plus about one digit for a mean)", ["As many digits as the calculator shows", "Always two decimal places", "No units"], "Significant-figure rules apply."),

    /* ---------------------- CER ---------------------- */
    mc("cer", "In Claim–Evidence–Reasoning, the Claim is:", "A one-sentence answer to the question", ["The numbers from your data", "The science explaining the trend", "The procedure"], "For example, 'As ramp height increased, distance increased.'"),
    mc("cer", "The Evidence in a CER should be:", "Specific numbers from your data", ["A general statement", "The hypothesis", "An opinion"], "For example, 'the mean rose from 42.3 cm to 198.7 cm.'"),
    mc("cer", "The Reasoning in a CER:", "Uses science to connect the evidence to the claim", ["Repeats the claim", "Lists the materials", "States the hypothesis only"], "For example, energy conversion explains why distance increased."),
    mc("cer", "An 'outliers' CER block should:", "Identify any outlier with numbers and explain its likely cause", ["Ignore unusual points", "Delete all surprising data", "Only restate the mean"], "Use the 1.5 × IQR rule or point to a value far from the others."),
    mc("cer", "A 'variation' CER block discusses:", "How consistent the trials were and why variation differed between levels", ["The materials list", "The graph title", "The problem statement"], "Use ranges or standard deviations as evidence."),
    mc("cer", "The conclusion should:", "Restate the hypothesis and say whether the evidence supported it", ["Introduce new data", "List materials", "Give only a yes or no"], "Tie it back to the CER."),
    mc("cer", "A good statement of experimental error is:", "Specific, naming the error and how it affected the results", ["'Human error'", "'The experiment failed'", "'We ran out of time'"], "For example, 'releasing the marble by hand may have added a push, increasing distances.'"),
    mc("cer", "The 'applications and recommendations' section includes:", "Improvements with rationale, real-world applications and future experiments", ["Only the raw data", "The hypothesis again", "The materials list"], "It shows the broader meaning of the results."),

    /* ---------------------- Scoring ---------------------- */
    mc("scoring", "Making up data instead of running the experiment results in:", "A 0.25 score multiplier", ["A small deduction", "No penalty if the math is right", "Disqualification only at Nationals"], "You must always collect real on-site data."),
    mc("scoring", "Not cleaning up the station leads to:", "A 0.95 score multiplier", ["No penalty", "A 0.25 multiplier", "Disqualification"], "Leave the area as you found it."),
    mc("scoring", "The first tiebreaker in Experimental Design is the:", "CER analysis", ["Graph", "Data table", "Materials list"], "Then procedure and diagrams, variables, data table, graph."),
    mc("scoring", "An off-topic experiment can cost up to:", "A 0.75 multiplier", ["A 0.95 multiplier", "No points", "A 0.25 multiplier"], "Stay on the assigned topic."),
    mc("scoring", "Which calculator may you bring to Experimental Design?", "One stand-alone Class III calculator", ["A phone", "A laptop", "No calculator"], "It can't be used as part of the experiment itself."),
    mc("scoring", "The checklist is important because:", "It is exactly how the report is scored, point by point", ["It is only a suggestion", "It changes every round", "It is secret until the event"], "Practice with the official current checklist."),
    tf("scoring", "In Experimental Design you may keep collecting data during the analysis portion (Part II).", true, "You can keep experimenting after the first 20 minutes, which is useful if early trials were flawed."),
    mc("scoring", "The maximum team size in Experimental Design is:", "3", ["2", "1", "4"], "Dividing the work among three people helps finish in time."),
  ],
  generators: [
    gen("stats", "central", "Mean, median, mode & range", (rand) => {
      const base = pick(rand, [20, 30, 42, 55, 88, 120]);
      const n = pick(rand, [5, 5, 6, 7]);
      const data = Array.from({ length: n }, () => round(base + (rand() - 0.5) * base * 0.3, 1));
      const mode = int(rand, 0, 3);
      if (mode === 0) return { prompt: `A team measured these values at one level of the IV: ${data.join(", ")} cm. What is the mean?`, value: mean(data), unit: "cm", tol: 0.01, distractors: [median(data) === mean(data) ? mean(data) + 1 : median(data), Math.max(...data), data.reduce((s, x) => s + x, 0)], explanation: `Mean = (${data.join(" + ")}) ÷ ${n} = ${sigfig(data.reduce((s, x) => s + x, 0), 4)} ÷ ${n} = ${sigfig(mean(data), 4)} cm.` };
      if (mode === 1) return { prompt: `A team recorded these trials: ${data.join(", ")} s. What is the median?`, value: median(data), unit: "s", tol: 0.01, distractors: [mean(data), Math.max(...data), Math.min(...data)], explanation: `Ordered: ${[...data].sort((a, b) => a - b).join(", ")}. The median is the middle value: ${sigfig(median(data), 4)} s.` };
      return { prompt: `Trials at one level were: ${data.join(", ")} cm. What is the range?`, value: Math.max(...data) - Math.min(...data), unit: "cm", tol: 0.01, distractors: [mean(data), Math.max(...data), median(data)], explanation: `Range = max − min = ${Math.max(...data)} − ${Math.min(...data)} = ${sigfig(Math.max(...data) - Math.min(...data), 4)} cm.` };
    }),
    gen("stats", "spread", "Standard deviation & MAD", (rand) => {
      const base = pick(rand, [30, 42, 55, 70, 100]);
      const n = pick(rand, [3, 4, 5]);
      const data = Array.from({ length: n }, () => round(base + (rand() - 0.5) * base * 0.2, 1));
      if (rand() < 0.6) return { prompt: `At one level of the IV the trials were ${data.join(", ")} cm. What is the sample standard deviation (divide by n − 1)?`, value: sd(data), unit: "cm", tol: 0.02, distractors: [Math.sqrt(data.reduce((s, x) => s + (x - mean(data)) ** 2, 0) / n), mad(data), Math.max(...data) - Math.min(...data)], explanation: `Mean = ${sigfig(mean(data), 4)}. Squared deviations sum to ${sigfig(data.reduce((s, x) => s + (x - mean(data)) ** 2, 0), 3)}; ÷ (${n} − 1) = ${sigfig(data.reduce((s, x) => s + (x - mean(data)) ** 2, 0) / (n - 1), 3)}; √ = ${sigfig(sd(data), 3)} cm.` };
      return { prompt: `At one level the trials were ${data.join(", ")} cm. What is the mean absolute deviation?`, value: mad(data), unit: "cm", tol: 0.02, distractors: [sd(data), Math.max(...data) - Math.min(...data), mean(data)], explanation: `Mean = ${sigfig(mean(data), 4)}. Absolute deviations: ${data.map((x) => sigfig(Math.abs(x - mean(data)), 3)).join(", ")}; their mean = ${sigfig(mad(data), 3)} cm.` };
    }, 2),
    gen("stats", "outlier", "Outliers & the IQR rule", (rand) => {
      const n = 7;
      const base = pick(rand, [40, 60, 80]);
      const core: number[] = [];
      while (core.length < n - 1) { const v = round(base + (rand() - 0.5) * 10, 1); if (!core.includes(v)) core.push(v); }
      const out = round(base + pick(rand, [1, -1]) * (20 + rand() * 15), 1);
      const data = shuffle([...core, out], rand);
      const sorted = [...data].sort((a, b) => a - b);
      const q1 = quartile(sorted, 0.25);
      const q3 = quartile(sorted, 0.75);
      const iqr = q3 - q1;
      const hi = q3 + 1.5 * iqr;
      const lo = q1 - 1.5 * iqr;
      const outliers = data.filter((x) => x > hi || x < lo);
      if (rand() < 0.5) return { prompt: `A level's trials were ${data.join(", ")} cm. Using the 1.5 × IQR rule, which value is an outlier?`, answer: `${outliers[0] ?? out} cm`, distractors: shuffle([...new Set(data.filter((x) => !outliers.includes(x)))], rand).slice(0, 3).map((x) => `${x} cm`), explanation: `Ordered: ${sorted.join(", ")}. Q1 = ${sigfig(q1, 3)}, Q3 = ${sigfig(q3, 3)}, IQR = ${sigfig(iqr, 3)}. Fences: ${sigfig(lo, 3)} to ${sigfig(hi, 3)}. ${outliers[0] ?? out} lies outside, so it's the outlier.` };
      return { prompt: `For the data ${data.join(", ")} cm, what is the IQR (Q3 − Q1)?`, value: iqr, unit: "cm", tol: 0.05, distractors: [q3, Math.max(...data) - Math.min(...data), median(data)], explanation: `Ordered: ${sorted.join(", ")}. Q1 = ${sigfig(q1, 3)}, Q3 = ${sigfig(q3, 3)}, IQR = ${sigfig(iqr, 3)} cm.` };
    }, 2),
    gen("problem", "writeproblem", "Fix the problem statement", (rand) => {
      const t = pick(rand, TOPICS);
      const good = `How does ${t.iv} (${t.ivu}) affect ${t.dv} (${t.dvu})?`;
      const bad = [
        `Does ${t.iv} change ${t.dv}?`,
        `${t.dv.charAt(0).toUpperCase() + t.dv.slice(1)} depends on ${t.iv}.`,
        `What is the best ${t.iv}?`,
      ];
      const lead = pick(rand, [`Which is the best-worded problem statement for an experiment on ${t.iv} and ${t.dv}?`, `A team is studying ${t.iv}. Which problem statement is properly worded?`, `Which problem statement best fits an experiment measuring ${t.dv}?`]);
      return { prompt: lead, answer: good, distractors: bad, explanation: `A good problem statement names the IV (${t.iv}) and DV (${t.dv}) with units and is not a yes/no question. "${bad[0]}" is yes/no; the others omit a measurable relationship.` };
    }),
    gen("variables", "identify", "Identify the variables", (rand) => {
      const t = pick(rand, TOPICS);
      const kind = pick(rand, ["IV", "DV", "control"] as const);
      const controls = ["the same measuring tool", "the same room temperature", "the same operator releasing each trial", "the same surface"];
      if (kind === "IV") return { prompt: `In an experiment on how ${t.iv} affects ${t.dv}, what is the independent variable?`, answer: t.iv.charAt(0).toUpperCase() + t.iv.slice(1), distractors: [t.dv.charAt(0).toUpperCase() + t.dv.slice(1), "The number of trials", pick(rand, controls).charAt(0).toUpperCase() + pick(rand, controls).slice(1)], explanation: `The IV is what you deliberately change: ${t.iv}. The DV (${t.dv}) is measured in response.` };
      if (kind === "DV") return { prompt: `In an experiment on how ${t.iv} affects ${t.dv}, what is the dependent variable?`, answer: t.dv.charAt(0).toUpperCase() + t.dv.slice(1), distractors: [t.iv.charAt(0).toUpperCase() + t.iv.slice(1), "The number of trials", pick(rand, controls).charAt(0).toUpperCase() + pick(rand, controls).slice(1)], explanation: `The DV is what you measure: ${t.dv}. The IV (${t.iv}) is what you change.` };
      const c = pick(rand, controls);
      return { prompt: `In an experiment on how ${t.iv} affects ${t.dv}, which is a good controlled variable?`, answer: c.charAt(0).toUpperCase() + c.slice(1), distractors: [t.iv.charAt(0).toUpperCase() + t.iv.slice(1), t.dv.charAt(0).toUpperCase() + t.dv.slice(1), "The number of IV levels"], explanation: `A controlled variable is kept the same across trials so it doesn't affect the result; ${c} qualifies. The IV and DV are not held constant.` };
    }),
    gen("graphs", "graphtype", "Choose the graph type", (rand) => {
      const continuous = rand() < 0.5;
      const iv = continuous ? pick(rand, ["ramp height (cm)", "drop height (cm)", "pendulum length (cm)", "mass added (g)", "water temperature (°C)", "slope angle (degrees)", "number of washers"]) : pick(rand, ["type of surface", "brand of ball", "material of ramp", "shape of sail", "color of light", "species of plant"]);
      const ans = continuous ? "Line or scatter graph" : "Bar graph";
      return { prompt: `The independent variable is ${iv}. What graph type is most appropriate?`, answer: ans, distractors: ["Pie chart", continuous ? "Bar graph" : "Line graph", "Histogram"], explanation: continuous ? `${iv} is continuous (numeric), so a line or scatter graph shows the trend.` : `${iv} is categorical, so a bar graph compares the categories.` };
    }),
  ],
});
