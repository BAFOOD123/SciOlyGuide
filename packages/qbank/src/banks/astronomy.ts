// Astronomy, 2027 Division C: stellar evolution in normal and starburst galaxies.
// Scope and DSO facts follow content/guides/astronomy.md; keep them in sync.
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, num, tf } from "../author.ts";
import { int, pick, round } from "../rng.ts";
import { sigfig } from "../format.ts";
import { signed } from "./kit.ts";

const G = 6.674e-11;
const M_SUN = 1.989e30;
const WIEN = 2.898e-3;
const C_KMS = 2.998e5;
const T_SUN = 5772;

const lg = Math.log10;

export default defineBank({
  event: "astronomy",
  name: "Astronomy",
  blurb: "Stellar evolution in normal and starburst galaxies: spectra, the H-R diagram, supernovae, compact objects, galaxies, the distance ladder and the 2027 deep-sky objects.",
  topics: [
    { slug: "spectra", group: "Stars", label: "Spectral & luminosity classes" },
    { slug: "blackbody", group: "Stars", label: "Blackbody radiation & luminosity" },
    { slug: "hr", group: "Stars", label: "H-R diagram & stellar lifetimes" },
    { slug: "lifecycle", group: "Stars", label: "Life cycles & stellar remnants" },
    { slug: "supernovae", group: "Stars", label: "Supernova types" },
    { slug: "variables", group: "Stars", label: "Variable stars & standard candles" },
    { slug: "compact", group: "High-energy astrophysics", label: "Neutron stars, pulsars & ULXs", level: 2 },
    { slug: "gw", group: "High-energy astrophysics", label: "Gravitational waves", level: 2 },
    { slug: "galaxies", group: "Galaxies", label: "Galaxy types & stellar populations" },
    { slug: "starburst", group: "Galaxies", label: "Starbursts & galaxy interactions" },
    { slug: "kepler", group: "Math", label: "Kepler's laws & orbits" },
    { slug: "rotation", group: "Math", label: "Rotation curves, Doppler & dark matter", level: 2 },
    { slug: "distance", group: "Math", label: "Parallax, magnitudes & distance modulus" },
    { slug: "hubble", group: "Math", label: "Hubble's law & redshift" },
    { slug: "dso", group: "2027 deep-sky objects", label: "Deep-sky objects" },
  ],
  questions: [
    /* ---------------------- Spectral & luminosity classes ---------------------- */
    mc("spectra", "Which list puts spectral classes in order from hottest to coolest?", "O B A F G K M", ["M K G F A B O", "A B F G K M O", "O B A G F K M"], "'Oh Be A Fine Girl/Guy, Kiss Me': O stars are hottest (>30,000 K), M stars coolest (<3,700 K)."),
    mc("spectra", "Hydrogen Balmer absorption lines are strongest in which spectral class?", "A", ["O", "G", "M"], "Around 10,000 K many hydrogen atoms sit in the n = 2 level. Hotter stars ionize hydrogen; cooler ones leave it in the ground state."),
    mc("spectra", "Molecular absorption bands such as titanium oxide (TiO) dominate the spectra of:", "M stars", ["O stars", "A stars", "F stars"], "Only the coolest atmospheres let molecules survive."),
    mc("spectra", "Ionized helium (He II) lines are a signature of which class?", "O", ["B", "A", "K"], "Ionizing helium a second time takes the highest temperatures."),
    mc("spectra", "The Sun's full spectral classification is:", "G2 V", ["G2 III", "K2 V", "A0 V"], "G2 for temperature, luminosity class V for a main-sequence (dwarf) star."),
    mc("spectra", "Luminosity class III indicates a:", "Giant", ["Main-sequence star", "Supergiant", "White dwarf"], "Ia/Ib supergiants, II bright giants, III giants, IV subgiants, V main sequence."),
    mc("spectra", "At the same temperature, a giant star's absorption lines are narrower than a dwarf's because:", "Its low-density atmosphere has less pressure broadening", ["It is moving away from us", "It is hotter", "It has fewer metals"], "Collisions in dense atmospheres broaden lines; giants' extended atmospheres are thin."),
    mc("spectra", "Which star is a red supergiant of class M?", "Betelgeuse", ["Vega", "Rigel", "Sirius"], "Betelgeuse (M1–2 Ia). Vega and Sirius are A stars; Rigel is a blue-white B supergiant."),
    mc("spectra", "A larger B − V color index means a star is:", "Redder and cooler", ["Bluer and hotter", "Closer", "More luminous"], "B − V compares blue and visual magnitudes; red stars are fainter in B, so B − V is larger."),

    /* ---------------------- Blackbody radiation & luminosity ---------------------- */
    mc("blackbody", "Wien's law says a hotter star's spectrum peaks at:", "A shorter wavelength", ["A longer wavelength", "The same wavelength", "Radio wavelengths"], "λ_max = b/T: hot stars peak in the blue/UV, cool stars in the red/IR."),
    mc("blackbody", "A star's luminosity is given by:", "L = 4πR²σT⁴", ["L = σT⁴", "L = 4πR²T", "L = R²/T⁴"], "Surface flux σT⁴ times surface area 4πR²."),
    mc("blackbody", "Two stars have the same temperature, but one has 3 times the radius. How much more luminous is it?", "9 times", ["3 times", "27 times", "81 times"], "L ∝ R² at fixed temperature: 3² = 9."),
    mc("blackbody", "Two stars have the same radius, but one is twice as hot. How much more luminous is it?", "16 times", ["2 times", "4 times", "8 times"], "L ∝ T⁴ at fixed radius: 2⁴ = 16."),
    num("blackbody", "A star has twice the Sun's radius and half its temperature. What is its luminosity in solar units?", 0.25, { unit: "L☉", distractors: ["1 L☉", "4 L☉", "0.125 L☉"] }, "L/L☉ = (R/R☉)²(T/T☉)⁴ = 2² × 0.5⁴ = 4 × 0.0625 = 0.25 L☉."),
    mc("blackbody", "The Sun's spectrum peaks near:", "500 nm (visible)", ["100 nm (ultraviolet)", "10 µm (infrared)", "21 cm (radio)"], "λ_max = 2.898 × 10⁻³ / 5772 ≈ 502 nm."),
    tf("blackbody", "Red giants are cool, so they are always less luminous than hot white dwarfs.", false, "Giants are cool but enormous; luminosity depends on R² as well as T⁴. White dwarfs are hot but tiny."),

    /* ---------------------- H-R diagram & lifetimes ---------------------- */
    mc("hr", "On a standard H-R diagram, temperature increases:", "To the left", ["To the right", "Upward", "Downward"], "It's a historical convention: O stars on the left, M stars on the right."),
    mc("hr", "White dwarfs sit in which part of the H-R diagram?", "Lower left (hot and dim)", ["Upper right (cool and bright)", "Upper left (hot and bright)", "Lower right (cool and dim)"], "They're hot but tiny, so their luminosity is low."),
    mc("hr", "Red giants and supergiants sit in which part of the H-R diagram?", "Upper right", ["Lower left", "Lower right", "Center of the main sequence"], "Cool (right) but very luminous (top) because of their huge radii."),
    mc("hr", "What determines a main-sequence star's position on the H-R diagram?", "Its mass", ["Its age only", "Its distance", "Its rotation"], "Mass sets the core temperature and fusion rate, roughly L ∝ M^3.5."),
    mc("hr", "How does a star's main-sequence lifetime scale with mass?", "t ∝ M^−2.5, so massive stars live much shorter lives", ["t ∝ M^2.5, so massive stars live longer", "It doesn't depend on mass", "t ∝ M, so lifetime is proportional to mass"], "Fuel ∝ M, burn rate ∝ L ∝ M^3.5, so t ∝ M/L ∝ M^−2.5."),
    mc("hr", "In a star cluster's H-R diagram, the main-sequence turnoff point tells you the cluster's:", "Age", ["Distance", "Metallicity", "Mass"], "Stars above the turnoff have already left the main sequence; older clusters have lower turnoffs."),
    mc("hr", "The instability strip on the H-R diagram is where:", "Stars pulsate, such as Cepheids and RR Lyrae", ["Stars explode as supernovae", "White dwarfs cool", "Protostars form"], "It's a nearly vertical band crossing the giant and horizontal branches."),
    mc("hr", "Stars spend about what fraction of their lives on the main sequence?", "About 90%", ["About 10%", "About 50%", "Nearly 100%"], "Core hydrogen fusion is by far the longest stage."),

    /* ---------------------- Life cycles & remnants ---------------------- */
    mc("lifecycle", "A star like the Sun ends its life as a:", "White dwarf, after shedding a planetary nebula", ["Neutron star", "Black hole", "Type II supernova"], "Stars below ~8 M☉ never get hot enough to fuse carbon; they puff off their envelopes and leave a C–O white dwarf."),
    mc("lifecycle", "What supports a white dwarf against gravity?", "Electron degeneracy pressure", ["Neutron degeneracy pressure", "Nuclear fusion", "Radiation pressure"], "Electrons can't share quantum states, so they resist compression even without heat."),
    mc("lifecycle", "The Chandrasekhar limit, the maximum mass of a white dwarf, is about:", "1.4 M☉", ["0.5 M☉", "3 M☉", "8 M☉"], "Above ~1.4 M☉, electron degeneracy pressure can't hold it up."),
    mc("lifecycle", "Why does fusion in a massive star's core stop at iron?", "Fusing iron absorbs energy instead of releasing it", ["Iron is radioactive", "The core is too cold to fuse iron", "Iron sinks out of the core"], "Iron-56 has about the highest binding energy per nucleon, so fusing it costs energy and the core collapses."),
    mc("lifecycle", "What supports a neutron star?", "Neutron degeneracy pressure (and nuclear forces)", ["Electron degeneracy pressure", "Thermal pressure from fusion", "Magnetic pressure"], "A neutron star is about 20 km across with 1.4–2+ M☉."),
    mc("lifecycle", "A massive star's interior just before core collapse has 'onion layers' of:", "Successively heavier elements toward the center, ending in iron", ["Hydrogen at the center and iron at the surface", "Pure helium throughout", "Alternating hydrogen and helium shells only"], "Shells of H, He, C, O, Ne, Si burn around an inert iron core."),
    mc("lifecycle", "A star below about 0.5 M☉ (a red dwarf) will eventually become a:", "Helium white dwarf (none exist yet because the universe is too young)", ["Neutron star", "Carbon–oxygen white dwarf after a planetary nebula", "Black hole"], "Red dwarfs burn so slowly that they will last trillions of years."),
    mc("lifecycle", "Stars above roughly 20–25 M☉ typically leave behind a:", "Black hole", ["White dwarf", "Planetary nebula", "Brown dwarf"], "Their collapsing cores exceed the maximum neutron-star mass."),
    mc("lifecycle", "After the red giant phase, a Sun-like star burns helium in its core on the:", "Horizontal branch (or red clump)", ["Main sequence", "Asymptotic giant branch", "White dwarf cooling track"], "The AGB comes later, when helium and hydrogen burn in shells around a C–O core."),

    /* ---------------------- Supernova types ---------------------- */
    mc("supernovae", "A Type Ia supernova's spectrum shows:", "No hydrogen, strong silicon (Si II at 615 nm)", ["Strong hydrogen lines", "No hydrogen but strong helium", "Only iron lines"], "It's a thermonuclear explosion of a white dwarf, which has no hydrogen."),
    mc("supernovae", "Type Ia supernovae are caused by:", "A white dwarf in a binary reaching ~1.4 M☉", ["Core collapse of a massive star", "Two neutron stars merging", "A star falling into a black hole"], "Accretion or a merger pushes the white dwarf to the Chandrasekhar limit and carbon fusion runs away."),
    mc("supernovae", "A supernova spectrum with strong hydrogen lines is classified as:", "Type II", ["Type Ia", "Type Ib", "Type Ic"], "Type II is core collapse in a massive star that still has its hydrogen envelope."),
    mc("supernovae", "A Type Ic supernova shows:", "No hydrogen and no helium", ["Hydrogen but no helium", "Helium but no hydrogen", "Strong silicon and hydrogen"], "Ic: core collapse of a star stripped of both its H and He layers. Ib has helium."),
    mc("supernovae", "Why can Type Ia supernovae occur in elliptical galaxies, while core-collapse supernovae almost never do?", "Ellipticals have old white dwarfs but few massive young stars", ["Ellipticals have no white dwarfs", "Core-collapse supernovae need dust", "Ellipticals are too far away"], "Core-collapse progenitors live only millions of years, so they're found where stars are forming."),
    mc("supernovae", "Type Ia supernovae are standard candles because:", "Their peak luminosity is nearly the same (M ≈ −19.3) after correcting with the decline rate", ["They all occur at the same distance", "They are all equally bright with no correction", "They pulsate with a known period"], "The Phillips relation: brighter Type Ia supernovae fade more slowly, which calibrates each one."),
    mc("supernovae", "The light curve of a Type Ia supernova is powered by:", "Radioactive decay of ⁵⁶Ni → ⁵⁶Co → ⁵⁶Fe", ["Fusion of hydrogen", "Gravitational contraction", "Accretion onto a black hole"], "The tail of the light curve follows the half-lives of these decays."),
    mc("supernovae", "A Type II-P supernova is named for:", "A plateau in its light curve", ["Its pulsar remnant", "Its peculiar spectrum", "A planetary nebula"], "The hydrogen envelope keeps the brightness roughly constant for months. II-L declines linearly."),

    /* ---------------------- Variable stars ---------------------- */
    mc("variables", "Leavitt's law (the period–luminosity relation) says that for Cepheids:", "Longer periods mean higher luminosity", ["Longer periods mean lower luminosity", "All Cepheids have the same luminosity", "Period depends only on distance"], "Henrietta Leavitt found it in 1912 from Cepheids in the Small Magellanic Cloud."),
    mc("variables", "Classical (Type I) Cepheids are:", "Young, massive, metal-rich (Population I) supergiants", ["Old, metal-poor (Population II) stars", "White dwarfs in binaries", "Main-sequence red dwarfs"], "Type II Cepheids are the old, metal-poor ones."),
    mc("variables", "At the same period, Type II Cepheids are about how much fainter than classical Cepheids?", "About 1.5 magnitudes", ["About 0.1 magnitude", "About 5 magnitudes", "They are brighter"], "Confusing the two types made early distance estimates, including Hubble's, wrong."),
    mc("variables", "Cepheid pulsations are driven by the kappa (κ) mechanism, in which:", "A layer of partly ionized helium traps heat when compressed, then releases it as it expands", ["The core alternately starts and stops fusion", "A companion star periodically eclipses it", "Magnetic fields reverse"], "Opacity (κ) rises when the layer is compressed, acting like a valve."),
    mc("variables", "RR Lyrae stars all have an absolute magnitude of about:", "M_V ≈ +0.6", ["M_V ≈ −19.3", "M_V ≈ −4.0", "M_V ≈ +5"], "They're horizontal-branch stars, so they share nearly the same luminosity."),
    mc("variables", "RR Lyrae variables are especially common in:", "Globular clusters", ["Spiral arms", "Open clusters", "Starburst rings"], "They're old Population II stars, like globular clusters."),
    mc("variables", "RR Lyrae stars typically have periods of:", "Less than a day", ["1–100 days", "Several years", "Milliseconds"], "Classical Cepheids have periods of about 1–100 days."),

    /* ---------------------- Neutron stars, pulsars & ULXs ---------------------- */
    mc("compact", "A pulsar is:", "A rotating neutron star whose beam sweeps past Earth", ["A pulsating white dwarf", "A black hole flickering as it accretes", "A Cepheid variable"], "Beams along the magnetic axis appear as pulses each rotation."),
    mc("compact", "Neutron stars spin rapidly mainly because:", "Angular momentum is conserved as the core collapses", ["They accrete matter from the interstellar medium", "Supernovae spin them up", "Their magnetic fields push them"], "Shrinking a spinning core from thousands of km to ~20 km speeds it up enormously."),
    mc("compact", "Millisecond pulsars are thought to be:", "Old neutron stars spun up by accreting matter from a companion", ["Newborn neutron stars", "White dwarfs", "Black holes"], "They're 'recycled' pulsars, common in dense globular clusters like Terzan 5."),
    mc("compact", "A magnetar is a neutron star with:", "An extremely strong magnetic field", ["No magnetic field", "A planetary system", "A mass above 5 M☉"], "Magnetar fields reach ~10¹⁴–10¹⁵ G."),
    mc("compact", "An ultraluminous X-ray source (ULX) is an off-nucleus X-ray source brighter than about:", "10³⁹ erg/s, the Eddington limit for a ~10 M☉ black hole", ["10²⁰ erg/s", "The Sun's luminosity", "10⁴⁵ erg/s, the brightest quasars"], "That's too bright for an ordinary stellar-mass object accreting at its Eddington limit."),
    mc("compact", "The Eddington luminosity is the luminosity at which:", "Radiation pressure on infalling gas balances gravity", ["A star begins fusing helium", "A white dwarf collapses", "A galaxy stops forming stars"], "L_Edd ≈ 1.26 × 10³¹ W × (M/M☉)."),
    mc("compact", "Discovering that M82 X-2 pulses showed that:", "Some ULXs are neutron stars accreting far above their Eddington limit", ["All ULXs are intermediate-mass black holes", "M82 X-2 is a white dwarf", "ULXs are background quasars"], "Only a spinning neutron star produces regular 1.37-second pulses."),
    ms("compact", "Which are proposed explanations for ULXs? Select all that apply.", ["Intermediate-mass black holes", "Beamed emission", "Super-Eddington accretion"], ["Type Ia supernovae", "Cepheid pulsations"], "M82 X-1 is an intermediate-mass black hole candidate; M82 X-2 shows super-Eddington accretion onto a neutron star."),
    mc("compact", "A high-mass X-ray binary has a compact object accreting from:", "A massive, young companion star", ["An old, low-mass star", "A planet", "Interstellar gas only"], "HMXBs trace recent star formation, which is why starbursts are full of them."),

    /* ---------------------- Gravitational waves ---------------------- */
    mc("gw", "Gravitational waves are:", "Ripples in spacetime from accelerating masses", ["Light waves bent by gravity", "Sound waves in space", "Waves in the interstellar medium"], "Predicted by general relativity in 1916."),
    mc("gw", "The first direct detection of gravitational waves (GW150914, 2015) came from:", "Two black holes merging", ["Two neutron stars merging", "A supernova", "A pulsar"], "LIGO detected it on September 14, 2015."),
    mc("gw", "As two compact objects spiral together, their gravitational-wave signal shows a 'chirp' in which:", "Frequency and amplitude rise until the merger", ["Frequency falls and amplitude rises", "Frequency stays constant", "The signal fades steadily"], "The orbit shrinks and speeds up, raising the frequency."),
    mc("gw", "Why are gravitational-wave sources called 'standard sirens'?", "The signal's shape gives the source's distance directly", ["They emit sound", "They all have the same mass", "They're always paired with a supernova"], "The chirp sets the masses, and comparing that with the measured amplitude gives the distance."),

    /* ---------------------- Galaxy types & populations ---------------------- */
    mc("galaxies", "An elliptical galaxy classified E7 is:", "Highly elongated", ["Perfectly round", "A barred spiral", "Irregular"], "En with n = 10(1 − b/a): E0 is round, E7 the flattest."),
    mc("galaxies", "A lenticular (S0) galaxy has:", "A disk and bulge but no spiral arms", ["Spiral arms and no bulge", "No disk", "Irregular structure"], "It sits between ellipticals and spirals on Hubble's tuning fork."),
    mc("galaxies", "Compared with an Sc spiral, an Sa spiral has:", "A larger bulge and more tightly wound arms", ["A smaller bulge and looser arms", "A bar", "No arms"], "'a' = big bulge, tight arms; 'c/d' = small bulge, open arms."),
    mc("galaxies", "Population II stars are:", "Old and metal-poor, found in halos and globular clusters", ["Young and metal-rich, found in spiral arms", "The first stars with no metals", "Only found in irregular galaxies"], "Population I stars (like the Sun) are younger and metal-rich."),
    mc("galaxies", "Which is a Population I object?", "A classical Cepheid", ["An RR Lyrae star", "A globular cluster star", "A Type II Cepheid"], "Classical Cepheids are young, massive and metal-rich."),
    mc("galaxies", "Globular clusters typically contain:", "~10⁵–10⁶ old stars", ["A few hundred young stars", "Mostly gas and dust", "~10¹¹ stars"], "They're dense, ancient and orbit in halos and bulges."),
    mc("galaxies", "About how many globular clusters does the Milky Way have?", "About 150–160", ["About 10", "About 2,000", "About 1 million"], "Big ellipticals and the Sombrero have thousands."),
    mc("galaxies", "Elliptical galaxies generally have:", "Old red stars, little gas and little star formation", ["Many young blue stars", "Lots of gas and dust lanes", "Prominent spiral arms"], "They've used up or lost their gas."),
    mc("galaxies", "Why do dense globular cluster cores have many X-ray binaries and millisecond pulsars?", "Close stellar encounters form tight binaries", ["They are very young", "They contain lots of gas", "They have supermassive black holes"], "Stars are packed so tightly that captures and exchanges are common."),

    /* ---------------------- Starbursts & interactions ---------------------- */
    mc("starburst", "A starburst galaxy is one that:", "Forms stars much faster than it could sustain for its lifetime", ["Has stopped forming stars", "Has an active black hole only", "Contains only old stars"], "Its gas would run out in less than ~100 million years at the current rate."),
    ms("starburst", "Which are signatures of a starburst? Select all that apply.", ["Strong infrared emission from warm dust", "Strong Hα emission", "Super star clusters"], ["Mostly old, red stars", "No supernovae"], "Young massive stars heat dust (IR), ionize gas (Hα) and explode often."),
    mc("starburst", "A galactic 'superwind' is:", "An outflow of hot gas driven by many supernovae and stellar winds", ["A jet from a supermassive black hole", "Tidal tails pulled out by a companion", "A ring of star formation"], "M82's cone of red Hα filaments above and below its disk is the classic example."),
    mc("starburst", "Which of these is a common trigger of starbursts?", "Collisions or close passes between galaxies", ["Galaxies running out of gas", "A galaxy becoming elliptical", "Dark matter halos evaporating"], "Tidal forces compress gas clouds; bars can also funnel gas to the center."),
    mc("starburst", "Long, thin streams of stars pulled out of interacting galaxies are called:", "Tidal tails", ["Superwinds", "Spiral arms", "Jets"], "The Antennae galaxies are named for theirs."),
    mc("starburst", "A collisional ring galaxy forms when:", "A smaller galaxy plunges through a disk near its center", ["Two ellipticals merge", "A galaxy's bar dissolves", "A supermassive black hole ejects gas"], "The plunge sends out a ripple of compressed gas that forms a ring of new stars (Cartwheel, Arp 147)."),
    ms("starburst", "Which are tracers of recent star formation? Select all that apply.", ["Hα emission", "Ultraviolet light", "Far-infrared emission"], ["Red giant branch stars", "RR Lyrae variables"], "Hα from gas ionized by O stars, UV from young stars, far-IR from dust they heat (and radio from supernova remnants)."),
    mc("starburst", "Major mergers of two similar-size spiral galaxies can produce:", "An elliptical galaxy", ["A barred spiral", "A globular cluster", "A dwarf irregular"], "Violent relaxation scrambles the disks' orderly orbits."),

    /* ---------------------- Kepler's laws & orbits ---------------------- */
    mc("kepler", "Kepler's second law (equal areas in equal times) means a planet:", "Moves fastest at periapsis (closest approach)", ["Moves at constant speed", "Moves fastest at apoapsis", "Has a circular orbit"], "It's conservation of angular momentum."),
    mc("kepler", "In P² = a³/(M₁ + M₂), the units are:", "P in years, a in AU, M in solar masses", ["P in seconds, a in meters, M in kg", "P in days, a in km, M in Earth masses", "P in years, a in parsecs, M in solar masses"], "With SI units you need P² = 4π²a³/[G(M₁ + M₂)]."),
    num("kepler", "A binary star has a semimajor axis of 10 AU and a period of 20 years. What is its total mass?", 2.5, { unit: "M☉", distractors: ["0.5 M☉", "50 M☉", "5 M☉"] }, "M₁ + M₂ = a³/P² = 1,000/400 = 2.5 M☉."),
    mc("kepler", "Escape velocity compared with circular orbital velocity at the same radius is:", "√2 times larger", ["2 times larger", "The same", "Half as large"], "v_esc = √(2GM/r) = √2 × √(GM/r)."),
    mc("kepler", "In Kepler's first law, the Sun sits at:", "One focus of the ellipse", ["The center of the ellipse", "Both foci", "The perihelion point"], "The other focus is empty."),

    /* ---------------------- Rotation curves & dark matter ---------------------- */
    mc("rotation", "Spiral galaxies' rotation curves stay flat far beyond the visible disk. This is key evidence for:", "Dark matter halos", ["Supermassive black holes", "Galactic winds", "Spiral density waves"], "If the visible mass were all, speeds would fall as v ∝ 1/√r far out."),
    mc("rotation", "If a galaxy's mass were concentrated in its center, orbital speeds far out would:", "Decrease as 1/√r (Keplerian decline)", ["Stay constant", "Increase linearly", "Drop to zero immediately"], "Like the planets: Neptune orbits much slower than Mercury."),
    mc("rotation", "Rotation curves of the outer parts of galaxies are usually measured with:", "The 21-cm line of neutral hydrogen", ["X-ray emission", "Cepheid periods", "Type Ia supernovae"], "Neutral hydrogen extends far beyond the stars, and its radio line shows Doppler shifts."),
    mc("rotation", "The mass inside radius r of a galaxy with circular speed v is:", "M(r) = v²r / G", ["M(r) = vr / G", "M(r) = v²/(Gr)", "M(r) = Gv²r"], "Set gravity equal to centripetal force: GM/r² = v²/r."),
    tf("rotation", "In a flat rotation curve, the enclosed mass grows in proportion to the radius.", true, "With v constant, M(r) = v²r/G ∝ r — mass keeps increasing even where little light is seen."),

    /* ---------------------- Distances ---------------------- */
    mc("distance", "In the magnitude system, a star of magnitude 1 compared with one of magnitude 6 is:", "100 times brighter", ["5 times brighter", "100 times fainter", "2.5 times brighter"], "5 magnitudes = a factor of 100; smaller magnitude = brighter."),
    mc("distance", "Absolute magnitude is how bright a star would appear from a distance of:", "10 parsecs", ["1 parsec", "1 light-year", "1 AU"], "M = m at d = 10 pc, so m − M = 0 there."),
    mc("distance", "One parsec is about:", "3.26 light-years", ["1 light-year", "206,265 light-years", "0.31 light-years"], "1 pc = 3.26 ly = 206,265 AU = 3.086 × 10¹⁶ m."),
    mc("distance", "If a star has m − M = 0, its distance is:", "10 pc", ["0 pc", "1 pc", "100 pc"], "m − M = 5 log d − 5 = 0 → log d = 1."),
    mc("distance", "Interstellar dust makes stars appear:", "Fainter and redder", ["Brighter and bluer", "Fainter and bluer", "Unchanged"], "Dust scatters blue light more (reddening) and dims stars (extinction); A_V ≈ 3.1 E(B−V)."),
    mc("distance", "Spectroscopic parallax finds a star's distance by:", "Using its spectral and luminosity class to get M, then the distance modulus", ["Measuring its shift against background stars", "Timing its pulsations", "Measuring its redshift"], "Despite the name, no parallax angle is measured."),
    mc("distance", "The Tully–Fisher relation links a spiral galaxy's luminosity to its:", "Rotation speed (21-cm line width)", ["Color", "Number of globular clusters", "Redshift"], "Roughly L ∝ v⁴. Faber–Jackson is the analogue for ellipticals (velocity dispersion)."),
    mc("distance", "The tip of the red giant branch is a useful distance indicator because:", "Red giants top out at a known brightness (M_I ≈ −4.0)", ["Red giants all pulsate with the same period", "Red giants explode at a known brightness", "Red giants are found only in nearby galaxies"], "Helium ignites at the same core mass, capping their luminosity."),
    mc("distance", "Which distance method reaches farthest?", "Type Ia supernovae", ["Parallax", "RR Lyrae variables", "Main-sequence fitting"], "Peaking at M ≈ −19.3, they're visible billions of light-years away."),

    /* ---------------------- Hubble's law ---------------------- */
    mc("hubble", "Hubble's law states that:", "A galaxy's recession velocity is proportional to its distance (v = H₀d)", ["All galaxies move toward us", "Closer galaxies recede faster", "Galaxies' brightness is proportional to distance"], "The constant of proportionality is H₀ ≈ 67–73 km/s/Mpc."),
    mc("hubble", "The 'Hubble tension' is the disagreement between:", "H₀ ≈ 67 from the cosmic microwave background and ≈ 73 from the Cepheid/Type Ia distance ladder", ["Hubble's and Lemaître's original values", "Distances from parallax and radar", "Redshifts measured in optical and radio"], "The ~9% difference is larger than the measurement errors."),
    mc("hubble", "The Hubble time, 1/H₀, is about:", "14 billion years", ["4.6 billion years", "140 million years", "1.4 trillion years"], "It's a rough estimate of the universe's age (13.8 Gyr from detailed models)."),
    mc("hubble", "Redshift z is defined as:", "Δλ / λ₀", ["λ₀ / Δλ", "v × c", "λ / c"], "For small z, v ≈ cz."),
    mc("hubble", "M31 (Andromeda) shows a blueshift because:", "It is moving toward the Milky Way", ["It is very far away", "It is a starburst galaxy", "Its stars are hot"], "Local gravity beats cosmic expansion at this distance (it approaches at ~110 km/s), and the two galaxies may merge billions of years from now."),

    /* ---------------------- 2027 DSOs ---------------------- */
    mc("dso", "Which 2027 DSO hosted the closest Type Ia supernova in decades, SN 2014J?", "M82", ["M31", "NGC 4536", "The Cartwheel Galaxy"], "SN 2014J (~3.5 Mpc) was found in January 2014 by students at University College London, heavily reddened by M82's dust."),
    mc("dso", "M82's starburst was triggered by an encounter with:", "M81", ["M31", "NGC 5195", "NGC 2444"], "The M81 encounter about 100 million years ago drove gas inward."),
    mc("dso", "M82 X-2 was revealed to be a neutron star by NuSTAR (2014) when it detected:", "Pulses with a 1.37-second period", ["Hydrogen emission lines", "A gravitational-wave chirp", "A radio jet"], "Pulses mean a spinning neutron star, shining far above its Eddington limit."),
    mc("dso", "M82 X-1 is notable as one of the strongest candidates for a(n):", "Intermediate-mass black hole", ["Millisecond pulsar", "Type Ia supernova progenitor", "Magnetar"], "Quasi-periodic oscillations suggest ~400 M☉."),
    mc("dso", "GW170817 was the first detection of gravitational waves from:", "Merging neutron stars", ["Merging black holes", "A core-collapse supernova", "A pulsar glitch"], "Detected by LIGO/Virgo on August 17, 2017."),
    mc("dso", "GW170817 occurred in which host galaxy?", "NGC 4993", ["NGC 4536", "NGC 1569", "M104"], "NGC 4993 is about 40 Mpc (~130 million ly) away."),
    ms("dso", "Which signals were detected from the GW170817 event? Select all that apply.", ["Gravitational waves", "A short gamma-ray burst", "A kilonova"], ["Neutrinos from core collapse", "A Type Ia supernova"], "GRB 170817A arrived 1.7 s after the merger; kilonova AT 2017gfo glowed in optical, IR, X-ray and radio."),
    mc("dso", "The kilonova AT 2017gfo provided evidence that neutron-star mergers produce:", "Heavy r-process elements such as gold and platinum", ["Most of the universe's hydrogen", "Type Ia supernovae", "Dark matter"], "Its red, fading glow matched radioactive heavy elements."),
    mc("dso", "Terzan 5 holds the record for:", "The most known millisecond pulsars of any cluster (40+)", ["The most massive black hole in the Milky Way", "The youngest globular cluster", "The closest Type Ia supernova"], "It also contains PSR J1748−2446ad, the fastest-spinning known pulsar (716 Hz)."),
    mc("dso", "What makes Terzan 5 unusual for a globular cluster?", "It contains at least two stellar populations with different iron content and ages", ["It is in the Andromeda galaxy", "It contains only young stars", "It has no pulsars"], "Populations of ~12 and ~4.5 billion years suggest it may be a fossil building block of the bulge."),
    mc("dso", "The Antennae galaxies (NGC 4038/4039) are:", "A pair of merging spirals with long tidal tails", ["A ring galaxy", "An isolated starburst", "A globular cluster"], "Thousands of young super star clusters and many ULXs fill the overlap region."),
    mc("dso", "The Cartwheel Galaxy is a classic example of a:", "Collisional ring galaxy", ["Grand-design spiral", "Dwarf irregular starburst", "Edge-on Sa spiral"], "An expanding outer ring of star formation formed ~200 million years after a collision; JWST imaged it in 2022."),
    mc("dso", "In Arp 147, the blue ring of new stars formed after:", "A smaller elliptical passed through a spiral's disk", ["Two black holes merged", "A Type Ia supernova", "A superwind cleared the disk"], "The reddish knot in the ring is likely the original nucleus."),
    mc("dso", "MCG+07-33-027 is interesting because:", "It is an isolated starburst with no obvious trigger", ["It is merging with M81", "It is the nearest starburst", "It has the most globular clusters"], "It's a field galaxy with no companion, so the cause of its starburst is unclear."),
    mc("dso", "NGC 1569 is a:", "Nearby dwarf irregular starburst with super star clusters", ["Giant elliptical", "Grand-design spiral", "Ring galaxy"], "About 11 million ly away, with super star clusters NGC 1569 A and B and a galactic wind."),
    mc("dso", "NGC 4536 is important for measuring H₀ because:", "Its Cepheids calibrate Type Ia supernova SN 1981B", ["It hosted GW170817", "It is in the Local Group", "It has a flat rotation curve"], "It's a Virgo-area barred spiral with a starburst ring, used by the HST Key Project and SH0ES."),
    mc("dso", "The Sombrero Galaxy (M104) is known for:", "A huge bulge, a dramatic dust lane and ~1,200–2,000 globular clusters", ["Being a collisional ring galaxy", "Its superwind", "Hosting GW170817"], "It's a nearly edge-on Sa/S0 with little current star formation."),
    mc("dso", "M51 (the Whirlpool) is interacting with its companion:", "NGC 5195", ["M32", "NGC 2444", "M81"], "The interaction sharpens its spiral arms and triggers star formation. Lord Rosse first saw its spiral structure in 1845."),
    mc("dso", "In 1923–24, Edwin Hubble used Cepheids in which galaxy to prove it lies outside the Milky Way?", "M31 (Andromeda)", ["M82", "M51", "M104"], "M31 is about 2.5 million ly (~770 kpc) away."),
    mc("dso", "In Arp 143, the starbursting ring-like galaxy is:", "NGC 2445", ["NGC 2444", "NGC 5195", "NGC 4993"], "NGC 2445's star formation was triggered by its collision with NGC 2444, which is mostly older, gas-poor stars."),
    mc("dso", "Which DSO is a prototype starburst with a superwind of red Hα filaments perpendicular to its disk?", "M82 (Cigar Galaxy)", ["M104 (Sombrero)", "M31 (Andromeda)", "Arp 147"], "Supernovae go off in M82 roughly once every ~10 years (seen in infrared and radio)."),
  ],
  generators: [
    gen("blackbody", "lum", "Luminosity in solar units", (rand) => {
      const r = pick(rand, [0.01, 0.1, 0.5, 1.5, 2, 3, 5, 10, 50, 100, 500]);
      const t = pick(rand, [3000, 3500, 4500, 5000, 5772, 7500, 10000, 15000, 25000, 40000]);
      const l = r * r * (t / T_SUN) ** 4;
      return {
        prompt: `A star has a radius of ${r} R☉ and a surface temperature of ${t.toLocaleString("en-US")} K. What is its luminosity in solar units? (T☉ = 5,772 K)`,
        value: l,
        unit: "L☉",
        distractors: [r * (t / T_SUN) ** 4, r * r * (t / T_SUN) ** 2, r * r * (t / T_SUN), (r * (t / T_SUN)) ** 4],
        explanation: `L/L☉ = (R/R☉)²(T/T☉)⁴ = ${r}² × (${t}/5772)⁴ = ${sigfig(r * r, 3)} × ${sigfig((t / T_SUN) ** 4, 3)} = ${sigfig(l, 3)} L☉.`,
      };
    }),
    gen("blackbody", "wien", "Wien's law for stars", (rand) => {
      if (rand() < 0.5) {
        const t = pick(rand, [3000, 3500, 4000, 5000, 5772, 6500, 8000, 10000, 20000, 30000]);
        const lam = (WIEN / t) * 1e9;
        return { prompt: `At what wavelength does a ${t.toLocaleString("en-US")} K star's blackbody spectrum peak, in nm?`, value: lam, unit: "nm", distractors: [WIEN * t * 1e3, lam / 10, lam * 10], explanation: `λ_max = b/T = 2.898 × 10⁻³ m·K ÷ ${t} K = ${sigfig(lam, 3)} nm.` };
      }
      const lam = pick(rand, [100, 145, 290, 350, 400, 500, 600, 725, 900, 1200]);
      const t = WIEN / (lam * 1e-9);
      return { prompt: `A star's continuum peaks at ${lam} nm. What is its surface temperature?`, value: t, unit: "K", distractors: [t / 10, t * 10, t / 1000], explanation: `T = b/λ_max = 2.898 × 10⁻³ ÷ (${lam} × 10⁻⁹) = ${sigfig(t, 3)} K.` };
    }),
    gen("blackbody", "radius", "Radius from luminosity and temperature", (rand) => {
      const l = pick(rand, [0.001, 0.01, 0.5, 2, 10, 100, 1000, 1e4, 1e5]);
      const t = pick(rand, [3000, 3500, 4500, 5772, 8000, 10000, 20000]);
      const r = Math.sqrt(l) / (t / T_SUN) ** 2;
      return { prompt: `A star has L = ${sigfig(l, 3)} L☉ and T = ${t.toLocaleString("en-US")} K. What is its radius in solar radii? (T☉ = 5,772 K)`, value: r, unit: "R☉", distractors: [l / (t / T_SUN) ** 4, Math.sqrt(l) / (t / T_SUN), Math.sqrt(l) * (t / T_SUN) ** 2], explanation: `R/R☉ = √(L/L☉) ÷ (T/T☉)² = √${sigfig(l, 3)} ÷ (${t}/5772)² = ${sigfig(r, 3)} R☉.` };
    }),
    gen("hr", "lifetime", "Main-sequence lifetime", (rand) => {
      const m = pick(rand, [0.5, 0.8, 1.5, 2, 3, 5, 8, 10, 15, 20, 25]);
      const t = 10 * m ** -2.5;
      const big = m >= 2;
      const k = big ? 1000 : 1;
      const unit = big ? "million years" : "billion years";
      return {
        prompt: `Using t ≈ 10 billion years × (M/M☉)^−2.5, about how long will a ${m} M☉ star stay on the main sequence? Answer in ${unit}.`,
        value: t * k,
        unit,
        tol: 0.06,
        distractors: [10 * m ** 2.5 * k, (10 / m) * k, 10 * m ** -3.5 * k, 10 * m ** -1.5 * k],
        explanation: `t = 10 × ${m}^−2.5 = ${sigfig(t, 3)} billion years${big ? ` = ${sigfig(t * 1000, 3)} million years` : ""}. ${m > 1 ? "Massive stars burn their fuel much faster." : "Low-mass stars burn slowly and live longer than the Sun."}`,
      };
    }),
    gen("compact", "eddington", "Eddington luminosity", (rand) => {
      const m = pick(rand, [1.4, 2, 5, 10, 20, 50, 100, 400, 1000]);
      const l = 1.26e31 * m;
      if (rand() < 0.5) return { prompt: `What is the Eddington luminosity of a ${m} M☉ object, in watts? (L_Edd ≈ 1.26 × 10³¹ W per solar mass)`, value: l, unit: "W", distractors: [1.26e31 / m, l * 1e7, 1.26e31 * m * m], explanation: `L_Edd ≈ 1.26 × 10³¹ W × ${m} = ${sigfig(l, 3)} W (= ${sigfig(l * 1e7, 3)} erg/s).` };
      const lx = pick(rand, [2e39, 5e39, 1e40, 3e40, 1e41]);
      const mm = lx / 1e7 / 1.26e31;
      return { prompt: `A ULX radiates ${sigfig(lx, 2)} erg/s. If it shines at its Eddington limit, what minimum mass (in M☉) does that imply? (L_Edd ≈ 1.26 × 10³⁸ erg/s per M☉)`, value: mm, unit: "M☉", distractors: [lx / 1.26e31, mm * 10, mm / 10], explanation: `M ≥ L / (1.26 × 10³⁸ erg/s per M☉) = ${sigfig(lx, 2)} / 1.26 × 10³⁸ = ${sigfig(mm, 3)} M☉ — far above a typical stellar black hole, unless the emission is beamed or super-Eddington.` };
    }),
    gen("galaxies", "ellipticity", "Elliptical galaxy class", (rand) => {
      const n = int(rand, 0, 7);
      const ba = round(1 - n / 10, 2);
      const a = pick(rand, [10, 20, 40, 50, 80]);
      const b = round(a * ba, 1);
      const cls = `E${n}`;
      return { prompt: `On the sky, an elliptical galaxy measures ${a} arcsec along its major axis and ${b} arcsec along its minor axis. What is its Hubble class?`, answer: cls, distractors: [0, 1, 2, 3, 4, 5, 6, 7].filter((k) => k !== n).map((k) => `E${k}`).sort((x, y) => Math.abs(+x.slice(1) - n) - Math.abs(+y.slice(1) - n)).slice(0, 4).sort(), explanation: `n = 10(1 − b/a) = 10(1 − ${b}/${a}) = ${sigfig(10 * (1 - b / a), 2)}, so ${cls}.` };
    }),
    gen("kepler", "binary", "Kepler's third law", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const a = pick(rand, [2, 4, 5, 8, 10, 20, 30, 50, 100]);
        const p = pick(rand, [1, 2, 4, 5, 8, 10, 25, 50, 100]);
        const m = a ** 3 / p ** 2;
        return { prompt: `A binary star has a semimajor axis of ${a} AU and an orbital period of ${p} years. What is the combined mass of the two stars?`, value: m, unit: "M☉", distractors: [a ** 2 / p ** 3, a / p, (a ** 3 / p ** 2) / 2], explanation: `M₁ + M₂ = a³/P² = ${a}³/${p}² = ${a ** 3}/${p * p} = ${sigfig(m, 3)} M☉.` };
      }
      if (mode === 1) {
        const a = pick(rand, [0.39, 0.72, 1.52, 2.8, 5.2, 9.54, 19.2, 30.1, 40, 100]);
        const p = Math.sqrt(a ** 3);
        return { prompt: `An object orbits the Sun with a semimajor axis of ${a} AU. What is its orbital period in years?`, value: p, unit: "yr", distractors: [a ** 1.5 * 2, a ** (2 / 3), a ** 3, a * a], explanation: `P² = a³ (M = 1 M☉) → P = ${a}^1.5 = ${sigfig(p, 3)} years.` };
      }
      const m = pick(rand, [0.5, 1, 2, 3, 5]);
      const p = pick(rand, [0.5, 1, 2, 10, 50]);
      const a = Math.cbrt(m * p * p);
      return { prompt: `A planet orbits a ${m} M☉ star every ${p} year${p === 1 ? "" : "s"}. What is its semimajor axis in AU?`, value: a, unit: "AU", distractors: [Math.sqrt(m * p ** 3), Math.cbrt(p * p / m), m * p], explanation: `a³ = M P² = ${m} × ${p}² = ${sigfig(m * p * p, 3)}, so a = ${sigfig(a, 3)} AU.` };
    }),
    gen("kepler", "velocity", "Orbital and escape velocity", (rand) => {
      const m = pick(rand, [1, 1.4, 2, 10, 1e6, 4e6]);
      const rAu = m >= 1e6 ? pick(rand, [100, 250, 500, 1000, 5000]) : pick(rand, [0.1, 0.5, 1, 5, 30]);
      const r = rAu * 1.496e11;
      const v = Math.sqrt((G * m * M_SUN) / r) / 1000;
      if (rand() < 0.6) return { prompt: `What is the circular orbital speed at ${rAu} AU from a ${sigfig(m, 3)} M☉ object, in km/s?`, value: v, unit: "km/s", distractors: [v * Math.SQRT2, v / Math.SQRT2, v * Math.sqrt(1000)], explanation: `v = √(GM/r) = √(6.674 × 10⁻¹¹ × ${sigfig(m * M_SUN, 3)} ÷ ${sigfig(r, 3)}) = ${sigfig(v * 1000, 3)} m/s = ${sigfig(v, 3)} km/s.` };
      return { prompt: `What is the escape velocity at ${rAu} AU from a ${sigfig(m, 3)} M☉ object, in km/s?`, value: v * Math.SQRT2, unit: "km/s", distractors: [v, v * 2, v / Math.SQRT2], explanation: `v_esc = √(2GM/r) = √2 × ${sigfig(v, 3)} = ${sigfig(v * Math.SQRT2, 3)} km/s.` };
    }),
    gen("rotation", "enclosed", "Mass from a rotation curve", (rand) => {
      const v = pick(rand, [100, 150, 180, 200, 220, 250, 300]);
      const rk = pick(rand, [5, 8, 10, 15, 20, 30, 50]);
      const r = rk * 3.086e19;
      const m = ((v * 1000) ** 2 * r) / G / M_SUN;
      return { prompt: `Stars ${rk} kpc from a galaxy's center orbit at ${v} km/s. How much mass lies inside that radius, in solar masses? (1 kpc = 3.086 × 10¹⁹ m)`, value: m, unit: "M☉", distractors: [(v * 1000 * r) / G / M_SUN, m * M_SUN, (v ** 2 * r) / G / M_SUN], explanation: `M = v²r/G = (${v * 1000} m/s)² × ${sigfig(r, 3)} m ÷ 6.674 × 10⁻¹¹ = ${sigfig(m * M_SUN, 3)} kg = ${sigfig(m, 3)} M☉.` };
    }),
    gen("rotation", "doppler", "Doppler velocity", (rand) => {
      const [name, l0] = pick(rand, [["Hα", 656.3], ["Hβ", 486.1], ["[O III]", 500.7], ["Ca II K", 393.4]] as const);
      const dl = round(pick(rand, [-1.2, -0.8, -0.45, 0.3, 0.66, 1.1, 2.4, 4.4, 6.6]), 2);
      const v = (C_KMS * dl) / l0;
      return {
        prompt: `The ${name} line (rest wavelength ${l0} nm) is observed at ${round(l0 + dl, 2)} nm. What is the radial velocity in km/s? (Positive = receding)`,
        value: v,
        unit: "km/s",
        format: (x) => `${signed(x)} km/s`,
        distractors: [-v, 2 * v, v / 2],
        explanation: `v = c Δλ/λ₀ = 2.998 × 10⁵ × (${dl}) / ${l0} = ${sigfig(v, 3)} km/s (${v < 0 ? "approaching: blueshift" : "receding: redshift"}).`,
      };
    }),
    gen("distance", "parallax", "Parallax distance", (rand) => {
      const p = pick(rand, [0.004, 0.01, 0.0125, 0.02, 0.05, 0.1, 0.25, 0.379, 0.5, 0.768]);
      const d = 1 / p;
      if (rand() < 0.6) return { prompt: `A star has a parallax of ${p} arcseconds. How far away is it in parsecs?`, value: d, unit: "pc", distractors: [p, d * 3.26, 1 / (2 * p)], explanation: `d (pc) = 1/p (arcsec) = 1/${p} = ${sigfig(d, 3)} pc (= ${sigfig(d * 3.26, 3)} ly).` };
      return { prompt: `A star has a parallax of ${p}″. How far away is it in light-years?`, value: d * 3.26, unit: "ly", distractors: [d, d / 3.26, p * 3.26], explanation: `d = 1/${p} = ${sigfig(d, 3)} pc × 3.26 ly/pc = ${sigfig(d * 3.26, 3)} ly.` };
    }),
    gen("distance", "modulus", "Distance modulus", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const m = round(pick(rand, [8.5, 12.3, 15.1, 18.7, 21.4, 24.0, 25.6]), 1);
        const M = round(pick(rand, [-19.3, -5.0, -3.5, -4.0, 0.6, 4.8]), 1);
        const d = 10 ** ((m - M + 5) / 5);
        return { prompt: `An object has apparent magnitude ${m} and absolute magnitude ${M < 0 ? "−" + -M : M}. How far away is it, in parsecs? (Ignore extinction.)`, value: d, unit: "pc", distractors: [10 ** ((m - M) / 5), 10 ** ((M - m + 5) / 5), 10 ** ((m + M + 5) / 5)], explanation: `m − M = ${sigfig(m - M, 3)} = 5 log d − 5 → d = 10^((${sigfig(m - M, 3)} + 5)/5) = ${sigfig(d, 3)} pc.` };
      }
      if (mode === 1) {
        const d = pick(rand, [25, 50, 100, 250, 1000, 5000, 7.7e5, 3.5e6, 1.5e7]);
        const M = round(pick(rand, [-19.3, -5, 0.6, 1.5, 4.8]), 1);
        const m = M + 5 * lg(d) - 5;
        return { prompt: `A star with absolute magnitude ${M < 0 ? "−" + -M : M} is ${sigfig(d, 3)} pc away. What is its apparent magnitude?`, value: m, format: (v) => signed(v), tol: 0.01, distractors: [M - 5 * lg(d) + 5, M + 5 * lg(d), M + lg(d) - 5], explanation: `m = M + 5 log d − 5 = ${M} + 5 × ${sigfig(lg(d), 4)} − 5 = ${sigfig(m, 3)}.` };
      }
      const d = pick(rand, [10, 100, 250, 1000, 10000, 1e6]);
      const mm = 5 * lg(d) - 5;
      return { prompt: `What is the distance modulus (m − M) of an object ${sigfig(d, 3)} pc away?`, value: mm, format: (v) => signed(v), tol: 0.01, distractors: [5 * lg(d), lg(d) - 5, 5 * lg(d) + 5], explanation: `m − M = 5 log₁₀ d − 5 = 5 × ${sigfig(lg(d), 4)} − 5 = ${sigfig(mm, 3)}.` };
    }),
    gen("distance", "fluxratio", "Magnitudes and brightness ratios", (rand) => {
      const dm = pick(rand, [1, 2, 2.5, 3, 5, 7.5, 10]);
      const ratio = 10 ** (dm / 2.5);
      if (rand() < 0.6) return { prompt: `Star A is ${dm} magnitudes brighter than star B (smaller magnitude). How many times more flux do we receive from A?`, value: ratio, format: (v) => `${sigfig(v, 3)} times`, distractors: [dm * 2.5, 10 ** (dm / 5), 2 ** dm], explanation: `F_A/F_B = 10^(Δm/2.5) = 10^(${dm}/2.5) = ${sigfig(ratio, 3)}. (Every 5 magnitudes is a factor of 100.)` };
      const r = pick(rand, [2, 4, 10, 16, 40, 100, 1000]);
      const d = 2.5 * lg(r);
      return { prompt: `One star appears ${r} times brighter than another. What is the difference in their apparent magnitudes?`, value: d, format: (v) => sigfig(v, 3), distractors: [lg(r), r / 2.5, 5 * lg(r)], explanation: `Δm = 2.5 log₁₀(${r}) = ${sigfig(d, 3)} magnitudes.` };
    }),
    gen("hubble", "law", "Hubble's law", (rand) => {
      const h0 = pick(rand, [67, 70, 73]);
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const v = pick(rand, [1500, 3000, 3017, 5000, 7000, 10000, 15000]);
        const d = v / h0;
        return { prompt: `A galaxy recedes at ${v.toLocaleString("en-US")} km/s. Using H₀ = ${h0} km/s/Mpc, how far away is it?`, value: d, unit: "Mpc", distractors: [v * h0, h0 / v, d * 3.26], explanation: `d = v/H₀ = ${v}/${h0} = ${sigfig(d, 3)} Mpc.` };
      }
      if (mode === 1) {
        const [name, l0] = pick(rand, [["Hα", 656.3], ["Hβ", 486.1], ["[O III]", 500.7]] as const);
        const z = pick(rand, [0.004, 0.006, 0.01, 0.015, 0.02, 0.03]);
        const obs = round(l0 * (1 + z), 1);
        const zz = (obs - l0) / l0;
        const d = (C_KMS * zz) / h0;
        return { prompt: `In a galaxy's spectrum, ${name} (rest ${l0} nm) appears at ${obs} nm. Using v ≈ cz and H₀ = ${h0} km/s/Mpc, what is its distance?`, value: d, unit: "Mpc", distractors: [(C_KMS * zz) * h0 / 1e6, zz / h0, (C_KMS * (obs / l0)) / h0], explanation: `z = (${obs} − ${l0})/${l0} = ${sigfig(zz, 3)}; v = cz = ${sigfig(C_KMS * zz, 4)} km/s; d = v/H₀ = ${sigfig(d, 3)} Mpc.` };
      }
      const d = pick(rand, [10, 16.5, 20, 40, 100, 150, 300]);
      const v = h0 * d;
      return { prompt: `Using H₀ = ${h0} km/s/Mpc, what recession velocity does Hubble's law predict for a galaxy ${d} Mpc away?`, value: v, unit: "km/s", distractors: [d / h0, v / 3.26, v * 3.26], explanation: `v = H₀d = ${h0} × ${d} = ${sigfig(v, 3)} km/s.` };
    }),
  ],
});
