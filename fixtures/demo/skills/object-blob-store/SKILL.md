---
name: object-blob-store
description: Store and stream unstructured user uploads (images, PDFs, exports) via signed URLs in object storage instead of Postgres.
---

# object-blob-store

Store and stream unstructured user uploads (images, PDFs, exports) via signed URLs in object storage instead of Postgres.

## Execution Checklist

1. Validate MIME types and max byte size before issuing presigned PUT URLs; set Cache-Control immutable on content-addressed keys.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
