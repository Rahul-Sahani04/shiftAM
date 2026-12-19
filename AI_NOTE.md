# AI note

I used OpenAI Codex with the test-driven development, Vercel React Native, and verification-before-completion skills. I used HumanWriting to edit this note.

Two excerpts from my prompts:

- “Implement and test the pure timesheet calculation, validation and weekly aggregation logic first. Then implement the mobile UI and AsyncStorage persistence.”
- “Inspect time calculations, missing fields, invalid break values, local timezone handling, Monday-Sunday week boundaries, repeated submissions, AsyncStorage hydration and storage failures.”

I flagged repeated submissions for review. Codex reproduced a bug in its original code: a second tap could save the same draft after the first save finished but before the form reset. Codex fixed it by ignoring another tap on an already saved draft.

When I tried the UI, dragging the time slider also scrolled the whole screen. The current code pauses screen scrolling during a drag. For automated validation, I had Codex run the tests, TypeScript, and lint. All 51 tests passed on the final codebase, along with TypeScript and lint.
