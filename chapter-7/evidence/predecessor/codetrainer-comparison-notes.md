# CodeTrainer Comparison Notes

Source document:

```text
/Users/ppa.nguyen0704/Documents/Uni/Fulda/BA/arbeit-AS-quarto-anonymized.pdf
```

Text extraction command used for local analysis:

```bash
mkdir -p chapter-7/evidence/predecessor
gs -q -sDEVICE=txtwrite -o chapter-7/evidence/predecessor/codetrainer-thesis.txt /Users/ppa.nguyen0704/Documents/Uni/Fulda/BA/arbeit-AS-quarto-anonymized.pdf
```

## Relevant CodeTrainer Findings Used In The Matrix

- In §6.1.1 / Table 6.2, CodeTrainer marks teacher initiation of TPS phases as partially achieved because timer and Pair/Share transitions were not included in the demo.
- In §6.1.1 / Table 6.2, peer-to-peer collaboration, student access to a solution gallery, and side-by-side solution presentation are not achieved; individual highlighting is only partially achieved.
- In §6.1.1 / Table 6.2, automated code feedback is only partially achieved because code execution returns compile/runtime feedback but does not run automated tests on the code itself.
- In §5.2.2, role management is implemented in the presentation. Student input is unrestricted, and the student path is described as having no verification or authentication in the demonstration.
- In §5.2.5, the `.teacher-only` slide mechanism has a placement limitation: teacher-only slides must appear at the end of the deck to avoid blocking student navigation.
- In §6.3.2, CodeTrainer load testing reports 100% success at 10-20 concurrent users, onset of saturation at 30 users, and overload at 40-50 users.
- In §6.6 and §7.4, CodeTrainer lists important evaluation limitations: no real student/teacher user study, local-only simulated load, no frontend-level test suite, no performance testing of Quarto frontend extensions, and no expert validation of tests or data analysis.

## How This Maps To QuartoInteract

- QuartoInteract improves TPS orchestration by implementing explicit activity phases and testing server-side phase gating.
- QuartoInteract improves collaboration mechanics through code Pair/Share, peer-solution visibility, and teacher-pinned shared artifacts.
- QuartoInteract improves automated code feedback by using declarative activity harnesses and structured code result payloads.
- QuartoInteract provides stronger protocol-boundary evidence for role authorization and teacher authentication.
- QuartoInteract provides broader Chapter 7 evidence artifacts: command logs, raw logs, JSON summaries, CSV graph data, screenshots, and interpretation notes.
- QuartoInteract does not fully resolve all predecessor limitations: local-only evaluation, lack of real users, and code-execution scalability remain explicit limitations.
