// Hand-authored pixel icons. Each map is a grid: X = currentColor, o = white, k = outline ink (--ink).
const ICONS = {
  heart: `
.XX.XX.
XooXXXX
XoXXXXX
XXXXXXX
.XXXXX.
..XXX..
...X...`,
  heartOutline: `
.XX.XX.
X..X..X
X.....X
X.....X
.X...X.
..X.X..
...X...`,
  close: `
X.....X
.X...X.
..X.X..
...X...
..X.X..
.X...X.
X.....X`,
  left: `
...X
..XX
.XXX
XXXX
.XXX
..XX
...X`,
  right: `
X...
XX..
XXX.
XXXX
XXX.
XX..
X...`,
  down: `
XXXXXXX
.XXXXX.
..XXX..
...X...`,
  cursor: `
XX...
XXX..
XXXX.
XXXXX
XXXX.
XXX..
XX...`,
  search: `
.XXX...
X...X..
X...X..
X...X..
.XXXX..
....XX.
.....XX`,
  trash: `
..XXX..
XXXXXXX
.X.X.X.
.X.X.X.
.X.X.X.
.X.X.X.
.XXXXX.`,
  sparkle: `
...X...
...X...
..XXX..
XXXXXXX
..XXX..
...X...
...X...`,
  check: `
......X
.....XX
X...XX.
XX.XX..
.XXX...
..X....`,
  plus: `
..X..
..X..
XXXXX
..X..
..X..`,
  minus: `
XXXXX`,
  star: `
...X...
..XXX..
XXXXXXX
.XXXXX.
.XX.XX.
XX...XX`,
  // Poké Ball (Pokelist logo): coloured top, white bottom, ink band and button
  pokeball: `
....kkkkk....
..kkXXXXXkk..
.kXoXXXXXXXk.
.kXoXXXXXXXk.
kXXXXkkkXXXXk
kkkkkkokkkkkk
kooookkkooook
koooooooooook
.koooooooook.
.koooooooook.
..kkoooookk..
....kkkkk....`,
  // Demacia crest: winged emblem around an upright sword (Riftlist logo)
  crest: `
.......o.......
......XoX......
X.....XoX.....X
XX...XXoXX...XX
.XX.XXXoXXX.XX.
.XXXXXXoXXXXXX.
.XXXoooooooXXX.
...XXXXoXXXX...
...XXXXoXXXX...
....XXXoXXX....
.....XXoXX.....
......XoX......
.......X.......`,
  box: `
XXXXXXX
X.X.X.X
XXXXXXX
X.X.X.X
XXXXXXX
X.X.X.X
XXXXXXX`,
  link: `
...XXXX
.....XX
....X.X
...X..X
..X....
.X.....
X......`,
  download: `
...X...
...X...
.X.X.X.
..XXX..
...X...
.......
XXXXXXX`,
  upload: `
...X...
..XXX..
.X.X.X.
...X...
...X...
.......
XXXXXXX`,
  refresh: `
.XXXX.X
X....XX
X...XXX
.......
XXX...X
XX....X
X.XXXX.`,
}

export default function PixelIcon({ name, size = 16, className = '', title }) {
  const rows = ICONS[name].trim().split('\n')
  const h = rows.length
  const w = Math.max(...rows.map((r) => r.length))
  const rects = []
  rows.forEach((r, y) => {
    let x = 0
    while (x < r.length) {
      const c = r[x]
      let n = 1
      while (r[x + n] === c) n++
      if (c === 'X' || c === 'o') rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={n} height={1} fill={c === 'o' ? '#fff' : 'currentColor'} />)
      else if (c === 'k') rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={n} height={1} style={{ fill: 'var(--ink)' }} />)
      x += n
    }
  })
  const scale = size / Math.max(w, h)
  return (
    <svg
      className={`px-icon ${className}`}
      width={Math.round(w * scale)}
      height={Math.round(h * scale)}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      {rects}
    </svg>
  )
}
