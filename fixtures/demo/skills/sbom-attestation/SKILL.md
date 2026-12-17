---
name: sbom-attestation
description: Generate CycloneDX/SPDX SBOMs and sign release artifacts with Cosign keyless OIDC provenance.
---

# sbom-attestation

Generate CycloneDX/SPDX SBOMs and sign release artifacts with Cosign keyless OIDC provenance.

## Execution Checklist

1. Run syft dir:. -o cyclonedx-json=sbom.json and verify SLSA provenance attestations before release.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
