---
name: ncbi-sequence-fetch
description: Fetch nucleotide and protein FASTA/GenBank records from NCBI E-utilities by accession, gene locus, or PubMed ID.
---

# ncbi-sequence-fetch

Fetch nucleotide and protein FASTA/GenBank records from NCBI E-utilities by accession, gene locus, or PubMed ID.

## Execution Checklist

1. Use esearch -> efetch with retmode=fasta and respect NCBI 3 req/sec rate limit (or API key 10 req/sec).
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
