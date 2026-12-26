// Parses CSV text into objects keyed by the header row.
// Handles quoted fields, doubled quotes, and line breaks inside quotes.
export function parseCsv(source) {
  const text = source.replace(/^\uFEFF/, '')
  const rows = []
  let row = []
  let field = ''
  let quoted = false

  const endField = () => {
    row.push(field)
    field = ''
  }
  const endRow = () => {
    endField()
    if (row.some((value) => value.trim() !== '')) rows.push(row)
    row = []
  }

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char !== '"') field += char
      else if (text[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = false
    } else if (char === '"') quoted = true
    else if (char === ',') endField()
    else if (char === '\n') endRow()
    else if (char !== '\r') field += char
  }
  if (field !== '' || row.length > 0) endRow()

  const [header = [], ...body] = rows
  const keys = header.map((key) => key.trim())
  return body.map((values) =>
    Object.fromEntries(keys.map((key, i) => [key, (values[i] ?? '').trim()])),
  )
}
