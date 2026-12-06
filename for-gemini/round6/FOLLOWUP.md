Round 6b: your round-6 edits are installed exactly as you sent them, and the owner likes the result - big
improvement. Two fixes please, as SEARCH/REPLACE blocks against the files WITH your round-6 changes applied:

1. Depth bug: the cloud deck draws on top of the floating island's underside (and probably other near
   objects). Seen from beside the island, cloud blobs cover the lower rock cliffs even though the deck is
   ~14 km below it. The deck must be correctly hidden behind anything nearer than it (depth test / compare
   against the scene depth), while still drawing over the distant Earth.

2. The clouds look streaky and stretched (smeared vertical streaks, like too few raymarch steps along long
   rays), not puffy. Make them read as proper puffy cumulus from above: rounded cauliflower tops, crisp-ish
   edges, soft but defined shading, no streak artifacts (better step distribution, jitter/blue-noise, or
   temporal smoothing - your call).

IMPORTANT: the owner also likes the current look, so keep it available: make the new puffy version the
default and keep today's look selectable with ?clouds=v6 in the URL (same deck, today's settings/shader
path). Both must have the depth fix.

Same reply format as before: SEARCH/REPLACE blocks only (exact text from the current files), GLSL #include /
#define on their own lines, a short summary, then END OF ROUND 6B.
