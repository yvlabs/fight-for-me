// The Pages build inserts this app's dedicated, browser-visible identifier.
const bible = (() => {
  const appKey = '__YVP_DEMO_APP_KEY__'
  const defaultVersion = 111
  const recording = '86mZOMg-T43U6eRCwESNVQ'
  let retryAfter = 0

  async function request(path,signal) {
    if(Date.now() < retryAfter) throw new Error('Please try again later')
    const res = await fetch('https://api.youversion.com/v1/' + path, {
      signal, credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
      headers:{'X-YVP-App-Key':appKey, Accept:'application/json'}
    })
    if(res.status === 429){
      const delay = res.headers.get('Retry-After')
      retryAfter = delay && !/^\d+$/.test(delay)
        ? Date.parse(delay) : Date.now() + (Number(delay) || 60)*1000
    }
    if(!res.ok) throw new Error('Content unavailable')
    return res.status===204 ? {data:[]} : res.json()
  }

  async function englishCatalog(allAvailable) {
    const base = 'bibles?language_ranges%5B%5D=en&page_size=99' + (allAvailable ? '&all_available=true' : '')
    const editions = []
    let token = ''
    do {
      const page = await request(base + token)
      for (const item of page.data) {
        if (item.language_tag.split('-')[0] === 'en') editions.push({
          id:item.id, abbr:item.localized_abbreviation || item.abbreviation,
          title:item.localized_title || item.title, books:item.books
        })
      }
      token = page.next_page_token ? '&page_token=' + encodeURIComponent(page.next_page_token) : ''
    } while (token)
    return editions
  }

  async function versions() {
    const [all,licensed] = await Promise.all([englishCatalog(true),englishCatalog(false)])
    const available = new Set(all.map(item=>item.id))
    return licensed.filter(item=>available.has(item.id))
  }

  async function verses(id,signal,version=defaultVersion) {
    const [book,chapter] = id.split('.')
    const result = await request('bibles/'+version+'/books/'+encodeURIComponent(book)+
      '/chapters/'+encodeURIComponent(chapter)+'/verses',signal)
    return result.data.map(verse=>verse.passage_id)
  }

  async function passage(id,signal,version=defaultVersion) {
    const [info, result, index] = await Promise.all([
      request('bibles/' + version,signal),
      request('bibles/' + version + '/passages/' + encodeURIComponent(id) + '?format=text',signal),
      version !== defaultVersion && id.includes('-') ? verses(id,signal,version) : null
    ])
    if (index) {
      const [book,chapter,span] = id.split('.')
      const [first,last] = span.split('-').map(Number)
      for (let n=first; n<=last; n++)
        if (!index.includes(book+'.'+chapter+'.'+n)) throw new Error('Incomplete range')
    }
    const credit = info.copyright?.trim() || info.promotional_content?.trim() || ''
    if(info.id !== version || result.id !== id || !result.content?.trim())
      throw new Error('Incomplete passage')
    return {text:result.content,credit}
  }

  // Share one listing across rapid choices. After a request resolves the
  // browser's private HTTP cache handles max-age and revalidation.
  let pendingList
  async function recordings() {
    const items=[]
    let token=''
    do {
      const page=await request('audio-bibles?language_ranges%5B%5D=en&page_size=99'+token)
      items.push(...page.data)
      token=page.next_page_token ? '&page_token='+encodeURIComponent(page.next_page_token) : ''
    } while(token)
    return items
  }

  const newTestament=new Set('MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' '))
  async function audio(id,signal,version=defaultVersion) {
    const [book,chapter,verses] = id.split('.')
    const [first,last=first] = verses.split('-').map(Number)
    const testament=newTestament.has(book) ? 'new_testament' : 'old_testament'
    pendingList ??= recordings().finally(()=>{pendingList=null})
    const voices=await pendingList
    if (signal?.aborted) return null
    const voice=voices.filter(r=>r.has_timings && r.bible_ids.includes(version) &&
      (version!==defaultVersion || r.stable_id===recording) && !/synthetic/i.test(r.title) &&
      ['full',testament,'portions'].includes(r.coverage))
      .sort((a,b)=>Number(b.coverage==='full')-Number(a.coverage==='full') ||
        Number(a.dramatized)-Number(b.dramatized))[0]
    if(!voice) return null
    const data = await request('audio-bibles/' + encodeURIComponent(voice.id) +
      '/books/' + encodeURIComponent(book) + '/chapters/' + encodeURIComponent(chapter),signal)
    const timings = data.timings || []
    const offset = timings.findIndex(t=>t.passage_id === book+'.'+chapter+'.'+first)
    const span = timings.slice(offset,offset+last-first+1)
    if(offset<0 || span.length !== last-first+1 ||
       span.some((t,i)=>t.passage_id !== book+'.'+chapter+'.'+(first+i)))
      throw new Error('Missing verse times')
    const start = span[0].start_ms, end = span.at(-1).end_ms
    const source = data.playback_sources.find(s=>s.format==='mp3')
    if(!source || new URL(source.url).origin !== 'https://cdn.youversion.com' ||
       !(start>=0 && start<end && end<=data.duration_ms)) throw new Error('Invalid audio')
    return {start:start/1000,end:end/1000,url:source.url,credit:voice.copyright?.trim() || ''}
  }
  return {passage,audio,verses,versions}
})()
