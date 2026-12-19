// Reader preferences are separate from the saved trials and from Bible content.
;(() => {
  const styleKey='strongholds.buttonStyle'
  const styles=['Sunlight','Outline','Ivory','Ember','Glass']
  const choices=el('style-options')
  function apply(name) {
    reader.dataset.style=name
    for (const option of choices.children)
      option.setAttribute('aria-pressed',String(option.dataset.style===name))
  }
  for (const name of styles) {
    const option=el('style-option').content.firstElementChild.cloneNode(true)
    option.dataset.style=name
    option.querySelector('.style-name').textContent=name
    option.onclick=()=>{
      apply(name)
      try { localStorage.setItem(styleKey,name) } catch {}
      el('styles').close()
    }
    choices.append(option)
  }
  let saved
  try { saved=localStorage.getItem(styleKey) } catch {}
  apply(styles.includes(saved) ? saved : styles[0])
  el('settings').onclick=()=>el('styles').showModal()

  const picker=el('versions')
  const strip=el('version-strip')
  const status=el('version-status')
  // Available translations represented in ECPA bestseller lists. Prefer the
  // current NASB edition to giving the same translation two leading slots.
  const featured=[111,110,2692,1588]
  const rank=item=>featured.includes(item.id) ? featured.indexOf(item.id) : featured.length
  let catalog, expires=0
  function scroll(step) {
    strip.scrollBy({left:step*Math.max(145,strip.clientWidth-90),
      behavior:reduceMotion.matches ? 'instant' : 'smooth'})
  }
  function updateArrows() {
    el('versions-back').disabled=strip.scrollLeft<=1
    el('versions-forward').disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1
  }
  strip.onscroll=updateArrows
  // Phones and trackpads scroll natively. Give a mouse drag the same result.
  let drag
  strip.onpointerdown=e=>{
    if(e.pointerType==='mouse' && e.button===0)
      drag={id:e.pointerId, x:e.clientX, left:strip.scrollLeft}
  }
  strip.onpointermove=e=>{
    if (drag?.id!==e.pointerId || !(e.buttons&1)) return
    const dx=e.clientX-drag.x
    if (!strip.hasPointerCapture(e.pointerId)){
      if (Math.abs(dx)<5) return
      strip.setPointerCapture(e.pointerId)
      strip.classList.add('dragging')
    }
    strip.scrollLeft=drag.left-dx
  }
  strip.onpointerup=strip.onpointercancel=strip.onlostpointercapture=()=>{
    drag=null
    strip.classList.remove('dragging')
  }
  new ResizeObserver(updateArrows).observe(strip)
  el('versions-back').onclick=()=>scroll(-1)
  el('versions-forward').onclick=()=>scroll(1)
  picker.onkeydown=e=>{
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    const step=e.key==='ArrowRight' ? 1 : -1
    const cards=[...strip.querySelectorAll('button:enabled')]
    const index=cards.indexOf(document.activeElement)
    if (index<0) scroll(step)
    else cards[index+step]?.focus()
  }
  function card(item,book) {
    const button=document.createElement('button')
    const abbr=document.createElement('strong')
    const title=document.createElement('span')
    abbr.textContent=item.abbr
    title.textContent=item.title
    button.title=item.title
    button.append(abbr,title)
    button.setAttribute('aria-pressed',String(item.id===edition.id))
    if (item.books && !item.books.includes(book)) {
      button.disabled=true
      const note=document.createElement('small')
      note.textContent='Book unavailable'
      button.append(note)
    }
    button.onclick=async()=>{
      if (button.getAttribute('aria-pressed')==='true') return
      // Keep the strip open while the reader compares translations.
      for (const other of strip.children) {
        other.setAttribute('aria-pressed',String(other===button))
        other.removeAttribute('aria-busy')
      }
      button.setAttribute('aria-busy','true')
      await readScroll(verseIndex,{version:item})
      button.removeAttribute('aria-busy')
    }
    return button
  }
  el('version').onclick=async()=>{
    if (reader.hasAttribute('aria-busy')) return
    picker.showModal()
    const book=trials[current].remedies[verseIndex].id.split('.')[0]
    if (!catalog || Date.now()>=expires) {
      status.textContent='Loading English versions…'
      strip.replaceChildren()
      expires=Date.now()+300000
      catalog=bible.versions()
    }
    try {
      const list=await catalog
      if (!list.length) throw new Error()
      if (!picker.open) return
      const items=[...list].sort((a,b)=>rank(a)-rank(b) ||
        a.abbr.localeCompare(b.abbr))
      const cards=items.map(item=>card(item,book))
      strip.replaceChildren(...cards.sort((a,b)=>Number(a.disabled)-Number(b.disabled)))
      status.textContent=''
      strip.scrollLeft=0
      updateArrows()
    } catch {
      catalog=null
      status.textContent='Couldn’t load versions. Close and reopen to retry.'
    }
  }
})()
