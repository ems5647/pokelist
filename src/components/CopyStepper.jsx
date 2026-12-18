import { askConfirm } from './ConfirmDialog'
import PixelIcon from './PixelIcon'

/** − ×N + control for how many copies of a card you own. Going below 1 asks first. */
export default function CopyStepper({ count, onChange, small = false }) {
  const dec = async () => {
    if (count > 1) return onChange(count - 1)
    const ok = await askConfirm({
      title: 'Remove from My Team?',
      message: 'This was your last copy. The card will be marked as not owned.',
      confirmLabel: 'Remove',
      danger: true,
    })
    if (ok) onChange(0)
  }
  return (
    <span className={`copies ${small ? 'small' : ''}`} role="group" aria-label={`${count} ${count === 1 ? 'copy' : 'copies'} owned`}>
      <button type="button" onClick={dec} aria-label="One fewer copy" title="One fewer copy">
        <PixelIcon name="minus" size={10} />
      </button>
      <span className="copies-n">×{count}</span>
      <button type="button" onClick={() => onChange(count + 1)} aria-label="One more copy" title="One more copy">
        <PixelIcon name="plus" size={10} />
      </button>
    </span>
  )
}
