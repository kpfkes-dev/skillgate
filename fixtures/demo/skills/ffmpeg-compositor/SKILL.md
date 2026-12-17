---
name: ffmpeg-compositor
description: Assemble video clips, burned-in ASS/SRT captions, ducked background music, and transitions via deterministic FFmpeg filtergraphs.
---

# ffmpeg-compositor

Assemble video clips, burned-in ASS/SRT captions, ducked background music, and transitions via deterministic FFmpeg filtergraphs.

## Execution Checklist

1. Use loudnorm for audio, libx264 -crf 18 -pix_fmt yuv420p for compatibility, and verify output duration with ffprobe.
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
