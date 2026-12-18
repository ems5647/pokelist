import urllib.parse, random
def uri(s): return 'url("data:image/svg+xml,' + urllib.parse.quote(s, safe='=/:"<> ').replace('"',"'") + '")'
# pixel moon 24x24 units
moon=[]
cx=cy=11.5; R=10.5
for y in range(24):
    for x in range(24):
        d=((x-cx)**2+(y-cy)**2)**.5
        if d<=R:
            c='#fff1b0'
            if d>R-1.2: c='#ffe07a'
            if (x-8)**2+(y-7)**2<7: c='#fffbe3'
            if (x-15)**2+(y-14)**2<4 or (x-9)**2+(y-16)**2<2: c='#f7dc8c'
            moon.append(f'<rect x="{x}" y="{y}" width="1" height="1" fill="{c}"/>')
moon_svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" shape-rendering="crispEdges">{"".join(moon)}</svg>'
# horizon tile 64 wide x 36 tall units: lilac sea w/ glints, then pink sand with speckles + tiny flowers
random.seed(3)
h=[]
W=64
h.append(f'<rect x="0" y="0" width="{W}" height="10" fill="#cfc0f2"/>')
h.append(f'<rect x="0" y="0" width="{W}" height="2" fill="#e2d8fa"/>')
for (x,y,w) in [(4,3,4),(18,5,3),(30,2,5),(44,6,3),(54,3,4),(10,7,2),(38,8,2)]:
    h.append(f'<rect x="{x}" y="{y}" width="{w}" height="1" fill="#ffffff"/>')
# shoreline jag
for x in range(W):
    top = 10 + (1 if (x//3)%3==0 else 0) - (1 if (x//5)%4==1 else 0)
    h.append(f'<rect x="{x}" y="{top}" width="1" height="{36-top}" fill="#f7c9df"/>')
    h.append(f'<rect x="{x}" y="{top}" width="1" height="1" fill="#fde6f1"/>')
for _ in range(40):
    h.append(f'<rect x="{random.randint(0,W-1)}" y="{random.randint(14,35)}" width="1" height="1" fill="{random.choice(["#eeb2cf","#fde6f1","#e9a7c7"])}"/>')
for fx,fy,col in [(8,22,'#ffffff'),(27,28,'#c9b3f0'),(47,20,'#ffffff'),(58,30,'#ffd97a')]:
    for dx,dy in [(0,-1),(-1,0),(1,0),(0,1)]: h.append(f'<rect x="{fx+dx}" y="{fy+dy}" width="1" height="1" fill="{col}"/>')
    h.append(f'<rect x="{fx}" y="{fy}" width="1" height="1" fill="#ffd97a"/>')
hz=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W*3}" height="108" viewBox="0 0 {W} 36" shape-rendering="crispEdges">{"".join(h)}</svg>'
print(':root {')
print(f'  --moon: {uri(moon_svg)};')
print(f'  --horizon: {uri(hz)};')
print('}')
