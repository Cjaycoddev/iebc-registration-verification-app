import { useEffect, useMemo, useRef, useState } from 'react'

export default function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  searchPlaceholder = 'Type to search...',
  disabled = false,
  allowCustom = false,
  emptyText = 'No matches',
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlighted, setHighlighted] = useState(0)
  const wrapRef = useRef(null)
  const listRef = useRef(null)

  const sorted = useMemo(
    () => [...options].sort((a, b) => a.localeCompare(b)),
    [options]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return sorted
    return sorted.filter(o => o.toLowerCase().includes(q))
  }, [sorted, query])

  useEffect(() => {
    function onMouseDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [])

  useEffect(() => { setHighlighted(0) }, [query, open])

  useEffect(() => {
    if (!open || !listRef.current) return
    const el = listRef.current.children[highlighted]
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' })
  }, [highlighted, open])

  function openDropdown() {
    if (disabled) return
    setOpen(true)
    setQuery('')
  }

  function commit(val) {
    onChange(val)
    setOpen(false)
    setQuery('')
  }

  function handleKeyDown(e) {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        openDropdown()
      }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlighted(h => Math.min(h + 1, Math.max(0, filtered.length - 1)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlighted(h => Math.max(h - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (filtered[highlighted]) commit(filtered[highlighted])
      else if (allowCustom && query.trim()) commit(query.trim())
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
      setQuery('')
    }
  }

  if (disabled) {
    return (
      <input
        className="ss-input"
        type="text"
        value={value || ''}
        placeholder={placeholder}
        disabled
        readOnly
      />
    )
  }

  if (options.length === 0 && allowCustom) {
    return (
      <input
        className="ss-input ss-input-plain"
        type="text"
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={120}
      />
    )
  }

  if (options.length === 0) {
    return (
      <input
        className="ss-input"
        type="text"
        value=""
        placeholder={emptyText}
        readOnly
        disabled
      />
    )
  }

  const displayValue = open ? query : (value || '')

  return (
    <div className="ss-wrap" ref={wrapRef}>
      <input
        className="ss-input"
        type="text"
        value={displayValue}
        placeholder={open ? searchPlaceholder : placeholder}
        onClick={() => { if (!open) openDropdown() }}
        onChange={e => {
          if (!open) setOpen(true)
          setQuery(e.target.value)
        }}
        onKeyDown={handleKeyDown}
        readOnly={!allowCustom && !open}
        autoComplete="off"
        spellCheck={false}
      />

      {value && !open && (
        <button
          type="button"
          className="ss-clear"
          aria-label="Clear selection"
          onClick={e => { e.stopPropagation(); onChange(''); setQuery('') }}
        >
          
        </button>
      )}

      <svg className="ss-chevron" viewBox="0 0 24 24" width="16" height="16"
           fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <polyline points="6 9 12 15 18 9" />
      </svg>

      {open && (
        <div className="ss-dropdown" role="listbox" ref={listRef}>
          {filtered.length === 0 ? (
            allowCustom && query.trim() ? (
              <button
                type="button"
                className="ss-item ss-item-custom"
                onClick={() => commit(query.trim())}
              >
                Use "{query.trim()}"
              </button>
            ) : (
              <div className="ss-empty">{emptyText}</div>
            )
          ) : (
            filtered.map((opt, i) => (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={i === highlighted}
                className={
                  'ss-item' +
                  (i === highlighted ? ' is-highlighted' : '') +
                  (opt === value ? ' is-selected' : '')
                }
                onMouseEnter={() => setHighlighted(i)}
                onClick={() => commit(opt)}
              >
                {opt}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}