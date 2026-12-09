// Remote Sensing, 2027 Division C: climate change through satellite data. Scope follows content/guides/remote-sensing.md.
// Append new questions to keep ids stable.
import { defineBank, gen, mc, ms, tf } from "../author.ts";
import { int, pick, round, shuffle } from "../rng.ts";
import { sigfig } from "../format.ts";
import { signed, svgWrap, text } from "./kit.ts";

const budget = { src: "/guides/rs-energy-balance.jpg", alt: "NASA energy budget diagram over a photo of Earth's limb. Arrows show percentages of incoming solar energy: 23% incoming energy absorbed in the atmosphere; 25% evaporation; 5% convection; 17% thermal radiation from the surface; 5% of that absorbed in the atmosphere; 12% thermal radiation through the atmosphere to space; 59% thermal radiation from the atmosphere to space.", credit: "NASA Earth Observatory (public domain)" };
const ensoMap = { src: "/guides/rs-enso.png", alt: "NOAA world maps titled Warm Episode Relationships. December–February: Indonesia and northern Australia dry; southern Africa dry and warm; coastal Ecuador and Peru wet; U.S. Gulf Coast and northern Mexico wet and cool; northwestern North America and Canada warm; central Pacific wet and warm. June–August: Indonesia and eastern Australia dry; India dry; central Pacific wet.", credit: "NOAA Climate Prediction Center (public domain)" };
const orbits = { src: "/guides/rs-orbits.png", alt: "To-scale diagram of satellite orbits around Earth: ISS, Hubble and Iridium close to Earth; GPS, GLONASS, Galileo and BeiDou in medium Earth orbit with periods around 12 hours; the geostationary orbit at about 36,000 km altitude with a period of about 24 hours. Orbital speed scale shows about 25,000 km/h near Earth falling to about 11,000 km/h at geostationary orbit.", credit: "Cmglee, Geo Swan and Shaoqi Ye, Wikimedia Commons (CC BY-SA 3.0)" };

const SIGMA = 5.67e-8;
const WIEN = 2.898e-3;
const GM = 3.986e14;
const RE = 6371e3;

/** Keeling-style CO₂ chart: monthly values with a seasonal cycle and a dashed trend line. */
function co2Chart(y0: number, years: number, c0: number, rate: number, amp: number): string {
  const W = 410;
  const L = 50;
  const R = W - 24;
  const T = 14;
  const B = 200;
  const lo = Math.floor((c0 - amp - 2) / 5) * 5;
  const hi = Math.ceil((c0 + rate * years + amp + 2) / 5) * 5;
  const x = (t: number) => L + (t / years) * (R - L);
  const y = (c: number) => B - ((c - lo) / (hi - lo)) * (B - T);
  let b = "";
  const step = hi - lo > 40 ? 10 : 5;
  for (let c = lo; c <= hi; c += step) b += `<path d="M${L} ${y(c)}H${R}" stroke="currentColor" stroke-opacity="0.12"/>` + text(L - 5, y(c) + 4, String(c), "end");
  for (let k = 0; k <= years; k++) {
    b += `<path d="M${x(k)} ${T}V${B}" stroke="currentColor" stroke-opacity="${k % 2 ? 0.05 : 0.12}"/>`;
    if (k % 2 === 0 || years <= 6) b += text(x(k), B + 16, String(y0 + k));
  }
  const pts: string[] = [];
  for (let m = 0; m <= years * 12; m++) {
    const t = m / 12;
    // Northern Hemisphere cycle: maximum around May, minimum around September–October.
    const c = c0 + rate * t + amp * Math.cos(2 * Math.PI * (t - 0.37));
    pts.push(`${x(t).toFixed(1)} ${y(c).toFixed(1)}`);
  }
  b += `<path d="M${pts.join("L")}" fill="none" stroke="currentColor" stroke-width="1.8"/>`;
  b += `<path d="M${x(0)} ${y(c0)}L${x(years)} ${y(c0 + rate * years)}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  b += `<path d="M${L} ${B}H${R}M${L} ${B}V${T}" stroke="currentColor" stroke-width="1.4"/>`;
  b += `<text x="14" y="${(T + B) / 2}" transform="rotate(-90 14 ${(T + B) / 2})" text-anchor="middle" fill="currentColor" font-family="ui-sans-serif,system-ui,sans-serif" font-size="12">CO₂ (ppm)</text>`;
  return svgWrap(W, B + 40, b + text((L + R) / 2, B + 34, "Year (January 1)"));
}

export default defineBank({
  event: "remote-sensing",
  name: "Remote Sensing",
  blurb: "Climate change through satellite data (2027): sensors and radiation physics, orbits and resolution, the missions and their imagery, climate processes and Earth's energy balance.",
  topics: [
    { slug: "sensors", group: "Instruments & physics", label: "Active & passive sensors" },
    { slug: "atmosphere", group: "Instruments & physics", label: "Radiation in the atmosphere" },
    { slug: "spectra", group: "Instruments & physics", label: "Spectroscopy & spectral signatures" },
    { slug: "blackbody", group: "Instruments & physics", label: "Blackbody radiation", level: 2 },
    { slug: "orbits", group: "Instruments & physics", label: "Orbits" },
    { slug: "resolution", group: "Instruments & physics", label: "Resolution & image quality" },
    { slug: "missions", group: "Missions & imagery", label: "Missions & instruments" },
    { slug: "imagery", group: "Missions & imagery", label: "Interpreting images & data" },
    { slug: "ghg", group: "Climate processes", label: "Greenhouse gases & natural influences" },
    { slug: "enso", group: "Climate processes", label: "ENSO" },
    { slug: "cycles", group: "Climate processes", label: "Carbon & nitrogen cycles" },
    { slug: "impacts", group: "Climate processes", label: "Effects of climate change" },
    { slug: "balance", group: "Energy balance", label: "Equilibrium temperature", level: 2 },
    { slug: "feedbacks", group: "Energy balance", label: "Radiative forcing & feedbacks" },
  ],
  questions: [
    /* ---------------------- Sensors ---------------------- */
    mc("sensors", "A sensor that sends out its own energy and measures what returns is:", "Active", ["Passive", "Geostationary", "Hyperspectral"], "Radar and lidar are active; cameras and radiometers are passive."),
    mc("sensors", "Which is a passive sensor?", "A thermal-infrared radiometer", ["A radar altimeter", "A lidar", "A precipitation radar"], "It measures heat the surface emits on its own."),
    mc("sensors", "Why can radar image the surface through thick clouds?", "Microwaves pass through cloud droplets", ["Radar uses visible light", "Clouds reflect radar back to space", "Radar only works at night"], "Clouds are nearly transparent at centimeter wavelengths."),
    mc("sensors", "A key advantage of active sensors is that they:", "Work day or night", ["Need no power", "Always have finer resolution", "Measure color like the eye"], "They supply their own illumination."),
    mc("sensors", "LIDAR measures distance using:", "The round-trip time of laser pulses", ["The Doppler shift of sound", "Gravity changes", "Thermal emission"], "Distance = c × t / 2."),
    mc("sensors", "Doppler radar measures the motion of rain or wind using:", "The frequency shift of the returned signal", ["Its round-trip time only", "The brightness of the return", "Polarization alone"], "Motion toward the radar raises the frequency."),
    mc("sensors", "GRACE measures changes in water and ice mass by tracking:", "Tiny changes in the distance between two satellites as gravity varies", ["Radar echoes from ice", "Thermal emission from aquifers", "Laser reflections from the sea"], "More mass below pulls the leading satellite ahead first."),
    mc("sensors", "A satellite radar altimeter like JASON's measures:", "Sea surface height", ["Sea surface temperature", "Ocean color", "Salinity directly"], "Timing radar pulses to the sea surface, combined with precise orbit tracking."),
    mc("sensors", "A scatterometer is an active radar used mainly to measure:", "Wind speed and direction over the ocean", ["Ocean depth", "Atmospheric CO₂", "Cloud-top temperature"], "Wind roughens the sea surface, changing the radar backscatter."),
    mc("sensors", "A spectrometer splits incoming light into:", "Many wavelengths to measure a spectrum", ["Two polarizations", "Microwave pulses", "Sound waves"], "OCO-2 uses spectrometers to measure CO₂ absorption lines."),

    /* ---------------------- Atmosphere ---------------------- */
    mc("atmosphere", "The sky is blue because of:", "Rayleigh scattering by gas molecules", ["Mie scattering by dust", "Non-selective scattering by clouds", "Absorption by ozone"], "Rayleigh scattering ∝ 1/λ⁴, so blue scatters far more than red."),
    mc("atmosphere", "Clouds look white because:", "Their droplets scatter all visible wavelengths about equally (non-selective scattering)", ["They absorb blue light", "They emit white light", "Rayleigh scattering favors white"], "Drops are much larger than the wavelength of light."),
    mc("atmosphere", "Haze, smoke and other aerosols similar in size to the wavelength cause:", "Mie scattering", ["Rayleigh scattering", "Non-selective scattering", "Refraction only"], "Mie scattering is strongest in the forward direction."),
    mc("atmosphere", "Rayleigh scattering is proportional to:", "1/λ⁴", ["λ⁴", "1/λ", "λ²"], "Halving the wavelength increases scattering 16-fold."),
    mc("atmosphere", "An atmospheric window is:", "A wavelength range that passes through the atmosphere with little absorption", ["A hole in the ozone layer", "A gap between clouds", "A satellite's field of view"], "Thermal-IR sensors use the 8–14 µm window."),
    mc("atmosphere", "Which surface has the highest albedo?", "Fresh snow (≈ 0.8–0.9)", ["Ocean (≈ 0.06)", "Forest (≈ 0.1–0.15)", "Asphalt (≈ 0.05)"], "Snow reflects most visible light."),
    mc("atmosphere", "Earth's average albedo is about:", "0.30", ["0.06", "0.60", "0.90"], "About 30% of incoming sunlight is reflected."),
    mc("atmosphere", "The ozone layer absorbs mostly:", "Ultraviolet radiation", ["Infrared radiation", "Microwaves", "Visible red light"], "UV-B and UV-C are absorbed in the stratosphere."),
    mc("atmosphere", "The ocean appears dark in visible satellite images because its albedo is about:", "0.06", ["0.3", "0.6", "0.9"], "Water absorbs most sunlight, except near grazing angles (sunglint)."),

    /* ---------------------- Spectra ---------------------- */
    mc("spectra", "Which has the shortest wavelength?", "Ultraviolet", ["Infrared", "Microwave", "Visible red"], "Long to short: radio, microwave, IR, visible, UV, X-ray, gamma."),
    mc("spectra", "Visible light spans about:", "400–700 nm", ["10–100 nm", "1–10 µm", "1–10 mm"], "Violet ≈ 400 nm, red ≈ 700 nm."),
    mc("spectra", "Photon energy is related to wavelength by:", "E = hc/λ, so shorter wavelengths carry more energy", ["E = hλ/c", "E = λ/h", "E = mc²"], "UV photons can break chemical bonds; IR photons mostly make molecules vibrate."),
    mc("spectra", "A hot, dense object like a star's interior produces a(n):", "Continuous spectrum", ["Emission line spectrum", "Absorption line spectrum only", "No spectrum"], "Kirchhoff's laws."),
    mc("spectra", "Dark lines at specific wavelengths form when light passes through:", "A cooler gas that absorbs those wavelengths", ["A hot dense solid", "A vacuum", "A prism only"], "Each gas has its own pattern of lines, like a fingerprint."),
    mc("spectra", "Healthy green vegetation is very bright in the:", "Near-infrared", ["Red", "Blue", "Thermal infrared"], "Leaf cell structure scatters NIR strongly; chlorophyll absorbs red and blue."),
    mc("spectra", "NDVI equals:", "(NIR − Red) / (NIR + Red)", ["(Red − NIR) / (Red + NIR)", "NIR / Red", "(NIR + Red) / 2"], "It ranges from −1 to +1; dense vegetation is about 0.6–0.9."),
    mc("spectra", "Open water usually has an NDVI that is:", "Negative", ["About +0.8", "Exactly 1", "About +0.5"], "Water reflects more red than near-IR."),
    mc("spectra", "Snow and clouds are both bright in visible images. Which band best separates them?", "Shortwave infrared (~1.6 µm), where snow is dark but clouds stay bright", ["Blue", "Green", "Red"], "Ice absorbs strongly in the shortwave IR."),
    mc("spectra", "A drought-stressed crop field compared with a healthy one usually shows:", "Lower near-IR reflectance and higher red reflectance (lower NDVI)", ["Higher NDVI", "No change in any band", "Higher near-IR only"], "Stressed leaves lose chlorophyll and internal structure."),
    mc("spectra", "Greenhouse gases are detected from space by measuring:", "Absorption at their characteristic infrared wavelengths", ["Their color in visible light", "Their gravity", "Their radar echoes"], "OCO-2 measures CO₂ absorption near 1.6 and 2.06 µm."),
    mc("spectra", "A material's pattern of reflectance across wavelengths is its:", "Spectral signature", ["Albedo", "Ground sample distance", "Emissivity"], "Signatures let analysts tell vegetation, soil, water and snow apart."),

    /* ---------------------- Blackbody ---------------------- */
    mc("blackbody", "Wien's law says that a hotter object's peak emission is at a:", "Shorter wavelength", ["Longer wavelength", "Constant wavelength", "Microwave wavelength"], "λ_max = b/T."),
    mc("blackbody", "The Sun (~5,800 K) emits most strongly in the:", "Visible", ["Thermal infrared", "Microwave", "X-ray"], "Peak near 500 nm."),
    mc("blackbody", "Earth (~288 K) emits most strongly near:", "10 µm (thermal infrared)", ["500 nm (visible)", "1 cm (microwave)", "100 nm (UV)"], "λ = 2.898×10⁻³/288 ≈ 1.0×10⁻⁵ m."),
    mc("blackbody", "If an object's absolute temperature doubles, its emitted power per area:", "Increases 16 times", ["Doubles", "Quadruples", "Increases 8 times"], "F = σT⁴, and 2⁴ = 16."),
    mc("blackbody", "Why must blackbody formulas use kelvin?", "They depend on absolute temperature; Celsius would give wrong (even negative) results", ["Kelvin is more precise", "Celsius is not a temperature scale", "It's only a convention"], "Always convert: K = °C + 273.15."),
    mc("blackbody", "Emissivity (ε) is:", "The fraction of a perfect blackbody's emission an object actually emits", ["The fraction of light reflected", "The wavelength of peak emission", "The temperature of the surface"], "F = εσT⁴, with 0 ≤ ε ≤ 1."),
    mc("blackbody", "Why does the greenhouse effect work?", "Sunlight arrives mostly as visible light that passes through, but Earth emits infrared that greenhouse gases absorb", ["Greenhouse gases absorb visible sunlight", "Ozone traps visible light", "The atmosphere reflects all infrared from the Sun"], "Different temperatures → different peak wavelengths."),

    /* ---------------------- Orbits ---------------------- */
    mc("orbits", "Geostationary satellites orbit at an altitude of about:", "35,786 km", ["700 km", "20,200 km", "384,000 km"], "Their period matches Earth's rotation, so they stay over one spot on the equator."),
    mc("orbits", "Why are GOES weather satellites geostationary?", "To watch the same hemisphere continuously", ["To get the finest resolution", "To pass over the poles", "To keep the same sun angle on each pass"], "They image the Americas every few minutes."),
    mc("orbits", "A sun-synchronous orbit:", "Crosses the equator at the same local solar time on every pass", ["Stays over one point on Earth", "Orbits the Sun", "Has a 24-hour period"], "It gives consistent lighting for comparing images (Terra, Aqua, Suomi NPP)."),
    mc("orbits", "Most Earth-imaging satellites like Terra and Aqua are in:", "Low Earth, near-polar, sun-synchronous orbits", ["Geostationary orbit", "Medium Earth orbit", "Lunar orbit"], "About 700 km up."),
    mc("orbits", "GPS satellites are in:", "Medium Earth orbit (~20,200 km)", ["Low Earth orbit", "Geostationary orbit", "Sun-synchronous orbit"], "Their period is about 12 hours."),
    mc("orbits", "Kepler's third law says that:", "The square of the period is proportional to the cube of the orbit's semimajor axis", ["Orbits are perfect circles", "Speed is constant in an orbit", "Period is proportional to radius"], "P² ∝ a³, so higher orbits take much longer: ~90 minutes in LEO, ~24 hours at GEO."),
    mc("orbits", "As a satellite's altitude increases, its orbital speed:", "Decreases", ["Increases", "Stays the same", "Becomes zero"], "v = √(GM/r).", { figure: orbits }),
    mc("orbits", "In the diagram, about how long does a GPS satellite take to orbit Earth?", "About 12 hours", ["About 90 minutes", "About 24 hours", "About 1 week"], "GPS orbits are in medium Earth orbit at ~20,200 km.", { figure: orbits }),
    mc("orbits", "A satellite in low Earth orbit at ~700 km takes about how long per orbit?", "About 99 minutes", ["About 24 hours", "About 12 hours", "About 10 minutes"], "Period = 2π√(r³/GM) with r ≈ 7,071 km."),
    mc("orbits", "A geosynchronous orbit that is inclined to the equator traces what over a day?", "A figure-8 (analemma) north and south of a fixed longitude", ["A fixed point", "A full circle around Earth", "A straight line from pole to pole"], "Only a geostationary orbit (equatorial) stays fixed."),
    mc("orbits", "Polar orbits are useful because:", "Earth rotates beneath them, so they eventually cover the whole globe", ["They stay over the North Pole", "They never pass over the equator", "They are always geostationary"], "Each pass images a new strip."),

    /* ---------------------- Resolution ---------------------- */
    mc("resolution", "The ground size of one pixel is the:", "Spatial resolution (ground sample distance)", ["Spectral resolution", "Radiometric resolution", "Temporal resolution"], "GSD ≈ IFOV (radians) × altitude."),
    mc("resolution", "The number and width of a sensor's wavelength bands is its:", "Spectral resolution", ["Spatial resolution", "Radiometric resolution", "Swath"], "Multispectral = a few bands; hyperspectral = hundreds."),
    mc("resolution", "The number of brightness levels a sensor records (its bit depth) is its:", "Radiometric resolution", ["Spectral resolution", "Temporal resolution", "Field of view"], "An 8-bit sensor records 256 levels; 12-bit records 4,096."),
    mc("resolution", "How often a satellite re-images the same spot is its:", "Temporal resolution (revisit time)", ["Spatial resolution", "Spectral resolution", "IFOV"], "GOES: minutes. Landsat: 16 days."),
    mc("resolution", "Widening a sensor's swath usually:", "Shortens its revisit time", ["Improves its spatial resolution", "Increases its bit depth", "Narrows its bands"], "MODIS's ~2,330 km swath gives near-daily global coverage."),
    mc("resolution", "A hyperspectral sensor has:", "Hundreds of narrow, contiguous bands", ["One broad band", "A very wide swath", "Only thermal bands"], "PACE's Ocean Color Instrument is hyperspectral."),
    mc("resolution", "There is a trade-off between spatial resolution and:", "Swath width and revisit time", ["Radiometric resolution only", "The orbit's inclination only", "Color"], "Finer pixels usually mean a narrower swath."),
    mc("resolution", "IFOV is:", "The angle seen by a single detector element", ["The full width of the image", "The time between passes", "The number of bands"], "Multiply by altitude for the pixel size on the ground."),

    /* ---------------------- Missions ---------------------- */
    mc("missions", "Which mission measures column-averaged atmospheric CO₂?", "OCO-2", ["JASON-3", "GRACE-FO", "CloudSat"], "Orbiting Carbon Observatory-2."),
    mc("missions", "Which mission uses lidar to profile clouds and aerosols vertically?", "CALIPSO", ["CloudSat", "GOES", "OCO-2"], "Its CALIOP lidar makes 'curtain' images of altitude vs. distance."),
    mc("missions", "Which mission uses a cloud-profiling radar?", "CloudSat", ["CALIPSO", "PACE", "Aura"], "It flew with CALIPSO in the A-Train."),
    mc("missions", "Which mission measures global precipitation with a dual-frequency radar and a microwave imager?", "GPM", ["GOES", "JASON", "TROPOMI"], "Global Precipitation Measurement."),
    mc("missions", "Which mission measures sea level rise by radar altimetry?", "JASON (-3)", ["GRACE", "MODIS", "ECOSTRESS"], "It continues the TOPEX/Poseidon record since 1992."),
    mc("missions", "Which twin-satellite mission measures changes in ice sheets and groundwater through gravity?", "GRACE / GRACE-FO", ["CALIPSO / CloudSat", "Terra / Aqua", "GOES-East / GOES-West"], "Gravity Recovery and Climate Experiment."),
    mc("missions", "CERES measures:", "Radiative energy flux at the top of the atmosphere", ["Sea level", "Precipitation", "Trace gases"], "It flies on Terra, Aqua, Suomi NPP and NOAA-20."),
    mc("missions", "TROPOMI on Sentinel-5P maps:", "Trace gases such as NO₂, SO₂, CO and CH₄", ["Sea level", "Rainfall", "Land surface temperature only"], "It's a high-resolution UV–visible–shortwave-IR spectrometer."),
    mc("missions", "Which mission on the International Space Station measures land surface temperature and plant water stress?", "ECOSTRESS", ["ASTER", "OCO-2", "JASON"], "Plants under stress close stomata and warm up."),
    mc("missions", "Aura's instruments (OMI, MLS) focus on:", "Ozone and other trace gases", ["Sea level", "Vegetation", "Ice mass"], "Aura launched in 2004."),
    mc("missions", "MODIS flies on which satellites?", "Terra and Aqua", ["GOES-16 and GOES-18", "CALIPSO and CloudSat", "GRACE and GRACE-FO"], "36 spectral bands, ~2,330 km swath."),
    mc("missions", "PACE (launched 2024) measures:", "Ocean color, aerosols and clouds", ["Gravity", "Sea level only", "Precipitation radar returns"], "Plankton, Aerosol, Cloud, ocean Ecosystem."),
    mc("missions", "Suomi NPP's CrIS instrument is used for:", "Atmospheric temperature and moisture sounding", ["Sea level", "Ocean color", "Gravity"], "Cross-track Infrared Sounder."),
    mc("missions", "VIIRS, which makes the famous 'Black Marble' night-lights images, flies on:", "Suomi NPP (and the JPSS satellites)", ["GOES-16", "CloudSat", "GRACE"], "Its day/night band is extremely sensitive."),
    mc("missions", "ASTER, a high-resolution visible and thermal imager, flies on:", "Terra", ["Aqua", "Aura", "the ISS"], "A U.S.–Japan instrument."),
    mc("missions", "Which mission would you use to study wildfire smoke layers' altitude?", "CALIPSO", ["JASON", "GRACE", "OCO-2"], "Lidar profiles show smoke height."),
    mc("missions", "Which satellite constellation flew in formation as the 'A-Train'?", "Aqua, Aura, CALIPSO, CloudSat and OCO-2", ["GOES-East and GOES-West", "GRACE and GRACE-FO", "Landsat 8 and 9"], "Combining their views of the same scene minutes apart."),
    ms("missions", "Which missions measure greenhouse or trace gases? Select all that apply.", ["OCO-2", "TROPOMI", "Aura"], ["JASON-3", "GRACE-FO"], "JASON measures sea level; GRACE measures gravity."),

    /* ---------------------- Imagery ---------------------- */
    mc("imagery", "In a standard false-color image (NIR shown as red, red as green, green as blue), healthy vegetation appears:", "Bright red", ["Green", "Black", "Blue"], "Plants reflect NIR strongly."),
    mc("imagery", "In a thermal-infrared image using a grayscale where bright = warm, high cloud tops look:", "Dark, because they are cold", ["Bright, because they are warm", "Invisible", "Red"], "Many weather images invert the scale so cold clouds look white."),
    mc("imagery", "A CALIPSO 'curtain' image plots:", "Altitude versus distance along the ground track", ["Latitude versus longitude", "Temperature versus time", "Wavelength versus intensity"], "It shows clouds and aerosol layers stacked vertically."),
    mc("imagery", "The first thing to check when reading a satellite image is:", "The caption: sensor, bands, date and color-bar units", ["The image's file size", "The satellite's color", "The number of pixels"], "Color can mean very different things on different products."),
    mc("imagery", "A GOES water-vapor band image shows mostly:", "Moisture in the middle and upper troposphere", ["The ground surface", "Ocean color", "Sea level"], "The 6–7 µm band is absorbed by water vapor."),
    mc("imagery", "A GRACE map shows strong negative 'equivalent water height' trends over northern India and California's Central Valley. This indicates:", "Groundwater depletion", ["Heavy rainfall", "Rising sea level", "Growing glaciers"], "Pumping for irrigation removes mass."),
    mc("imagery", "A sea surface temperature anomaly map shows a band of +2 °C water along the equatorial eastern Pacific. This suggests:", "El Niño", ["La Niña", "Neutral ENSO", "A volcanic eruption"], "El Niño warms the eastern and central equatorial Pacific."),
    mc("imagery", "In the NASA diagram, what total percentage of incoming solar energy leaves Earth as thermal radiation to space?", "71%", ["59%", "12%", "29%"], "59% from the atmosphere + 12% through the atmospheric window = 71%. With 29% reflected, that balances 100% incoming.", { figure: budget }),
    mc("imagery", "In the NASA diagram, which process moves the most energy from the surface to the atmosphere?", "Evaporation (latent heat), 25%", ["Convection, 5%", "Thermal radiation absorbed, 5%", "Reflection, 12%"], "Latent heat is released when the water vapor condenses into clouds.", { figure: budget }),
    mc("imagery", "In the NASA diagram, the 12% of thermal radiation that escapes directly from the surface to space passes through the:", "Atmospheric window", ["Ozone layer", "Ionosphere", "Thermocline"], "Mostly the 8–14 µm band, where water vapor and CO₂ absorb little.", { figure: budget }),
    mc("imagery", "According to the NOAA warm-episode (El Niño) map, Indonesia and northern Australia in December–February tend to be:", "Dry", ["Wet", "Wet and cool", "Unaffected"], "The warm pool and rising air shift east, away from the western Pacific.", { figure: ensoMap }),
    mc("imagery", "According to the NOAA warm-episode map, the U.S. Gulf Coast in December–February tends to be:", "Wet and cool", ["Dry and warm", "Dry", "Warm"], "The subtropical jet strengthens and shifts over the southern U.S.", { figure: ensoMap }),
    mc("imagery", "On a MODIS true-color image, a gray-brown plume drifting from a dark scar in a forest is most likely:", "Wildfire smoke from a burn scar", ["Snow", "Fog", "A lake"], "MODIS fire products also flag thermal anomalies."),
    mc("imagery", "An ocean color image shows bright green swirls in the North Atlantic in spring. They are most likely:", "A phytoplankton bloom", ["Oil slicks", "Sea ice", "Cloud shadows"], "Chlorophyll changes the ocean's color."),
    mc("imagery", "Daily images of the same hurricane, every 5 minutes, most likely came from:", "GOES", ["JASON-3", "GRACE-FO", "OCO-2"], "Geostationary satellites provide rapid refresh."),

    /* ---------------------- GHG & natural influences ---------------------- */
    mc("ghg", "Why don't N₂ and O₂ absorb infrared radiation?", "Their vibrations don't change their dipole moment", ["They are too heavy", "They are too rare", "They only absorb microwaves"], "Molecules like CO₂, H₂O and CH₄ have IR-active vibrations."),
    mc("ghg", "Which gas is the strongest absorber of infrared radiation in Earth's atmosphere overall?", "Water vapor", ["CO₂", "Methane", "Ozone"], "But it acts as a feedback, since its amount depends on temperature."),
    mc("ghg", "Per kilogram over 100 years, methane's global warming potential is about:", "28–30 times that of CO₂", ["1 time", "265 times", "Thousands of times"], "N₂O is ~265+; CFCs are thousands."),
    mc("ghg", "The Keeling curve shows a yearly sawtooth because:", "Northern Hemisphere plants take up CO₂ in summer and release it in winter", ["Volcanoes erupt every year", "The ocean freezes every winter", "Factories shut down every summer"], "Most land plants are in the Northern Hemisphere."),
    mc("ghg", "At Mauna Loa, CO₂ is highest each year in about:", "May", ["September", "December", "January"], "It falls through the growing season to a minimum around September–October."),
    mc("ghg", "Atmospheric CO₂ when Keeling began measuring at Mauna Loa (1958) was about:", "315 ppm", ["280 ppm", "420 ppm", "180 ppm"], "Pre-industrial was ~280 ppm; today it's over 420 ppm."),
    mc("ghg", "A large volcanic eruption like Pinatubo (1991) caused:", "Short-term global cooling from sulfate aerosols", ["Long-term warming from CO₂", "No climate effect", "Warming from ash"], "About 0.5 °C cooling for 1–2 years."),
    mc("ghg", "Milankovitch cycles include eccentricity, obliquity (axial tilt) and precession, with periods of roughly:", "100,000, 41,000 and 26,000 years", ["11, 22 and 88 years", "1,000, 2,000 and 3,000 years", "1, 10 and 100 million years"], "They pace the ice ages."),
    mc("ghg", "The sunspot cycle changes total solar irradiance by about:", "0.1%", ["10%", "50%", "1%"], "Too small to explain recent warming."),
    mc("ghg", "Isotope evidence shows that the added CO₂ comes mostly from fossil fuels because:", "Fossil carbon is depleted in carbon-13 and has no carbon-14", ["It contains extra oxygen", "It's radioactive", "It's heavier than natural CO₂"], "Atmospheric δ¹³C and ¹⁴C have both dropped (the Suess effect)."),

    /* ---------------------- ENSO ---------------------- */
    mc("enso", "During El Niño, the trade winds:", "Weaken, and warm water shifts east", ["Strengthen", "Reverse permanently", "Stay the same"], "Upwelling off South America drops."),
    mc("enso", "During La Niña, the eastern equatorial Pacific is:", "Cooler than normal", ["Warmer than normal", "Unchanged", "Frozen"], "Stronger trade winds increase upwelling."),
    mc("enso", "El Niño years tend to bring:", "Fewer Atlantic hurricanes", ["More Atlantic hurricanes", "Drought in Peru", "Floods in Indonesia"], "Stronger wind shear over the Atlantic suppresses storms."),
    mc("enso", "The Southern Oscillation Index is based on the pressure difference between:", "Tahiti and Darwin", ["Hawaii and Japan", "Peru and Chile", "Iceland and the Azores"], "It turns strongly negative during El Niño."),
    mc("enso", "During El Niño, the thermocline in the eastern Pacific:", "Deepens (flattens across the basin)", ["Rises to the surface", "Disappears", "Stays the same"], "Less cold, nutrient-rich water reaches the surface."),
    mc("enso", "Which satellite measurements reveal an El Niño developing?", "Higher sea surface temperatures (MODIS) and a sea-level bulge (JASON)", ["Lower CO₂ (OCO-2)", "Ozone holes (Aura)", "Reduced gravity over Antarctica (GRACE)"], "Warm water expands, raising sea level."),
    mc("enso", "El Niño hurts Peru's anchovy fishery because:", "Upwelling of cold, nutrient-rich water weakens", ["The water gets too salty", "Hurricanes destroy the boats", "The fish migrate to Asia every year"], "Less nutrient supply means less plankton."),
    mc("enso", "ENSO events recur roughly every:", "2–7 years", ["Year", "11 years", "100 years"], "The cycle is irregular."),
    mc("enso", "In the normal (neutral) state, warm water piles up in the:", "Western Pacific near Indonesia", ["Eastern Pacific near Peru", "Atlantic", "Arctic"], "The trade winds push surface water west."),

    /* ---------------------- Cycles ---------------------- */
    mc("cycles", "About what share of human CO₂ emissions do the oceans absorb?", "About a quarter", ["Nearly all", "None", "About three-quarters"], "Land absorbs about another quarter; roughly half stays in the air."),
    mc("cycles", "Ocean uptake of CO₂ causes:", "Ocean acidification", ["Ocean warming", "Sea level fall", "Higher salinity"], "CO₂ + H₂O → H₂CO₃ → H⁺ + HCO₃⁻; surface pH has dropped about 0.1."),
    mc("cycles", "Nitrogen fixation converts:", "N₂ gas into ammonia or other usable forms", ["Nitrate into N₂", "Ammonia into nitrate", "Proteins into ammonia"], "By bacteria, lightning and the Haber–Bosch process."),
    mc("cycles", "Denitrification:", "Returns nitrogen to the air as N₂ (and some N₂O)", ["Adds nitrogen to soil from the air", "Converts ammonia to nitrate", "Makes proteins"], "It happens in low-oxygen soils and sediments."),
    mc("cycles", "Nitrification converts:", "Ammonia to nitrite and then nitrate", ["Nitrate to N₂", "N₂ to ammonia", "Nitrate to proteins"], "Done by soil bacteria."),
    mc("cycles", "NO₂ mapped by TROPOMI mainly traces:", "Combustion from traffic, power plants and industry", ["Plant growth", "Ocean upwelling", "Snowmelt"], "NO₂ dropped sharply during 2020 lockdowns."),
    mc("cycles", "N₂O matters for climate because it is:", "A long-lived greenhouse gas and ozone-depleting substance", ["A cooling aerosol", "Harmless", "The main cause of acid rain"], "Fertilizer use is its main human source."),
    mc("cycles", "Which processes remove CO₂ from the atmosphere?", "Photosynthesis and ocean uptake", ["Respiration and decay", "Fossil-fuel burning", "Wildfires"], "Respiration, decay, fires and combustion add CO₂."),

    /* ---------------------- Impacts ---------------------- */
    mc("impacts", "The two main causes of global sea level rise are:", "Thermal expansion of seawater and melting land ice", ["Melting sea ice and evaporation", "Rain and river runoff", "Tides and waves"], "Melting floating sea ice barely changes sea level."),
    mc("impacts", "Global mean sea level is currently rising at about:", "3–4 mm per year, and accelerating", ["3–4 cm per year", "0.1 mm per year", "Not at all"], "Measured by satellite altimetry since 1993."),
    mc("impacts", "Coral bleaching happens when:", "Heat stress makes corals expel their symbiotic algae", ["Corals grow too fast", "Seawater freezes", "Coral reefs are buried by sand"], "Prolonged marine heat waves can kill the coral."),
    mc("impacts", "A warmer atmosphere tends to make heavy downpours:", "More intense, because warm air holds about 7% more water vapor per °C", ["Less common", "Unchanged", "Only happen in winter"], "The Clausius–Clapeyron relation."),
    mc("impacts", "Satellite NDVI records over decades show many northern regions:", "Greening, with earlier springs", ["Browning everywhere", "No change", "Turning to desert"], "Longer growing seasons in the Arctic and boreal zones."),
    mc("impacts", "Why does melting Arctic sea ice not raise sea level much?", "Floating ice already displaces its own weight of water", ["It evaporates instead", "It's too thin", "It refreezes every year"], "Land ice (Greenland, Antarctica, glaciers) does raise sea level."),

    /* ---------------------- Balance ---------------------- */
    mc("balance", "In equilibrium, Earth absorbs sunlight over a ___ but emits infrared over a ___:", "Disk (πR²); sphere (4πR²)", ["Sphere; disk", "Sphere; sphere", "Disk; disk"], "That's where the factor of 4 comes from."),
    mc("balance", "Earth's equilibrium temperature without a greenhouse effect is about:", "255 K (−18 °C)", ["288 K (15 °C)", "273 K (0 °C)", "300 K (27 °C)"], "T = [S(1 − A)/(4σ)]^¼ with S = 1,361 W/m², A = 0.30."),
    mc("balance", "The difference between Earth's average surface temperature (~288 K) and its equilibrium temperature (~255 K) is due to:", "The greenhouse effect", ["Geothermal heat", "Albedo", "The ozone layer"], "About 33 K of warming."),
    mc("balance", "The solar constant at Earth is about:", "1,361 W/m²", ["340 W/m²", "100 W/m²", "5,800 W/m²"], "Averaged over the whole sphere, that's about 340 W/m²."),
    mc("balance", "If Earth's albedo increased, its equilibrium temperature would:", "Decrease", ["Increase", "Not change", "Double"], "Less sunlight is absorbed."),
    mc("balance", "Adding greenhouse gases warms the surface mainly by:", "Raising the altitude from which infrared escapes to space, where it is colder", ["Blocking incoming sunlight", "Increasing the solar constant", "Reflecting more sunlight"], "To emit the same energy, the whole column must warm."),
    mc("balance", "A simple one-layer atmosphere model makes the surface temperature larger than the no-atmosphere value by a factor of:", "2^¼ ≈ 1.19", ["2", "4", "√2 ≈ 1.41"], "255 K × 1.19 ≈ 303 K, an overestimate since the real atmosphere isn't a perfect absorber."),
    mc("balance", "Earth's energy imbalance measured by CERES and ocean floats is currently:", "About +1 W/m² (Earth is gaining energy)", ["Exactly zero", "About −10 W/m²", "About +100 W/m²"], "Most of the extra energy goes into the ocean."),
    tf("balance", "The equilibrium temperature formula uses the solar constant divided by 4 because only a quarter of Earth faces the Sun at any time.", false, "Half of Earth faces the Sun; the 4 comes from the ratio of the sphere's area (4πR²) to the intercepting disk's (πR²)."),

    /* ---------------------- Feedbacks ---------------------- */
    mc("feedbacks", "Doubling CO₂ causes a radiative forcing of about:", "+3.7 W/m²", ["+37 W/m²", "+0.37 W/m²", "−3.7 W/m²"], "ΔF ≈ 5.35 ln(C/C₀) = 5.35 ln 2."),
    mc("feedbacks", "The ice-albedo feedback is:", "Positive: melting ice exposes darker surfaces that absorb more sunlight", ["Negative: melting ice cools the planet", "Neutral", "Only active in the tropics"], "It's why the Arctic warms fastest."),
    mc("feedbacks", "The water vapor feedback is:", "Positive: warmer air holds more water vapor, a greenhouse gas", ["Negative: water vapor cools the planet", "Not a real feedback", "Only important on Mars"], "It roughly doubles the warming from CO₂ alone."),
    mc("feedbacks", "The most basic negative feedback in Earth's climate is:", "A warmer Earth emits more infrared (σT⁴)", ["Melting permafrost", "Water vapor increase", "Darker oceans"], "The Planck response."),
    mc("feedbacks", "Low, thick clouds tend to:", "Cool the planet by reflecting sunlight", ["Warm the planet by trapping heat", "Have no effect", "Increase the solar constant"], "High, thin cirrus tends to warm."),
    mc("feedbacks", "The biggest source of uncertainty in climate sensitivity is:", "Cloud feedbacks", ["The solar constant", "Stefan–Boltzmann constant", "Ocean salinity"], "Clouds both reflect sunlight and trap infrared."),
    mc("feedbacks", "Thawing permafrost is a positive feedback because:", "It releases CO₂ and methane from decomposing organic matter", ["It makes the ground brighter", "It absorbs CO₂", "It cools the Arctic"], "Permafrost holds about twice as much carbon as the atmosphere."),
    mc("feedbacks", "Positive radiative forcing means:", "More energy coming in than going out, so the planet warms", ["The planet cools", "The Sun is brighter", "No change"], "Measured in W/m² at the top of the atmosphere."),
    mc("feedbacks", "Aerosols from pollution mostly cause:", "Negative forcing (cooling) by reflecting sunlight and brightening clouds", ["Strong warming", "No effect", "Ozone depletion only"], "They have masked part of greenhouse warming."),
  ],
  generators: [
    gen("blackbody", "wien", "Wien's law", (rand) => {
      const objs: [string, number][] = [["the Sun's photosphere", 5778], ["Earth's surface", 288], ["a forest fire", 1100], ["flowing lava", 1400], ["the star Sirius", 9940], ["a person's skin", 306], ["Venus's surface", 737], ["an Antarctic ice sheet", 240], ["a cloud top", 220]];
      const [name, T] = pick(rand, objs);
      const lam = WIEN / T;
      if (rand() < 0.6) return { prompt: `At what wavelength does ${name} (about ${T} K) emit most strongly?`, value: lam * 1e6, unit: "µm", distractors: [(WIEN * T) / 1e3, lam * 1e9, WIEN / (T + 273) * 1e6 * 1.4], explanation: `λ_max = b/T = 2.898×10⁻³ m·K ÷ ${T} K = ${sigfig(lam, 3)} m = ${sigfig(lam * 1e6, 3)} µm.` };
      const um = round(lam * 1e6, lam * 1e6 < 1 ? 2 : 1);
      const Tc = WIEN / (um * 1e-6);
      return { prompt: `A thermal sensor finds that a surface's emission peaks at ${um} µm. What is its temperature?`, value: Tc, unit: "K", distractors: [Tc - 273.15 > 0 ? Tc - 273.15 : Tc * 2, WIEN / (um * 1e-9), Tc / 1000], explanation: `T = b/λ = 2.898×10⁻³ ÷ ${um}×10⁻⁶ m = ${sigfig(Tc, 3)} K.` };
    }),
    gen("blackbody", "stefan", "Stefan–Boltzmann law", (rand) => {
      const mode = int(rand, 0, 2);
      if (mode === 0) {
        const T = pick(rand, [250, 273, 288, 300, 320, 600, 1000]);
        const e = pick(rand, [1, 1, 0.98, 0.95, 0.9, 0.8]);
        const F = e * SIGMA * T ** 4;
        return { prompt: `What power per square meter does a surface at ${T} K emit if its emissivity is ${e}?`, value: F, unit: "W/m²", distractors: [e * SIGMA * (T - 273) ** 4 || F / 10, SIGMA * T ** 4 * (e === 1 ? 2 : 1 / e), e * SIGMA * T ** 2], explanation: `F = εσT⁴ = ${e} × 5.67×10⁻⁸ × ${T}⁴ = ${sigfig(F, 3)} W/m².` };
      }
      if (mode === 1) {
        const T1 = pick(rand, [250, 280, 288, 300]);
        const dT = pick(rand, [2, 5, 10, 20, 50]);
        const r = ((T1 + dT) / T1) ** 4;
        return { prompt: `A surface warms from ${T1} K to ${T1 + dT} K. By what factor does its emitted power increase?`, value: r, tol: 0.003, format: (x) => sigfig(x, 4), distractors: [(T1 + dT) / T1, ((T1 + dT) / T1) ** 2, 1 + (4 * dT) / T1 + 0.05], explanation: `F ∝ T⁴, so the ratio is (${T1 + dT}/${T1})⁴ = ${sigfig(r, 4)}.` };
      }
      const F = pick(rand, [150, 240, 300, 390, 450, 500]);
      const T = (F / SIGMA) ** 0.25;
      return { prompt: `A satellite measures ${F} W/m² of outgoing infrared from a region. Treating it as a blackbody, what is its brightness temperature?`, value: T, unit: "K", distractors: [((2 * F) / SIGMA) ** 0.25, T - 273.15, (F / SIGMA / 4) ** 0.25], explanation: `T = (F/σ)^¼ = (${F} ÷ 5.67×10⁻⁸)^¼ = ${sigfig(T, 3)} K.` };
    }),
    gen("spectra", "photon", "Photon energy", (rand) => {
      const opts: [string, number][] = [["ultraviolet light at 300 nm", 300e-9], ["green light at 550 nm", 550e-9], ["red light at 700 nm", 700e-9], ["near-infrared light at 860 nm", 860e-9], ["thermal infrared at 10 µm", 10e-6], ["a 5.6 cm (C-band) radar wave", 0.056]];
      const [name, lam] = pick(rand, opts);
      const E = (6.626e-34 * 3.0e8) / lam;
      const eV = rand() < 0.5;
      return { prompt: `What is the energy of one photon of ${name}? (h = 6.626×10⁻³⁴ J·s, c = 3.00×10⁸ m/s${eV ? ", 1 eV = 1.602×10⁻¹⁹ J" : ""})`, value: eV ? E / 1.602e-19 : E, unit: eV ? "eV" : "J", distractors: eV ? [(6.626e-34 * lam) / 3e8 / 1.602e-19 || 1, E / 1.602e-19 * 1000, (6.626e-34 * 3e8) / (lam * 1e9) / 1.602e-19] : [6.626e-34 / lam, E * 1e9, (6.626e-34 * 3e8) / (lam * 1e9)], explanation: `E = hc/λ = (6.626×10⁻³⁴)(3.00×10⁸) ÷ ${sigfig(lam, 3)} m = ${sigfig(E, 3)} J${eV ? ` = ${sigfig(E / 1.602e-19, 3)} eV` : ""}.` };
    }),
    gen("balance", "eqtemp", "Equilibrium temperature", (rand) => {
      const bodies: [string, number, number[]][] = [["Earth", 1361, [0.25, 0.3, 0.35, 0.4]], ["Mars", 586, [0.25]], ["Venus", 2601, [0.76]], ["the Moon", 1361, [0.12]]];
      const mode = int(rand, 0, 2);
      if (mode === 2) {
        const d = pick(rand, [0.5, 0.72, 1.5, 2, 5.2]);
        const A = pick(rand, [0.1, 0.3, 0.5]);
        const S = 1361 / (d * d);
        const T = ((S * (1 - A)) / (4 * SIGMA)) ** 0.25;
        return { prompt: `A planet orbits ${d} AU from the Sun (S at Earth = 1,361 W/m²) and has albedo ${A}. What is its equilibrium temperature?`, value: T, unit: "K", distractors: [((1361 * d * (1 - A)) / (4 * SIGMA)) ** 0.25, ((S * (1 - A)) / SIGMA) ** 0.25, ((S * A) / (4 * SIGMA)) ** 0.25], explanation: `S = 1,361/${d}² = ${sigfig(S, 4)} W/m². T = [S(1 − A)/(4σ)]^¼ = [${sigfig(S, 4)} × ${1 - A} / (4 × 5.67×10⁻⁸)]^¼ = ${sigfig(T, 3)} K.` };
      }
      const [name, S, As] = pick(rand, bodies);
      const A = pick(rand, As);
      const T = ((S * (1 - A)) / (4 * SIGMA)) ** 0.25;
      if (mode === 0) return { prompt: `${name.charAt(0).toUpperCase() + name.slice(1)} receives ${S.toLocaleString("en-US")} W/m² of sunlight and has an albedo of ${A}. What is its equilibrium (no-greenhouse) temperature?`, value: T, unit: "K", distractors: [((S * (1 - A)) / SIGMA) ** 0.25, ((S * A) / (4 * SIGMA)) ** 0.25, ((S * (1 - A)) / (2 * SIGMA)) ** 0.25], explanation: `T = [S(1 − A)/(4σ)]^¼ = [${S} × ${round(1 - A, 2)} / (4 × 5.67×10⁻⁸)]^¼ = ${sigfig(T, 3)} K (${signed(T - 273.15, 3)} °C).` };
      const Ts = T * 2 ** 0.25;
      return { prompt: `Using a one-layer greenhouse model (surface temperature = 2^¼ × equilibrium temperature), what surface temperature does a planet like Earth reach with S = 1,361 W/m² and albedo ${A}?`, value: ((1361 * (1 - A)) / (4 * SIGMA)) ** 0.25 * 2 ** 0.25, unit: "K", distractors: [((1361 * (1 - A)) / (4 * SIGMA)) ** 0.25, ((1361 * (1 - A)) / (4 * SIGMA)) ** 0.25 * 2, ((1361 * (1 - A)) / (4 * SIGMA)) ** 0.25 * Math.SQRT2], explanation: `T_e = [1,361 × ${round(1 - A, 2)} / (4σ)]^¼ = ${sigfig(((1361 * (1 - A)) / (4 * SIGMA)) ** 0.25, 3)} K; × 2^¼ (1.189) = ${sigfig(((1361 * (1 - A)) / (4 * SIGMA)) ** 0.25 * 2 ** 0.25, 3)} K.${name === "Earth" && Ts ? "" : ""}` };
    }),
    gen("spectra", "ndvi", "NDVI", (rand) => {
      const surfaces: [string, number, number][] = [["dense forest", 0.45, 0.04], ["healthy cropland", 0.5, 0.06], ["dry grassland", 0.3, 0.15], ["bare soil", 0.3, 0.22], ["a lake", 0.02, 0.05], ["fresh snow", 0.8, 0.85], ["a city", 0.2, 0.16]];
      if (rand() < 0.6) {
        const [, nirB, redB] = pick(rand, surfaces);
        const nir = round(Math.max(0.01, nirB * (0.85 + rand() * 0.3)), 2);
        const red = round(Math.max(0.01, redB * (0.85 + rand() * 0.3)), 2);
        const v = (nir - red) / (nir + red);
        if (Math.abs(v) < 0.02) return { prompt: `A pixel reflects ${nir} in the near-infrared and ${red} in the red. What is its NDVI?`, value: v, tol: 0.05, format: (x) => signed(x, 2), distractors: [0.5, -0.5, nir / red], explanation: `NDVI = (${nir} − ${red})/(${nir} + ${red}) ≈ ${signed(v, 2)}.` };
        return { prompt: `A pixel's reflectance is ${nir} in the near-infrared and ${red} in the red band. What is its NDVI?`, value: v, tol: 0.02, format: (x) => signed(x, 3), distractors: [-v, nir / red, (nir - red) / 2], explanation: `NDVI = (NIR − Red)/(NIR + Red) = (${nir} − ${red})/(${nir} + ${red}) = ${signed(v, 3)}.${v > 0.5 ? " High values mean dense, healthy vegetation." : v < 0 ? " Negative values usually mean water." : ""}` };
      }
      const picks = shuffle(surfaces.filter((s) => s[0] !== "fresh snow" && s[0] !== "a city"), rand).slice(0, 4);
      const rows = picks.map(([, n, r], i) => [`Pixel ${"ABCD"[i]}`, n, r]);
      const ndvi = picks.map(([, n, r]) => (n - r) / (n + r));
      const askVeg = rand() < 0.6;
      const k = askVeg ? ndvi.indexOf(Math.max(...ndvi)) : ndvi.indexOf(Math.min(...ndvi));
      return {
        prompt: `Which pixel is most likely ${askVeg ? "dense, healthy vegetation" : "open water"}?`,
        table: { head: ["Pixel", "NIR reflectance", "Red reflectance"], rows },
        answer: `Pixel ${"ABCD"[k]}`,
        distractors: [0, 1, 2, 3].filter((i) => i !== k).map((i) => `Pixel ${"ABCD"[i]}`),
        explanation: `NDVI: ${picks.map((_, i) => `${"ABCD"[i]} = ${signed(ndvi[i]!, 2)}`).join(", ")}. ${askVeg ? "Vegetation has the highest NDVI (bright NIR, dark red)." : "Water has a negative NDVI (it reflects more red than NIR)."}`,
      };
    }),
    gen("resolution", "gsd", "Ground sample distance & swath", (rand) => {
      const h = pick(rand, [400, 438, 705, 824, 1000]);
      if (rand() < 0.55) {
        const ifov = pick(rand, [0.02, 0.05, 0.1, 0.25, 0.4, 1.4]);
        const gsd = ifov * 1e-3 * h * 1e3;
        return { prompt: `A sensor with an IFOV of ${ifov} mrad orbits at ${h} km. What is its ground sample distance (pixel size at nadir)?`, value: gsd, unit: "m", distractors: [ifov * h, gsd * 1000, ifov * 1e-6 * h * 1e3], explanation: `GSD ≈ IFOV × altitude = ${ifov}×10⁻³ rad × ${h}×10³ m = ${sigfig(gsd, 3)} m.` };
      }
      const gsd = pick(rand, [10, 30, 60, 250, 375, 500, 1000]);
      const px = pick(rand, [1000, 2048, 3200, 6400]);
      const sw = (gsd * px) / 1000;
      return { prompt: `A push-broom imager has ${px.toLocaleString("en-US")} detectors across-track, each seeing ${gsd} m on the ground. About how wide is its swath?`, value: sw, unit: "km", distractors: [gsd * px, sw / 2, (gsd / px) * 1000], explanation: `Swath ≈ pixels × GSD = ${px} × ${gsd} m = ${sigfig(gsd * px, 3)} m = ${sigfig(sw, 3)} km.` };
    }),
    gen("orbits", "period", "Orbital period & speed", (rand) => {
      const sats: [string, number][] = [["the ISS", 420], ["Terra", 705], ["Suomi NPP", 824], ["JASON-3", 1336], ["a GPS satellite", 20200], ["a geostationary GOES satellite", 35786], ["CALIPSO", 705], ["a satellite", 550]];
      const [name, hkm] = pick(rand, sats);
      const r = RE + hkm * 1e3;
      const P = 2 * Math.PI * Math.sqrt(r ** 3 / GM);
      const v = Math.sqrt(GM / r);
      if (rand() < 0.6) {
        const hours = hkm > 5000;
        return { prompt: `${name.charAt(0).toUpperCase() + name.slice(1)} orbits about ${hkm.toLocaleString("en-US")} km above Earth's surface. What is its orbital period? (GM = 3.986×10¹⁴ m³/s², Earth radius 6,371 km)`, value: hours ? P / 3600 : P / 60, unit: hours ? "hours" : "minutes", distractors: hours ? [(2 * Math.PI * Math.sqrt((hkm * 1e3) ** 3 / GM)) / 3600, P / 3600 / 2, 24 * (r / (RE + 35786e3))] : [(2 * Math.PI * Math.sqrt((hkm * 1e3) ** 3 / GM)) / 60, P / 3600, P / 60 / 2], explanation: `r = 6,371 + ${hkm} = ${sigfig(r / 1e3, 5)} km. T = 2π√(r³/GM) = ${sigfig(P, 4)} s = ${hours ? `${sigfig(P / 3600, 3)} hours` : `${sigfig(P / 60, 3)} minutes`}. Remember to add Earth's radius.` };
      }
      return { prompt: `What is the orbital speed of ${name} at about ${hkm.toLocaleString("en-US")} km altitude? (GM = 3.986×10¹⁴ m³/s², Earth radius 6,371 km)`, value: v / 1000, unit: "km/s", distractors: [Math.sqrt(GM / (hkm * 1e3)) / 1000, Math.sqrt((2 * GM) / r) / 1000, v / 1000 / 2], explanation: `v = √(GM/r) = √(3.986×10¹⁴ ÷ ${sigfig(r, 4)} m) = ${sigfig(v, 4)} m/s = ${sigfig(v / 1000, 3)} km/s.` };
    }),
    gen("sensors", "lidar", "Lidar & radar ranging", (rand) => {
      const c = 3.0e8;
      if (rand() < 0.5) {
        const hkm = pick(rand, [600, 705, 1336, 400]);
        const t = (2 * hkm * 1e3) / c;
        return { prompt: `A ${hkm === 1336 ? "radar altimeter" : "lidar"} pulse from a satellite returns from the surface ${sigfig(t * 1e3, 4)} ms after it was sent. How far away is the surface?`, value: hkm, unit: "km", tol: 0.01, distractors: [2 * hkm, hkm / 2, hkm * 1e3], explanation: `Distance = c × t / 2 = 3.00×10⁸ × ${sigfig(t, 4)} s ÷ 2 = ${sigfig((c * t) / 2, 4)} m ≈ ${hkm} km. Divide by 2: the pulse travels down and back.` };
      }
      const cloud = pick(rand, [1.5, 2, 4, 8, 10, 12, 15]);
      const dt = (2 * cloud * 1e3) / c;
      return { prompt: `A lidar pulse's echo from a cloud top arrives ${sigfig(dt * 1e6, 3)} µs before its echo from the ground. How high is the cloud top?`, value: cloud, unit: "km", tol: 0.01, distractors: [2 * cloud, cloud / 2, cloud * 3.3], explanation: `Height = c × Δt / 2 = 3.00×10⁸ × ${sigfig(dt, 3)} s ÷ 2 = ${sigfig((c * dt) / 2, 3)} m = ${cloud} km.` };
    }),
    gen("resolution", "bits", "Radiometric resolution & data volume", (rand) => {
      if (rand() < 0.5) {
        const bits = pick(rand, [6, 8, 10, 11, 12, 14, 16]);
        return { prompt: `A sensor records each pixel with ${bits} bits. How many brightness levels can it distinguish?`, value: 2 ** bits, tol: 0.001, format: (x) => x.toLocaleString("en-US"), distractors: [2 * bits, bits ** 2, 2 ** (bits - 1)], explanation: `Levels = 2^${bits} = ${(2 ** bits).toLocaleString("en-US")} (from 0 to ${(2 ** bits - 1).toLocaleString("en-US")}).` };
      }
      const side = pick(rand, [1000, 2000, 4000, 7000]);
      const bands = pick(rand, [3, 4, 7, 11, 36]);
      const bits = pick(rand, [8, 12, 16]);
      const MB = (side * side * bands * bits) / 8 / 1e6;
      return { prompt: `A satellite scene is ${side.toLocaleString("en-US")} × ${side.toLocaleString("en-US")} pixels with ${bands} bands at ${bits} bits per pixel. How many megabytes is it, uncompressed? (1 MB = 10⁶ bytes)`, value: MB, unit: "MB", distractors: [MB * 8, (side * side * bits) / 8 / 1e6, (side * bands * bits) / 8 / 1e6 * 1000], explanation: `Bits = ${side}² × ${bands} × ${bits} = ${sigfig(side * side * bands * bits, 3)}; ÷ 8 = ${sigfig(MB * 1e6, 3)} bytes = ${sigfig(MB, 3)} MB.` };
    }),
    gen("feedbacks", "forcing", "CO₂ radiative forcing", (rand) => {
      const C0 = pick(rand, [280, 315, 350]);
      const C = pick(rand, [400, 420, 450, 560, 700, 840].filter((x) => x > C0));
      const dF = 5.35 * Math.log(C / C0);
      if (rand() < 0.55) return { prompt: `Using ΔF = 5.35 ln(C/C₀) W/m², what is the radiative forcing from CO₂ rising from ${C0} to ${C} ppm?`, value: dF, unit: "W/m²", distractors: [5.35 * Math.log10(C / C0), 5.35 * (C / C0), 5.35 * Math.log(C - C0)], explanation: `ΔF = 5.35 × ln(${C}/${C0}) = 5.35 × ${sigfig(Math.log(C / C0), 3)} = ${sigfig(dF, 3)} W/m².` };
      const lam = pick(rand, [0.5, 0.8, 1.0]);
      return { prompt: `CO₂ rises from ${C0} to ${C} ppm. Using ΔF = 5.35 ln(C/C₀) and a climate sensitivity of ${lam} K per W/m², what is the eventual equilibrium warming?`, value: lam * dF, unit: "K", distractors: [dF, lam * 5.35 * Math.log10(C / C0), dF / lam], explanation: `ΔF = 5.35 ln(${C}/${C0}) = ${sigfig(dF, 3)} W/m²; ΔT = λΔF = ${lam} × ${sigfig(dF, 3)} = ${sigfig(lam * dF, 3)} K.` };
    }, 2),
    gen("ghg", "co2trend", "Read a CO₂ record", (rand) => {
      const y0 = pick(rand, [2000, 2004, 2008, 2012, 2016]);
      const years = pick(rand, [6, 8, 10]);
      const rate = pick(rand, [1.8, 2, 2.2, 2.4, 2.5]);
      const c0 = round(369 + (y0 - 2000) * 2.1, 0);
      const amp = 3;
      const askRate = rand() < 0.7;
      const end = c0 + rate * years;
      return {
        prompt: askRate ? `The graph shows monthly CO₂ at a remote observatory, with the dashed line showing the seasonally adjusted trend. What was the average growth rate from ${y0} to ${y0 + years}?` : `The graph shows monthly CO₂ at a remote observatory. About how large is the seasonal swing (highest to lowest within a year)?`,
        figure: { svg: co2Chart(y0, years, c0, rate, amp), alt: `Line graph of CO₂ from ${y0} to ${y0 + years}: a sawtooth rising from about ${c0} ppm to about ${round(end, 0)} ppm, with each year peaking around May and dipping around September, a swing of about ${2 * amp} ppm. A dashed trend line runs from ${c0} to ${round(end, 0)} ppm.` },
        value: askRate ? rate : 2 * amp,
        unit: askRate ? "ppm/yr" : "ppm",
        tol: askRate ? 0.1 : 0.2,
        distractors: askRate ? [rate * years, (end - c0) / (years * 12), rate + 1.2] : [amp, 2 * amp * years, 20],
        explanation: askRate ? `Read the dashed trend: about ${c0} ppm in ${y0} and ${round(end, 0)} ppm in ${y0 + years}. Rate = ${round(end - c0, 0)} ÷ ${years} ≈ ${rate} ppm per year.` : `Each year the curve rises to a peak around May and falls to a minimum around September–October, a swing of about ${2 * amp} ppm, from Northern Hemisphere plant growth.`,
      };
    }),
    gen("ghg", "gwp", "CO₂-equivalent emissions", (rand) => {
      const gases: [string, number][] = [["methane (CH₄)", 28], ["nitrous oxide (N₂O)", 265], ["HFC-134a", 1300], ["sulfur hexafluoride (SF₆)", 23500]];
      const [g, gwp] = pick(rand, gases);
      const t = pick(rand, [2, 5, 12, 40, 150]);
      return { prompt: `A facility leaks ${t} tonnes of ${g}, which has a 100-year global warming potential of ${gwp.toLocaleString("en-US")}. What is that in tonnes of CO₂-equivalent?`, value: t * gwp, unit: "t CO₂e", distractors: [t / gwp, gwp, t * gwp * 10], explanation: `CO₂e = mass × GWP = ${t} × ${gwp.toLocaleString("en-US")} = ${(t * gwp).toLocaleString("en-US")} t CO₂e.` };
    }),
    gen("balance", "absorbed", "Absorbed solar flux", (rand) => {
      const A = pick(rand, [0.25, 0.28, 0.29, 0.3, 0.32, 0.35]);
      const S = pick(rand, [1361, 1361, 1365, 1361]);
      const f = (S * (1 - A)) / 4;
      if (rand() < 0.5) return { prompt: `With a solar constant of ${S} W/m² and an albedo of ${A}, how much solar power is absorbed per square meter of Earth's surface, averaged over the whole globe?`, value: f, unit: "W/m²", distractors: [S * (1 - A), (S * A) / 4, (S * (1 - A)) / 2], explanation: `Absorbed = S(1 − A)/4 = ${S} × ${round(1 - A, 2)} ÷ 4 = ${sigfig(f, 3)} W/m². The ÷4 spreads the intercepted disk over the sphere.` };
      const dA = pick(rand, [0.01, 0.02, 0.05]);
      const df = (S * dA) / 4;
      return { prompt: `If Earth's albedo dropped from ${A} to ${round(A - dA, 2)} (S = ${S} W/m²), by how much would the globally averaged absorbed sunlight increase?`, value: df, unit: "W/m²", distractors: [S * dA, df * 2, (S * (1 - dA)) / 4], explanation: `ΔF = S × ΔA / 4 = ${S} × ${dA} ÷ 4 = ${sigfig(df, 3)} W/m². Compare: doubling CO₂ is ~3.7 W/m².` };
    }),
  ],
});
