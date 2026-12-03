PtDesigns — Haunted Parlor v1.0

24 static 2D Halloween props for a haunted Victorian parlor. Spooky Victorian
sitting-room props: carved pumpkins, candles, gothic furniture, a ghost, a
black cat, occult books and curios.

Designed by PtDesigns, Packaged with AI tools. Released under CC0 1.0 (see
LICENSE.txt) — free for personal and commercial use, no attribution required.

WHAT THESE ARE (AND ARE NOT)
- Individual transparent PNG props (RGBA), mixed sizes (105–244 px wide,
  124–241 px tall).
- Painted pixel-art style with soft, anti-aliased edges and an
  isometric-inspired viewpoint.
- Not a tile set or grid-aligned, and not animated (single frame per prop).
- Relative scale between props is approximate; resize individual props in your
  engine as needed.

CONTENTS
- sprites/ — 24 trimmed PNGs, 8 px transparent padding on every side, named
  NN_name.png.
- atlas.png — all sprites in one sheet (976×1446).
- manifest.json — per sprite: file, size, suggested pivot, atlas_rect [x, y,
  w, h] (top-left origin), sha256.
- asset_index.csv — same data as a spreadsheet.
- previews/ — labelled contact sheets on dark and light backgrounds (1x and 2x
  nearest-neighbour).
- source/source_sheet.png — the original generated sheet the sprites were cut
  from (alpha-cleaned).
- LICENSE.txt, README.txt.

SPRITES
  No.  name               size (px)
  01   jack_o_lantern     133×145
  02   pumpkin_cluster    186×145
  03   brass_candelabrum  134×196
  04   skull_candle       105×184
  05   wingback_chair     154×209
  06   burgundy_settee    205×178
  07   oval_coffee_table  184×124
  08   console_table      180×155
  09   haunted_portrait   145×219
  10   cracked_mirror     147×221
  11   grandfather_clock  106×241
  12   crooked_bookcase   153×230
  13   occult_book_stack  196×173
  14   spellbook_lectern  162×201
  15   crystal_ball       141×197
  16   spirit_board       219×166
  17   raven_perch        161×217
  18   black_cat          142×199
  19   sheet_ghost        173×206
  20   iron_birdcage      132×222
  21   potion_bottles     163×189
  22   tattered_rug       244×168
  23   upright_coffin     124×221
  24   fireplace_screen   195×190

USING IN GODOT 4
Tested in Godot 4.7.2 (Compatibility renderer): all 24 sprites import and
display correctly.
- Set Project Settings → Rendering → Textures → Default Texture Filter =
  Nearest (or set the filter per Sprite2D) to keep edges crisp when scaled.
- Leave mipmaps off for 2D use.
- For a bottom-centre anchor, set the Sprite2D centered = false and offset =
  -pivot_pixels, or keep centred and use offset.y = -(height/2 - 8).
- To use the atlas, create an AtlasTexture from atlas.png with region =
  Rect2(atlas_rect).
- Scale by whole numbers (2x, 3x) for the cleanest look.

PIVOTS
pivot_pixels is a suggested bottom-centre point (width/2, height−8), not a
measured ground-contact point. Wall-mounted props, rugs and floating objects
will need manual adjustment.

QC APPLIED FOR V1.0
- Opaque areas made fully opaque (body pixels were stored at alpha 250–254,
  making sprites faintly see-through).
- Invisible alpha haze (alpha 1–8) removed around every sprite; hidden RGB
  under fully transparent pixels zeroed (prevents dark/coloured halos when
  filtering).
- Tiny detached specks removed where found.
- Verified: every PNG opens, RGBA, consistent 8 px padding, no clipping, no
  duplicate sprites, manifest/CSV sizes and atlas rects match the sprites
  pixel-for-pixel.

PtDesigns


NOTES AND DETAILS FROM THE STORE PAGE

HAUNTED PARLOR (24 PROPS)
A haunted Victorian sitting room: carved pumpkins, candles, gothic furniture,
a ghost, a black cat, occult books and curios.
Includes: jack-o’-lantern, pumpkin cluster, brass candelabrum, skull candle,
wingback chair, burgundy settee, oval coffee table, console table, haunted
portrait, cracked mirror, grandfather clock, crooked bookcase, occult book
stack, spellbook lectern, crystal ball, spirit board, raven perch, black cat,
sheet ghost, iron birdcage, potion bottles, tattered rug, upright coffin,
fireplace screen.
Notes: 20 iron_birdcage: gaps between the bars are slightly translucent rather
than fully clear. 24 fireplace_screen: low detail. 22 tattered_rug: flat,
slightly odd perspective. 16 spirit_board: a generic talking-board design with
no marks or lettering.
Download: halloween_haunted_parlor_sprites_v1.0.zip

ABOUT THE HALLOWEEN SET
A free Halloween set for 2D games: five themed prop packs (119 sprites in
total), plus the Gothic Interior Foundations pack of 35 isometric floor, wall,
doorway, window, arch, door and edge tiles on a 128x64 grid for building
spooky interiors. Everything is released under CC0.
Each pack is a separate download on the PtDesigns itch.io page, so grab only
what you need. There is no all-in-one zip.

WHAT'S IN THE ZIPS (WHOLE SET)
- Individual transparent PNGs (sprites/ or tiles/)
- atlas.png: every asset in one sheet
- manifest.json: size, pivot / origin, atlas_rect and sha256 for each asset
- asset_index.csv: the same data as a spreadsheet
- Sprite packs: labelled contact sheets on dark and light backgrounds (1x and
  2x) and the original source sheet
- Tiles pack: piece sheets, 2x2 and 6x6 join tests, example rooms with
  layouts, and the source material board
- README.txt with Godot 4 import notes (Nearest filter, pivots, AtlasTexture
  regions) and LICENSE.txt

KNOWN LIMITATIONS (WHOLE SET)
- Props come at mixed sizes and relative scale is not coordinated: small items
  (candles, cats, tools) can be as large as furniture. Scale props
  individually in your engine; the example rooms do this.
- Props are a painted pixel-art style with soft, anti-aliased edges and an
  isometric-inspired viewpoint. They are static (one frame each), not
  animated, and not grid-aligned.
- The tile set is for interiors. The Forgotten Graveyard and Cursed Harvest
  screenshots are outdoor prop mockups and do not use the tiles.
- Tile geometry is exact, but textures are decorative and not guaranteed
  edge-seamless. Floor tiles have a thin outline, so the grid stays visible.
  There are no autotile rules, floor variants are subtle, and special walls
  only come in olive plaster.
- Some items repeat in spirit across packs (ravens and crows, coffins,
  candles, pumpkins).
- Tested in Godot 4.7.2: everything imports cleanly with the Nearest texture
  filter and whole-number scaling. Works in any engine that reads PNG.

LICENSE
CC0 1.0 (public domain): use in personal and commercial projects, modify
freely, no attribution required (credit is appreciated but optional).

AI DISCLOSURE
Designed by PtDesigns, Packaged with AI tools.
