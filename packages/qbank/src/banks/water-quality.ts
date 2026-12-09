// Water Quality, 2027 Division C: marine and estuary environments. Scope follows content/guides/water-quality.md.
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, round, shuffle } from "../rng.ts";
import { sigfig } from "../format.ts";
import { REEF } from "./reef-photos.ts";

const reef = { src: "/guides/wq-coral-reef.jpg", alt: "Underwater photo of a coral reef with branching soft corals in peach and pink tones and small fish.", credit: "Nick Hobgood, Wikimedia Commons (CC BY-SA 3.0)" };
const hydrometer = { src: "/guides/wq-hydrometer.jpg", alt: "A glass hydrometer floating upright in a cylinder of liquid; the scale on its thin stem is read where the liquid surface crosses it.", credit: "Jacek Halicki, Wikimedia Commons (CC BY-SA 4.0)" };

/** DO saturation in fresh water (mg/L) at sea-level pressure, by °C. */
const DO_SAT: [number, number][] = [[0, 14.6], [5, 12.8], [10, 11.3], [15, 10.1], [20, 9.1], [25, 8.3], [30, 7.6]];
const ZONES: [string, number, number][] = [["Freshwater", 0, 0.5], ["Oligohaline", 0.5, 5], ["Mesohaline", 5, 18], ["Polyhaline", 18, 30], ["Euhaline (marine)", 30, 40], ["Hyperhaline", 40, 80]];

export default defineBank({
  event: "water-quality",
  name: "Water Quality",
  blurb: "Marine and estuary ecology, coral reef organism ID, water-monitoring data and the salinometer (2027).",
  topics: [
    { slug: "estuaries", group: "Marine & estuary ecology", label: "Estuaries & salinity" },
    { slug: "chemistry", group: "Marine & estuary ecology", label: "Aquatic chemistry & nutrient cycles" },
    { slug: "foodwebs", group: "Marine & estuary ecology", label: "Food webs & interactions" },
    { slug: "populations", group: "Marine & estuary ecology", label: "Populations & life history", level: 2 },
    { slug: "treatment", group: "Marine & estuary ecology", label: "Water & wastewater treatment" },
    { slug: "pollution", group: "Marine & estuary ecology", label: "Pollution, invasives & TEK" },
    { slug: "corals", group: "Coral reefs", label: "Coral biology & reef types" },
    { slug: "reefid", group: "Coral reefs", label: "Reef organism ID & roles" },
    { slug: "monitoring", group: "Water monitoring", label: "Parameters & data interpretation" },
    { slug: "salinometer", group: "Salinometer", label: "Salinity, density & calibration" },
  ],
  questions: [
    /* ---------------------- Estuaries ---------------------- */
    mc("estuaries", "An estuary is where:", "Fresh river water meets and mixes with salty ocean water", ["A river begins", "Two oceans meet", "Groundwater reaches the surface"], "The mixed water is brackish."),
    mc("estuaries", "Water with salinity between fresh water and seawater is called:", "Brackish", ["Hypersaline", "Potable", "Euhaline"], "Estuaries range from under 0.5 to about 30 ppt."),
    mc("estuaries", "Average open-ocean salinity is about:", "35 ppt (3.5%)", ["3.5 ppt", "350 ppt", "0.5 ppt"], "Parts per thousand ≈ grams of salt per kilogram of seawater."),
    mc("estuaries", "In a salt-wedge estuary, the denser seawater:", "Slides under the fresh river water along the bottom", ["Floats on top of fresh water", "Mixes completely with fresh water", "Stays offshore"], "Strong river flow and weak tides keep it highly stratified."),
    mc("estuaries", "An organism that tolerates a wide range of salinities is:", "Euryhaline", ["Stenohaline", "Halophobic", "Isohaline"], "Estuary residents like blue crabs and killifish are euryhaline."),
    mc("estuaries", "Most coral reef animals are stenohaline, meaning they:", "Tolerate only a narrow range of salinity", ["Tolerate a wide range of salinity", "Live only in fresh water", "Can't osmoregulate at all"], "That's why reefs don't grow near big river mouths."),
    mc("estuaries", "Estuaries are called 'nurseries of the sea' because:", "Many fish and shellfish spend their juvenile stages in their sheltered, food-rich waters", ["They have no predators", "They are always fresh water", "Fish lay eggs only there"], "Over 75% of U.S. commercial fish catch depends on estuaries at some life stage."),
    mc("estuaries", "Chesapeake Bay is an example of which type of estuary?", "Coastal plain (drowned river valley)", ["Fjord", "Tectonic", "Bar-built"], "Rising sea level after the last ice age flooded the Susquehanna River valley."),
    mc("estuaries", "San Francisco Bay formed largely by:", "Tectonic activity (faulting and subsidence)", ["Glacial carving", "A barrier island", "A drowned river valley only"], "It sits in a fault-bounded basin."),
    mc("estuaries", "An estuary sheltered behind barrier islands, like North Carolina's Pamlico Sound, is:", "Bar-built", ["A fjord", "Tectonic", "A salt wedge"], "Bar-built estuaries are shallow, with limited exchange with the ocean."),
    mc("estuaries", "A deep, glacially carved estuary with a shallow sill at its mouth, like Puget Sound, is a:", "Fjord", ["Coastal plain estuary", "Bar-built estuary", "Delta"], "The sill can limit deep-water exchange."),
    mc("estuaries", "In the Venice system, water of 5–18 ppt salinity is:", "Mesohaline", ["Oligohaline", "Polyhaline", "Euhaline"], "Oligohaline 0.5–5; polyhaline 18–30; euhaline 30–40."),
    mc("estuaries", "Salt marshes are dominated by:", "Salt-tolerant grasses like Spartina (cordgrass)", ["Mangrove trees", "Kelp", "Sphagnum moss"], "Mangroves replace salt marshes in the tropics."),
    mc("estuaries", "Red mangroves are recognized by their:", "Arching prop roots", ["Pencil-like pneumatophores sticking up from the mud", "Salt crystals on their leaves only", "Floating leaves"], "Black mangroves have pneumatophores."),
    mc("estuaries", "Which is NOT a service estuaries and coastal wetlands provide?", "Raising flood heights in coastal towns", ["Filtering sediments and pollutants", "Buffering storm surge", "Habitat for migratory birds"], "They reduce flooding."),
    mc("estuaries", "Water flowing out of an estuary at the surface while seawater flows in along the bottom is called:", "Estuarine (two-layer) circulation", ["Upwelling", "A rip current", "Thermohaline downwelling"], "It traps nutrients and larvae inside the estuary."),

    /* ---------------------- Chemistry ---------------------- */
    mc("chemistry", "Which water holds the most dissolved oxygen?", "Cold, turbulent fresh water", ["Warm, still seawater", "Warm, salty, slow water", "Water with high BOD"], "Gas solubility drops as temperature and salinity rise."),
    mc("chemistry", "Seawater's pH is about:", "8.1", ["7.0", "5.6", "10.5"], "It was about 8.2 before the Industrial Revolution."),
    mc("chemistry", "Ocean acidification happens because:", "The ocean absorbs CO₂, forming carbonic acid", ["Acid rain falls on the ocean", "Volcanoes add sulfur", "Salt makes water acidic"], "CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻."),
    mc("chemistry", "Adding CO₂ to seawater decreases the concentration of:", "Carbonate ions (CO₃²⁻)", ["Hydrogen ions", "Bicarbonate ions", "Dissolved CO₂"], "Extra H⁺ combines with CO₃²⁻ to make HCO₃⁻, leaving less carbonate for shells."),
    mc("chemistry", "A pH drop of 0.1 means hydrogen ion concentration increased by about:", "26%", ["0.1%", "10%", "100%"], "10^0.1 ≈ 1.26."),
    mc("chemistry", "The nutrient that most often limits growth in coastal marine waters is:", "Nitrogen", ["Phosphorus", "Carbon", "Oxygen"], "Phosphorus more often limits fresh water."),
    mc("chemistry", "The phosphorus cycle differs from the nitrogen cycle because it:", "Has no significant gas phase; phosphorus comes mainly from weathering rock", ["Moves mostly through the atmosphere", "Is driven by lightning", "Doesn't involve living things"], "That makes it slow."),
    mc("chemistry", "Bacteria that convert ammonia to nitrite and nitrate perform:", "Nitrification", ["Denitrification", "Nitrogen fixation", "Ammonification"], "Denitrification turns nitrate back to N₂ gas."),
    mc("chemistry", "Decomposers releasing ammonia from dead organisms perform:", "Ammonification", ["Nitrification", "Fixation", "Assimilation"], "Also called mineralization."),
    mc("chemistry", "Denitrification happens mainly in:", "Low-oxygen sediments and wetland soils", ["Sunny surface water", "The upper atmosphere", "Coral skeletons"], "Wetlands remove nitrogen pollution this way."),
    mc("chemistry", "Eutrophication is:", "Excess nutrients causing algal overgrowth, then oxygen depletion as the algae decay", ["Salt buildup in estuaries", "Ocean warming", "Too little sunlight in the water"], "It produces 'dead zones'."),
    mc("chemistry", "The 'dead zone' in the Gulf of Mexico is caused mainly by:", "Nutrient runoff from the Mississippi River basin", ["Oil spills", "Hurricanes", "Cold water upwelling"], "It forms each summer off Louisiana and Texas."),
    mc("chemistry", "Upwelling zones are highly productive because they bring up:", "Cold, nutrient-rich deep water", ["Warm surface water", "Fresh river water", "Oxygen-free water"], "Peru and California have major upwelling fisheries."),

    /* ---------------------- Food webs ---------------------- */
    mc("foodwebs", "The main producers in the open ocean are:", "Phytoplankton such as diatoms and dinoflagellates", ["Seagrasses", "Kelp", "Mangroves"], "They make about half of Earth's oxygen."),
    mc("foodwebs", "About what fraction of energy passes from one trophic level to the next?", "About 10%", ["About 50%", "About 90%", "About 1%"], "The rest is lost as heat, waste and maintenance."),
    mc("foodwebs", "The coral–zooxanthellae relationship is an example of:", "Mutualism", ["Parasitism", "Commensalism", "Competition"], "Algae get shelter and nutrients; the coral gets sugars from photosynthesis."),
    mc("foodwebs", "Cleaner shrimp picking parasites off a grouper is an example of:", "Mutualism", ["Parasitism", "Predation", "Commensalism"], "Both benefit."),
    mc("foodwebs", "A remora riding on a shark, feeding on scraps without harming it, shows:", "Commensalism", ["Mutualism", "Parasitism", "Predation"], "One benefits; the other is unaffected."),
    mc("foodwebs", "A keystone species is one that:", "Has a much larger effect on its ecosystem than its abundance suggests", ["Is the most abundant species", "Is always a producer", "Only lives in estuaries"], "Sea otters controlling urchins in kelp forests are a classic example."),
    mc("foodwebs", "The microbial loop:", "Recycles dissolved organic matter through bacteria back into the food web", ["Moves nutrients from land to sea", "Is the path of energy from sharks to plankton", "Describes coral spawning"], "Bacteria are eaten by protists, which are eaten by zooplankton."),
    mc("foodwebs", "Zooplankton are mostly:", "Primary consumers that graze on phytoplankton", ["Producers", "Decomposers", "Apex predators"], "Copepods and krill are key zooplankton."),
    mc("foodwebs", "Removing herbivorous fish from a reef usually leads to:", "Algae overgrowing the coral", ["More coral growth", "More predatory fish", "Cleaner water"], "Herbivores keep the algae in check."),
    mc("foodwebs", "Biomagnification means that persistent toxins like mercury:", "Become more concentrated at higher trophic levels", ["Break down in predators", "Are evenly spread through the food web", "Stay in producers"], "That's why tuna and swordfish carry warnings."),

    /* ---------------------- Populations ---------------------- */
    mc("populations", "Most fish and invertebrates that release thousands of eggs show which survivorship curve?", "Type III (high early mortality)", ["Type I (low early mortality)", "Type II (constant mortality)", "Type IV"], "Few offspring survive, but the survivors live a long time."),
    mc("populations", "Large marine mammals that raise few young with extensive care show:", "Type I survivorship and K-selection", ["Type III survivorship and r-selection", "Type II survivorship and r-selection", "No pattern"], "Low early mortality, high parental investment."),
    mc("populations", "Logistic population growth levels off at the:", "Carrying capacity (K)", ["Intrinsic growth rate (r)", "Birth rate", "Doubling time"], "Growth slows as resources become limiting."),
    mc("populations", "A population grows fastest under logistic growth when N equals:", "K/2", ["K", "Zero", "2K"], "dN/dt = rN(1 − N/K) is maximized at N = K/2."),
    mc("populations", "r-strategists typically:", "Produce many small offspring with little parental care", ["Produce few, large offspring with lots of care", "Live very long lives", "Always live in stable environments"], "Most fish, corals and invertebrates."),
    mc("populations", "A population pyramid with a very wide base indicates:", "A rapidly growing population", ["A declining population", "A stable population", "An aging population"], "Many young individuals."),
    mc("populations", "A life table tracks:", "Survival and reproduction at each age", ["Food web links", "Water chemistry", "Tide heights"], "It's used to calculate survivorship and growth rates."),
    mc("populations", "Ecological succession on a new rocky surface in the ocean begins with:", "Bacterial films and algae, then sessile invertebrates", ["Large predatory fish", "Mature coral reefs", "Seagrass meadows"], "Pioneer species prepare the surface for later colonists."),

    /* ---------------------- Treatment ---------------------- */
    mc("treatment", "In drinking-water treatment, adding chemicals so tiny particles clump together is:", "Coagulation and flocculation", ["Disinfection", "Sedimentation", "Aeration"], "Alum is a common coagulant."),
    mc("treatment", "The usual order of drinking-water treatment is:", "Coagulation/flocculation → sedimentation → filtration → disinfection", ["Disinfection → filtration → sedimentation → coagulation", "Filtration → coagulation → disinfection → sedimentation", "Sedimentation → disinfection → coagulation → filtration"], "Disinfection is last so microbes can't recontaminate the water."),
    mc("treatment", "Which is used to disinfect drinking water?", "Chlorine, UV light or ozone", ["Alum", "Activated sludge", "Sand"], "Chlorine also leaves a residual that protects the pipes."),
    mc("treatment", "Primary wastewater treatment:", "Screens out debris and lets solids settle", ["Uses microbes to digest organic matter", "Removes nitrogen and phosphorus", "Disinfects with UV"], "It removes about half the suspended solids."),
    mc("treatment", "Secondary wastewater treatment relies on:", "Microbes that consume dissolved organic matter (e.g., activated sludge)", ["Screens", "Chlorine only", "Reverse osmosis"], "It sharply lowers BOD."),
    mc("treatment", "Tertiary wastewater treatment is used mainly to:", "Remove nutrients like nitrogen and phosphorus and further disinfect", ["Remove large debris", "Settle sand", "Add oxygen to rivers"], "Important for protecting estuaries from eutrophication."),
    mc("treatment", "Combined sewer overflows happen when:", "Heavy rain overwhelms systems that carry both sewage and stormwater", ["Treatment plants shut down at night", "Pipes freeze", "Too little water enters the plant"], "Untreated sewage then reaches rivers and bays."),
    mc("treatment", "Desalination by reverse osmosis works by:", "Forcing water through a membrane that blocks salts", ["Boiling seawater", "Adding chlorine", "Freezing seawater"], "It produces concentrated brine as waste."),

    /* ---------------------- Pollution ---------------------- */
    mc("pollution", "Harmful algal blooms called 'red tides' are usually caused by:", "Dinoflagellates such as Karenia brevis", ["Diatoms", "Kelp", "Coral spawning"], "Their toxins kill fish and cause shellfish poisoning."),
    mc("pollution", "Sedimentation harms coral reefs by:", "Blocking light and smothering coral polyps", ["Adding nutrients only", "Raising pH", "Cooling the water"], "Corals spend energy clearing sediment."),
    mc("pollution", "PFAS are a concern because they:", "Persist in the environment and accumulate in living things", ["Break down within days", "Are only found in deserts", "Are a type of algae"], "They're called 'forever chemicals'."),
    mc("pollution", "Ocean garbage patches form in:", "The centers of the five major subtropical gyres", ["Polar seas", "Estuaries", "Deep ocean trenches"], "North and South Pacific, North and South Atlantic, and Indian Ocean."),
    mc("pollution", "The largest ocean garbage patch is the:", "Great Pacific Garbage Patch", ["Indian Ocean Garbage Patch", "North Atlantic Garbage Patch", "Arctic Garbage Patch"], "Between Hawaii and California."),
    mc("pollution", "Most garbage-patch plastic is:", "Small fragments and microplastics, not a solid island", ["A floating island you can walk on", "Mostly glass", "All on the seafloor"], "Fishing gear makes up a large share by weight."),
    mc("pollution", "Lionfish are a problem in the Atlantic and Caribbean because they:", "Are invasive predators with few local predators, eating huge numbers of reef fish", ["Eat coral", "Carry diseases to humans", "Are herbivores that eat seagrass"], "Native to the Indo-Pacific."),
    mc("pollution", "Thermal pollution from power plants harms aquatic life mainly by:", "Lowering dissolved oxygen and stressing organisms with heat", ["Adding salt", "Raising pH", "Adding nutrients"], "Warm water holds less oxygen."),
    mc("pollution", "Traditional Ecological Knowledge (TEK) is:", "Knowledge built by Indigenous and local communities over generations of observing their environment", ["A satellite monitoring system", "A water-testing kit", "A federal law"], "It complements scientific data in managing fisheries and coasts."),
    mc("pollution", "A traditional seasonal fishing closure during spawning season is an example of:", "TEK applied to resource management", ["Eutrophication", "Biomagnification", "Invasive species control only"], "Hawaiian kapu and ahupuaʻa systems are well-known examples."),
    mc("pollution", "Zebra mussels are a problem in fresh and brackish waters because they:", "Clog pipes and outcompete native filter feeders", ["Eat fish", "Release toxins", "Destroy coral reefs"], "Invasive from Eurasia via ballast water."),

    /* ---------------------- Corals ---------------------- */
    mc("corals", "Reef-building corals are animals in the phylum:", "Cnidaria", ["Porifera", "Mollusca", "Echinodermata"], "Like jellyfish and anemones, they have stinging cells (nematocysts)."),
    mc("corals", "Hard corals build skeletons of:", "Calcium carbonate (aragonite)", ["Silica", "Chitin", "Calcium phosphate"], "Order Scleractinia."),
    mc("corals", "Zooxanthellae are:", "Photosynthetic dinoflagellates living inside coral tissue", ["Bacteria that eat coral", "Tiny fish that clean coral", "Coral larvae"], "They supply up to ~90% of the coral's energy."),
    mc("corals", "Coral bleaching is:", "Corals expelling their zooxanthellae under stress, turning white", ["Corals dying of old age", "Corals turning bright colors", "Sunlight reflecting off coral"], "Bleached corals can recover if conditions improve quickly."),
    mc("corals", "The most common trigger of mass coral bleaching is:", "Unusually high water temperature", ["Cold water", "Low salinity only", "Too many fish"], "About 1 °C above the usual summer maximum for several weeks."),
    mc("corals", "NOAA's Degree Heating Weeks measures:", "Accumulated heat stress above the usual summer maximum", ["Coral growth rate", "The number of hot days per year", "Ocean pH"], "DHW ≥ 4 °C-weeks: significant bleaching likely; ≥ 8: severe bleaching and mortality."),
    mc("corals", "A reef separated from the shore by a lagoon is a:", "Barrier reef", ["Fringing reef", "Atoll", "Patch reef"], "Australia's Great Barrier Reef is the largest."),
    mc("corals", "A reef growing directly along the shore is a:", "Fringing reef", ["Barrier reef", "Atoll", "Seamount"], "The most common reef type."),
    mc("corals", "A ring-shaped reef around a lagoon, with no central island, is a(n):", "Atoll", ["Fringing reef", "Barrier reef", "Bank reef"], "Darwin explained atolls as reefs on slowly sinking volcanic islands."),
    mc("corals", "Most reef-building corals grow best in water that is:", "Warm (about 23–29 °C), clear, shallow and full-strength seawater", ["Cold and deep", "Murky and nutrient-rich", "Brackish"], "Zooxanthellae need light."),
    mc("corals", "Many corals reproduce by mass spawning, which happens:", "A few nights after a full moon in late spring or summer", ["Every day at noon", "Only in winter", "Whenever a storm passes"], "Gametes are released in synchrony to improve fertilization."),
    mc("corals", "The free-swimming larva of a coral is a:", "Planula", ["Medusa", "Nauplius", "Veliger"], "It settles on hard surfaces and becomes a polyp."),
    mc("corals", "Coral polyps catch zooplankton using:", "Tentacles armed with stinging nematocysts", ["Filter-feeding gills", "Teeth", "Suction"], "Many feed at night."),
    mc("corals", "Aragonite saturation (Ω) below 1 means seawater:", "Tends to dissolve aragonite skeletons and shells", ["Helps corals build faster", "Has no effect on corals", "Is too salty"], "Ω > 1 favors calcification."),
    mc("corals", "Sea fans and sea whips (gorgonians) are:", "Octocorals with flexible protein skeletons", ["Hard reef-building corals", "Sponges", "Algae"], "They have eight-fold symmetry."),
    mc("corals", "Which is a sign of a healthy coral reef?", "Abundant herbivores like parrotfish and urchins", ["Fleshy algae covering the coral", "Crown-of-thorns outbreak", "Lots of recently dead coral"], "Herbivores keep algae from smothering coral."),
    mc("corals", "The photo shows soft corals on a reef. Compared with hard corals, soft corals:", "Don't build massive calcium carbonate reef frameworks", ["Are plants", "Have no polyps", "Live only in fresh water"], "Hard (stony) corals are the main reef builders.", { figure: reef }),

    /* ---------------------- Reef organisms (roles) ---------------------- */
    mc("reefid", "Which organism is a natural predator of the crown-of-thorns starfish?", "Giant triton snail", ["Flamingo tongue snail", "Pencil urchin", "Sea cucumber"], "The humphead wrasse also eats them."),
    mc("reefid", "Crown-of-thorns starfish outbreaks harm reefs because they:", "Eat coral polyps, killing large areas of coral", ["Eat algae", "Filter the water", "Produce sand"], "Outbreaks may be linked to nutrient runoff and overharvested tritons."),
    mc("reefid", "Parrotfish are vital to reefs because they:", "Graze algae off coral and produce sand", ["Eat coral predators only", "Filter plankton", "Clean parasites off other fish"], "Reef Check counts parrotfish larger than 20 cm."),
    mc("reefid", "The long-spined black sea urchin (Diadema) die-off in the Caribbean in 1983 led to:", "Algae overgrowing many reefs", ["A coral boom", "More parrotfish", "Clearer water"], "Diadema were key algae grazers."),
    mc("reefid", "Butterflyfish are often used as indicators of reef health because they:", "Feed on coral polyps, so they're abundant where coral is healthy", ["Eat algae", "Live only on dead reefs", "Are invasive"], "Fewer butterflyfish can signal coral decline."),
    mc("reefid", "The banded coral shrimp is best known as a:", "Cleaner that removes parasites from fish", ["Coral predator", "Filter feeder", "Herbivore"], "It sets up cleaning stations and picks parasites off fish — a mutualism."),
    mc("reefid", "Sea cucumbers help reefs by:", "Eating sediment and recycling the organic matter in it", ["Eating coral", "Hunting fish", "Building reef framework"], "They're often overharvested for food markets."),
    mc("reefid", "Sponges (demosponges) feed by:", "Filtering water through their bodies", ["Catching fish", "Photosynthesis only", "Grazing algae"], "A large sponge can filter thousands of liters a day."),
    mc("reefid", "Moray eels are:", "Nocturnal ambush predators that hide in crevices", ["Herbivores", "Filter feeders", "Coral eaters"], "They open and close their mouths to breathe, not to threaten."),
    mc("reefid", "Large groupers (> 30 cm) on a reef usually indicate:", "Low fishing pressure and a healthy reef", ["Pollution", "A dying reef", "Too many herbivores"], "They are prized by fishers and disappear quickly under fishing."),
    mc("reefid", "Which organism is found ONLY in the Atlantic (including the Caribbean) among the reef indicators?", "Flamingo tongue snail", ["Giant clam", "Humphead wrasse", "Bumphead parrotfish"], "Giant clams, humphead wrasse, bumphead parrotfish and barramundi cod are Indo-Pacific."),
    mc("reefid", "Which organism is found ONLY in the Indo-Pacific?", "Giant clam", ["Nassau grouper", "Gorgonia (sea fan)", "Flamingo tongue snail"], "Nassau grouper, sea fans and flamingo tongues are Atlantic."),
    mc("reefid", "The flamingo tongue snail feeds on:", "Gorgonians (sea fans and sea whips)", ["Algae", "Crown-of-thorns starfish", "Sponges only"], "Its spotted orange 'tongue' is actually its mantle."),
    mc("reefid", "Giant clams get much of their food from:", "Zooxanthellae living in their mantle", ["Hunting small fish", "Eating coral", "Scraping algae"], "They also filter-feed."),
    mc("reefid", "The bumphead parrotfish is notable as:", "The largest parrotfish, which bites off and grinds coral", ["A tiny cleaner fish", "A filter feeder", "An Atlantic species"], "It can exceed 1.3 m and is vulnerable to overfishing."),
    mc("reefid", "The humphead (Napoleon) wrasse is:", "A huge, endangered Indo-Pacific wrasse that eats crown-of-thorns and other hard-shelled prey", ["An Atlantic grouper", "A small cleaner fish", "An invasive species"], "Prized in the live reef-fish trade."),
    mc("reefid", "Nassau grouper populations crashed because:", "Fishers targeted their predictable spawning aggregations", ["Disease", "Coral bleaching alone", "Lionfish ate all the adults"], "They are now protected in many places."),
    mc("reefid", "Fleshy algae overgrowing a reef usually means:", "Too few herbivores and/or too many nutrients", ["The reef is very healthy", "Water is too cold", "There are too many corals"], "Algae compete with coral for space and light."),
    mc("reefid", "Snappers on a reef are mainly:", "Predatory fish important to fisheries", ["Algae grazers", "Filter feeders", "Cleaners"], "Family Lutjanidae."),
    mc("reefid", "Sweetlips (family Haemulidae) are:", "Bottom-feeding predators that eat invertebrates", ["Coral eaters", "Herbivores", "Filter feeders"], "Juveniles often look very different from adults."),
    mc("reefid", "Pencil urchins are:", "Grazers with thick, blunt spines", ["Coral predators", "Filter feeders", "Fish"], "They graze algae and encrusting organisms."),
    mc("reefid", "Lobsters on a reef are:", "Nocturnal scavengers and predators that are often overfished", ["Herbivores that control algae", "Filter feeders", "Coral builders"], "Reef surveys count them as an indicator of fishing pressure."),
    mc("reefid", "The barramundi cod (humpback grouper) is:", "An Indo-Pacific grouper heavily targeted by the live reef-fish trade", ["An Atlantic snapper", "A freshwater fish only", "A herbivore"], "Its white body with black spots makes it easy to recognize."),
    ms("reefid", "Which organisms are herbivores that help keep algae off coral? Select all that apply.", ["Parrotfish", "Long-spined black sea urchin"], ["Crown-of-thorns starfish", "Moray eel", "Grouper"], "Crown-of-thorns eat coral; morays and groupers are predators."),

    /* ---------------------- Monitoring ---------------------- */
    mc("monitoring", "Hypoxia is generally defined as dissolved oxygen below about:", "2 mg/L", ["8 mg/L", "12 mg/L", "0.01 mg/L"], "Most fish leave or die below this level."),
    mc("monitoring", "High biochemical oxygen demand (BOD) indicates:", "Lots of organic pollution that microbes will decompose, using up oxygen", ["Very clean water", "High dissolved oxygen", "Low nutrients"], "BOD is usually measured over 5 days at 20 °C."),
    mc("monitoring", "Turbidity is measured in:", "NTU (nephelometric turbidity units)", ["ppt", "mg/L of oxygen", "pH units"], "A Secchi disk gives a simpler field measurement of clarity."),
    mc("monitoring", "A Secchi disk measures:", "Water clarity (transparency)", ["Salinity", "Dissolved oxygen", "Temperature"], "Lower it until it disappears from view."),
    mc("monitoring", "Fecal coliform and E. coli are measured as indicators of:", "Sewage or animal waste contamination", ["Algal blooms", "Salinity", "Ocean acidification"], "They suggest pathogens may be present."),
    mc("monitoring", "Which chain correctly describes eutrophication?", "Nutrients ↑ → algae bloom → algae die → decomposition (BOD ↑) → DO ↓ → fish kill", ["DO ↑ → algae die → nutrients ↓", "Fish kill → nutrients ↓ → algae ↓", "Temperature ↓ → DO ↓ → algae ↑"], "Trace each step."),
    mc("monitoring", "Dissolved oxygen in a lake or estuary is usually lowest:", "Just before dawn", ["At noon", "In the late afternoon", "It doesn't change during the day"], "Respiration continues all night with no photosynthesis."),
    mc("monitoring", "Salinity can be measured with a:", "Refractometer, hydrometer or conductivity meter", ["Secchi disk", "Thermometer", "pH meter"], "All three are used in the field."),
    mc("monitoring", "Total solids in a water sample equal:", "Total dissolved solids + total suspended solids", ["Salinity × turbidity", "BOD + DO", "Nitrate + phosphate"], "Measured by evaporating a sample and weighing the residue."),
    mc("monitoring", "Which change would most likely RAISE dissolved oxygen in a stream?", "Water flowing over rapids", ["A rise in temperature", "A sewage spill", "An algal bloom dying off"], "Turbulence mixes in air."),
    mc("monitoring", "A sudden spike in nitrate after a heavy spring rain in a farming watershed most likely came from:", "Fertilizer runoff", ["Coral spawning", "Ocean upwelling", "Snow"], "Nonpoint source pollution."),
    mc("monitoring", "Why is temperature an important water-quality parameter?", "It controls DO solubility, metabolic rates and coral bleaching", ["It sets the salinity", "It determines pH directly", "It has no biological effect"], "Warm water holds less oxygen while organisms need more."),
    mc("monitoring", "The U.S. EPA recreational-water guideline for E. coli in fresh water is a geometric mean of about:", "126 CFU per 100 mL", ["1 CFU per mL", "10,000 CFU per 100 mL", "0 CFU per 100 mL"], "For marine waters, enterococci (≈ 35 CFU/100 mL) is used."),

    /* ---------------------- Salinometer ---------------------- */
    mc("salinometer", "A hydrometer floats higher in saltier water because:", "Saltier water is denser, so less volume must be displaced to support the float", ["Salt pushes the float up chemically", "Salt makes the float lighter", "Saltier water is less dense"], "Archimedes' principle: buoyant force = weight of displaced fluid.", { figure: hydrometer }),
    mc("salinometer", "A 5% (mass/volume) NaCl solution contains:", "5 g of NaCl per 100 mL of solution", ["5 g of NaCl per 100 g of water", "5 mL of NaCl per 100 mL", "5 g of NaCl per liter"], "Mass/volume percent = grams per 100 mL of solution."),
    mc("salinometer", "Why does a long, thin hydrometer stem give finer resolution?", "A small change in density moves the waterline a larger distance along a thin stem", ["Thin stems are lighter", "Thick stems don't float", "It reduces surface tension"], "The same displaced volume corresponds to a longer length."),
    mc("salinometer", "An electronic salinometer works because salt water:", "Conducts electricity better as salinity increases", ["Glows under light", "Is magnetic", "Blocks electric current"], "More dissolved ions carry more current."),
    mc("salinometer", "To calibrate a salinometer you should:", "Measure known standards (e.g., 1%, 2%, 5%, 10%) and plot reading versus salinity", ["Measure only tap water", "Use a single standard", "Guess based on taste"], "Then read the unknown from your curve."),
    mc("salinometer", "The density of a 10% (m/v) NaCl solution is about:", "1.07 g/mL", ["1.00 g/mL", "1.35 g/mL", "0.95 g/mL"], "1% ≈ 1.005, 2% ≈ 1.012, 5% ≈ 1.034 g/mL."),
    mc("salinometer", "A hydrometer calibrated at 20 °C is used in a warmer solution. It will:", "Sink deeper and underestimate the salinity, because warm water is less dense", ["Float higher and overestimate the salinity", "Read exactly the same", "Sink to the bottom"], "Calibrate and measure at the same temperature, or correct for the difference."),
    tf("salinometer", "A programmable microcontroller (like an Arduino) is allowed in the 2027 salinometer.", false, "Programmable and Wi-Fi devices are not allowed; simple non-programmable circuits are."),
    mc("salinometer", "What salinity range must the 2027 salinometer measure?", "1–10% NaCl (mass/volume)", ["0–35 ppt only", "10–50%", "0–1%"], "In a 400–600 mL beaker with at least 400 mL of solution."),
  ],
  generators: [
    gen("salinometer", "percent", "Percent salinity & dilution", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const g = pick(rand, [2.5, 4, 6, 7.5, 12, 15, 20, 30]);
        const V = pick(rand, [100, 200, 250, 400, 500]);
        return { prompt: `${g} g of NaCl is dissolved to make ${V} mL of solution. What is the concentration in % (m/v)?`, value: (g / V) * 100, unit: "%", distractors: [g / V, (g / (V + g)) * 100 * 1.5, (V / g) / 10], explanation: `% m/v = grams per 100 mL = ${g} g ÷ ${V} mL × 100 = ${sigfig((g / V) * 100, 3)}%.` };
      }
      if (mode === 1) {
        const pct = pick(rand, [1, 2, 3, 4, 5, 8, 10]);
        const V = pick(rand, [400, 450, 500, 600]);
        return { prompt: `How many grams of NaCl do you need to make ${V} mL of a ${pct}% (m/v) calibration standard?`, value: (pct / 100) * V, unit: "g", distractors: [pct * V, pct, (pct / 1000) * V], explanation: `Mass = ${pct} g per 100 mL × ${V} mL = ${sigfig((pct / 100) * V, 3)} g, then add water up to ${V} mL total.` };
      }
      const C1 = pick(rand, [10, 20, 25]);
      const C2 = pick(rand, [1, 2, 2.5, 4, 5]);
      const V2 = pick(rand, [400, 500, 1000]);
      const V1 = (C2 * V2) / C1;
      return { prompt: `How many mL of a ${C1}% NaCl stock solution do you need to make ${V2} mL of a ${C2}% solution?`, value: V1, unit: "mL", distractors: [(C1 * V2) / C2, V2 - V1, (C2 / C1) * 100], explanation: `C₁V₁ = C₂V₂ → V₁ = ${C2} × ${V2} ÷ ${C1} = ${sigfig(V1, 3)} mL of stock, diluted to ${V2} mL.` };
    }),
    gen("salinometer", "calibration", "Read a calibration curve", (rand) => {
      const elec = rand() < 0.5;
      const pts = [1, 2, 5, 10];
      const a = elec ? pick(rand, [80, 95, 110]) : pick(rand, [9.5, 10, 11]);
      const b = elec ? pick(rand, [42, 48, 55]) : pick(rand, [-0.62, -0.7, -0.78]);
      const reading = (p: number) => (elec ? round(a + b * p, 0) : round(a + b * p, 2));
      const rows = pts.map((p) => [`${p}%`, reading(p)]);
      const lo = int(rand, 0, 2);
      const frac = pick(rand, [0.25, 0.4, 0.5, 0.6, 0.75]);
      const tp = pts[lo]! + frac * (pts[lo + 1]! - pts[lo]!);
      const r0 = reading(pts[lo]!);
      const r1 = reading(pts[lo + 1]!);
      const ru = elec ? round(r0 + frac * (r1 - r0), 0) : round(r0 + frac * (r1 - r0), 2);
      const t = pts[lo]! + ((ru - r0) / (r1 - r0)) * (pts[lo + 1]! - pts[lo]!);
      return {
        prompt: elec ? `A team's conductivity salinometer gave these meter readings for standards. The unknown reads ${ru}. Using linear interpolation, what is its salinity?` : `A team's hydrometer shows how far below a mark (cm) the waterline sits in each standard. The unknown reads ${ru} cm. Using linear interpolation, what is its salinity?`,
        table: { head: ["Standard (% NaCl)", elec ? "Meter reading" : "Scale reading (cm)"], rows },
        value: t,
        unit: "%",
        tol: 0.02,
        distractors: [pts[lo]!, pts[lo + 1]!, (pts[lo]! + pts[lo + 1]!) / 2 === t ? t + 0.7 : (pts[lo]! + pts[lo + 1]!) / 2],
        explanation: `The reading ${ru} lies between ${r0} (${pts[lo]}%) and ${r1} (${pts[lo + 1]}%). Fraction of the way: (${ru} − ${r0})/(${r1} − ${r0}) = ${sigfig((ru - r0) / (r1 - r0), 3)}. Salinity = ${pts[lo]} + ${sigfig((ru - r0) / (r1 - r0), 3)} × ${pts[lo + 1]! - pts[lo]!} = ${sigfig(t, 3)}%.`,
      };
    }),
    gen("estuaries", "zone", "Salinity zones & units", (rand) => {
      if (rand() < 0.5) {
        const [name, lo, hi] = pick(rand, ZONES.slice(0, 5));
        const s = round(lo + (0.2 + rand() * 0.6) * (hi - lo), 1);
        const ppt = rand() < 0.5;
        return { prompt: `A sample from an estuary has a salinity of ${ppt ? `${s} ppt` : `${round(s / 10, 2)}%`}. In the Venice system, this water is:`, answer: name, distractors: shuffle(ZONES.filter((z) => z[0] !== name), rand).slice(0, 3).map((z) => z[0]), explanation: `${ppt ? "" : `${round(s / 10, 2)}% = ${s} ppt. `}Freshwater < 0.5; oligohaline 0.5–5; mesohaline 5–18; polyhaline 18–30; euhaline 30–40 ppt. ${s} ppt is ${name.toLowerCase()}.` };
      }
      const ppt = pick(rand, [2, 7.5, 12, 18, 25, 32, 35, 38]);
      const L = pick(rand, [1, 5, 20]);
      return { prompt: `Water with a salinity of ${ppt} ppt is evaporated. About how many grams of salt remain from ${L} kg of this water?`, value: ppt * L, unit: "g", distractors: [(ppt * L) / 10, ppt * L * 10, ppt / L], explanation: `ppt ≈ grams of salt per kilogram of water: ${ppt} g/kg × ${L} kg = ${ppt * L} g.` };
    }),
    gen("monitoring", "dosat", "Dissolved oxygen saturation", (rand) => {
      const [T, sat] = pick(rand, DO_SAT);
      const pct = pick(rand, [25, 40, 55, 70, 85, 95, 110, 125]);
      const meas = round((sat * pct) / 100, 1);
      const p = (meas / sat) * 100;
      if (rand() < 0.6) return { prompt: `A stream sample at ${T} °C has ${meas} mg/L of dissolved oxygen. Using the saturation table, what is its percent saturation?`, table: { head: ["Temperature (°C)", ...DO_SAT.map((d) => String(d[0]))], rows: [["DO at saturation (mg/L)", ...DO_SAT.map((d) => d[1])]] }, value: p, unit: "%", tol: 0.02, distractors: [(sat / meas) * 100, (meas / 14.6) * 100, (meas / 9.1) * 100 === p ? p + 15 : (meas / 9.1) * 100], explanation: `At ${T} °C saturation is ${sat} mg/L. % saturation = ${meas} ÷ ${sat} × 100 = ${sigfig(p, 3)}%.${p > 100 ? " Over 100% (supersaturation) often means intense photosynthesis by algae." : p < 60 ? " That's poor for most aquatic life." : ""}` };
      const T2 = pick(rand, DO_SAT.filter((d) => d[0] !== T));
      return { prompt: `Water saturated with oxygen at ${T} °C warms to ${T2[0]} °C and stays saturated. By how much does its dissolved oxygen change?`, table: { head: ["Temperature (°C)", ...DO_SAT.map((d) => String(d[0]))], rows: [["DO at saturation (mg/L)", ...DO_SAT.map((d) => d[1])]] }, value: round(T2[1] - sat, 1), unit: "mg/L", tol: 0.01, format: (x) => (x > 0 ? `+${sigfig(x, 3)}` : `−${sigfig(-x, 3)}`), distractors: [round(sat - T2[1], 1), round(T2[1] - sat, 1) * 2, T2[1]], explanation: `From the table: ${sat} mg/L at ${T} °C and ${T2[1]} mg/L at ${T2[0]} °C, a change of ${round(T2[1] - sat, 1)} mg/L. ${T2[0] > T ? "Warmer water holds less oxygen." : "Colder water holds more oxygen."}` };
    }),
    gen("monitoring", "bod", "Biochemical oxygen demand", (rand) => {
      const v = pick(rand, [3, 5, 10, 15, 30, 60, 100]);
      const d0 = round(8 + rand() * 1.2, 1);
      const d5 = round(d0 - pick(rand, [2.2, 3.1, 4, 4.8, 5.5]), 1);
      const P = v / 300;
      const bod = (d0 - d5) / P;
      return { prompt: `A ${v} mL wastewater sample is diluted to 300 mL in a BOD bottle. Initial DO is ${d0} mg/L; after 5 days at 20 °C it is ${d5} mg/L. What is the BOD₅ of the original sample?`, value: bod, unit: "mg/L", distractors: [d0 - d5, (d0 - d5) * P, (d0 + d5) / P], explanation: `BOD₅ = (DO₀ − DO₅) ÷ P, where P = ${v}/300 = ${sigfig(P, 3)}. (${d0} − ${d5}) ÷ ${sigfig(P, 3)} = ${sigfig(bod, 3)} mg/L.` };
    }),
    gen("monitoring", "coliform", "Fecal bacteria counts", (rand) => {
      const vol = pick(rand, [10, 25, 50, 100]);
      const col = int(rand, 4, 90);
      const cfu = (col * 100) / vol;
      const marine = rand() < 0.5;
      const lim = marine ? 35 : 126;
      return { prompt: `A ${vol} mL ${marine ? "beach water" : "river water"} sample is filtered and incubated, growing ${col} ${marine ? "enterococci" : "E. coli"} colonies. What is the count per 100 mL? (EPA guideline: ${lim} CFU/100 mL)`, value: cfu, unit: "CFU/100 mL", format: (x) => `${sigfig(x, 3)} (${x > lim ? "exceeds" : "within"} guideline)`, distractors: [col, (col * vol) / 100, cfu * 10], explanation: `CFU/100 mL = colonies × 100 ÷ volume filtered = ${col} × 100 ÷ ${vol} = ${sigfig(cfu, 3)}, which ${cfu > lim ? "exceeds" : "is within"} the ${lim} CFU/100 mL guideline.` };
    }),
    gen("foodwebs", "trophic", "Energy through trophic levels", (rand) => {
      const E = pick(rand, [10000, 25000, 50000, 120000, 1e6]);
      const lvl = int(rand, 2, 4);
      const names = ["producers (phytoplankton)", "zooplankton", "small fish", "tuna"];
      const eff = pick(rand, [0.1, 0.1, 0.1, 0.05, 0.15]);
      const v = E * eff ** (lvl - 1);
      return { prompt: `Phytoplankton in a region capture ${E.toLocaleString("en-US")} kcal/m²/yr. With ${Math.round(eff * 100)}% transfer efficiency per level, how much energy reaches ${names[lvl - 1]} (trophic level ${lvl})?`, value: v, unit: "kcal/m²/yr", distractors: [E * eff * (lvl - 1), E * eff ** lvl, E * eff ** (lvl - 2)], explanation: `Multiply by ${eff} for each step: ${E.toLocaleString("en-US")} × ${eff}^${lvl - 1} = ${sigfig(v, 3)} kcal/m²/yr.` };
    }),
    gen("populations", "growth", "Population growth & estimates", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const M = pick(rand, [40, 60, 80, 120, 150]);
        const C = pick(rand, [50, 75, 100, 120]);
        const R = pick(rand, [5, 8, 10, 12, 15, 20].filter((x) => x < C && x < M));
        return { prompt: `Researchers tag ${M} blue crabs in a marsh creek and release them. Later they catch ${C} crabs, ${R} of which are tagged. Estimate the population (Lincoln–Petersen).`, value: (M * C) / R, unit: "crabs", distractors: [(M * R) / C, M + C - R, (C * R) / M], explanation: `N = (marked × caught) ÷ recaptured = ${M} × ${C} ÷ ${R} = ${sigfig((M * C) / R, 3)} crabs.` };
      }
      if (mode === 1) {
        const r = pick(rand, [0.1, 0.2, 0.3, 0.4, 0.5]);
        const K = pick(rand, [500, 1000, 2000, 5000]);
        const N = Math.round(K * pick(rand, [0.1, 0.25, 0.5, 0.75, 0.9]));
        const g = r * N * (1 - N / K);
        return { prompt: `An oyster population has r = ${r} per year and carrying capacity K = ${K.toLocaleString("en-US")}. At N = ${N.toLocaleString("en-US")}, what is the logistic growth rate dN/dt = rN(1 − N/K)?`, value: g, unit: "oysters/yr", distractors: [r * N, r * K * (1 - N / K), r * N * (N / K)], explanation: `dN/dt = ${r} × ${N} × (1 − ${N}/${K}) = ${r} × ${N} × ${sigfig(1 - N / K, 3)} = ${sigfig(g, 3)} per year.` };
      }
      const pct = pick(rand, [1, 2, 3.5, 5, 7, 10]);
      return { prompt: `A seagrass meadow is expanding ${pct}% per year. Using the rule of 70, about how long will it take to double?`, value: 70 / pct, unit: "years", distractors: [pct * 70 / 100, 100 / pct, 70 * pct], explanation: `Doubling time ≈ 70 ÷ ${pct} = ${sigfig(70 / pct, 3)} years.` };
    }, 2),
    gen("corals", "omega", "Aragonite saturation state", (rand) => {
      const ca = pick(rand, [10.2, 10.3, 10.4]);
      const co3 = pick(rand, [60, 80, 120, 160, 200, 240, 280]);
      const ksp = 6.65e-7;
      const om = (ca * 1e-3 * co3 * 1e-6) / ksp;
      return { prompt: `Seawater has [Ca²⁺] = ${ca} mmol/kg and [CO₃²⁻] = ${co3} µmol/kg. With K′sp(aragonite) = 6.65 × 10⁻⁷ (mol/kg)², what is the aragonite saturation state Ω?`, value: om, tol: 0.02, format: (x) => `${sigfig(x, 3)} (${x > 1 ? "favors calcification" : "corrosive to aragonite"})`, distractors: [(ca * co3) / ksp / 1e12, om / 10, (co3 * 1e-6) / ksp], explanation: `Ω = [Ca²⁺][CO₃²⁻]/K′sp = (${ca}×10⁻³)(${co3}×10⁻⁶) ÷ 6.65×10⁻⁷ = ${sigfig(om, 3)}. ${om > 1 ? "Above 1, so corals and shellfish can build aragonite (above ~3 is good for reefs)." : "Below 1, so aragonite tends to dissolve."}` };
    }, 2),
    gen("reefid", "photoid", "Identify the reef organism", (rand) => {
      const o = pick(rand, REEF);
      const askRole = rand() < 0.35;
      if (askRole) {
        const others = shuffle(REEF.filter((x) => x.role !== o.role), rand).map((x) => x.role);
        const uniq = [...new Set(others)].slice(0, 3);
        return { prompt: "What is the main ecological role of the reef organism pictured?", figure: { src: o.src, alt: o.alt, credit: o.credit }, answer: o.role, distractors: uniq, explanation: `This is a ${o.name.toLowerCase()} (${o.sci}). ${o.note}` };
      }
      const sim = shuffle(REEF.filter((x) => x.name !== o.name), rand).sort((a, b) => Number(b.group === o.group) - Number(a.group === o.group));
      return { prompt: "Identify the reef organism pictured by its common name.", figure: { src: o.src, alt: o.alt, credit: o.credit }, answer: o.name, distractors: sim.slice(0, 3).map((x) => x.name), explanation: `${o.name} (${o.sci}). ${o.note}` };
    }),
  ],
});
