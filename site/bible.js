// The Pages build inserts this app's dedicated, browser-visible identifier.
const bible = (() => {
  const appKey = '__YVP_DEMO_APP_KEY__'
  const version = 111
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
    return res.json()
  }

  async function verses(id,signal) {
    const [book,chapter] = id.split('.')
    const result = await request('bibles/'+version+'/books/'+encodeURIComponent(book)+
      '/chapters/'+encodeURIComponent(chapter)+'/verses',signal)
    return result.data.map(verse=>verse.passage_id)
  }

  async function passage(id,signal) {
    const [info, result] = await Promise.all([
      request('bibles/' + version,signal),
      request('bibles/' + version + '/passages/' + encodeURIComponent(id) + '?format=text',signal)
    ])
    const credit = info.copyright?.trim() || info.promotional_content?.trim()
    if(info.id !== version || result.id !== id || !credit || !result.content?.trim())
      throw new Error('Incomplete passage')
    return {text:result.content,credit}
  }

  async function audio(id,signal) {
    const [book,chapter,verses] = id.split('.')
    const [first,last=first] = verses.split('-').map(Number)
    // A recording's API id comes from the current listing and may change.
    const list = await request('audio-bibles?bible_id=' + version,signal)
    const voice = list.data.find(r=>r.stable_id===recording && r.has_timings &&
      r.bible_ids.includes(version) && r.copyright)
    if(!voice) throw new Error('Recording unavailable')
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
    return {start:start/1000,end:end/1000,url:source.url,credit:voice.copyright}
  }
  return {passage,audio,verses}
})()
