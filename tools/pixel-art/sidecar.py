import json, re, sys, math, datetime
root = sys.argv[1]
md = open(root + '/DESIGN.md', encoding='utf-8').read()
body = md.split('\n---\n', 1)[1]

def hex2rgb(h):
    h = h.lstrip('#'); return [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
def lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def delin(c):
    c = max(0, min(1, c)); return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
def to_oklch(h):
    r, g, b = map(lin, hex2rgb(h))
    l = 0.4122214708*r + 0.5363325363*g + 0.0514459929*b
    m = 0.2119034982*r + 0.6806995451*g + 0.1073969566*b
    s = 0.0883024619*r + 0.2817188376*g + 0.6299787005*b
    l, m, s = [x ** (1/3) for x in (l, m, s)]
    L = 0.2104542553*l + 0.7936177850*m - 0.0040720468*s
    A = 1.9779984951*l - 2.4285922050*m + 0.4505937099*s
    B = 0.0259040371*l + 0.7827717662*m - 0.8086757660*s
    return L, math.hypot(A, B), math.degrees(math.atan2(B, A)) % 360
def from_oklch(L, C, H):
    A = C * math.cos(math.radians(H)); B = C * math.sin(math.radians(H))
    l = (L + 0.3963377774*A + 0.2158037573*B) ** 3
    m = (L - 0.1055613458*A - 0.0638541728*B) ** 3
    s = (L - 0.0894841775*A - 1.2914855480*B) ** 3
    r = 4.0767416621*l - 3.3077115913*m + 0.2309699292*s
    g = -1.2684380046*l + 2.6097574011*m - 0.3413193965*s
    b = -0.0041960863*l - 0.7034186147*m + 1.7076147010*s
    return '#' + ''.join('%02x' % round(delin(x) * 255) for x in (r, g, b))
def ramp(h):
    L, C, H = to_oklch(h)
    out = []
    for i in range(8):
        Li = 0.15 + i * (0.80 / 7)
        c = C * min(1, (1 - abs(Li - 0.6)) / 0.6 + 0.1)
        # reduce chroma until in gamut
        while c > 0:
            hx = from_oklch(Li, c, H)
            r, g, b = [lin(x) for x in hex2rgb(hx)]
            break
        out.append(from_oklch(Li, min(c, C), H))
    return out
def okstr(h):
    L, C, H = to_oklch(h); return f'oklch({L*100:.1f}% {C:.3f} {H:.1f})'

colors = {
 'ink': ('neutral', 'Plum Ink'), 'ink-2': ('neutral', 'Faded Plum'), 'ink-3': ('neutral', 'Dust Plum'),
 'paper': ('neutral', 'Sugar Paper'), 'blush': ('neutral', 'Blush'), 'pink': ('primary', 'Bubblegum Pink'),
 'pink-deep': ('tertiary', 'Deep Pink'), 'lilac': ('secondary', 'Lavender'), 'aqua': ('tertiary', 'Soda Aqua'),
 'butter': ('secondary', 'Butter'), 'mint': ('tertiary', 'Mint'), 'rose': ('primary', 'Berry Rose'),
 'strip': ('primary', 'Title-Strip Raspberry'), 'ok-ink': ('tertiary', 'Leaf Ink'),
 'sky-floor': ('neutral', 'Sky Floor'), 'menu-strip': ('neutral', 'Menu Strip'),
}
fm = md.split('\n---\n', 1)[0]
vals = dict(re.findall(r'^  ([a-z0-9-]+): "(#[0-9a-f]{6})"', fm, re.M))
colorMeta = {k: {'role': r, 'displayName': d, 'canonical': vals[k], 'oklch': okstr(vals[k]), 'tonalRamp': ramp(vals[k])} for k, (r, d) in colors.items()}

def section(name):
    m = re.search(r'^## ' + re.escape(name) + r'\n(.*?)(?=^## |\Z)', body, re.M | re.S); return m.group(1)
ov = section('Overview')
north = re.search(r'Creative North Star: "([^"]+)"', ov).group(1)
paras = [p.strip() for p in ov.split('**Key Characteristics:**')[0].split('\n\n') if p.strip() and not p.startswith('**Creative')]
keys = [l[2:].strip() for l in ov.split('**Key Characteristics:**')[1].strip().splitlines() if l.startswith('- ')]
rules = []
for sec, tag in [('Colors', 'colors'), ('Typography', 'typography'), ('Elevation & Depth', 'elevation')]:
    for n, b in re.findall(r'^\*\*(The [^*]+? Rule)\.\*\* (.+)$', section(sec), re.M):
        rules.append({'name': n, 'body': b, 'section': tag})
dd = section("Do's and Don'ts")
dos = [l[2:].replace('**', '') for l in dd.split('### Don\'t:')[0].splitlines() if l.startswith('- ')]
donts = [l[2:].replace('**', '') for l in dd.split('### Don\'t:')[1].splitlines() if l.startswith('- ')]

PX = re.search(r'--f-btn: (url\(.*?\));', open(root + '/src/px-art.css', encoding='utf-8').read()).group(1)
def frame(name):
    return re.search(r'--f-' + name + r': (url\(.*?\));', open(root + '/src/px-art.css', encoding='utf-8').read()).group(1)

def icon_svg(art):
    rows=art.strip('\n').split('\n'); w=max(map(len,rows)); h=len(rows); r=[]
    for y,row in enumerate(rows):
        x=0
        while x<len(row):
            c=row[x]; n=1
            while x+n<len(row) and row[x+n]==c: n+=1
            if c in 'Xo': r.append(f'<rect x="{x}" y="{y}" width="{n}" height="1" fill="{"#fff" if c=="o" else "currentColor"}"/>')
            x+=n
    return f'<svg width="16" height="16" viewBox="0 0 {w} {h}" shape-rendering="crispEdges" aria-hidden="true">{"".join(r)}</svg>'
HEART=icon_svg(""".XX.XX.
XooXXXX
XoXXXXX
XXXXXXX
.XXXXX.
..XXX..
...X...""")
SEARCH=icon_svg(""".XXX...
X...X..
X...X..
X...X..
.XXXX..
....XX.
.....XX""")
fr = lambda n: f'border:8px solid transparent;border-image:{frame(n)} 4 fill / 8px stretch;background:none;'
font_px = "font-family:'DotGothic16','M PLUS Rounded 1c',system-ui,sans-serif;"
font_body = "font-family:'M PLUS Rounded 1c',system-ui,sans-serif;"
base = 'font-variant-ligatures:none;font-synthesis:none;color:#5a3a5c;'
components = [
 {'name': 'Primary Pixel Key', 'kind': 'button', 'refersTo': 'button-primary', 'description': 'Pink pixel key for the main action; presses down 2px into its well frame.',
  'html': f'<button class="ds-btn">{SEARCH} Search</button>',
  'css': f'.ds-btn{{display:inline-flex;align-items:center;gap:8px;{fr("btn")}{base}{font_px}font-size:16px;letter-spacing:.03em;padding:1px 10px 3px;min-height:42px;line-height:1.2;cursor:pointer}}.ds-btn:hover{{filter:saturate(1.15) brightness(1.03)}}.ds-btn:active{{border-image-source:{frame("btn-down")};transform:translateY(2px)}}.ds-btn:focus-visible{{outline:3px dashed #d9739f;outline-offset:3px}}'},
 {'name': 'Ghost Pixel Key', 'kind': 'button', 'refersTo': 'button-ghost', 'description': 'Lilac-white key for secondary actions, resting tabs and box labels.',
  'html': '<button class="ds-btn-ghost">All favorites</button>',
  'css': f'.ds-btn-ghost{{display:inline-flex;align-items:center;gap:8px;{fr("btn-alt")}{base}{font_px}font-size:16px;letter-spacing:.03em;padding:1px 10px 3px;min-height:42px;line-height:1.2;cursor:pointer}}.ds-btn-ghost:hover{{filter:saturate(1.15) brightness(1.03)}}.ds-btn-ghost:active{{border-image-source:{frame("btn-alt-down")};transform:translateY(2px)}}.ds-btn-ghost:focus-visible{{outline:3px dashed #d9739f;outline-offset:3px}}'},
 {'name': 'Input Well', 'kind': 'input', 'refersTo': 'input-well', 'description': 'Sunk pixel well; focus swaps to the butter frame.',
  'html': '<input class="ds-input" placeholder="Umbreon, Pikachu ex...">',
  'css': f'.ds-input{{{fr("well")}{base}{font_body}font-size:15px;padding:2px 6px;min-height:40px;min-width:240px}}.ds-input::placeholder{{color:#a07f9e;opacity:1}}.ds-input:focus{{outline:none;border-image-source:{frame("chip-on")}}}'},
 {'name': 'Chip', 'kind': 'chip', 'refersTo': 'chip', 'description': 'Filter chip with optional pixel code prefix; butter frame when on.',
  'html': '<span class="ds-chips"><button class="ds-chip"><b>SIR</b> Special Illustration</button><button class="ds-chip on"><b>JP</b> Japanese</button></span>',
  'css': f'.ds-chips{{display:flex;gap:4px;flex-wrap:wrap}}.ds-chip{{display:inline-flex;align-items:center;gap:5px;{fr("chip")}{base}{font_body}padding:0 3px;min-height:32px;font-size:13px;font-weight:500;line-height:1.2;cursor:pointer}}.ds-chip b{{{font_px}font-weight:400;letter-spacing:.03em}}.ds-chip:hover{{border-image-source:{frame("win-pink")}}}.ds-chip.on{{border-image-source:{frame("chip-on")};font-weight:700}}.ds-chip:focus-visible{{outline:3px dashed #d9739f;outline-offset:3px}}'},
 {'name': 'Pixel Window', 'kind': 'card', 'refersTo': 'window', 'description': '9-slice window with raspberry scan-lined title strip; the base container of every surface.',
  'html': f'<section class="ds-win"><div class="ds-win-title"><span class="ds-ic">{SEARCH}</span>POKELIST PC</div><p>Accessed POKELIST PC.</p></section>',
  'css': f'.ds-win{{{fr("win")}{base}{font_body}padding:0 12px 14px;max-width:360px}}.ds-win-title{{display:flex;align-items:center;gap:10px;margin:-8px -20px 12px;padding:6px 12px 6px 14px;{font_px}font-size:16px;letter-spacing:.04em;text-transform:uppercase;color:#fffafd;background:repeating-linear-gradient(180deg,transparent 0 4px,rgba(255,255,255,.14) 4px 6px),#b8507f;border-bottom:2px solid #5a3a5c}}.ds-ic{{color:#ffd97a;display:inline-flex}}.ds-win p{{margin:0}}'},
 {'name': 'Menu Strip Nav', 'kind': 'nav', 'refersTo': 'menu-strip', 'description': 'Sticky scan-lined top bar; active link turns rose with a blinking pixel cursor.',
  'html': '<nav class="ds-nav"><span class="ds-brand">Poke<em>list</em></span><a href="#">Pokémon</a><a href="#" class="active"><i class="ds-cur"></i>Favorites <span class="ds-pill">5</span></a><a href="#">Binders</a></nav>',
  'css': f".ds-nav{{display:flex;align-items:center;gap:14px;padding:8px 20px;background:repeating-linear-gradient(180deg,transparent 0 4px,rgba(255,255,255,.35) 4px 6px),#f7cfe3;border-bottom:2px solid #5a3a5c;box-shadow:0 2px 0 #e7a9c9,0 6px 14px -6px rgba(90,58,92,.35);{base}}}.ds-brand{{font-family:'Pixelify Sans','DotGothic16',sans-serif;font-weight:700;font-size:22px;letter-spacing:.03em}}.ds-brand em{{font-style:normal;color:#c93d6e}}.ds-nav a{{position:relative;display:flex;align-items:center;gap:6px;padding:6px 10px 6px 22px;color:#5a3a5c;text-decoration:none;{font_px}font-size:16px}}.ds-nav a.active{{color:#c93d6e}}.ds-cur{{position:absolute;left:6px;width:6px;height:10px;background:#5a3a5c;clip-path:polygon(0 0,100% 50%,0 100%);animation:ds-blink 1s steps(2,jump-none) infinite}}.ds-pill{{background:#fffafd;box-shadow:inset 0 0 0 2px #5a3a5c;padding:0 6px;font-size:12px;line-height:1.5;color:#5a3a5c}}.ds-nav a:focus-visible{{outline:3px dashed #d9739f;outline-offset:3px}}@keyframes ds-blink{{50%{{opacity:.2}}}}@media (prefers-reduced-motion:reduce){{.ds-cur{{animation:none}}}}"},
 {'name': 'Card Tile with Heart Key', 'kind': 'custom', 'refersTo': 'fav-button', 'description': 'PC slot: unaltered 63:88 card art above a caption row; the heart key lives in the caption, never on the art.',
  'html': f'<div class="ds-tile"><div class="ds-art"></div><div class="ds-cap"><div><b>Umbreon ex</b><small>Prismatic Evolutions</small><i>Special Illustration Rare</i></div><button class="ds-fav on" aria-pressed="true">{HEART}</button></div></div>',
  'css': f'.ds-tile{{width:180px;display:flex;flex-direction:column;{fr("win")}{base}{font_body}transition:transform 120ms steps(3)}}.ds-tile:hover{{transform:translateY(-4px);border-image-source:{frame("win-pink")}}}.ds-art{{margin:4px 4px 0;aspect-ratio:63/88;border-radius:4.5%/3.2%;background:linear-gradient(160deg,#3b3f6b,#6a5aa8)}}.ds-cap{{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:6px;padding:6px 2px 2px 6px}}.ds-cap b{{display:block;{font_px}font-weight:400;font-size:16px}}.ds-cap small{{display:block;color:#7d5a7b;font-size:12px}}.ds-cap i{{font-style:normal;color:#c93d6e;font-size:11px;font-weight:700}}.ds-fav{{width:38px;height:38px;padding:0;display:flex;align-items:center;justify-content:center;border:6px solid transparent;border-image:{frame("chip")} 4 fill / 6px stretch;background:none;color:#7d5a7b;cursor:pointer}}.ds-fav:hover{{color:#c93d6e}}.ds-fav.on{{color:#c93d6e;border-image-source:{frame("win-pink")}}}.ds-fav:focus-visible{{outline:3px dashed #d9739f;outline-offset:3px}}@media (prefers-reduced-motion:reduce){{.ds-tile{{transition:none}}}}'},
]

data = {
 'schemaVersion': 2,
 'generatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
 'title': 'Design System: Pokelist',
 'extensions': {
  'colorMeta': colorMeta,
  'typographyMeta': {
   'display': {'displayName': 'Display', 'purpose': 'Page h1 (2rem), modal card title (1.8rem); Pixelify Sans 600, self-hosted.'},
   'display-lg': {'displayName': 'Display Large', 'purpose': 'Home terminal headline only (2.3rem; 1.8rem mobile).'},
   'brand': {'displayName': 'Brand', 'purpose': 'Pokelist wordmark; Pixelify Sans 700, "list" in rose. Also the editable binder title (1.9rem).'},
   'headline': {'displayName': 'Headline', 'purpose': 'h2 section and era headings; DotGothic16 (ships 400 only).'},
   'title': {'displayName': 'Title', 'purpose': 'h3, binder names, PC menu items, tile names.'},
   'label': {'displayName': 'Label / Controls', 'purpose': 'Buttons, tabs, nav, field labels, table headers, chart labels. CSS declares weight 600 but font-synthesis:none renders the shipped 400.'},
   'window-title': {'displayName': 'Window Title', 'purpose': 'Uppercase window title strip text on the raspberry strip.'},
   'body': {'displayName': 'Body', 'purpose': 'Prose and card metadata; M PLUS Rounded 1c covers Japanese names.'},
   'body-small': {'displayName': 'Body Small', 'purpose': 'Chips and tile metadata (0.76-0.85rem).'},
  },
  'shadows': [
   {'name': 'frame-bevel', 'value': '9-slice border-image (--f-win / --f-well families)', 'purpose': 'Primary depth: white top-left highlight, pink bottom-right shade; wells invert it.'},
   {'name': 'inset-rule', 'value': 'inset 0 0 0 2px #5a3a5c', 'purpose': 'Flat plum outline for badges, pills, bars, checkboxes, box walls.'},
   {'name': 'wall-inner-band', 'value': 'inset 0 0 0 2px #5a3a5c, inset 0 0 0 6px rgba(255,255,255,.55)', 'purpose': 'Wallpapered box containers.'},
   {'name': 'menu-ledge', 'value': '0 2px 0 #e7a9c9, 0 6px 14px -6px rgba(90,58,92,.35)', 'purpose': 'Sticky top menu strip only.'},
   {'name': 'box-lift', 'value': '0 6px 14px -6px rgba(90,58,92,.4)', 'purpose': 'Binder spread only (appended to its inset rules).'},
   {'name': 'card-lift', 'value': '0 6px 18px rgba(90,58,92,.35)', 'purpose': 'Large card image in the card modal; sits around the art, never on it.'},
  ],
  'motion': [
   {'name': 'key-press', 'value': 'translateY(2px) + well frame swap, instant', 'purpose': 'Pressed pixel keys.'},
   {'name': 'tile-lift', 'value': 'transform 120ms steps(3)', 'purpose': 'Tile / dex / set tile hover lift (-3 to -4px).'},
   {'name': 'pocket-snap', 'value': 'transform 90ms steps(2)', 'purpose': 'Pocket drag-over scale 1.04.'},
   {'name': 'heart-pop', 'value': '420ms steps(6)', 'purpose': 'Heart icon scale .4 -> 1.6 -> .9 -> 1 on favorite.'},
   {'name': 'burst', 'value': '520ms steps(6) forwards', 'purpose': '8 butter/pink sparks fly 30px outward on favorite.'},
   {'name': 'box-slide', 'value': '260ms steps(5)', 'purpose': 'Binder pages slide in from +/-40% when paging, like changing PC boxes.'},
   {'name': 'modal-pop', 'value': 'backdrop 160ms steps(4); window 200ms steps(5)', 'purpose': 'Modal fade + rise from 14px, scale .97.'},
   {'name': 'blink', 'value': '1s steps(2, jump-none) infinite', 'purpose': 'Nav cursor, boot caret.'},
   {'name': 'bob', 'value': '1s steps(2, jump-none) infinite', 'purpose': 'Dialog advance arrow, 3px.'},
   {'name': 'reduced-motion', 'value': '@media (prefers-reduced-motion: reduce) { animation: none; transition: none } on all elements', 'purpose': 'Global fallback; every animation and transition is disabled.'},
  ],
  'breakpoints': [
   {'name': 'stack', 'value': '1000px', 'purpose': 'Search and binder layouts stack; filters collapse; terminal stacks.'},
   {'name': 'mobile', 'value': '760px', 'purpose': 'Nav becomes scrolling ghost-key row; single-column spread; modal stacks; scenery shrinks.'},
  ],
  'pixelArt': {
   'source': 'src/px-art.css (generated); generators frames.py, art.py, scene.py were session scratch scripts and are not in the repo',
   'frames': '12x12 ASCII pixel maps (window bevel and inverted well) drawn as crispEdges SVG data URIs; 4px slice, rendered at 8px (2x). Variants: win, win-pink, win-lilac, btn, btn-down, btn-alt, btn-alt-down, well, slot, chip, chip-on.',
   'scenery': '--sparkles 120px tile at 240px (4-point sparkles, rings, star, seeded dots); --wall-pink/lilac/aqua/butter/mint/peach 16px tiles at 32px; --moon 24px at 96px; --horizon lilac sea + pink sand 64x36 at 192x108.',
   'icons': 'src/components/PixelIcon.jsx: authored pixel SVG set (heart, heartOutline, close, left, right, down, cursor, search, trash, sparkle, check, plus, minus, star, box, link, download, upload, refresh).',
   'provenance': 'Code-led build: no image generation. Concept roll ran degraded (no challenger directions, no boards); the world was the impeccable pick card "Bill\'s PC Storage", chosen by the user.',
  },
 },
 'components': components,
 'narrative': {'northStar': north, 'overview': '\n\n'.join(paras), 'keyCharacteristics': keys, 'rules': rules, 'dos': dos, 'donts': donts},
}
json.dump(data, open(root + '/.impeccable/design.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(rules), len(dos), len(donts), len(keys), colorMeta['rose'])
