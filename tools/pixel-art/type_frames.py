# Pokémon type chip frames: the same 12x12 9-slice window, filled with each type's pastel colour.
# "-on" variant swaps the inner highlight ring for a second ink ring (a bold selected outline).
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from frames import win, svg, INK

def mix(a, b, t):
    a = [int(a[i:i+2], 16) for i in (1, 3, 5)]; b = [int(b[i:i+2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(x + (y - x) * t):02x}' for x, y in zip(a, b))

TYPES = {'normal':'#e6e3d4','fire':'#ffc6a8','water':'#b9d8ff','grass':'#bfe8b8','electric':'#ffe9a0','ice':'#c4eef3',
         'fighting':'#f3b9ac','poison':'#e3c0ee','ground':'#f0dcae','flying':'#cfdcfb','psychic':'#ffc0dc','bug':'#dbe9a8',
         'rock':'#e3d7a9','ghost':'#d3c8ee','dragon':'#cfc2fb','dark':'#d7c9c1','steel':'#d4dde3','fairy':'#fbcdf0'}
on = '\n'.join(r[:1] + r[1:-1].replace('W', 'I') + r[-1:] if 0 < i < 11 else r for i, r in enumerate(win.split('\n')))
on = on.replace('.IIIIIIIIII.', '.IIIIIIIIII.')
rows = on.split('\n'); rows[1] = '.IIIIIIIIII.'; on = '\n'.join(rows)
print(':root {')
for t, c in TYPES.items():
    pal = {'I': INK, 'W': mix(c, '#ffffff', .6), 'F': c, 'S': mix(c, INK, .22)}
    print(f'  --f-type-{t}: {svg(win, pal)};')
    print(f'  --f-type-{t}-on: {svg(on, pal)};')
print('}')
