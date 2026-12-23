// Store only the reader's labels and references. Rebuild each scroll from these
// fields, never from saved HTML, Scripture or audio URLs.
const personal = (() => {
  const key = 'strongholds.scrolls.v1'
  const byId = id => document.getElementById(id)
  const editor = byId('editor')
  const form = byId('custom')
  const trial = byId('trial-input')
  const verse = byId('verse-input')
  const save = byId('save')
  const error = byId('custom-error')
  const clean = text => text.trim().replace(/\s+/gu,' ')
  const lookup = text => text.toLowerCase().replace(/[.\s]/g,'')
  const aliases = new Map([['psalms','PSA'],['ps','PSA'],['songofsolomon','SNG']])
  let books, defaults, onChange, pending
  let entries = [], combined = []

  function parse(raw) {
    const parts = raw.trim().match(/^(.+?)\s*(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/u)
    if (!parts) return
    const book = aliases.get(lookup(parts[1]))
    const chapter = Number(parts[2]), start = Number(parts[3]), end = Number(parts[4] ?? start)
    if (!book || !chapter || chapter>150 || !start || end<start || end>176) return
    const range = start === end ? String(start) : start+'-'+end
    return {
      id: book+'.'+chapter+'.'+range,
      reference: books[book]+' '+chapter+':'+range.replace('-','–'),
      theme: 'My scroll', custom:true
    }
  }

  // Accept only canonical reference IDs, using the same bounds as Add.
  function fromId(id) {
    const parts=/^([A-Z0-9]{3})\.(\d{1,3})\.(\d{1,3}(?:-\d{1,3})?)$/.exec(id)
    if (!parts || !books?.[parts[1]]) return
    const ref=parse(parts[1]+' '+parts[2]+':'+parts[3])
    if (ref?.id===id) return {...ref,shared:true,theme:'Shared'}
  }

  function rebuild() {
    const all = defaults.map(t => ({...t,remedies:[...t.remedies]}))
    const names = new Map(all.map(t => [t.name.toLowerCase(),t]))
    for (const {name,reference} of entries) {
      const remedy = parse(reference)
      if (!remedy) continue
      let item = names.get(name.toLowerCase())
      if (!item) {
        item = {name,remedies:[]}
        names.set(name.toLowerCase(),item)
        all.unshift(item)
      }
      if (!item.remedies.some(r=>r.id===remedy.id)) item.remedies.unshift(remedy)
    }
    combined = all
    byId('trial-names').replaceChildren(...all.map(t=>new Option(t.name,t.name)))
  }

  function message(text='') {
    error.hidden = !text
    error.textContent = text
    if (text) error.scrollIntoView({block:'nearest'})
  }
  function store(next) {
    try {
      if (next.length) localStorage.setItem(key,JSON.stringify(next))
      else localStorage.removeItem(key)
    } catch {
      message('This browser couldn’t save changes. Check its site storage settings.')
      return false
    }
    entries = next
    rebuild()
    return true
  }

  function list() {
    byId('saved').hidden = !entries.length
    byId('my-scrolls').replaceChildren(...entries.map(entry=>{
      const row = document.createElement('li')
      const label = document.createElement('span')
      label.textContent = entry.name+' · '+entry.reference
      const remove = document.createElement('button')
      remove.textContent = 'Remove'
      remove.setAttribute('aria-label','Remove '+label.textContent)
      remove.onclick = () => {
        if (pending) return
        if (remove.textContent !== 'Confirm') {
          remove.textContent = 'Confirm'
          remove.setAttribute('aria-label','Confirm removal of '+label.textContent)
          remove.onblur = () => {
            remove.textContent = 'Remove'
            remove.setAttribute('aria-label','Remove '+label.textContent)
          }
          return
        }
        if (!store(entries.filter(e=>e!==entry))) return
        list()
        onChange(combined)
        trial.focus()
      }
      row.append(label,remove)
      return row
    }).reverse())
  }

  function idle() {
    pending?.abort()
    pending = null
    save.disabled = false
    save.textContent = 'Save scroll'
  }
  editor.onclose = () => {
    idle()
    form.reset()
    byId('my-scrolls').replaceChildren()
  }
  form.oninput = () => { idle(); message() }
  form.onsubmit = async event => {
    event.preventDefault()
    if (pending) return
    message()
    const proposed = clean(trial.value)
    if (!proposed) return message('Enter a trial name.')
    const existing = combined.find(t=>t.name.toLowerCase()===proposed.toLowerCase())
    const name = existing?.name ?? proposed
    const ref = parse(verse.value)
    if (!ref) return message('Use a book, chapter and verse, such as John 3:16. Keep ranges within one chapter.')
    if (existing?.remedies.some(r=>r.id===ref.id)) return message('This trial already has that scroll.')
    const controller = new AbortController()
    pending = controller
    save.disabled = true
    save.textContent = 'Checking reference…'
    try {
      // The passage endpoint can silently truncate ranges at the chapter end.
      const ids = new Set(await bible.verses(ref.id,controller.signal))
      if (controller.signal.aborted || !editor.open) return
      const [book,chapter,range] = ref.id.split('.')
      const [first,last=first] = range.split('-').map(Number)
      for (let n=first;n<=last;n++) {
        if (!ids.has(book+'.'+chapter+'.'+n)) return message('That verse or range isn’t in this NIV chapter. Check the numbers.')
      }
    } catch {
      if (!controller.signal.aborted) message('Couldn’t verify the chapter. Check the reference and your connection, then try again.')
      return
    } finally {
      if (pending === controller) idle()
    }
    if (!store([...entries,{name,reference:ref.reference}])) return
    editor.close()
    onChange(combined,name)
  }

  function init(data,titles,change) {
    books = titles
    defaults = data
    onChange = change
    for (const [id,title] of Object.entries(books)) {
      aliases.set(lookup(id),id)
      aliases.set(lookup(title),id)
    }
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      if (Array.isArray(saved)) entries = saved.filter(e=>
        typeof e?.name==='string' && clean(e.name) && e.name.length<=36 &&
        typeof e.reference==='string' && e.reference.length<=54 && parse(e.reference))
    } catch {}
    rebuild()
    return combined
  }

  function open(name='') {
    message()
    trial.value = name
    byId('saved').open = false
    list()
    editor.showModal()
    editor.scrollTop = 0
    const firstField = name ? verse : trial
    firstField.focus()
  }
  function hasSavedScrolls() {
    try { return !!localStorage.getItem(key) } catch { return false }
  }
  return {init,open,hasSavedScrolls,fromId}
})()
