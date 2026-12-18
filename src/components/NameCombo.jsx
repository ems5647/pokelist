import { useMemo, useRef, useState } from 'react'
import PixelIcon from './PixelIcon'

/**
 * options: [{ id, name, tag? }] — tag is the small label before the name (defaults to a Pokédex number).
 * Text box with our own suggestion list (instead of the browser's <datalist>, which in
 * Chrome grabs the mouse and stops you drag-selecting the text). Includes a clear (×) button.
 */
export default function NameCombo({ value, onChange, options, placeholder, id = 'name-combo', clearLabel = 'Clear name' }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const inputRef = useRef(null)
  const q = value.trim().toLowerCase()

  const matches = useMemo(() => {
    if (!q) return []
    // Best first: name starts with it, then a later word starts with it ("ari" → Mitsuhiro Arita),
    // then it appears anywhere
    const starts = []
    const words = []
    const contains = []
    for (const s of options) {
      const n = s.name.toLowerCase()
      if (n.startsWith(q)) starts.push(s)
      else if (n.split(/[\s\-'"(.]+/).some((w) => w.startsWith(q))) words.push(s)
      else if (n.includes(q)) contains.push(s)
      if (starts.length >= 8) break
    }
    return [...starts, ...words, ...contains].slice(0, 8)
  }, [q, options])

  const exact = matches.length === 1 && matches[0].name.toLowerCase() === q
  const show = open && matches.length > 0 && !exact

  const pick = (s) => {
    onChange(s.name)
    setOpen(false)
    setActive(-1)
  }

  const onKeyDown = (e) => {
    if (!show) {
      if (e.key === 'ArrowDown' && matches.length) setOpen(true)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % matches.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a <= 0 ? matches.length - 1 : a - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      pick(matches[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="combo">
      <input
        ref={inputRef}
        id={id}
        role="combobox"
        aria-expanded={show}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={show && active >= 0 ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {value && (
        <button
          type="button"
          className="combo-clear"
          aria-label={clearLabel}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onChange('')
            inputRef.current?.focus()
          }}
        >
          <PixelIcon name="close" size={10} />
        </button>
      )}
      {show && (
        <ul id={`${id}-list`} role="listbox" className="combo-list">
          {matches.map((s, i) => (
            <li
              key={s.id}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'on' : ''}
              onMouseDown={(e) => {
                e.preventDefault() // keep focus in the box
                pick(s)
              }}
              onMouseEnter={() => setActive(i)}
            >
              {s.tag !== '' && <span className="combo-num">{s.tag ?? `#${String(s.id).padStart(4, '0')}`}</span>} {s.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
