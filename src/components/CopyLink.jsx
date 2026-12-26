import { useState } from 'react'

// Copies an address that carries the current setup, ready to paste into OBS.
// prepare() returns the link and the state it was made from.
export default function CopyLink({ state, prepare }) {
  // The state each message belongs to, so it goes away after the next change.
  const [copied, setCopied] = useState(null)
  const [manual, setManual] = useState(null)

  const copy = async () => {
    const prepared = prepare()
    try {
      await navigator.clipboard.writeText(prepared.link)
      setCopied(prepared.state)
      setManual(null)
    } catch {
      setManual(prepared)
    }
  }

  return (
    <>
      <button type="button" className="button button-quiet" onClick={copy}>
        {copied === state ? 'Link copied' : 'Copy OBS link'}
      </button>
      {manual?.state === state && (
        <label className="field">
          <span>Copy this link</span>
          <input readOnly autoFocus value={manual.link} onFocus={(event) => event.target.select()} />
        </label>
      )}
    </>
  )
}
