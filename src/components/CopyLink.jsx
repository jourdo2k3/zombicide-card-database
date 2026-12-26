import { useState } from 'react'
import { fullAddress } from '../lib/routes.js'
import { encodeSetup, stampLink } from '../lib/setupLink.js'

// Copies an address that carries the current setup, ready to paste into OBS.
export default function CopyLink({ hash, state, onStamp }) {
  // The state each message belongs to, so it goes away after the next change.
  const [copied, setCopied] = useState(null)
  const [manual, setManual] = useState(null)

  const copy = async () => {
    const stamped = stampLink(state)
    const link = fullAddress(`${hash}?setup=${encodeSetup(stamped)}`)
    onStamp(stamped)
    try {
      await navigator.clipboard.writeText(link)
      setCopied(stamped)
      setManual(null)
    } catch {
      setManual({ link, state: stamped })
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
