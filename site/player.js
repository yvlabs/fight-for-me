// Only manual taps select individual words. Narration colors the entire passage.
const readingCue = (() => {
  const passage = document.getElementById('passage')
  let words = [], active, nextWord = 0, previewed = 0

  function unhighlight() {
    active?.classList.remove('spoken')
    active = null
  }

  function clear() {
    passage.classList.remove('narrating')
    unhighlight()
    for (let i = 0; i < nextWord; i++) words[i].classList.remove('tapped')
    nextWord = previewed = 0
  }

  function display(text) {
    clear()
    words = []
    // Preserve the exact text, including spacing, dashes and punctuation.
    const fragment = document.createDocumentFragment()
    for (const token of text.split(/([\s—–]+)/u)) {
      if (!/[\p{L}\p{N}]/u.test(token)) {
        fragment.append(token)
        continue
      }
      const word = document.createElement('span')
      word.textContent = token
      fragment.append(word)
      words.push(word)
    }
    passage.replaceChildren(fragment)
  }

  function highlight(word) {
    if (active === word) return
    active?.classList.remove('spoken')
    active = word
    active.classList.add('spoken')
  }

  function tap() {
    if (nextWord >= words.length) return
    const word = words[nextWord++]
    highlight(word)
    word.classList.add('tapped')
    window.fortress?.readWord(nextWord-previewed, words.length-previewed)
  }

  // Show where to start without counting the cue as a hit.
  function prime() {
    if (!words.length || nextWord) return
    highlight(words[0])
    if (words.length>1) {
      words[0].classList.add('tapped')
      nextWord = previewed = 1
    }
  }

  function narrate() {
    passage.classList.add('narrating')
  }
  return {display, clear, prime, tap, narrate, unhighlight}
})()

const narration = (() => {
  const button = document.getElementById('listen')
  const label = button.querySelector('span')
  const icon = button.querySelector('use')
  const credit = document.getElementById('audio-credit')
  const info = document.getElementById('audio-info')
  info.onclick = () => document.getElementById('recording').showModal()
  let player, clip, stopTimer, source

  function status(text, playing=false) {
    label.textContent = text
    icon.setAttribute('href', playing ? '#pause' : '#play')
    button.disabled = !source
  }

  function clear(switching=false) {
    clearTimeout(stopTimer)
    if (!switching) readingCue.clear()
    window.fortress?.stop(false)
    const old = player
    player = clip = source = null
    if (old) {
      old.pause()
      old.removeAttribute('src')
      old.load()
    }
    info.hidden = true
    button.hidden = !switching
    status('Listen')
    credit.textContent = ''
  }

  function prepare(id, signal, version) {
    source = {id, signal, version}
    button.hidden = false
    status('Listen')
  }

  async function load() {
    const {id, signal, version} = source
    status('Loading…')
    button.disabled = true
    try {
      const data = await bible.audio(id,signal,version)
      if (signal.aborted) return false
      clip = data
      credit.textContent = clip.credit
      info.hidden = !clip.credit
      return true
    } catch {
      if (!signal.aborted) status('No audio')
      return false
    }
  }

  function createPlayer() {
    const audio = new Audio()
    player = audio
    readingCue.clear()
    // Use the chapter stream directly. Silence it until the first verse is cued.
    audio.muted = true
    audio.src = clip.url
    audio.currentTime = clip.start
    const seconds = () => audio.paused || audio.seeking || audio.muted
      ? null : Math.max(0,audio.currentTime-clip.start)
    window.fortress?.follow(clip.end-clip.start,seconds)
    function sync() {
      if (audio !== player) return
      clearTimeout(stopTimer)
      if (audio.error) {
        readingCue.clear()
        player = null
        window.fortress?.stop(false)
        status('Retry audio')
        return
      }
      if (audio.ended || audio.currentTime >= clip.end - .025) {
        audio.pause()
        player = null
        window.fortress?.stop(true)
        readingCue.clear()
        status('Listen again')
        return
      }
      if (audio.paused) return
      if (!audio.seeking && audio.currentTime >= clip.start - .04 && audio.readyState >= 2) {
        audio.muted = false
        readingCue.narrate()
        status('Pause', true)
        stopTimer = setTimeout(sync, Math.max(12,(clip.end - audio.currentTime)*1000 - 15))
      }
    }
    audio.onplaying = audio.onseeked = audio.ontimeupdate = audio.onended = audio.onerror = sync
    return audio
  }

  button.onclick = async () => {
    if (!source || (!clip && !await load())) return
    if (player && !player.paused) {
      player.pause()
      readingCue.clear()
      clearTimeout(stopTimer)
      status('Resume')
      return
    }
    const audio = player || createPlayer()
    status('Loading…', true)
    audio.play().catch(error => {
      if (audio !== player || !audio.error && audio.paused && label.textContent === 'Resume') return
      readingCue.clear()
      player = null
      window.fortress?.stop(false)
      status(error.name === 'NotAllowedError' ? 'Tap to play' : 'Retry audio')
    })
  }
  function tapReading() {
    if (player && !player.paused) return
    if (player) {
      // A manual reading replaces the paused recording.
      const old = player
      player = null
      old.removeAttribute('src')
      old.load()
      status('Listen')
    }
    readingCue.tap()
  }
  return {clear, prepare, tapReading}
})()
