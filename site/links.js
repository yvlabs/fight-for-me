// GitHub Pages serves one document. Keep names and references in the fragment,
// which isn't sent with HTTP requests. Never encode text, audio or progress.
const gameLinks = (() => {
  const title=document.title
  const home=location.pathname+location.search
  const path=trial=>'#/trial/'+encodeURIComponent(trial.name)
  const extras=trial=>trial.remedies.filter(r=>r.custom).map(r=>r.id)
  const url=(base,params)=>base+(params.size ? '?'+params : '')
  let traversing=false

  function trialURL(trial,p=0) {
    const params=new URLSearchParams()
    if (p) params.set('page',p+1)
    const ids=extras(trial)
    if (ids.length) params.set('refs',ids.join(','))
    return url(path(trial),params)
  }
  function verseURL(trial,passage,version) {
    const params=new URLSearchParams()
    if (version.id!==111) params.set('version',version.id)
    if (passage.custom) params.set('custom','1')
    return url(path(trial)+'/'+passage.id,params)
  }
  function bind(node,href,open) {
    node.href=href
    node.onclick=e=>{
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button>0) return
      e.preventDefault()
      open()
    }
    node.ondragstart=()=>false
  }
  function write(screen,hash,push=false,extra={}) {
    const method=push && !traversing ? 'pushState' : 'replaceState'
    history[method]({game:1,screen,...extra},'',home+hash)
  }
  function libraryPage() {
    write('library','')
    document.title=title
  }
  function scrolls(opening) {
    const trial=trials[current]
    document.title=trial.name+' · '+title
    write('trial',trialURL(trial,page),opening)
  }
  function reading(initial,index,version,amen) {
    const trial=trials[current], passage=trial.remedies[index]
    const parent=trialURL(trial,Math.floor(index/size))
    el('return').href=parent
    document.title=passage.reference+' · '+trial.name+' · '+title
    write('verse',verseURL(trial,passage,version),initial,{amen,parent})
  }
  function complete() {
    history.replaceState({...history.state,amen:true},'')
  }

  // Validate shared identifiers against the same book names and numeric
  // bounds as Add. A shared scroll is temporary until the reader saves it.
  function unpack(hash) {
    const [route,query]=hash.split('?')
    const match=/^#\/trial\/([^/]+)(?:\/([^/]+))?$/.exec(route)
    if (!match) return
    let name
    try { name=decodeURIComponent(match[1]) } catch { return }
    if (!name.trim() || name.length>36 || /[\x00-\x1f\x7f]/.test(name)) return
    const id=match[2], params=new URLSearchParams(query)
    const ids=id ? (params.get('custom')==='1' ? [id] : []) :
      params.get('refs')?.split(',') || []
    const custom=[]
    for (const ref of new Set(ids)) {
      const passage=personal.fromId(ref)
      if (!passage) return
      custom.push(passage)
    }
    return {name,id,custom,version:Number(params.get('version'))||111,page:Number(params.get('page'))-1}
  }
  function resolve(hash,parent,render=true) {
    const route=unpack(hash)
    if (!route) return
    const {name,id,custom,version}=route
    const from=parent && unpack(parent)
    let i=trials.findIndex(t=>t.name===name)
    const existing=trials[i]?.remedies || []
    const incoming=from?.name===name ? [...from.custom,...custom] : custom
    const seen=new Set(existing.map(r=>r.id))
    const added=[]
    for (const r of incoming) {
      if (seen.has(r.id)) continue
      seen.add(r.id)
      added.push(r)
    }
    const remedies=[...added,...existing]
    if (!remedies.length) return
    if (added.length) {
      const trial={name,remedies}
      if (i<0) i=trials.length
      trials[i]=trial
      if (render) library()
    }
    const j=remedies.findIndex(r=>r.id===id)
    const p=j>=0 ? Math.floor(j/size) : Number.isInteger(route.page) &&
      route.page>0 && route.page*size<remedies.length ? route.page : 0
    return {i,j,p,version,missing:!!id && j<0}
  }
  // Bring starred shared scrolls back before rendering the trial list.
  function restoreSaved(items) {
    for (const item of items) {
      if (typeof item.link==='string') resolve(item.link,null,false)
    }
  }
  function open(hash,state) {
    const route=resolve(hash,state?.parent)
    if (!route) {
      if (!inOverview()) overview()
      else libraryPage()
      if (hash==='#details') el('details').showModal()
      else if (hash) saveStatus('This link is unavailable. Choose a trial.')
      return
    }
    const {i,j,p,version,missing}=route
    // Paddles replace a verse in place. Back follows the current scroll
    // across page boundaries, even if the reader opened on another page.
    if (state?.screen==='trial' && i===current && (request || !reader.hidden)) {
      returnToScrolls()
      return
    }
    show(i,p)
    if (j>=0) readScroll(j,{initial:true,linkedVersion:version,completed:state?.amen===true})
    else if (missing) saveStatus('That passage is unavailable. Choose a scroll.')
  }
  function restore() {
    const state=history.state?.game===1 ? history.state : null
    const hash=location.hash
    for (const modal of document.querySelectorAll('dialog[open]')) modal.close()
    traversing=!!state
    try {
      // A fresh link needs real parents. A reload or Forward already has
      // them and must never push extra entries or discard Forward history.
      if (!state && hash) {
        if (!inOverview()) overview()
        libraryPage()
      }
      open(hash,state)
    } finally { traversing=false }
  }
  async function share() {
    const url=location.origin+location.pathname+location.hash
    if (navigator.share) {
      try { await navigator.share({title:document.title,url}); return }
      catch (e) { if (e.name==='AbortError') return }
    }
    try {
      await navigator.clipboard.writeText(url)
      saveStatus('Link copied')
    } catch { window.prompt('Copy this link',url) }
  }
  function start() {
    history.scrollRestoration='manual'
    el('share-trial').onclick=el('share-verse').onclick=share
    window.addEventListener('popstate',restore)
    restore()
  }
  return {start,restoreSaved,bind,trialURL,verseURL,scrolls,reading,complete,libraryPage,open}
})()
