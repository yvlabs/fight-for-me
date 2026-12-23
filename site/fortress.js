// The keep is a single 128 × 136 pixel sprite divided into falling blocks.
window.fortress = (() => {
  const sprite = document.createElement('canvas')
  sprite.width=128
  sprite.height=136
  const ink=sprite.getContext('2d')
  const outline='#080917',stone='#28273e',shadow='#111024',bronze='#552335'
  let seed=42
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const rect=(x,y,w,h,c)=>{ink.fillStyle=c;ink.fillRect(x,y,w,h)}
  function wall(x,y,w,h){
    const colors=['#131427','#202237','#2e3049','#42435d','#545873']
    rect(x-1,y-1,w+2,h+1,outline)
    for(let j=0;j<h;j+=5){
      for(let i=(j%2?-5:0);i<w;i+=10){
        const left=Math.max(i,0),len=Math.min(i+10,w)-left
        const shade=Math.min(4,Math.floor(1.8*Math.abs(i/w-.35)+random()*2.5))
        rect(x+left,y+j,len-1,4,colors[shade])
        rect(x+left,y+j,len-1,1,colors[Math.min(4,shade+1)])
      }
    }
    rect(x,y,Math.ceil(w*.32),h,'#050616a0')
    rect(x,y,1,h,'#777596')
    rect(x+w-2,y,2,h,'#494960')
  }
  function shelf(x,y,w){
    rect(x-1,y,w+2,5,outline)
    rect(x,y,w,2,'#424159')
    rect(x,y,w,1,'#73728c')
    for(let i=x+1;i<x+w;i+=6)rect(i,y+3,3,4,shadow)
  }
  function spire(x,y,r,h,lean=0){
    for(let i=0;i<h;i++){
      const k=i/h
      const center=x+Math.round(lean*(1-k)**2)
      const radius=Math.floor(r*k*k)
      rect(center-radius,y+i,2*radius+1,1,outline)
      if(radius>0)rect(center-radius,y+i,1,1,'#656780')
      if(radius>2)rect(center+1,y+i,radius-1,1,'#27283e')
    }
  }
  function slit(x,y,h){
    rect(x-2,y+1,5,h+2,outline)
    rect(x-1,y,3,h+1,'#300f22')
    rect(x,y-2,1,h+3,'#65182b')
    rect(x,y+2,1,h-3,'#96262c')
    rect(x-2,y+h+1,5,1,'#48425c')
  }
  function chain(x,y,dx,dy){
    for(let i=0;i<=dx;i++){
      const top=Math.round(y+dy*i/dx+Math.sin(Math.PI*i/dx)*8)
      rect(x+i,top,1,2,outline)
      if(i%3===1)rect(x+i,top,1,1,'#55536b')
    }
  }

  // Barbed spires, flanking guard towers and a black iron crown.
  for(const side of [-1,1]){
    const x=64+side*34
    wall(x-6,53,12,72)
    spire(x,25,9,31,side*4)
    shelf(x-8,54,16)
    slit(x,63,14)
  }
  wall(40,33,48,102)
  for(const side of [-1,1]){
    const x=64+side*21
    spire(x,3,10,39,side*8)
    wall(x-6,37,12,93)
    shelf(x-8,37,16)
    slit(x,46,16)
  }
  spire(64,1,12,32)
  for(const x of [51,57,71,77])spire(x,x%3?14:20,5,19)
  shelf(48,32,32)
  // Paired ember slits underneath a heavy V-shaped brow.
  for(const dir of [-1,1]){
    for(let i=0;i<12;i++){
      const x=dir<0?62-i:65+i,y=47-Math.floor(i*.51)
      rect(x,y-5,1,11,outline)
      rect(x,y-5,1,1,'#6c627b')
      rect(x,y,1,Math.max(1,4-Math.abs(5-i)*.6),'#591326')
      if(i>1&&i<10)rect(x,y+1,1,2,'#8b202d')
      if(i===6)rect(x,y,1,4,'#aa3934')
    }
    const x=dir<0?16:112
    chain(Math.min(x,64+dir*21),dir<0?69:43,27,dir<0?-26:26)
    wall(x-7,75,14,60)
    spire(x,42,10,35,dir*5)
    shelf(x-9,74,18)
    slit(x,83,16)
  }
  for(const x of [22,84]){
    wall(x,80,22,55)
    for(const i of [1,9,17])spire(x+i,64+(i===9?6:0),5,17)
    shelf(x-2,79,26)
    for(const i of [5,15])slit(x+i,91,13)
    shelf(x-2,109,26)
    for(const i of [1,17])rect(x+i,114,4,21,outline)
  }
  for(const x of [6,122]){
    spire(x,81,6,28,x<64?-4:4)
    wall(x-4,108,8,27)
  }
  // A pointed gate and hanging iron teeth, lit from behind.
  wall(43,96,42,39)
  for(let x=43;x<85;x+=7)spire(x+2,83,5,15)
  shelf(42,95,44)
  for(let i=-18;i<=18;i++){
    const d=Math.abs(i)
    const y=93+Math.round(d*1.07)
    rect(64+i,y,1,135-y,outline)
    rect(64+i,y,1,2,'#6d6881')
    if(d<15){
      rect(64+i,y+4,1,131-y,'#2d1124')
      rect(64+i,y+9,1,126-y,'#521425')
      rect(64+i,125+Math.floor(d*.34),1,10,'#751c25')
      rect(64+i,132,1,3,'#952c2b')
      if(i%4===0)rect(64+i,y+2,1,16+(d%7),outline)
    }
  }
  for(const x of [39,89]){
    wall(x-4,101,8,34)
    spire(x,74,6,29,x<64?-4:4)
    slit(x,107,18)
  }
  // Preserve the red slits in the shadowed version of the same sprite.
  const night=document.createElement('canvas')
  night.width=128
  night.height=136
  const dusk=night.getContext('2d')
  dusk.drawImage(sprite,0,0)
  const image=dusk.getImageData(0,0,128,136)
  for(let i=0;i<image.data.length;i+=4){
    if(image.data[i]>image.data[i+2]){image.data[i]*=.81;image.data[i+1]*=.64;continue}
    image.data[i]*=.62
    image.data[i+1]*=.66
    image.data[i+2]*=.76
  }
  dusk.putImageData(image,0,0)

  // Sort by elevation with irregular edges so holes open along the skyline.
  const pixels=ink.getImageData(0,0,128,136).data, blocks=[]
  for(let y=0;y<136;y+=8){
    for(let x=(y%16 ? 5 : 0);x<128;x+=10){
      const w=Math.min(10,128-x)
      let filled=false
      for(let dy=0;dy<8 && !filled;dy++)for(let dx=0;dx<w;dx++){
        if(pixels[((y+dy)*128+x+dx)*4+3])filled=true
      }
      if(!filled)continue
      blocks.push({x,y,w,order:y+random()*15+6*Math.sin(x*.12+y*.05),
        vx:(x-63)*1.15+(random()-.5)*100,vy:-22-random()*40,
        spin:(random()-.5)*15,at:null,land:random()})
    }
  }
  blocks.sort((a,b)=>a.order-b.order)
  // A short recoil in sprite pixels. The same clock as the stones pauses with narration.
  const recoil=[2,-2,1,-1]
  let lost=0, progress=0, clock=0, reading=null, ending=null, last=0, frozen=false, shakeAt=-1
  function reset(){
    reading=ending=null
    lost=clock=progress=0
    shakeAt=-1
    for(const block of blocks)block.at=null
  }
  function breakTo(fraction){
    progress=Math.min(1,Math.max(progress,fraction))
    const n=Math.floor(blocks.length*progress)
    if(n<=lost)return
    // Group consecutive narrated losses so the tower settles between hits.
    if(reading?.manual || clock-shakeAt>=.4)shakeAt=clock
    while(lost<Math.min(n,blocks.length)){
      blocks[lost++].at=clock
    }
    if(lost===blocks.length)document.getElementById('hit').textContent='Stronghold demolished. The cross stands in the clearing.'
  }
  function step(time){
    const dt=Math.min(.075,(time-last)/1000)
    last=time
    // Amen takes over from taps or the audio clock. Keep the finished scene
    // until reset, even if the recording ends or the listener plays it again.
    if(ending){
      clock+=dt
      if(!ending.done)return
      ending.elapsed+=dt
      const t=frozen || !ending.duration ? 1 : Math.min(1,ending.elapsed/ending.duration)
      const eased=t*t*(3-2*t)
      breakTo(t===1 ? 1 : ending.base+(1-ending.base)*eased)
      if(t===1){
        const done=ending.done
        ending.done=null
        done()
      }
      return
    }
    if(frozen)return
    // Between taps only the stones already dislodged keep falling.
    if(!reading || reading.manual){clock+=dt;return}
    const {duration,seconds,base}=reading
    const elapsed=seconds()
    if(elapsed===null)return
    clock+=Math.max(0,elapsed-reading.elapsed)
    reading.elapsed=elapsed
    // Allow the last stones to land during the final word.
    const played=Math.min(1,elapsed/(duration-Math.min(.48,duration*.09)))
    breakTo(base+(1-base)*played)
  }
  function draw(g,cx,floor){
    const dx=frozen ? 0 : (recoil[Math.floor((clock-shakeAt)/.045)] ?? 0)
    g.save()
    g.translate(cx,floor-135)
    g.scale(1.08,1)
    g.translate(-64,0)
    for(const b of blocks){
      const {x,y,w,vx,vy,spin,at,land}=b
      if(at===null){
        g.drawImage(night,x,y,w,8,x+dx,y,w,8)
        if(progress>0){
          g.globalAlpha=progress
          g.drawImage(sprite,x,y,w,8,x+dx,y,w,8)
          g.globalAlpha=1
        }
        continue
      }
      const t=frozen ? 2 : clock-at
      const px=Math.round(x+5+t*vx),py=Math.round(y+4+t*vy+248*t*t)
      if(py<138 && t<1.1){
        g.save()
        g.translate(px,py)
        g.rotate(Math.round(spin*t*5)/5)
        g.drawImage(sprite,x,y,w,8,-5,-4,w,8)
        g.restore()
      }else if(lost<blocks.length){
        // Keep fallen stones only until the last section breaks away.
        const rx=Math.round(64+(land-.5)*110)
        const ry=134-Math.round(((x+y)%7)*(1-Math.abs(rx-64)/65))
        g.fillStyle=shadow;g.fillRect(rx,ry,6,4)
        g.fillStyle=stone;g.fillRect(rx,ry,5,2)
        g.fillStyle=land<.2?bronze:'#827495';g.fillRect(rx,ry,3,1)
      }
      if(t<.52){
        for(let k=0;k<2;k++){
          const a=k*1.26+spin
          const sx=Math.round(x+4+Math.sin(a)*t*48)
          const sy=Math.round(y+4+Math.cos(a)*t*37+58*t*t)
          g.fillStyle=t<.15?'#fff2a2':t<.35?'#ffae43':'#903631'
          g.fillRect(sx,sy,t<.25?3:1,2)
        }
      }
    }
    g.restore()
  }
  return {
    draw, reset, step,
    get titleOpacity(){
      const fraction=reading ? reading.base+(1-reading.base)*reading.elapsed/reading.duration : progress
      const t=Math.min(1,Math.max(0,(fraction-.4)/.6))
      return 1-t*t*(3-2*t)
    },
    get progress(){return progress},
    pause(value){frozen=value},
    restoreAmen(){
      reset()
      breakTo(1)
      clock=2
      ending={done:null}
      window.battlefield?.redraw()
    },
    finish(done){
      if(ending)return
      reading=null
      ending={base:progress,elapsed:0,duration:progress===1 ? 0 : .36+1.5*(1-progress),done}
      window.battlefield?.redraw()
    },
    readWord(count,total){
      if(ending)return
      if(count===1){
        reading={manual:true,base:progress,duration:total,elapsed:0}
      }
      reading.elapsed=count
      breakTo(count===total ? 1 : reading.base+(1-reading.base)*(count/total))
      if(count===total)reading=null
      if(frozen)window.battlefield?.redraw()
    },
    follow(duration,seconds){
      if(ending)return
      reading={duration,seconds,base:progress,elapsed:0}
    },
    stop(finished){
      if(ending)return
      reading=null
      if(finished)breakTo(1)
      if(frozen)window.battlefield?.redraw()
    }
  }
})()
