---
version: 1
slug: "src-app-jsx"
primary_target: "src/App.jsx"
related_targets: ["src/styles.css"]
---

# Pokelist app shell (all routes)

Scope: whole SPA (home, search, favorites, binders, binder view, info). Mode: Operate. Audience: the owner, a collector, on laptop and phone; strangers from GitHub later.
Task: find cards, heart them, place them in binder pockets. Constraint: card art is never altered or covered; pixel chrome frames it.

## Direction contract

THESIS: The app is a pastel PC storage system. Searching is the Pokédex terminal, favorites are your party, binders are PC Boxes with wallpapers. It refuses the default sidebar-plus-rounded-cards tracker tinted pink.

OWN-WORLD: Pink-sparkle sky (stepped lilac→pink bands, pixel 4-point sparkles and rings). Every surface is a pixel window: 9-slice stepped-corner frame (plum outline, white top-left highlight, pink bottom-right shade), title strip. Buttons are pixel keys that press down 2px. Inputs are inset wells. Slots are inset pockets on box wallpapers. Authored pixel SVG icons only. Pixelify Sans for display and controls, M PLUS Rounded 1c for body (covers Japanese names). Palette: lilac #f1ddf6, pink #fbe3f1, pink #f2b5d4, deep pink #e58bb8, lilac #c9b3f0, aqua #a8dcef, butter #fff3c4, plum ink #5a3a5c.

STORY: The visitor understands at a glance this is their card PC, sees their party of wanted cards, and can search or open a box in one action.

FIRST VIEWPORT: Home is a PC terminal window centred on the sparkle sky: title strip "POKELIST PC", line "Accessed POKELIST PC.", a ▶-cursor menu (Search Pokémon cards, Search Riftbound, Favorites n, Binder boxes n, Pokédex & eras) beside a search well; under it a box-wallpaper strip of recently hearted cards in slots.

FORM: Bill's PC Storage (impeccable's pick card, chosen by user over the roll), position 2 on the ordered list; seed key 163aa356. Signature interaction: hearting a card pops a pixel heart with a sparkle burst; switching binder pages slides the box wallpaper like changing PC boxes.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
