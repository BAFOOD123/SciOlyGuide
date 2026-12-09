import { parseKey } from "@sciolyguide/qbank";

/** Northview Invitational 2026 (12/6/2025), Forensics — Part 1, the multiple-choice qualifying exam. */
export default parseKey(
  {
    test: "d-1O0epl6EOmt4l79x",
    minutes: 50,
    note: "This sheet grades Part 1 (41 multiple-choice questions). Part 2, the case study, needs the tournament's powder samples, so work it on paper and check it against the official key.",
  },
  `
## Part 1: Qualifying exam
1 A
2 A
3 B
4 A
5 D
6 B
7 B
8 C
9 D
10 C
11 C
12 B
13 B
14 D
15 B
16 D
17 B
18 D
19 A
20 C
21 A
22 B
23 C
24 C
25 B
26 B
27 A
28 B
29 B
30 A o2 // A = True
31 A
32 B
33 D
34 A
35 D
36 C
37 A
38 B
39 C
40 A o2 // A = True
41 D
`,
);
