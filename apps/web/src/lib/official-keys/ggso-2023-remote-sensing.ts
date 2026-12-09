import { parseKey } from "@sciolyguide/qbank";

/** Golden Gate Invitational (GGSO), February 11, 2023 — Remote Sensing (climate change processes). */
export default parseKey(
  {
    test: "d-1cZ6YlRohbTDlJ9F",
    minutes: 50,
    note: "Labels follow the packet: P3.1c is Problem 3, question 1(c). For the Roman-numeral picks in Problem 5, type the numeral or the name. Explanations and derivations are self-marked against the key's rubric. Problem 3's parts add to 22 points though its header says 21, so this sheet totals 151.",
  },
  `
## Multiple choice (2 points each)
1 C 2pt
2 C 2pt
3 D 2pt
4 D 2pt
5 A 2pt
6 B 2pt
7 C 2pt
8 C 2pt
9 C 2pt
10 B 2pt
11 A 2pt
12 A 2pt
13 D 2pt
14 C 2pt
15 B 2pt
16 A 2pt
17 C 2pt
18 B 2pt
19 A 2pt
20 D 2pt
21 D 2pt
22 A 2pt
23 C 2pt
24 C 2pt
25 D 2pt

## Problem 1: Clouds and the climate
P1.1a fr 3pt | Positive; clouds warm via the longwave budget. Cloud tops are colder than the surface, so they radiate less longwave to space than the surface would; all-sky longwave flux exceeds clear-sky, so longwave CRE is positive. // 1 pt sign, 2 pts reasoning
P1.1b fr 3pt | Negative; clouds cool via the shortwave budget. Clouds are more reflective than the surface, so all-sky absorbed shortwave is less than clear-sky and shortwave CRE is negative. // 1 pt sign, 2 pts reasoning
P1.1c fr 3pt | Warmer climate → more cloud formation → CRE grows in magnitude (more negative) → cools the climate. A negative feedback. // 2 pts mechanism, 1 pt negative feedback
P1.1d fr 3pt | The feedback depends on how cloud amount and radiative properties change with warming, and different clouds respond differently. High clouds mainly affect longwave, low clouds mainly shortwave, so changes in each can offset and the sign depends on their relative changes. // 1 pt general statement, 2 pts high vs low cloud detail
P1.2a text | Clouds and the Earth's Radiant Energy System | Clouds and Earth's Radiant Energy System
P1.2b fr 2pt | There are generally more clouds over the ocean (1). The ocean is dark, so reflective low clouds exert a strong negative shortwave forcing by keeping sunlight from being absorbed (1).

## Problem 2: Energy balance models
P2.1a fr 2pt | E_absorbed = πR²S(1 − α) // 1 pt partial for S(1 − α)
P2.1b fr 2pt | E_outgoing = 4πR²σT⁴
P2.2a fr | ε ranges from 0 to 1
P2.2b fr 3pt | T increases as ε decreases (1), since smaller ε means a stronger greenhouse effect. As ε → 0, T → infinity (1). ε = 1 is the same as no greenhouse effect (1).
P2.2c num 3pt | 0.613 // set πR²S(1 − α) = 4πR²εσT⁴ (1), solve ε = S(1 − α)/(4σT⁴) (1), ε = 0.613 (1)
P2.3a fr | Absorbed energy equals outgoing energy, so there is no imbalance to change the temperature.
P2.3b fr 5pt | 1 and 3 are stable, 2 is unstable (1 pt each). Around 1 and 3 a small cooling gives a net energy gain and a small warming a net loss, damping the perturbation (1). Around 2 the imbalance amplifies the perturbation (1).

## Problem 3: Radar
P3.1a fr 2pt | Radio Detection and Ranging (1); wavelength about 1 to 10 cm (1)
P3.1b fr 2pt | It measures the phase shift (or Doppler frequency) of the backscattered radio waves (1), which changes with the target's radial velocity (1).
P3.1c fr 6pt | Δφ = (2d/λ)·2π = 4πd/λ (3; 1 for noting the distance is 2d). Differentiating, dΔφ/dt = (4π/λ)v_rad, so v_rad = (λ/4π)·dΔφ/dt (2).
P3.1d.1 B o3 // radial velocity plot 1 matches wind field b
P3.1d.2 C o3 // plot 2 matches wind field c
P3.1d.3 A o3 // plot 3 matches wind field a
P3.1e fr 2pt | One radar measures only the radial component of the velocity; reconstructing the horizontal wind field needs several radars at different locations.
P3.2a.A text | Eye
P3.2a.B text | Freezing line | freezing level
P3.2b.i fr 2pt | The model shows a low bias in precipitation both behind and ahead of the warm front.
P3.2b.ii fr 3pt | A parameterization is a mathematical representation of processes that can't be explicitly simulated (1), e.g. precipitation and cloud formation, which happen at sub-grid scales (1). It may not capture the process's effects accurately since it doesn't simulate the physics directly (1).

## Problem 4: Electromagnetic radiation
P4.1 num 3pt | 0.8 | 8e-10 // extra round-trip distance 24 cm (1); c = 3.0 × 10⁸ m/s (1); δt = 8.0 × 10⁻¹⁰ s = 0.80 ns (1). Answer in ns or s.
P4.2 fr 4pt | Duluth (20 − 3)/20 = 0.85, Cloquet (40 − 30)/40 = 0.25, Moorhead (50 − 18)/50 = 0.64 (1 each). Fresh snow has albedo near 0.9, closest to Duluth (1).
P4.3a fr 3pt | For hν ≪ k_BT, exp(hν/k_BT) − 1 ≈ hν/k_BT (1), so B(ν,T) ≈ 2k_BTν²/c² (2).
P4.3b fr 2pt | From (a), B ∝ ν² at low frequency, so spectral radiance increases with frequency. (Positive at low ν, negative at high ν is also accepted.)
P4.3c fr 2pt | As ν → ∞ the exponential decay beats the ν³ growth, so B → 0 (1), matching experiments showing radiance falling to 0 at very high frequency (1).
P4.3d fr 2pt | Classical theory (Rayleigh–Jeans) predicts radiance → ∞ as ν → ∞ (1), but real Planck curves peak at one wavelength and fall to 0 at both tails (1).
P4.3e fr 2pt | Yes. Lower blackbody temperature shifts the peak to longer wavelength (1), so Earth, much cooler, peaks at a much longer wavelength than the Sun (1).

## Problem 5: A picture is worth a thousand words
P5.1a text 2pt | CALIPSO | III
P5.1b text 2pt | Tropospheric aerosols | V
P5.1c text 2pt | Clouds | II
P5.1d text 2pt | Clear air | I
P5.1e fr 2pt | LiDAR uses laser light while radar uses radio waves (1); LiDAR tends to give higher-resolution images (1).
P5.2a text 2pt | Snow | I
P5.2b text 2pt | Clouds | III
P5.2c text 2pt | Non-snow ground | IV
P5.2d text | Moderate Resolution Imaging Spectroradiometer
P5.2e text 2pt | I, III, IV // reflective bands in the day; thermal bands day and night
P5.2f fr 2pt | A sun-synchronous satellite passes over each point at the same local time every day, travelling over the poles and precessing to stay fixed relative to the Sun (1). Useful for tracking changes over time because time of day is held constant (1).
P5.3a text | Orbiting Carbon Observatory
P5.3b fr 3pt | Any three: South America near the Amazon; southern Africa; eastern China; Indonesia and Southeast Asia / Pacific north of Australia (1 each)
P5.3c fr 2pt | Southern-hemisphere regions: burning of rainforest and savanna. Northern regions such as eastern China: industrial CO₂ emissions.
P5.3d fr 2pt | Any two: oceans, vegetation, soil, forests, artificial sequestration sites, mangroves, seagrasses (1 each)
`,
);
