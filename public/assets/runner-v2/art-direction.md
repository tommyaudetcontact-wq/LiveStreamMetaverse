# La course des montres — sprites v2

Built-in image_gen; original generated sources retained in Codex generated_images. Final assets normalized, cropped and palette-constrained with Pillow. Four exact inks: #183B46, #FFF1D0, #56B9AA, #E87363; binary sprite alpha. Rendering uses smooth filtering and bottom-center pivots.

## Sprite prompt
Production 2D SIDE VIEW platformer atlas, transparent, 1536×1024, 4 columns × 2 rows. Polished illustrated indie game screenprint, strict four inks, all characters facing right. Row 1: two running frames of the same suited male jeweler carrying a watch case; ordinary adult man resting on bedroll, dignified depiction; same adult proudly standing in an ivory suit and wristwatch. Row 2: coral Lamborghini-inspired angular supercar side profile facing right; striped sidewalk barrier; luxury wristwatch; woman resting on bedroll. All subjects fully visible and isolated, no text, grid, Christmas or backgrounds.

## Environment prompt
Wide side-elevation 2D scrolling shopping street, 1536×768, strict four inks, detailed storefronts and apartments, jewelry shop with watch emblem and no letters, awnings, balconies, potted trees. Horizontal ground at 84% height, clear pavement, no people or cars. No snow, holiday motifs, text, UI or perspective vanishing point. Compatible left/right continuation for horizontal scrolling.

## Runtime checks
Native portrait 540×960 broadcast. Lower playfield 492×280. Manual left/right movement, pickup before handoff, explicit donor and recipient attribution, transformation and departing supercar; camera and leaderboard remain above. In-browser test confirmed a gift from Alex delivered to Sam, with one reserve item consumed. See qa.json for exact palette/alpha/dimension checks.
