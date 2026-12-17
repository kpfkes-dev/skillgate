---
name: alphafold-structure
description: Fetch AlphaFold predicted 3D protein structures by UniProt ID and analyze per-residue pLDDT confidence and PAE domain boundaries.
---

# alphafold-structure

Fetch AlphaFold predicted 3D protein structures by UniProt ID and analyze per-residue pLDDT confidence and PAE domain boundaries.

## Execution Checklist

1. Require a valid UniProt accession ID, inspect pLDDT < 70 disordered regions, and parse PAE blocks for domain packing.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
