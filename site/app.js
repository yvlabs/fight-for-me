const el = id => document.getElementById(id)
let trials = [], current = 0, page = 0
const size = 6
const main = document.querySelector('main')
const desk = document.querySelector('.desk')
const options = el('options')
const filter = el('filter')
const inOverview = () => main.classList.contains('overview')
let listPosition = 0, lastTrial
let request, selected

// Change layout once. Animate the composited layers, never the canvas dimensions
// or the position of individual words. A second navigation supersedes the first.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const moves = new WeakMap()
function motion(node, frames, duration, delay=0) {
  moves.get(node)?.cancel()
  if (reduceMotion.matches || !node.animate) return
  moves.set(node,node.animate(frames,
    {duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.8,.25,1)'}))
}
function enter(node, from, duration=230, delay=0) {
  motion(node,[from,{opacity:1,translate:'0 0',scale:'1'}],duration,delay)
}
const heading = document.querySelector('.trial-heading')
const divider = desk.querySelector('.divider')
function liftTrial(origin) {
  const title = el('title')
  const end = title.getBoundingClientRect()
  const start = origin.word
  const dx = start.left + start.width/2 - end.left - end.width/2
  const dy = start.top + start.height/2 - end.top - end.height/2
  const scale = Math.min(start.width/end.width,start.height/end.height)
  const frames = [{
    transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',color:origin.color
  }]
  // A row just under the search bar has little distance to travel. Give it
  // a short lift before settling over the tower.
  if (dy<32) frames.push({
    transform:'translateY('+(Math.min(0,dy)-14)+'px) scale('+(scale+(1-scale)*.52)+')',offset:.52
  })
  frames.push({transform:'none',color:getComputedStyle(title).color})
  motion(title,frames,490)
  enter(el('storm'),{opacity:0,scale:'1.045'},450)
  const rise = origin.divider - divider.getBoundingClientRect().top
  if (divider.offsetHeight) enter(desk,{translate:'0 '+rise+'px'},500,25)
}
function moveScene(previous) {
  const vista = el('vista')
  const next = vista.getBoundingClientRect()
  const distance = previous.top + previous.height/2 - next.top - next.height/2
  const ratio = previous.height/next.height
  if (previous.width !== next.width || !ratio) return enter(vista,{opacity:0})
  enter(vista,{translate:'0 '+distance+'px',scale:String(ratio),opacity:.6},310)
}
function fanScrolls(direction=0,delay=0) {
  for (const [i,node] of [...el('scrolls').children].entries()) {
    enter(node,{opacity:0,translate:direction ? direction*24+'px 0' : '0 14px',scale:'.96'},215,delay+i*22)
  }
}

let tipSeen = false
const tipKey = 'strongholds.readingTipSeen'
try { tipSeen = localStorage.getItem(tipKey) === '1' } catch {}
function dismissTip() {
  el('destroy-tip').hidden = true
  if (tipSeen) return
  tipSeen = el('speak-tip').hidden = true
  try { localStorage.setItem(tipKey,'1') } catch {}
}
el('dismiss-tip').onclick = dismissTip
el('listen').addEventListener('click',dismissTip)
function tapVerse() {
  if (el('amen').disabled || !el('reader').classList.contains('revealed') || window.getSelection()?.type === 'Range') return
  dismissTip()
  narration.tapReading()
}
const readingSurface = target => desk.classList.contains('reading') && !target.closest('button,a,input')
main.addEventListener('mousedown', event => {
  // Rapid taps should advance words without double-clicking to select text.
  if (event.detail > 1 && readingSurface(event.target)) event.preventDefault()
})
main.addEventListener('click', event => {
  if (readingSurface(event.target)) tapVerse()
})
el('passage').onkeydown = e => {
  if (e.key !== 'Enter' && e.key !== ' ') return
  e.preventDefault()
  if (!e.repeat) tapVerse()
}

// Fit capitals by their rendered width so long names stay on one line.
function fitTitle() {
  const title = el('title')
  title.style.removeProperty('font-size')
  const width = el('vista').clientWidth
  const available = Math.min(width * .92, width - 2 * (el('back').getBoundingClientRect().right + 8))
  if (available > 0 && title.offsetWidth > available) {
    const size = parseFloat(getComputedStyle(title).fontSize)
    title.style.fontSize = size * available / title.offsetWidth + 'px'
  }
}
new ResizeObserver(fitTitle).observe(el('vista'))
document.fonts.ready.then(fitTitle)

// Fit the actual rendered text above the fixed controls and attribution.
// Keep scrolling available for unusually small viewports and enlarged system text.
function fitPassage() {
  if (!el('reader').classList.contains('revealed')) return
  const passage = el('passage')
  passage.classList.remove('fits')
  const fits = () => passage.scrollHeight <= passage.clientHeight && passage.scrollWidth <= passage.clientWidth
  let lo = 16
  let hi = Math.ceil(Math.min(innerWidth * .108, innerHeight * .145, 160))
  while (lo < hi) {
    const size = Math.ceil((lo + hi) / 2)
    passage.style.fontSize = size + 'px'
    if (fits()) lo = size
    else hi = size - 1
  }
  passage.style.fontSize = lo + 'px'
  // Even a fraction of a scrollable pixel lets a focused word shift on tap.
  passage.classList.toggle('fits', fits())
}
new ResizeObserver(fitPassage).observe(document.querySelector('.verse-stage'))
document.fonts.ready.then(fitPassage)

function closeReader() {
  request?.abort()
  selected?.removeAttribute('aria-busy')
  narration.clear()
  el('destroy-tip').hidden=true
  el('speak-tip').hidden=true
  el('reader').classList.remove('revealed')
  request = null
  window.battlefield?.reset()
  desk.classList.remove('reading','amen')
  el('amen').disabled = false
  desk.removeAttribute('aria-labelledby')
  el('reader').hidden = true
  el('passage').textContent = ''
  el('passage').style.removeProperty('font-size')
  el('credit').textContent = ''
}

function returnToScrolls() {
  const previous = el('vista').getBoundingClientRect()
  closeReader()
  moveScene(previous)
  fanScrolls()
  selected?.focus({preventScroll:true})
}

async function readScroll(button, id, reference) {
  if (button.getAttribute('aria-busy')==='true') return
  closeReader()
  selected = button
  button.setAttribute('aria-busy','true')
  const controller = new AbortController()
  request = controller
  narration.prepare(id,controller.signal)
  el('retry').hidden = el('amen').hidden = true
  el('reference').textContent = reference + ' · NIV'
  el('context').href = 'https://www.bible.com/bible/111/' + id + '.NIV'
  // Keep the chosen scroll on screen while the request is in flight.
  try {
    const {text, credit} = await bible.passage(id,controller.signal)
    if (controller.signal.aborted) return
    if (!text?.trim() || !credit?.trim()) throw new Error()
    el('credit').textContent = credit
    readingCue.display(text)
    el('reader').classList.add('revealed')
    el('amen').hidden = false
  } catch {
    if (controller.signal.aborted) return
    el('passage').textContent = 'This passage couldn’t load. Try again or read it on YouVersion.'
    controller.abort()
    narration.clear()
    el('retry').hidden = false
  }
  button.removeAttribute('aria-busy')
  for (const node of [desk,el('title'),el('storm'),heading]) moves.get(node)?.cancel()
  const previous = el('vista').getBoundingClientRect()
  desk.classList.add('reading')
  desk.setAttribute('aria-labelledby','reference')
  el('reader').hidden = false
  if (el('reader').classList.contains('revealed')) {
    el('destroy-tip').hidden = false
    el('speak-tip').hidden = tipSeen
    fitPassage()
    el('passage').scrollTop = 0
  }
  moveScene(previous)
  enter(el('reader'),{opacity:0},240)
  el('return').focus({preventScroll:true})
}
el('return').onclick = returnToScrolls
el('retry').onclick = () => selected?.click()
el('amen').onclick = () => {
  dismissTip()
  readingCue.unhighlight()
  el('amen').disabled = true
  const fade = () => desk.classList.add('amen')
  if (window.fortress) window.fortress.finish(fade)
  else fade()
}

function show(i, p=0, origin=null) {
  if (!trials.length) return
  const opening = inOverview()
  const changingTrial = i!==current
  const direction = opening ? 0 : Math.sign(i-current || p-page)
  for (const node of [el('title'),heading,el('vista'),el('storm'),desk]) moves.get(node)?.cancel()
  if (opening) {
    listPosition = window.scrollY
    main.classList.remove('overview')
    window.scrollTo(0,0)
    el('choose').focus({preventScroll:true})
  }
  closeReader()
  current = (i + trials.length) % trials.length
  const {name,remedies} = trials[current]
  const count = Math.ceil(remedies.length/size)
  page = (p+count)%count
  el('title').textContent = name
  el('title').dataset.size = name.length>13?'widest':name.length>9?'long':name.length>6?'medium':'short'
  fitTitle()
  el('scrolls').replaceChildren(...remedies.slice(page*size,page*size+size).map(({reference,id,theme})=>{
    const button = document.createElement('button')
    button.className='scroll'
    button.onclick=()=>readScroll(button,id,reference)
    const ref = document.createElement('span')
    ref.className='verse '+(reference.length>19?'long':reference.length>15?'medium':'')
    ref.textContent=reference
    const topic = document.createElement('span')
    topic.className='topic '+(theme.length>14?'long':'')
    topic.textContent=theme
    button.append(ref,topic)
    return button
  }))
  el('position').textContent = (page*size+1)+'–'+Math.min(page*size+size,remedies.length)+' of '+remedies.length
  el('pages').hidden = count<2
  if (origin) liftTrial(origin)
  else {
    if (opening) enter(el('vista'),{opacity:0,scale:'1.055'},360)
    if (opening || changingTrial) enter(heading,
      {opacity:0,translate:opening ? '0 20px' : direction*36+'px 0'},270)
  }
  fanScrolls(direction,origin ? 165 : 0)
}
function library() {
  const term = filter.value.trim().toLowerCase()
  const rows = document.createDocumentFragment()
  trials.forEach(({name},i)=>{
    if(!name.toLowerCase().includes(term)) return
    const row = document.createElement('button')
    row.className = 'trial-name'
    const word = document.createElement('span')
    word.textContent = name
    row.append(word)
    row.dataset.length = name.length>15?'widest':name.length>10?'long':'short'
    row.onclick = () => {
      lastTrial = row
      // Measure the actual letters in viewport coordinates before hiding the
      // scrolled list. The button itself spans almost the entire screen.
      show(i,0,{word:word.getBoundingClientRect(),color:getComputedStyle(row).color,
        divider:divider.getBoundingClientRect().top})
    }
    rows.append(row)
  })
  if(!rows.childElementCount) {
    const empty = document.createElement('p')
    empty.textContent = 'No matching trials.'
    rows.append(empty)
  }
  options.replaceChildren(rows)
  if(inOverview()) window.scrollTo(0,0)
}

// Let touch, wheel and trackpad scroll the document natively. Desktop pointer
// drags need explicit panning, since the rows are also clickable buttons.
let drag = null
options.addEventListener('pointerdown', e => {
  if(e.pointerType !== 'mouse' || e.button !== 0) return
  drag = {id:e.pointerId, y:e.clientY, top:window.scrollY}
})
options.addEventListener('pointermove', e => {
  if(drag?.id !== e.pointerId || !(e.buttons & 1)) return
  const delta = drag.y - e.clientY
  if(!options.hasPointerCapture(e.pointerId)){
    if(Math.abs(delta) < 6) return
    // Capturing on the list keeps the release from clicking the starting row.
    options.setPointerCapture(e.pointerId)
    options.classList.add('dragging')
  }
  window.scrollTo(0,drag.top + delta)
})
function endDrag(e){
  if(drag?.id !== e.pointerId) return
  drag = null
  options.classList.remove('dragging')
}
window.addEventListener('pointerup',endDrag)
window.addEventListener('pointercancel',endDrag)
options.addEventListener('lostpointercapture',endDrag)

// Keep keyboard-focused rows clear of the sticky areas at both edges.
const topbar = document.querySelector('.topbar')
const pinned = new ResizeObserver(() => {
  if(!inOverview())return
  options.style.setProperty('--topbar-height',topbar.offsetHeight + 8 + 'px')
  options.style.setProperty('--verse-height',desk.offsetHeight + 24 + 'px')
})
pinned.observe(topbar)
pinned.observe(desk)

function overview() {
  closeReader()
  main.classList.add('overview')
  window.scrollTo(0,listPosition)
  const target = lastTrial?.isConnected ? lastTrial : el('find')
  target.focus({preventScroll:true})
  enter(el('library'),{opacity:.2,translate:'0 -10px'})
  enter(desk,{opacity:.2,translate:'0 14px'})
}
el('choose').onclick = overview
el('find').onclick = () => {
  const bar = el('search-bar')
  bar.hidden = !bar.hidden
  el('find').setAttribute('aria-expanded', String(!bar.hidden))
  if (!bar.hidden) {
    enter(bar,{opacity:0,translate:'0 -6px'},160)
    return filter.focus()
  }
  if (filter.value) {
    filter.value = ''
    library()
  }
  el('find').focus()
}
filter.oninput = library
filter.onkeydown = e => {
  if(e.key==='Enter')options.querySelector('button')?.click()
}

// The overview passage is independent of the trial list and search.
async function loadHope(verse){
  el('hope-retry').hidden = true
  try {
    const {text,credit} = await bible.passage(verse.id)
    if (!text?.trim() || !credit?.trim()) throw new Error()
    el('hope-text').textContent = text
    el('hope-link').textContent = verse.reference + ' · NIV · YouVersion'
    el('hope-link').href = 'https://www.bible.com/bible/111/' + verse.id + '.NIV'
    el('hope-credit').textContent = credit
    el('hope-content').hidden = false
    enter(el('hope-content'),{opacity:0})
  } catch {
    el('hope-retry').hidden = false
  }
}
el('about').onclick=event=>{
  event.preventDefault()
  el('details').showModal()
}
for(const dialog of document.querySelectorAll('dialog')){
  dialog.querySelector('[data-close]').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
}
el('back').onclick=()=>show(current-1)
el('forward').onclick=()=>show(current+1)
el('earlier').onclick=()=>show(current,page-1)
el('later').onclick=()=>show(current,page+1)
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey)return
  if(inOverview()){
    if(e.key==='Escape' && !el('search-bar').hidden){
      e.preventDefault()
      el('find').click()
    }
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      const row = options.contains(e.target) ? e.target : null
      const next = !row ? options.querySelector('button') :
        (e.key==='ArrowDown' ? row.nextElementSibling : row.previousElementSibling)
      if(next){
        e.preventDefault()
        next.focus()
      }
    }
    return
  }
  if(e.key==='Escape')return el('reader').hidden ? overview() : returnToScrolls()
  if(e.key==='ArrowLeft')show(current-1)
  if(e.key==='ArrowRight')show(current+1)
})
function updateScrolls(next,name) {
  const old = trials[current]?.name
  const wasOverview = inOverview()
  trials = next
  if (name && filter.value && !name.toLowerCase().includes(filter.value.trim().toLowerCase())) filter.value=''
  library()
  if (!name && wasOverview) return
  const index = trials.findIndex(t=>t.name===(name || old))
  if (index<0) return overview()
  lastTrial = [...options.children].find(row=>row.textContent===trials[index].name)
  show(index)
}
el('add').onclick = () => {
  if (request && el('reader').hidden) closeReader()
  personal.open(inOverview() ? '' : trials[current].name)
}
Promise.all([
  fetch('trials.json').then(r=>r.json()),
  fetch('books.json').then(r=>r.json()).catch(()=>null)
]).then(([data,books])=>{
  trials=data.trials
  if (books) {
    trials=personal.init(data.trials,books,updateScrolls)
    el('add').disabled=false
  } else el('add').hidden=true
  library()
  el('hope-retry').onclick = () => loadHope(data.overviewVerse)
  loadHope(data.overviewVerse)
}).catch(()=>{el('error').hidden=false})
