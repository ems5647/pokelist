---
name: Pokelist
description: A pastel pixel PC-storage system for a Pokémon and Riftbound card wishlist and virtual binder.
colors:
  ink: "#5a3a5c"
  ink-2: "#7d5a7b"
  ink-3: "#a07f9e"
  paper: "#fffafd"
  blush: "#fbe3f1"
  pink: "#f2b5d4"
  pink-deep: "#d9739f"
  lilac: "#c9b3f0"
  aqua: "#a8dcef"
  butter: "#ffd97a"
  mint: "#9fdcb7"
  rose: "#c93d6e"
  strip: "#b8507f"
  ok-ink: "#2f7a50"
  sky-floor: "#f1ddf6"
  menu-strip: "#f7cfe3"
typography:
  display:
    fontFamily: "'Pixelify Sans', 'DotGothic16', system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "0.01em"
  display-lg:
    fontFamily: "'Pixelify Sans', 'DotGothic16', system-ui, sans-serif"
    fontSize: "2.3rem"
    fontWeight: 600
    lineHeight: 1.15
  brand:
    fontFamily: "'Pixelify Sans', 'DotGothic16', system-ui, sans-serif"
    fontSize: "1.45rem"
    fontWeight: 700
    letterSpacing: "0.03em"
  headline:
    fontFamily: "'DotGothic16', 'M PLUS Rounded 1c', system-ui, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 400
    lineHeight: 1.15
  title:
    fontFamily: "'DotGothic16', 'M PLUS Rounded 1c', system-ui, sans-serif"
    fontSize: "1.1rem"
    fontWeight: 400
    lineHeight: 1.15
  label:
    fontFamily: "'DotGothic16', 'M PLUS Rounded 1c', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0.03em"
    fontFeature: "liga 0"
  window-title:
    fontFamily: "'DotGothic16', 'M PLUS Rounded 1c', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    letterSpacing: "0.04em"
  body:
    fontFamily: "'M PLUS Rounded 1c', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  body-small:
    fontFamily: "'M PLUS Rounded 1c', system-ui, sans-serif"
    fontSize: "0.82rem"
    fontWeight: 500
    lineHeight: 1.2
rounded:
  none: "0px"
  card: "4.5% / 3.2%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "14px"
  lg: "20px"
  xl: "26px"
  frame: "8px"
components:
  button-primary:
    backgroundColor: "{colors.pink}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "1px 10px 3px"
    height: "42px"
  button-primary-active:
    backgroundColor: "#eaa6c8"
    textColor: "{colors.ink}"
  button-ghost:
    backgroundColor: "#f6efff"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "1px 10px 3px"
    height: "42px"
  button-small:
    padding: "0 6px 1px"
    height: "34px"
  input-well:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "2px 6px"
    height: "40px"
  chip:
    backgroundColor: "#fff6fb"
    textColor: "{colors.ink}"
    typography: "{typography.body-small}"
    rounded: "{rounded.none}"
    padding: "0 3px"
    height: "32px"
  chip-on:
    backgroundColor: "{colors.butter}"
    textColor: "{colors.ink}"
  window:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  window-title-strip:
    backgroundColor: "{colors.strip}"
    textColor: "{colors.paper}"
    typography: "{typography.window-title}"
    padding: "6px 12px 6px 14px"
  fav-button:
    backgroundColor: "#fff6fb"
    textColor: "{colors.ink-2}"
    size: "38px"
  fav-button-on:
    backgroundColor: "{colors.blush}"
    textColor: "{colors.rose}"
---

# Design System: Pokelist

## Overview

**Creative North Star: "Bill's PC Storage"**

Pokelist is a pastel PC storage system rendered as a full pixel world. Searching is the Pokédex terminal, favorites are your party, and binders are PC Boxes with wallpapers. Every surface is a pixel window: a 9-slice stepped-corner frame with a plum outline, a white top-left highlight and a pink bottom-right shade, often topped by a scan-lined title strip. Behind all of it sits a pink-sparkle sky in stepped lilac-to-peach bands, with a pixel moon top-right and a lilac sea and pink sand shore along the bottom edge.

The chrome is dense and toy-like, but the card art is the hero. Card images sit in frames and on box wallpapers and are never covered, cropped, tinted or overlaid. Every key, like the favorite heart, lives in the caption row under the art. The pixel world comes from authored geometry: hand-authored ASCII pixel maps turned into SVG data URIs (`src/px-art.css`), and an authored pixel icon set (`src/components/PixelIcon.jsx`). The build was code-led, with no image generation anywhere.

Body text stays readable. The pixel faces carry display and controls, and a rounded Japanese-capable sans carries prose and card metadata, so Japanese card names render properly.

**Key Characteristics:**
- 9-slice pixel frames (`border-image`, 8px slice width) on every window, button, chip, input and slot; no CSS radius on chrome.
- Plum ink (never black) for outlines, text and 2px inset rules.
- Pastel fills (pink, lilac, butter, mint, aqua) carry state; rose and strip are the only saturated colors and both are tuned for contrast.
- Stepped motion only (`steps()`), with every animation and transition turned off under reduced motion.
- Card art stays unaltered and uncovered, at the physical 63:88 card ratio.

## Colors

A soft pastel sweet-shop palette, held together by a single plum ink and two contrast-tuned rose accents.

### Primary
- **Bubblegum Pink** (pink): fill of the primary pixel key, scrollbar thumb, favorite burst sparks, stat bars, and the checked checkbox.
- **Berry Rose** (rose): links, link-buttons, rarity labels, the active nav item, counts, the selected spread dot and the hover color of icon buttons. Its value was chosen so it reads as text on paper at about 4.6:1.
- **Title-Strip Raspberry** (strip): the background of every window title strip, under paper-colored uppercase text and a 4px/2px white scanline. It was darkened from the pastel pink for contrast (about 4.5:1 with paper text).

### Secondary
- **Lavender** (lilac): the lilac window variant, the ghost key's shade, and the lilac box wallpaper family.
- **Butter** (butter): the "on" state. It fills selected chips, the focused-input frame (chip-on), selection highlight, title-strip icons and page-tool hover. It also covers the special type badge and burst sparks.

### Tertiary
- **Mint** (mint): owned badges and the binder progress bar, striped with #8fd1a9.
- **Soda Aqua** (aqua): the owned-and-placed badge state.
- **Deep Pink** (pink-deep): the focus ring (3px dashed), brand mark and the Riftbound code. It is decorative and non-text only (see Do's and Don'ts).
- **Leaf Ink** (ok-ink): prices and positive hints.

### Neutral
- **Plum Ink** (ink): all primary text, every frame outline, 2px inset rules, the bottom rules on title strips and menus, and the remove button fill.
- **Faded Plum** (ink-2): secondary text, metadata, key labels in key-value rows, and table headers.
- **Dust Plum** (ink-3): placeholders only.
- **Sugar Paper** (paper): window fill, title-strip text, and badge and pill backgrounds.
- **Blush** (blush): the hover and current row in the PC menu.
- **Sky Floor** (sky-floor): the html background under the stepped sky.
- **Menu Strip** (menu-strip): the sticky top bar's fill, under a white scanline.
- Dotted dividers use #ecc7da and #e6bfd5 (2px dotted). These are one-step tints, not tokens.

### Named Rules
**The Plum Not Black Rule.** All outlines, text and rules use plum ink (#5a3a5c) or its two tints. No pure black anywhere in the chrome.

**The Contrast-Tuned Accent Rule.** Text-bearing accents use rose (#c93d6e) or strip (#b8507f), never the pastel pinks. Pastel pinks are fills; they never carry text color.

**The Butter Means On Rule.** A butter fill (#ffd97a, chip-on frame) marks the active, selected or focused element: chips, focused inputs, pockets under drag.

## Typography

**Display Font:** Pixelify Sans 600/700 (with DotGothic16, system-ui)
**Controls / UI Font:** DotGothic16 400 (with M PLUS Rounded 1c, system-ui)
**Body Font:** M PLUS Rounded 1c 400/500/700 (with system-ui)

All three fonts are self-hosted through @fontsource in `src/main.jsx`.

**Character:** A chunky pixel display face for the few big moments, a pixel Gothic for every control and label so the UI reads like a game menu, and a soft rounded sans for prose and card metadata (it covers Japanese).

### Hierarchy
- **Display** (Pixelify Sans 600, 2rem, 1.15): page h1, modal card title (1.8rem) and the editable binder title (700, 1.9rem). The home terminal headline goes up to 2.3rem. On mobile h1 drops to 1.65rem.
- **Brand** (Pixelify Sans 700, 1.45rem, 0.03em): the "Poke**list**" wordmark only, with "list" in rose.
- **Headline** (DotGothic16 400, 1.35rem, 1.15): h2 section and era headings.
- **Title** (DotGothic16 400, 1.1rem): h3, binder names, PC menu items (1.15rem) and tile names (1.02rem).
- **Label** (DotGothic16 400, 1rem, 0.03em): buttons, tabs, nav, filter field labels (0.92rem), key-value keys, table headers and chart labels.
- **Window title** (DotGothic16, 1rem, 0.04em, uppercase): the title strip only.
- **Body** (M PLUS Rounded 1c 400, 15px, 1.55): prose, inputs inside filters and card metadata (0.78–0.92rem). Prose measure is capped at 46–72ch.

### Named Rules
**The No Fake Weight Rule.** `font-synthesis: none` covers every classed element, button, link, label and table header. DotGothic16 ships only 400, so the CSS `font-weight: 600` on pixel-font elements renders at 400 by design. Never let the browser smear a bold over a pixel face.

**The No Ligatures Rule.** `font-variant-ligatures: none` on `*`. Pixel faces must not fuse glyphs.

**The Display Is Rare Rule.** Pixelify Sans appears only on h1, the brand, the modal title and the binder title. Controls and labels use DotGothic16.

## Layout

The app is a single centered column (`.page`, max 1500px, 22px padding; home is 1120px) under a sticky menu strip. Spacing steps by roughly 4/8/14/20/26px, and 8px is the frame width everywhere.

- **Search:** a 310px sticky filter window beside a fluid card grid.
- **Card grid:** `auto-fill, minmax(168px, 1fr)`, with a 14px gap. It narrows to 140px and an 8px gap on mobile.
- **Binder view:** a box-wallpaper spread of two pages around a dashed spine, sized to the viewport height (`(100vh - 230px) * 1.4`), beside a 290px sticky side tray.
- **Home:** a terminal window split 1.1fr/1fr (headline and search on one side, PC menu on the other), above a box-wallpaper strip of recently hearted cards.

Breakpoints:
- **1000px:** search and binder layouts stack, and the filters window becomes collapsible.
- **760px:** nav becomes a horizontally scrolling row of small ghost keys (the active one is a pink key). The spread becomes a single column, the spine hides, and the modal stacks. The moon and horizon scale down.

## Elevation & Depth

Depth is pixel-drawn, not blurred. Each frame carries its own bevel: a white top-left highlight and a pink bottom-right shade inside the plum outline. Wells and pressed keys invert that bevel (shade top-left, highlight bottom-right), so they read as sunk. Flat inset surfaces (badges, pills, bars, box walls) use a 2px plum inset rule (`inset 0 0 0 2px`), plus an inner white 6px band on wallpapered boxes.

### Shadow Vocabulary
- **Menu strip ledge** (`box-shadow: 0 2px 0 #e7a9c9, 0 6px 14px -6px rgba(90,58,92,.35)`): the sticky top bar only. A hard 2px pink ledge plus a faint lift.
- **Box lift** (`0 6px 14px -6px rgba(90,58,92,.4)`, appended to the spread's inset rules): the binder spread only.
- **Card lift** (`0 6px 18px rgba(90,58,92,.35)`): the large card image in the modal. It sits around the art and never paints on it.

### Named Rules
**The Bevel Not Blur Rule.** Raised and sunk come from the 9-slice frame art (window vs. well), not box-shadow. The three soft shadows above are the full allowance.

**The Press Down Rule.** A pressed key swaps to its well frame and moves `translateY(2px)`.

## Shapes

All chrome is square-cornered pixel geometry. Corners come from the 12×12 frame art (a 2-pixel stepped notch at each corner), drawn at 2x so each art pixel is 2 CSS px. CSS `border-radius` appears only on card images (4.5% / 3.2%), matching a physical card's rounded corners. Placeholders use 0. Card surfaces hold the 63:88 aspect ratio everywhere (tiles, pockets, previews, side tray). Dividers are 2px dotted, focus is 3px dashed, and spines are dashed 6px on/8px off. Box wallpapers are 16px pixel tiles shown at 32px (pink dots, lilac checker, aqua sparkles, butter hearts, mint diagonals, peach stars).

## Components

### Buttons
Chunky pixel keys that physically press.
- **Shape:** the 9-slice `--f-btn` frame, 8px border-image, square stepped corners.
- **Primary:** pink fill (#f2b5d4) with a #fbd3e6 highlight and #d98ab4 shade, plum label in DotGothic16, 42px min-height, 8px icon gap.
- **Hover / Active:** hover adds `saturate(1.15) brightness(1.03)`. Active swaps to `--f-btn-down` (well bevel) and moves 2px down. Disabled is 0.55 opacity.
- **Ghost:** the lilac-white `--f-btn-alt` frame, for secondary actions, tabs at rest and box labels.
- **Small:** 34px, 0.9rem.
- **Link button / icon button:** frameless. Link buttons are rose, bold and underlined. Icon buttons are faded plum and turn rose on hover.

### Chips
- **Style:** the `--f-chip` frame (white-pink fill), 32px, 0.82rem body text. An optional bold DotGothic16 code prefix (for example "SIR", "JP") sits inside.
- **State:** hover switches to the pink window frame. On uses the butter `--f-chip-on` frame and bold text. Static chips do not react.

### Cards / Containers (Windows)
- **Corner Style:** pixel-stepped via the `--f-win` 9-slice. Variants are `--f-win-pink` (hover and open) and `--f-win-lilac`.
- **Background:** frame fill (#fffafd); the element's own background stays `none`.
- **Title strip:** a full-bleed raspberry strip (strip) with a white scanline, a butter icon, paper uppercase DotGothic16 text, and a 2px plum bottom rule. A trailing spacer holds window controls.
- **Shadow Strategy:** none; bevel lives in the frame (see Elevation & Depth).
- **Internal Padding:** 0 8–14px 10–16px under the strip.

### Inputs / Fields
- **Style:** a sunk well (`--f-well`), 40px min-height, 2px 6px padding, placeholder in dust plum. Selects use an authored pixel chevron data URI. Checkboxes are 20px plum-inset squares; checked ones fill pink with an authored pixel tick.
- **Focus:** the frame swaps to butter chip-on (no outline). The editable title has no frame and shows a 2px dashed deep-pink border on focus.

### Navigation
- **Desktop:** a sticky menu strip (#f7cfe3 with a white scanline, a 2px plum rule and the ledge shadow). DotGothic16 links. The active link turns rose and shows a blinking pixel cursor icon to its left (`steps(2, jump-none)`); hover reveals the cursor at 0.55.
- **Mobile:** a horizontal scroll row of small ghost keys; the active one is a pink key. Counts sit in a pill with a plum inset.

### Card Tile (signature)
A PC Box slot. The card image sits on top, unaltered, in a window frame. Below it is a caption grid: name (DotGothic16), set (body), number (tabular), rarity (rose bold), and the heart key on the right. Hover lifts it 4px in 3 steps and switches to the pink frame. Optional extras sit below a 2px dotted rule; the price is leaf ink.

### Heart Key (signature)
A 38px chip-framed square (52px large) holding the PixelIcon heart. On turns rose with the pink frame. Adding a favorite plays `heart-pop` (420ms, steps(6)) and an 8-spark burst of butter and pink squares (520ms, steps(6)).

### Binder Box (signature)
Wallpapered spread with sunk pockets (`--f-slot`, lighter plum outline) holding 63:88 slots. Empty slots show a faint pixel number. Filled slots switch to a window frame. Placing and drag-over switch to the butter frame (drag-over also scales 1.04). Missing cards are greyed with a grayscale filter, the only allowed alteration, and it signals "not owned". Paging slides the pages 40% in 5 steps (260ms). Owned badges are mint or aqua plum-inset squares at the pocket corner, outside the art.

### PC Menu and Dialog (home)
The PC menu is a well-framed list where blush marks the current row and a cursor icon marks focus. The dialog box is a well with DotGothic16 text and a bobbing rose advance arrow icon. A blinking 10×3px caret ends the boot line.

## Do's and Don'ts

### Do:
- **Do** frame every surface with a 9-slice from `src/px-art.css` (8px border-image, `fill`), and leave the element background `none`.
- **Do** keep card art unaltered and uncovered. Put keys, badges and labels in the caption row or outside the art's corner, and hold the 63:88 ratio.
- **Do** use PixelIcon for every icon. Add new icons as authored pixel SVG paths in `PixelIcon.jsx`.
- **Do** animate with `steps()` timing (90–520ms) and rely on the global reduced-motion rule that disables all animation and transition.
- **Do** use rose (#c93d6e) for text accents and strip (#b8507f) behind paper text; both were tuned for contrast.
- **Do** keep `font-variant-ligatures: none` and `font-synthesis: none` in place.
- **Do** show focus as a 3px dashed deep-pink outline with a 3px offset, or a butter frame swap on inputs and pockets.

### Don't:
- **Don't** use Unicode glyphs (▶ ★ ♥ ✕) as icons.
- **Don't** apply CSS `border-radius` to chrome. Only card images get the card-corner radius.
- **Don't** add blurred shadows beyond the three listed in Elevation & Depth. Depth is the frame bevel.
- **Don't** use smooth easing curves for UI motion.
- **Don't** set text in the pastel pinks or in pink-deep (#d9739f) on light fills, or put paper text on pink-deep.
- **Don't** use pure black, or a system display face, for headings.
- **Don't** use official Pokémon or Riot logos or marks.
