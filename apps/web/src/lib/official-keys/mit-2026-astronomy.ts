import { parseKey } from "@sciolyguide/qbank";

/** MIT Invitational, January 24, 2026 — Astronomy C (stellar evolution). 180 points. */
export default parseKey(
  {
    test: "d-1zqb-5MhxT4YxGez",
    minutes: 50,
    note: "Section A is graded automatically. Most of Section B is derivation and explanation, marked by you against the key's rubric. Where the key gives a range (67, 73, 74), any number inside it counts.",
  },
  `
## Section A: Multiple choice (2 points each)
1 C o5 2pt
2 A o5 2pt
3 B o5 2pt
4 B o5 2pt
5 A o5 2pt
6 B o5 2pt
7 C o5 2pt
8 E o5 2pt
9 C o5 2pt
10 E o5 2pt
11 B o5 2pt
12 D o5 2pt
13 C o5 2pt
14 E o5 2pt
15 A o5 2pt
16 B o5 2pt
17 B o5 2pt
18 C o5 2pt
19 A o5 2pt
20 B o5 2pt
21 C o5 2pt
22 C o5 2pt
23 A o5 2pt
24 D o5 2pt
25 A o5 2pt
26 D o5 2pt
27 B o5 2pt
28 B o5 2pt
29 A o5 2pt
30 C o5 2pt

## B-I: Spectra, spectra, spectra
31 fr 2pt | M-star photospheres are cool (≲ 3500 K), so molecules such as TiO can form and survive; in hotter stars they would dissociate.
32 fr 3pt | The star is unstable (1): broad lines mean large velocities in its atmosphere (1), from powerful stellar winds (1) and rapid mass loss that Doppler-broaden the emission lines.
33 fr 2pt | No Balmer lines means Wolf-Rayet stars have lost most of their hydrogen envelopes: heavy mass loss, well past the main sequence.
34 fr 2pt | Radio to millimeter/submillimeter (1). Cold clouds emit little thermal radiation but show molecular rotational transitions such as CO at long wavelengths (1).
35 fr 2pt | Radio, because of the 21-cm spin-flip line.

## B-II: WDJ181058.67+311940.94
36 fr 3pt | WD = white dwarf (1); J = J2000.0 epoch (1); the first number is the RA (18h 10m 58.67s) and the second the Dec (1).
37 fr 3pt | 1.555 ± 0.044 M☉ (2; 1 if sig figs are wrong). Yes, the total exceeds the Chandrasekhar mass (1).
38 fr 2pt | Millijansky (1), a unit of spectral flux density: power per unit area per unit frequency (1).
39 text | Lyman alpha | Lyman-α | Ly alpha | Lyα
40 fr 2pt | The B–X transition of molecular hydrogen: the photosphere is dense enough to form H₂ and H₂⁺.
41 fr 2pt | No (1); molecular hydrogen is less likely at the lower photospheric density (1).
42 fr 4pt | f(a₀, M₁, M₂) = a₀⁴c⁵ / (G³ M₁M₂(M₁ + M₂)) // full credit with (M₁ + M₂)³ or (M₁M₂)^(3/2) in the denominator
43 fr 3pt | 22.6 Gyr (2), larger (1) // if 42 used (M₁ + M₂)³ or (M₁M₂)^(3/2), check the number against that form

## B-III: Broken bones
44 text | Milky Way | Milky Way galaxy
45 fr 2pt | Radio (1), the MeerKAT array (1)
46 fr 2pt | Charged particles spiraling around parallel-running magnetic field lines
47 fr 3pt | X-ray (1), Chandra (1), false color (1)
48 fr 2pt | Most likely a pulsar that crashed into the filament
49 num 2pt | 2 // α = 2
50 num 2pt tol0.037 | -2.7 // α = −2.7 ± 0.1
51 fr 3pt | Non-thermal (1), synchrotron emission (2)

## B-IV: Modeling Mira's pulsations
52 fr 3pt | a = −1/2, b = −1/2, c = 3/2
53 fr 2pt | α = 3/4, β = −1/2
54 fr 4pt | Empirically α ≈ 0.71, close to the α from the free-fall timescale, so the pulsation is in the fundamental radial mode.
55 fr 3pt | R(t)/R₀ = 1 + R cos(ωt + φ)
56 fr 4pt | L = (2 − 4γ)R
57 fr 5pt | ΔM_K(t) ≈ (4γ − 2)R cos(ωt + φ)
58 fr 3pt | Brightness is in phase with R(t) when γ < 1/2, otherwise out of phase.

## B-V: ZTF J203349.8+322901.1
59 num tol0.03 | 1.38e7 // m/s²
60 fr 7pt | From the ideal gas law ρ = mP/kT; then 1/H = −(1/P)(dP/dz) = ρg/P = mg/kT. With m_H and m_He: H_H = 18 m and H_He = 4.5 m.
61 fr 2pt | Using the scale heights as partial-pressure profiles, helium falls off much faster, so higher altitudes have much less helium.
62 fr 3pt | The hot white-dwarf atmosphere is ionized, and field gradients drive directional diffusion: H moves toward stronger-field regions, He stays in weaker-field regions.
63 fr 4pt | dP/dτ = (ρg dz)/(κρ dz) = g/κ ≈ constant over the atmosphere, so P_gas(τ = 2/3) = ∫₀^(2/3) (g/κ) dτ + P_gas(τ = 0) = g / (0.03(1 + X)).
64 fr 5pt | Take X from 0 to 1 (0.4–0.6 is more realistic). ΔP_gas = P_B = B²/2μ₀ with ΔP_gas = P_gas(X = 0) − P_gas(X = 1) = 2.3 × 10⁸ Pa, so ΔB ≈ 25 T = 250 kG.
65 fr 4pt | For H-α, λ₀ = 6563 Å, giving ΔB ≲ 500 kG.

## B-VI: Sputtering x-ray binary
66a text | NuSTAR
66b text | Rapid Burster | MXB 1730-335
67a num tol0.455 | 550 // anything from 300 to 800 s
67b num tol0.412 | 85 // anything from 50 to 120 s
67c num tol0.818 | 5.5 // anything from 1 to 10 s
68 fr 2pt | A normal x-ray binary shows steady x-ray emission from accretion rather than short bursts.
69 fr 2pt | Recurrent novae work on much longer timescales: years between outbursts, staying bright longer, brightening more slowly (anything along these lines).
70 fr 2pt | Photons gaining energy by colliding with charged particles.
71 fr 3pt | The blackbody is thermal radiation from the outburst; fast charged particles scatter it to higher energies, making the Compton component.
72 fr 2pt | Blackbody 3.6–5 keV; inverse Compton 5.2–7 keV.
73 num 2pt tol0.305 | 1.15e7 // anything from 8 × 10⁶ to 1.5 × 10⁷ K
74 num 4pt tol0.573 | 0.445 // anything from 0.19c to 0.7c; answer as a fraction of c
`,
);
