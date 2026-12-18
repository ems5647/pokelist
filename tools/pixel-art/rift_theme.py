"""Riftlist (Demacia) theme: the same pixel frames and scenery as Pokelist, recoloured blue, gold and
white, written as overrides scoped to <html data-site="rift">.

    py tools/pixel-art/rift_theme.py > src/px-rift.css
"""
import random
import urllib.parse

from frames import svg, win, well

NAVY = '#1e2d52'


def uri(s):
    return 'url("data:image/svg+xml,' + urllib.parse.quote(s, safe='=/:"<> ').replace('"', "'") + '")'


# ---------- 9-slice frames (same shapes as frames.py, Demacian palette) ----------
frames = {
    'win':          (win,  {'I': NAVY, 'W': '#ffffff', 'F': '#f9fbff', 'S': '#c5d3ee'}),
    'win-pink':     (win,  {'I': NAVY, 'W': '#eef3fd', 'F': '#e2eaf9', 'S': '#aebfe6'}),   # pale blue panel
    'win-lilac':    (win,  {'I': NAVY, 'W': '#fdf8e8', 'F': '#f8edc9', 'S': '#dcc17a'}),   # parchment gold panel
    'btn':          (win,  {'I': NAVY, 'W': '#f8e2a0', 'F': '#e9c45e', 'S': '#bf9636'}),   # gold button
    'btn-down':     (well, {'I': NAVY, 'W': '#f8e2a0', 'F': '#dcb24a', 'S': '#bf9636'}),
    'btn-alt':      (win,  {'I': NAVY, 'W': '#ffffff', 'F': '#f1f5fd', 'S': '#b8c8e8'}),
    'btn-alt-down': (well, {'I': NAVY, 'W': '#ffffff', 'F': '#e2eaf8', 'S': '#b8c8e8'}),
    'well':         (well, {'I': NAVY, 'W': '#ffffff', 'F': '#fbfcff', 'S': '#cfd9ee'}),
    'slot':         (well, {'I': '#8a9fc6', 'W': '#f5f8fe', 'F': '#ecf1fb', 'S': '#d0daee'}),
    'chip':         (win,  {'I': NAVY, 'W': '#ffffff', 'F': '#f6f8fe', 'S': '#ccd7ee'}),
    'chip-on':      (win,  {'I': NAVY, 'W': '#c9d8f6', 'F': '#3f66b3', 'S': '#2a4a8c'}),   # royal blue
}

# ---------- sky sparkles: white and gold glints ----------
random.seed(7)
sky = []
for x, y, c in [(8, 10, '#ffffff'), (40, 6, '#f6dc8e'), (70, 18, '#ffffff'), (98, 40, '#f6dc8e'),
                (20, 52, '#ffffff'), (52, 64, '#ffffff'), (12, 88, '#f6dc8e'), (84, 84, '#ffffff'), (108, 8, '#ffffff')]:
    for dx, dy in [(0, -1), (-1, 0), (0, 0), (1, 0), (0, 1)]:
        sky.append(f'<rect x="{x + dx}" y="{y + dy}" width="1" height="1" fill="{c}"/>')
for _ in range(36):
    sky.append(f'<rect x="{random.randint(0, 119)}" y="{random.randint(0, 119)}" width="1" height="1" fill="#ffffff" opacity="0.8"/>')
sky_svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 120 120" shape-rendering="crispEdges">{"".join(sky)}</svg>'

# ---------- sun (replaces the moon): gold disc with stepped rays ----------
sun = []
cx = cy = 11.5
for y in range(24):
    for x in range(24):
        d = ((x - cx) ** 2 + (y - cy) ** 2) ** .5
        c = None
        if d <= 7.5:
            c = '#fff3c4'
            if d > 6.3:
                c = '#f0c95a'
            elif (x - 9) ** 2 + (y - 9) ** 2 < 5:
                c = '#fffbe8'
        elif 9 <= d <= 11.5 and (x in (11, 12) or y in (11, 12) or abs(x - y) <= 0 or abs(x + y - 23) <= 0):
            c = '#f6dc8e'
        if c:
            sun.append(f'<rect x="{x}" y="{y}" width="1" height="1" fill="{c}"/>')
sun_svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" shape-rendering="crispEdges">{"".join(sun)}</svg>'

# ---------- horizon: white Demacian city wall with blue-and-gold banners over a stone road ----------
W = 64
h = []
# distant spires
for x0, top in [(6, 2), (30, 0), (50, 3)]:
    h.append(f'<rect x="{x0}" y="{top}" width="4" height="{14 - top}" fill="#e8eefa"/>')
    h.append(f'<rect x="{x0 + 1}" y="{top - 2}" width="2" height="2" fill="#e8eefa"/>')
    h.append(f'<rect x="{x0 + 1}" y="{top - 3}" width="2" height="1" fill="#e2b84f"/>')
# wall with crenellations
h.append(f'<rect x="0" y="12" width="{W}" height="14" fill="#f7f9fe"/>')
h.append(f'<rect x="0" y="12" width="{W}" height="1" fill="#ffffff"/>')
for x in range(0, W, 4):
    h.append(f'<rect x="{x}" y="10" width="2" height="2" fill="#f7f9fe"/>')
# stone courses
for y in (16, 20, 24):
    h.append(f'<rect x="0" y="{y}" width="{W}" height="1" fill="#d6dff1"/>')
for i, y in enumerate((17, 21)):
    for x in range(i * 4, W, 8):
        h.append(f'<rect x="{x}" y="{y}" width="1" height="3" fill="#d6dff1"/>')
# gold trim + banners
h.append(f'<rect x="0" y="13" width="{W}" height="1" fill="#e2b84f"/>')
for bx in (12, 40):
    h.append(f'<rect x="{bx}" y="14" width="5" height="8" fill="#3f66b3"/>')
    h.append(f'<rect x="{bx}" y="14" width="5" height="1" fill="#e2b84f"/>')
    h.append(f'<rect x="{bx + 2}" y="16" width="1" height="3" fill="#f6dc8e"/>')
    h.append(f'<rect x="{bx + 1}" y="17" width="3" height="1" fill="#f6dc8e"/>')
    h.append(f'<rect x="{bx}" y="22" width="2" height="1" fill="#3f66b3"/>')
    h.append(f'<rect x="{bx + 3}" y="22" width="2" height="1" fill="#3f66b3"/>')
# road
h.append(f'<rect x="0" y="26" width="{W}" height="10" fill="#e4dcc6"/>')
h.append(f'<rect x="0" y="26" width="{W}" height="1" fill="#f3eedf"/>')
random.seed(11)
for _ in range(30):
    h.append(f'<rect x="{random.randint(0, W - 1)}" y="{random.randint(28, 35)}" width="{random.choice([1, 2])}" height="1" fill="{random.choice(["#d3c8ab", "#f3eedf"])}"/>')
hz_svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W * 3}" height="108" viewBox="0 0 {W} 36" shape-rendering="crispEdges">{"".join(h)}</svg>'


def tile(bg, parts):
    return uri(f'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="{bg}"/>{"".join(parts)}</svg>')


# surfaces that use the pink/lilac wallpapers become pale blue / checked white-blue
wall_pink = tile('#e6edfa', [f'<rect x="{x}" y="{y}" width="2" height="2" fill="#cdd9f1"/>' for x, y in [(3, 3), (11, 11)]])
wall_lilac = tile('#eef2fb', ['<rect width="8" height="8" fill="#e2e9f8"/>', '<rect x="8" y="8" width="8" height="8" fill="#e2e9f8"/>'])

chev = uri(f'<svg xmlns="http://www.w3.org/2000/svg" width="12" height="8" viewBox="0 0 6 4" shape-rendering="crispEdges"><path fill="{NAVY}" d="M0 0h6v1H0zM1 1h4v1H1zM2 2h2v1H2z"/></svg>')

if __name__ == '__main__':
    print('/* Generated by tools/pixel-art/rift_theme.py — Riftlist (Demacia) pixel frames and scenery. */')
    print('html[data-site="rift"] {')
    for k, (a, p) in frames.items():
        print(f'  --f-{k}: {svg(a, p)};')
    print(f'  --sparkles: {uri(sky_svg)};')
    print(f'  --moon: {uri(sun_svg)};')
    print(f'  --horizon: {uri(hz_svg)};')
    print(f'  --wall-pink: {wall_pink};')
    print(f'  --wall-lilac: {wall_lilac};')
    print(f'  --chev: {chev};')
    print('}')
