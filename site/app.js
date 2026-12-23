const el = id => document.getElementById(id)
let trials = [], current = 0, page = 0
const size = 6
const main = document.querySelector('main')
const desk = document.querySelector('.desk')
const options = el('options')
const filter = el('filter')
const inOverview = () => main.classList.contains('overview')
let listPosition = 0, listAnchor, lastTrial
let request, verseIndex=0
let edition={id:111,abbr:'NIV'}

// Change layout once. Animate the composited layers, never the canvas dimensions
// or the position of individual words. A second navigation supersedes the first.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const moves = new WeakMap()
function motion(node, frames, duration, delay=0) {
  moves.get(node)?.cancel()
  if (reduceMotion.matches || !node.animate) return
  const animation=node.animate(frames,
    {duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.8,.25,1)'})
  moves.set(node,animation)
  return animation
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
  // On short screens the overview divider follows the entire list.
  const rise = Math.min(innerHeight,origin.divider) - divider.getBoundingClientRect().top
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

const promptText = el('read-prompt')
const passageText = el('passage')
const reader = el('reader')

// Fetch in parallel with the full black interlude. Keep the scrolls in place
// under the fade and switch layouts only when the screen is fully covered.
async function introduce(signal, remedies) {
  main.inert=true
  promptText.hidden=false
  const exitMs=reduceMotion.matches || !promptText.animate ? 0 : 300
  motion(promptText,[{opacity:0},{opacity:1,offset:.7},{opacity:1}],220)
  motion(promptText.firstElementChild,[{opacity:0},{opacity:0,offset:.7},{opacity:1}],220)
  // The two seconds include both fades. A slow network should never prolong
  // the cue or prevent the reader from returning to the scrolls.
  await new Promise(resolve=>setTimeout(resolve,2000-exitMs))
  if (signal.aborted) return
  stageReader(remedies)
  revealReader(signal,exitMs)
}
function stageReader(remedies) {
  for (const node of [desk,el('title'),el('storm'),heading,el('vista')]) moves.get(node)?.cancel()
  desk.classList.add('reading')
  desk.setAttribute('aria-labelledby','reference')
  setReferences(remedies)
  el('amen').hidden=el('retry').hidden=true
  passageText.textContent='Loading…'
  reader.hidden=false
}
function hidePrompt() {
  moves.get(promptText)?.cancel()
  moves.get(promptText.firstElementChild)?.cancel()
  promptText.hidden=true
  main.inert=false
}
async function revealReader(signal,exitMs) {
  // Separate the two text layers with a moment of solid black.
  motion(promptText.firstElementChild,[{opacity:1},{opacity:0,offset:.48},{opacity:0}],exitMs)
  const fade=motion(promptText,[{opacity:1},{opacity:1,offset:.5},{opacity:0}],exitMs)
  if (fade) await fade.finished.catch(()=>{})
  if (signal.aborted) return
  hidePrompt()
  el('return').focus({preventScroll:true})
}

// Only manual reading can finish a passage automatically. Give the last
// word time to register and let explicit navigation take precedence.
let amenTimer
function cancelAutoAmen() {
  clearTimeout(amenTimer)
  el('amen').classList.remove('completing')
}
function queueAutoAmen() {
  const button=el('amen')
  button.classList.add('completing')
  amenTimer=setTimeout(()=>button.click(),reduceMotion.matches ? 450 : 860)
}
el('listen').addEventListener('click',cancelAutoAmen)
el('version').addEventListener('click',cancelAutoAmen)

function tapVerse() {
  if (el('amen').disabled || !reader.classList.contains('revealed') ||
      reader.hasAttribute('aria-busy') || window.getSelection()?.type === 'Range') return
  if (narration.tapReading()) queueAutoAmen()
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
const stage = document.querySelector('.verse-stage')
const tools = document.querySelector('.passage-tools')
let lastFit
function fitPassage() {
  if (!reader.classList.contains('revealed')) return
  const passage = passageText
  const hiLimit = Math.ceil(Math.min(innerWidth * .108, innerHeight * .145, 160))
  const room = stage.clientHeight-tools.offsetHeight-parseFloat(getComputedStyle(tools).marginTop)
  const key = [stage.clientWidth,room,hiLimit].join(':')
  // One verse update can trigger both observers. Only measure it once.
  if (key===lastFit || room<=0) return
  lastFit=key
  const top=passage.scrollTop
  passage.classList.remove('fits')
  const fits = () => passage.scrollHeight <= passage.clientHeight && passage.scrollWidth <= passage.clientWidth
  let lo = 16
  let hi = hiLimit
  while (lo < hi) {
    const size = Math.ceil((lo + hi) / 2)
    passage.style.fontSize = size + 'px'
    if (fits()) lo = size
    else hi = size - 1
  }
  passage.style.fontSize = lo + 'px'
  // Even a fraction of a scrollable pixel lets a focused word shift on tap.
  passage.classList.toggle('fits', fits())
  if (top) passage.scrollTop=top
}
const passageLayout=new ResizeObserver(fitPassage)
passageLayout.observe(stage)
passageLayout.observe(tools)
document.fonts.ready.then(()=>{lastFit=null;fitPassage()})

function stopPassage(switching=false) {
  cancelAutoAmen()
  request?.abort()
  hidePrompt()
  moves.get(passageText)?.cancel()
  narration.clear(switching)
  request = null
  reader.removeAttribute('aria-busy')
}
function closeReader() {
  stopPassage()
  el('reader').classList.remove('revealed')
  window.battlefield?.reset()
  desk.classList.remove('reading','amen')
  el('amen').disabled = false
  desk.removeAttribute('aria-labelledby')
  el('reader').hidden = true
  passageText.textContent = ''
  passageText.style.removeProperty('font-size')
  el('credit').textContent = ''
}

function returnToScrolls() {
  const previous = el('vista').getBoundingClientRect()
  const targetPage = Math.floor(verseIndex/size)
  if (page!==targetPage) show(current,targetPage)
  else {
    closeReader()
    gameLinks.scrolls(false)
    // Allow copying or opening a scroll with the newly selected version.
    const trial=trials[current]
    for (const [i,node] of [...el('scrolls').children].entries())
      node.href=gameLinks.verseURL(trial,trial.remedies[page*size+i],edition)
    fanScrolls()
  }
  moveScene(previous)
  el('scrolls').children[verseIndex%size]?.focus({preventScroll:true})
}

// Store identifiers only. Never persist Scripture, audio or reading progress.
const bookmarkKey='strongholds.bookmarks.v1'
let bookmarks=[], statusTimer
const isSaved=(trial,id=null)=>bookmarks.some(item=>item.trial===trial && item.id===id)
function saveStatus(message) {
  const status=el('save-status')
  clearTimeout(statusTimer)
  status.textContent=message
  status.hidden=false
  statusTimer=setTimeout(()=>{status.hidden=true},1800)
}
function refreshStars() {
  el('open-saves').hidden=!bookmarks.length
  const trial=trials[current]?.name
  el('trial-star').setAttribute('aria-pressed',String(isSaved(trial)))
  el('favorite').setAttribute('aria-pressed',String(isSaved(trial,el('favorite').dataset.passage)))
  for (const scroll of el('scrolls').children)
    scroll.classList.toggle('starred',isSaved(trial,scroll.dataset.passage))
}
function writeBookmarks(next) {
  try {
    localStorage.setItem(bookmarkKey,JSON.stringify(next))
  } catch {
    saveStatus('Couldn’t save changes. Check browser storage.')
    return false
  }
  bookmarks=next
  refreshStars()
  return true
}
function loadBookmarks() {
  try {
    const stored=JSON.parse(localStorage.getItem(bookmarkKey))
    if (Array.isArray(stored)) {
      bookmarks=stored.filter(item=>typeof item?.trial==='string' &&
        (item.id===null || (typeof item.id==='string' && Number.isInteger(item.version?.id) &&
         typeof item.version.abbr==='string')))
    } else {
      // Old stars appeared on every matching scroll, regardless of trial.
      const legacy=JSON.parse(localStorage.getItem('strongholds.favorites'))
      if (Array.isArray(legacy)) {
        const ids=new Set(legacy)
        const migrated=trials.flatMap(({name,remedies})=>remedies.filter(r=>ids.has(r.id))
          .map(({id})=>({trial:name,id,version:{id:111,abbr:'NIV'}})))
        if (writeBookmarks(migrated)) localStorage.removeItem('strongholds.favorites')
      }
    }
  } catch { /* Reading still works when browser storage is blocked. */ }
  refreshStars()
}
function toggleBookmark(id=null) {
  const trial=trials[current].name
  const remove=isSaved(trial,id)
  const item={trial,id}
  const remedies=trials[current].remedies
  if (remedies.some(r=>r.shared && (!id || r.id===id))) item.link=location.hash
  if (id) item.version={id:edition.id,abbr:edition.abbr}
  const next=remove ? bookmarks.filter(b=>b.trial!==trial || b.id!==id) : [item,...bookmarks]
  if (writeBookmarks(next)) saveStatus(remove ? 'Removed from Saved' : id ? 'Trial and passage saved' : 'Trial saved')
}
el('trial-star').onclick=()=>toggleBookmark()
el('favorite').onclick=()=>{
  if (!reader.hasAttribute('aria-busy')) toggleBookmark(el('favorite').dataset.passage)
}
el('play-reference').onclick=()=>el('listen').click()

function renderBookmarks() {
  const list=el('bookmark-list')
  list.replaceChildren(...bookmarks.map((item,index)=>{
    const i=trials.findIndex(t=>t.name===item.trial)
    const j=trials[i]?.remedies.findIndex(r=>r.id===item.id) ?? -1
    const passage=trials[i]?.remedies[j]
    const row=document.createElement('li')
    const linked=typeof item.link==='string' && item.link.startsWith('#/trial/')
    const unavailable=!linked && (i<0 || (item.id!==null && !passage))
    const open=document.createElement(unavailable ? 'button' : 'a')
    const detail=document.createElement('span')
    open.textContent=item.trial
    if (unavailable) open.disabled=true
    else open.dataset.nav=''
    detail.textContent=unavailable ? 'No longer available' : item.id ?
      (passage?.reference || item.id)+' · '+item.version.abbr : 'All scrolls'
    open.append(detail)
    const href=linked ? item.link : unavailable ? null : passage ?
      gameLinks.verseURL(trials[i],passage,item.version) : gameLinks.trialURL(trials[i])
    if (href) gameLinks.bind(open,href,()=>{
      el('bookmarks').close()
      lastTrial=el('open-saves')
      if (linked) return gameLinks.open(item.link)
      show(i,passage ? Math.floor(j/size) : 0)
      if (passage) {
        edition=item.version
        readScroll(j,{initial:true})
      }
    })
    const remove=document.createElement('button')
    remove.textContent='Remove'
    remove.setAttribute('aria-label','Remove '+item.trial+' '+detail.textContent)
    remove.onclick=()=>{
      if (!writeBookmarks(bookmarks.filter(b=>b!==item))) {
        el('bookmarks').close()
        return
      }
      if (!bookmarks.length) {
        el('bookmarks').close()
        el('find').focus()
      } else {
        renderBookmarks()
        list.children[Math.min(index,bookmarks.length-1)].firstChild.focus()
      }
    }
    row.append(open,remove)
    return row
  }))
}
el('open-saves').onclick=()=>{
  renderBookmarks()
  el('bookmarks').showModal()
}

const shortBooks = {
  GEN:'Gen', EXO:'Ex', LEV:'Lev', NUM:'Num', DEU:'Deut', JOS:'Josh', JDG:'Judg', RUT:'Ruth',
  '1SA':'1 Sam', '2SA':'2 Sam', '1KI':'1 Kgs', '2KI':'2 Kgs', '1CH':'1 Chr', '2CH':'2 Chr',
  EZR:'Ezra', NEH:'Neh', EST:'Est', JOB:'Job', PSA:'Ps', PRO:'Prov', ECC:'Eccl', SNG:'Song',
  ISA:'Isa', JER:'Jer', LAM:'Lam', EZK:'Ezek', DAN:'Dan', HOS:'Hos', JOL:'Joel', AMO:'Amos',
  OBA:'Obad', JON:'Jon', MIC:'Mic', NAM:'Nah', HAB:'Hab', ZEP:'Zeph', HAG:'Hag', ZEC:'Zech',
  MAL:'Mal', MAT:'Matt', MRK:'Mk', LUK:'Lk', JHN:'Jn', ACT:'Acts', ROM:'Rom', '1CO':'1 Cor',
  '2CO':'2 Cor', GAL:'Gal', EPH:'Eph', PHP:'Phil', COL:'Col', '1TH':'1 Thess', '2TH':'2 Thess',
  '1TI':'1 Tim', '2TI':'2 Tim', TIT:'Tit', PHM:'Phlm', HEB:'Heb', JAS:'Jas', '1PE':'1 Pet',
  '2PE':'2 Pet', '1JN':'1 Jn', '2JN':'2 Jn', '3JN':'3 Jn', JUD:'Jude', REV:'Rev'
}
function setReferences(remedies) {
  const count=remedies.length
  const {id,reference}=remedies[verseIndex]
  el('verse-name').textContent=reference
  el('favorite').dataset.passage=id
  refreshStars()
  el('version').querySelector('span').textContent=edition.abbr
  el('version').setAttribute('aria-label','Bible version, '+edition.abbr)
  el('context').href='https://www.bible.com/bible/'+edition.id+'/'+id+'.'+encodeURIComponent(edition.abbr)
  for (const [name,step,direction] of [['prev-verse',-1,'Previous'],['next-verse',1,'Next']]) {
    const button=el(name)
    const neighbor=remedies[(verseIndex+step+count)%count]
    const [book,chapter,verses]=neighbor.id.split('.')
    gameLinks.bind(button,gameLinks.verseURL(trials[current],neighbor,edition),()=>adjacent(step))
    button.hidden=count===1
    button.querySelector('span').textContent=shortBooks[book].replace(' ',' ')+' '+chapter+':'+verses.replace('-','–')
    button.setAttribute('aria-label',direction+' verse, '+neighbor.reference)
  }
}

// Wait for the new reading before moving the old text. The background,
// controls and tower stay still even if the network is slow.
async function slideOut(direction) {
  if (reduceMotion.matches || !passageText.animate) return
  const animation=passageText.animate([{opacity:1,translate:'0 0'},
    {opacity:0,translate:-direction*26+'px 0'}],{duration:135,easing:'ease-in',fill:'forwards'})
  moves.set(passageText,animation)
  await animation.finished.catch(()=>{})
  animation.cancel()
}
async function readScroll(index, {initial=false, direction=0, version, linkedVersion, completed=false}={}) {
  // A newer comparison can interrupt an earlier translation request.
  if (!promptText.hidden || (!version && reader.hasAttribute('aria-busy'))) return
  version ??= edition
  if (initial) verseIndex=index
  const remedies=trials[current].remedies
  const {id}=remedies[index]
  stopPassage(!initial)
  request = new AbortController()
  const {signal}=request
  reader.setAttribute('aria-busy','true')
  if (initial) {
    gameLinks.reading(true,index,linkedVersion ? {id:linkedVersion} : version,completed)
    if (completed) {
      desk.classList.add('amen')
      el('amen').disabled=true
      window.fortress?.restoreAmen()
      stageReader(remedies)
    }
  }
  const covered=initial && !completed ? introduce(signal,remedies) : null
  if (linkedVersion) {
    // A URL supplies only the numeric ID. Use YouVersion's label and coverage.
    const known=new Map([[111,'NIV'],[12,'ASV'],[3034,'BSB'],[1932,'FBV']])
    const selected=known.has(linkedVersion) ? {id:linkedVersion,abbr:known.get(linkedVersion)}
      : (await bible.versions().catch(()=>[])).find(v=>v.id===linkedVersion)
    if (signal.aborted) return
    if (!selected) saveStatus('Version unavailable. Showing NIV.')
    version=selected || {id:111,abbr:'NIV'}
    edition=version
    if (!reader.hidden) setReferences(remedies)
  }
  const available=!version.books || version.books.includes(id.split('.')[0])
  // Check coverage behind the opening cue, or after a short pause to skip
  // intermediate choices when browsing rapidly. Never hold up the text.
  const metadata=available && (async()=>{
    if (!initial) await new Promise(resolve=>setTimeout(resolve,220))
    if (!signal.aborted) return bible.audio(id,signal,version.id)
  })().catch(()=>null)
  let result
  try {
    if (available) result=await bible.passage(id,signal,version.id)
  } catch {
    // Missing verses still leave navigation and retry available.
  }
  if (signal.aborted) return
  if (initial) await covered
  else await slideOut(direction)
  if (signal.aborted) return

  verseIndex=index
  edition=version
  gameLinks.reading(false,index,edition,el('amen').disabled)
  if (!initial) setReferences(remedies)
  const loaded=!!result?.text?.trim()
  reader.classList.toggle('revealed',loaded)
  reader.removeAttribute('aria-busy')
  el('retry').hidden=loaded
  el('retry').textContent=available ? 'Try again' : 'Choose version'
  el('retry').onclick=()=>available ? readScroll(verseIndex) : el('version').click()
  el('amen').hidden=!loaded
  if (loaded) {
    el('credit').textContent=result.credit || ''
    lastFit=null
    readingCue.display(result.text)
    narration.prepare(metadata,signal)
  } else {
    narration.clear()
    el('credit').textContent=''
    passageText.style.removeProperty('font-size')
    passageText.classList.remove('fits')
    passageText.textContent=available ? 'This passage couldn’t load. Try again or choose another version.'
      : version.abbr+' doesn’t include this book. Choose another version.'
  }
  fitPassage()
  passageText.scrollTop=0
  reader.querySelector('footer').scrollTop=0
  if (!initial) enter(passageText,{opacity:0,translate:direction*32+'px 0'},245)
}
function adjacent(step) {
  if (el('reader').hasAttribute('aria-busy')) return
  const count=trials[current].remedies.length
  if(count>1) readScroll((verseIndex+step+count)%count,{direction:step})
}
gameLinks.bind(el('return'),'./',()=>history.back())
el('amen').onclick = () => {
  cancelAutoAmen()
  readingCue.unhighlight()
  el('amen').disabled = true
  gameLinks.complete()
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
    // A first save can insert Saved above the rows while the list is away.
    listAnchor = lastTrial?.isConnected ? {node:lastTrial, top:lastTrial.getBoundingClientRect().top} : null
    main.classList.remove('overview')
    window.scrollTo(0,0)
    el('choose').focus({preventScroll:true})
  }
  closeReader()
  current = (i + trials.length) % trials.length
  const {name,remedies} = trials[current]
  const count = Math.ceil(remedies.length/size)
  page = (p+count)%count
  gameLinks.scrolls(opening)
  for (const [key,step] of [['back',-1],['forward',1]]) {
    const next=trials[(current+step+trials.length)%trials.length]
    gameLinks.bind(el(key),gameLinks.trialURL(next),()=>show(current+step))
  }
  for (const [key,step] of [['earlier',-1],['later',1]]) {
    const next=(page+step+count)%count
    gameLinks.bind(el(key),gameLinks.trialURL(trials[current],next),()=>show(current,page+step))
  }
  el('title').textContent = name
  el('title').dataset.size = name.length>13?'widest':name.length>9?'long':name.length>6?'medium':'short'
  fitTitle()
  el('scrolls').replaceChildren(...remedies.slice(page*size,page*size+size).map(({id,reference,theme},offset)=>{
    const button = document.createElement('a')
    button.dataset.nav=''
    button.className='scroll'
    button.dataset.passage=id
    const index=page*size+offset
    gameLinks.bind(button,gameLinks.verseURL(trials[current],remedies[index],edition),
      ()=>readScroll(index,{initial:true}))
    const ref = document.createElement('span')
    ref.className='verse '+(reference.length>19?'long':reference.length>15?'medium':'')
    ref.textContent=reference
    const topic = document.createElement('span')
    topic.className='topic '+(theme.length>14?'long':'')
    topic.textContent=theme
    button.append(ref,topic)
    return button
  }))
  refreshStars()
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
    const row = document.createElement('a')
    row.dataset.nav=''
    row.className = 'trial-name'
    const word = document.createElement('span')
    word.textContent = name
    row.append(word)
    row.dataset.length = name.length>15?'widest':name.length>10?'long':'short'
    gameLinks.bind(row,gameLinks.trialURL(trials[i]),()=>{
      lastTrial = row
      // Measure the actual letters in viewport coordinates before hiding the
      // scrolled list. The button itself spans almost the entire screen.
      show(i,0,{word:word.getBoundingClientRect(),color:getComputedStyle(row).color,
        divider:divider.getBoundingClientRect().top})
    })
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
  gameLinks.libraryPage()
  const offset = listAnchor?.node.isConnected
    ? window.scrollY + listAnchor.node.getBoundingClientRect().top - listAnchor.top
    : listPosition
  window.scrollTo(0,listPosition===0 ? 0 : offset)
  const target = lastTrial?.isConnected && !lastTrial.hidden ? lastTrial : el('find')
  target.focus({preventScroll:true})
  enter(el('library'),{opacity:.5},155)
  enter(desk,{opacity:.5},155)
}
gameLinks.bind(el('choose'),'./',()=>history.back())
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
  if(e.key==='Enter')options.querySelector('.trial-name')?.click()
}

// The overview passage is independent of the trial list and search.
async function loadHope(verse){
  el('hope-retry').hidden = true
  try {
    const {text,credit} = await bible.passage(verse.id)
    if (!text?.trim()) throw new Error()
    el('hope-text').textContent = text
    el('hope-link').textContent = verse.reference + ' · NIV · YouVersion'
    el('hope-link').href = 'https://www.bible.com/bible/111/' + verse.id + '.NIV'
    el('hope-credit').textContent = credit || ''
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
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey)return
  if(inOverview()){
    if(e.key==='Escape' && !el('search-bar').hidden){
      e.preventDefault()
      el('find').click()
    }
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      const row = options.contains(e.target) ? e.target : null
      const next = !row ? options.querySelector('.trial-name') :
        (e.key==='ArrowDown' ? row.nextElementSibling : row.previousElementSibling)
      if(next){
        e.preventDefault()
        next.focus()
      }
    }
    return
  }
  if (!promptText.hidden) {
    if (e.key==='Escape') history.back()
    return
  }
  if(e.key==='Escape')return history.back()
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault()
    const step=e.key==='ArrowLeft' ? -1 : 1
    if (el('reader').hidden) show(current+step)
    else adjacent(step)
  }
})
function updateScrolls(next,name) {
  const old = trials[current]?.name
  const wasOverview = inOverview()
  trials = [...next]
  // Removing a custom scroll should also remove any corresponding save.
  if (!name) {
    const kept=bookmarks.filter(b=>b.link || trials.some(t=>t.name===b.trial &&
      (!b.id || t.remedies.some(r=>r.id===b.id))))
    if (kept.length!==bookmarks.length) writeBookmarks(kept)
  }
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
const bookIndex=fetch('books.json').then(r=>r.json()).catch(()=>null)
fetch('trials.json').then(r=>r.json()).then(async data=>{
  el('hope-retry').onclick = () => loadHope(data.overviewVerse)
  loadHope(data.overviewVerse)
  // Personal entries depend on the book index. Everyone else can browse
  // while it downloads, without a second render replacing a scrolled list.
  trials=[...data.trials]
  function displayList() {
    loadBookmarks()
    library()
    gameLinks.start()
  }
  const custom=personal.hasSavedScrolls()
  const waitForBooks=custom || !!location.hash
  if (!waitForBooks) displayList()
  const books=await bookIndex
  if (books) {
    const combined=personal.init(data.trials,books,updateScrolls)
    if (custom) trials=[...combined]
    el('add').disabled=false
  } else el('add').hidden=true
  if (waitForBooks) displayList()
}).catch(()=>{el('error').hidden=false})
