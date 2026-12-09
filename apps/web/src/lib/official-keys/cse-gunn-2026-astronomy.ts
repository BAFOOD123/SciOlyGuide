import { parseKey } from "@sciolyguide/qbank";

/** Captains Summer Exchange 2025, written by Henry M. Gunn High School — Astronomy. 36 questions, 50 points. */
export default parseKey(
  {
    test: "d-1ggBdoPWtqy1-wL7",
    minutes: 50,
    note: "One point per question except 16 (3) and 33–36 (4 each). The key gives partial credit on 33–36 for work shown: if your number is off, give yourself the points your work earns.",
  },
  `
1 B o5
2 E o5
3 text | Main sequence
4 text | Pauli exclusion principle | Pauli exclusion | Pauli principle
5 B o5
6 A
7 A o5
8 E o5
9 D
10 C o5
11 text | Accretion | accrete | accreting // a synonym or similar word is accepted
12 num tol0.2 | 5e9 | 5 // about 5 billion years; anything within 1 billion is accepted
13 C o3
14 C o3
15 D o5
16 fr 3pt | Spiral, elliptical and irregular // 1 point each
17 A o5
18 C o5
19 D o5
20 C o5
21 B o5
22 A o3
23 D o5
24 B o5
25 E o5
26 B o5
27 D o5
28 C o5
29 D o5
30 D
31 C
32 B
33 num 4pt tol0.01 | 1/3 // x = 1/3 so the m³ inside the parentheses reduces to m. 2 pts for the answer without supporting work; 1 pt for partly correct unit analysis
34 num 4pt tol0.005 | 11.11 // parsecs. Halve the 0.18″ shift (p = 0.09″), then d = 1/p. A common mistake is forgetting to halve.
35 num 4pt tol0.034 | 1.50 // W/m², inverse-square law; 1.45 to 1.55 accepted
36 fr 4pt | Set the escape velocity √(2GM/R) equal to c: c² = 2GM/R, so R = 2GM/c² // partial credit for closeness
`,
);
