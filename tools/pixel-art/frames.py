import urllib.parse
# 12x12 pixel 9-slice frames, corner = 4px slice
win = """..IIIIIIII..
.IWWWWWWWWI.
IWFFFFFFFFSI
IWFFFFFFFFSI
IWFFFFFFFFSI
IWFFFFFFFFSI
IWFFFFFFFFSI
IWFFFFFFFFSI
IWFFFFFFFFSI
IWFFFFFFFFSI
.ISSSSSSSSI.
..IIIIIIII.."""
well = """..IIIIIIII..
.ISSSSSSSSI.
ISFFFFFFFFWI
ISFFFFFFFFWI
ISFFFFFFFFWI
ISFFFFFFFFWI
ISFFFFFFFFWI
ISFFFFFFFFWI
ISFFFFFFFFWI
ISFFFFFFFFWI
.IWWWWWWWWI.
..IIIIIIII.."""
def svg(art, pal):
    rows = art.split('\n'); out=[]
    for y,r in enumerate(rows):
        x=0
        while x<len(r):
            c=r[x]; n=1
            while x+n<len(r) and r[x+n]==c: n+=1
            if c!='.': out.append(f'<rect x="{x}" y="{y}" width="{n}" height="1" fill="{pal[c]}"/>')
            x+=n
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges">{"".join(out)}</svg>'
    return 'url("data:image/svg+xml,' + urllib.parse.quote(s, safe='=/:"<> ') .replace('"',"'") + '")'
INK='#5a3a5c'
frames = {
 'win':      (win,  {'I':INK,'W':'#ffffff','F':'#fffafd','S':'#f2c4dc'}),
 'win-pink': (win,  {'I':INK,'W':'#fde9f3','F':'#fbe3f1','S':'#eeb3d1'}),
 'win-lilac':(win,  {'I':INK,'W':'#f3ecfd','F':'#e7dcfa','S':'#c9b3f0'}),
 'btn':      (win,  {'I':INK,'W':'#fbd3e6','F':'#f2b5d4','S':'#d98ab4'}),
 'btn-down': (well, {'I':INK,'W':'#fbd3e6','F':'#eaa6c8','S':'#d98ab4'}),
 'btn-alt':  (win,  {'I':INK,'W':'#ffffff','F':'#f6efff','S':'#cdb9ef'}),
 'btn-alt-down': (well, {'I':INK,'W':'#ffffff','F':'#ebe0fb','S':'#cdb9ef'}),
 'well':     (well, {'I':INK,'W':'#ffffff','F':'#fffafd','S':'#e9cfe0'}),
 'slot':     (well, {'I':'#b48fb4','W':'#fff6fb','F':'#fbeef6','S':'#ebcde0'}),
 'chip':     (win,  {'I':INK,'W':'#ffffff','F':'#fff6fb','S':'#efcde0'}),
 'chip-on':  (win,  {'I':INK,'W':'#ffe7a8','F':'#ffd97a','S':'#e8b64c'}),
}
if __name__ == '__main__':
  print(':root {')
  for k,(a,p) in frames.items():
      print(f'  --f-{k}: {svg(a,p)};')
  print('}')
