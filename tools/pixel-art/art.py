import urllib.parse, random
def uri(s): return 'url("data:image/svg+xml,' + urllib.parse.quote(s, safe='=/:"<> ').replace('"',"'") + '")'
def shape(art, x0, y0, color):
    out=[]
    for y,r in enumerate(art.strip('\n').split('\n')):
        for x,c in enumerate(r):
            if c=='X': out.append(f'<rect x="{x0+x}" y="{y0+y}" width="1" height="1" fill="{color}"/>')
    return out
BIG="""...X...
...X...
..XXX..
XXXXXXX
..XXX..
...X...
...X..."""
MID="""..X..
.XXX.
XXXXX
.XXX.
..X.."""
SM=""".X.
XXX
.X."""
RING=""".XXX.
X...X
X...X
X...X
.XXX."""
STAR="""..X..
..X..
XXXXX
.XXX.
.X.X."""
HEART=""".X.X.
XXXXX
XXXXX
.XXX.
..X.."""
# sky sparkle tile 120x120 units
random.seed(7)
r=[]
items=[(BIG,8,10,'#ffffff'),(SM,40,6,'#ffffff'),(RING,70,18,'#f9d3e6'),(MID,98,40,'#ffffff'),(SM,20,52,'#fde3f0'),
       (STAR,52,64,'#ffffff'),(RING,12,88,'#ffffff'),(BIG,84,84,'#fde7f2'),(SM,108,8,'#ffffff'),(SM,60,104,'#ffffff'),(MID,34,30,'#fbd6e8')]
for a,x,y,c in items: r+=shape(a,x,y,c)
for _ in range(26):
    r.append(f'<rect x="{random.randint(0,119)}" y="{random.randint(0,119)}" width="1" height="1" fill="#ffffff" opacity="0.9"/>')
sky=f'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 120 120" shape-rendering="crispEdges">{"".join(r)}</svg>'
print(':root {')
print(f'  --sparkles: {uri(sky)};')
def tile(bg, parts, size=16):
    return uri(f'<svg xmlns="http://www.w3.org/2000/svg" width="{size*2}" height="{size*2}" viewBox="0 0 {size} {size}" shape-rendering="crispEdges"><rect width="{size}" height="{size}" fill="{bg}"/>{"".join(parts)}</svg>')
walls = {
 'pink':  tile('#f9d4e6', [f'<rect x="{x}" y="{y}" width="2" height="2" fill="#f3b9d6"/>' for x,y in [(3,3),(11,11)]]),
 'lilac': tile('#e6dafa', ['<rect width="8" height="8" fill="#ddcdf7"/>','<rect x="8" y="8" width="8" height="8" fill="#ddcdf7"/>']),
 'aqua':  tile('#d3eef7', shape(SM,2,2,'#ffffff')+shape(SM,10,10,'#b6e1f0')),
 'butter':tile('#fff1c7', shape(HEART,1,1,'#ffd9a3')+shape(HEART,9,9,'#fbe0b0')),
 'mint':  tile('#d9f2e2', [f'<rect x="{(i)%16}" y="{i}" width="2" height="1" fill="#c3e9d1"/>' for i in range(16)]),
 'peach': tile('#fde0d6', shape(STAR,1,1,'#ffffff')+shape(SM,10,11,'#f8c6b6')),
}
for k,v in walls.items(): print(f'  --wall-{k}: {v};')
print('}')
