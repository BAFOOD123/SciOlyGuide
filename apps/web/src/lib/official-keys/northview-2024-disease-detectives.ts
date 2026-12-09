import { parseKey } from "@sciolyguide/qbank";

/** Sylvania Northview Invitational, December 2, 2023 — Disease Detectives (2024 season). */
export default parseKey(
  {
    test: "d-1xs9fYP4Rw8g9nDn",
    minutes: 50,
    note: "Questions 29–35 use the Chronic Absenteeism article. The packet doesn't print point values, so each answer here is 1 point except 12 (6, from the key's rubric). From 36 to 47, choose every correct letter unless told otherwise. For 48–57 type B, C or P.",
  },
  `
## Norovirus and food-borne illness
1 C
2 fr | A new, more virulent strain emerged
3a text | increased
3b tf F
4 fr | Many earlier imports had been found contaminated; Salmonella is widespread among Mexican papayas
5 fr | Spraying with contaminated water, or handling and packaging in contaminated areas (any feasible answer)
6 multi C o3
7 fr | Canning boils the fruit long enough at a set temperature to destroy bacteria, and the sealed can keeps bacteria out
8a fr | They ate papayas from the same source
8b fr | The papayas were contaminated with the same strain of Salmonella
9 multi ABD
10 B
11 A
12 fr 6pt | Mercury bioaccumulated and biomagnified up the food chain: shellfish and small animals had low methylmercury, larger animals that ate many smaller ones had more, and humans at the top, eating the most fish and shellfish, had the highest. // 2 pts bioaccumulation, 2 pts biomagnification, 2 pts describing the food chain
13 multi ABDEF o7
14 D
15 C
16 C
17 B
18 C
19 A
20 A

## Pandastatin
21 C o6
22 B o6
23 E o6
24 D o6
25 A o6
26 A o5
27 D o5
28 B o6

## Article A
29 D o5
30 B o2
31 B o2
32 B o2
33 fr | A cross-sectional study can't prove causation; the findings are associations only. Lower household income is associated with more illness and absence but isn't shown to cause them; only randomized controlled trials can suggest causation.
34a fr | e.g. improve primary care; better access to healthcare or insurance for children; healthcare or checkups in school; education on how diseases spread; education on how long to stay home when sick; childcare resources
34b fr | A second intervention from the list in 34a
35a fr | e.g. education on how long to stay home when sick; education on GI or respiratory symptoms; better access to primary care; education on the importance of attending school; access to routine vaccinations
35b fr | A second intervention from the list in 35a

## Epidemiology basics (choose all correct)
36 multi ABC
37 multi ABCDE o5
38 multi ABCDE o5
39 multi BCD o5
40 multi ABC o3
41 multi ABC o3
42 multi D
43 multi BD
44 text | Descriptive epidemiology | descriptive
45 multi A
46 multi BC o5
47 multi DG o7

## Agents: biologic (B), chemical (C) or physical (P)
48 text | C | chemical
49 text | P | physical
50 text | B | biologic | biological
51 text | P | physical
52 text | B | biologic | biological
53 text | P | physical
54 text | B | biologic | biological
55 text | C | chemical
56 text | C | chemical
57 text | C | chemical

## Occurrence of disease
58 text | Sporadic
59 text | Outbreak
60 text | Epidemic
61 text | Endemic
62 text | Pandemic

## Case definitions: CC, PC or NC
63 text | NC | not a case
64 text | PC | probable case | probable
65 text | CC | confirmed case | confirmed
66 text | PC | probable case | probable
67 text | Incubation period

## Agents (letters A–I)
68 E o9
69 G o9
70 A o9
71 D o9
72 H o9
73 F o9
74 B o9
75 C o9
76 I o9

## Biologist matching (letters A–I)
77 I o9
78 E o9
79 C o9
80 H o9
81 B o9
82 G o9
83 A o9
84 F o9
85 D o9

## Final multiple choice
86 B
87 A
88 B
89 C
90 B
91 B
92 B
`,
);
