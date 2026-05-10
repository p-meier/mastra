---
'@mastra/core': patch
'@mastra/libsql': patch
'@mastra/pg': patch
---

Fixed stored skill updates creating new versions when JSON snapshot fields are unchanged after serialization round trips.
