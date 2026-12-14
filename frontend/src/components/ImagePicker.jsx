import { Button } from '@heroui/react'
import { ImagePlus } from 'lucide-react'
import { useEffect, useId, useMemo, useRef } from 'react'

/**
 * Pick, preview, change or remove one photo.
 * `currentUrl` is the saved photo; `file` is a newly picked one (not saved yet).
 */
export default function ImagePicker({ label, hint, shape = 'square', currentUrl, file, removed, error, onPick, onRemove }) {
  const inputRef = useRef(null)
  const inputId = useId()
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const shown = preview ?? (removed ? null : currentUrl)
  const openPicker = () => inputRef.current?.click()

  return (
    <div className="min-w-0">
      <label htmlFor={inputId} className="mb-2 block text-base font-medium">
        {label}
      </label>

      <div
        className={`relative overflow-hidden rounded-xl border-2 bg-surface ${
          shape === 'card' ? 'aspect-[1.586]' : 'aspect-square'
        } ${error ? 'border-danger' : shown ? 'border-border' : 'border-dashed border-field-border'}`}
      >
        {shown ? (
          <img src={shown} alt={label} className="size-full object-cover" />
        ) : (
          <button
            type="button"
            onClick={openPicker}
            className="flex size-full flex-col items-center justify-center gap-1.5 p-3 text-center text-muted transition-colors hover:bg-default/60 focus-visible:ring-4 focus-visible:ring-focus focus-visible:outline-none focus-visible:ring-inset"
          >
            <ImagePlus className="size-7" aria-hidden="true" />
            <span className="text-base font-semibold text-foreground">Add photo</span>
            {hint && <span className="text-sm">{hint}</span>}
          </button>
        )}
      </div>

      {shown && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onPress={openPicker}>
            Change
          </Button>
          <Button size="sm" variant="outline" onPress={onRemove}>
            Remove
          </Button>
        </div>
      )}

      {error && <p className="mt-1.5 text-sm font-medium text-danger">{error}</p>}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const picked = event.target.files?.[0]
          event.target.value = '' // allow picking the same file again
          if (picked) onPick(picked)
        }}
      />
    </div>
  )
}
