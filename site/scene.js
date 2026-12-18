// Paint at a fixed vertical pixel resolution. The horizon expands on wide screens.
window.battlefield = (() => {
  const canvas=document.getElementById('storm'), g=canvas.getContext('2d')
  const backdrop=document.createElement('canvas'), bg=backdrop.getContext('2d')
  const replay=document.getElementById('replay')
  const hit=document.getElementById('hit'), reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const title=document.getElementById('title')
  const tower=window.fortress, height=180, floor=135
  let w,cx,seed,sprouts=[],start=null,paused=false,last=0,animation,aim
  const roll=()=> (seed=seed*16807%2147483647)/2147483647
  const rect=(x,y,width,h,c)=>{bg.fillStyle=c;bg.fillRect(Math.round(x),Math.round(y),Math.ceil(width),Math.ceil(h))}
  function circle(x,y,r,c){
    for(let i=-r;i<=r;i++){
      const side=Math.round(Math.sqrt(r*r-i*i))
      rect(x-side,y+i,side*2+1,1,c)
    }
  }
  function glow(ctx,x,y,r,color){
    const grad=ctx.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00')
    ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  function pine(x,base,h,color){
    rect(x,base-h,1,h,color)
    for(let i=2;i<h-1;i++){
      const radius=Math.round(i*.21*(.55+(i%5)/8))
      rect(x-radius,base-h+i,2*radius+1,1,color)
    }
  }
  // All lighting, including the disk of the sun, samples the same damage
  // fraction as the sprite. No independent timers can outrun the narration.
  let phase=-1,sunX,sunY
  const unit=n=>Math.min(1,Math.max(0,n))
  function palette(night,dawn,day){
    const p=phase/180
    const a=p<.5 ? night : dawn, b=p<.5 ? dawn : day
    const f=p<.5?p*2:p*2-1
    const ch=shift=>Math.round(((a>>shift)&255)*(1-f)+((b>>shift)&255)*f)
    return 'rgb('+ch(16)+','+ch(8)+','+ch(0)+')'
  }
  // The 68-pixel cross sits in the landscape, behind the 136-pixel keep.
  // Falling masonry uncovers it naturally, including during manual strikes.
  function cross(){
    const top=floor-68, beam=top+16
    const ink='#291929', shade='#542937', wood='#8e492f', light='#ffcf75'
    bg.globalAlpha=unit((phase/180-.42)*2)
    glow(bg,cx,beam+4,49,'#fff7bbe0')
    bg.globalAlpha=1
    rect(cx-4,top,9,68,ink)
    rect(cx-3,top+1,7,66,shade)
    rect(cx-1,top+1,5,64,wood)
    rect(cx+3,top+1,1,57,light)
    rect(cx-3,top,7,1,light)
    rect(cx,top+4,1,9,shade)
    rect(cx-1,beam+14,1,15,shade)
    rect(cx+1,beam+34,1,9,shade)
    rect(cx-3,beam+8,7,3,ink)
    rect(cx-21,beam,43,9,ink)
    rect(cx-20,beam+1,41,6,shade)
    rect(cx-20,beam+1,41,4,wood)
    rect(cx-20,beam,41,1,light)
    rect(cx+20,beam+1,1,6,light)
    rect(cx-17,beam+3,10,1,shade)
    rect(cx+4,beam+4,12,1,shade)
  }
  function landscape(){
    seed=345
    const p=phase/180
    const sky=bg.createLinearGradient(0,0,0,143)
    const colors=[palette(0x050716,0x242454,0x268aca),palette(0x10162c,0x654388,0x5ec7ea),
      palette(0x222946,0xe37986,0xffe497),palette(0x424358,0xffb472,0xffefac),
      palette(0x734456,0xffd889,0xffdf90)]
    colors.forEach((c,i)=>sky.addColorStop(i*.25,c))
    rect(0,0,w,180,sky)
    sprouts=Array.from({length:82},()=>[roll(),roll(),roll()])
    sunX=cx+Math.min(74,Math.round(w*.28))
    sunY=Math.round(147-105*p)
    glow(bg,cx,90,112,'#8078b941')
    bg.globalAlpha=unit((p-.06)*2.8)
    glow(bg,sunX,sunY,98,'#ffbc47de')
    glow(bg,sunX,sunY,53,'#ffea80')
    circle(sunX,sunY,22,'#ffca54')
    circle(sunX,sunY-1,21,'#ffe680')
    circle(sunX,sunY-2,19,'#fffbd3')
    bg.globalAlpha=1
    const lowCloud=palette(0x181d33,0xac578c,0xffefbc)
    const highCloud=palette(0x0b1022,0x5d427e,0xfff6db)
    const cloudLight=palette(0x384257,0xffaf87,0xffd285)
    for(let i=0;i<17;i++){
      const x=Math.round(roll()*w), y=39+Math.floor(roll()*62)
      const c=y<62?highCloud:lowCloud
      for(let j=0;j<6;j++){
        const dx=x+j*10, size=3+Math.round(roll()*12)
        const streak=roll()*14
        bg.globalAlpha=1-unit((p-.45)*2)*unit((66-Math.abs(dx-sunX))/35)
        rect(dx,y-size,15,size,c)
        rect(dx+3,y-size-2,9,2,c)
        rect(dx-2,y,20,1,cloudLight)
        rect(dx+streak,y+3,8,1,cloudLight)
      }
    }
    bg.globalAlpha=1
    const slopes=[palette(0x292e46,0x964f79,0x79bfa1),palette(0x191e35,0x554574,0x3d9b7b),palette(0x101427,0x283956,0x20785e)]
    const ridges=[palette(0x585370,0xf19495,0xffefa2),palette(0x393c55,0xbf718a,0xafe177),palette(0x242940,0x725270,0x78c867)]
    for(let layer=0;layer<3;layer++){
      const shade=slopes[layer],rim=ridges[layer]
      let n=0,prev=120
      for(let x=0;x<w;x++){
        n=(n+(roll()-.5)*3)*.90
        const distance=Math.abs(x-cx)/cx
        const y=Math.round(106+layer*13-distance*30+n+Math.sin(x*.045+layer*3)*10+Math.cos(x*.11+layer)*3)
        rect(x,y,1,147-y,shade)
        if((prev-y)*Math.sign(x-cx)<0)rect(x,y,1,roll()*5,rim)
        if(layer>0 && roll()<.34)pine(x,y+2,Math.floor(3+roll()*layer*4),shade)
        prev=y
      }
    }
    const lake=palette(0x12152e,0x423262,0x267e99)
    const reflection=palette(0x2c3451,0xffba7b,0xfff8ac)
    const water=palette(0x1f253c,0x8e5992,0x6ad5c7)
    rect(0,142,w,38,lake)
    for(let i=0;i<w*1.7;i++){
      const x=roll()*w
      rect(x,142+roll()*38,roll()*13,1,Math.abs(x-sunX)<28+roll()*25?reflection:water)
    }
    const fir=palette(0x080b1c,0x151f36,0x104f41)
    for(const edge of [0,1])for(let i=0;i<Math.min(cx*.6,137);i++){
      const x=edge?w-1-i:i
      const y=125+i*.32+Math.sin(i*.16)*4
      rect(x,y,1,180-y,fir)
      if(roll()<.24)pine(x,y+3,Math.round(7+roll()*29),fir)
    }
    const soil=palette(0x0c0e21,0x181731,0x143b35)
    const cliff=palette(0x1a1b33,0x343451,0x23613a)
    const grass=palette(0x39334c,0x576444,0x73bc39)
    const top=palette(0x635060,0xada652,0xd3f467)
    for(let x=-97;x<=97;x++){
      const d=Math.abs(x)
      const y=floor+Math.floor(Math.max(0,d-49)*.62+Math.sin(x*.29)*1.4+roll()*3)
      rect(cx+x,y,1,180-y,soil)
      rect(cx+x,y,1,5+roll()*11,cliff)
      rect(cx+x,y,1,2+roll()*3,grass)
      rect(cx+x,y,1,1,roll()>.5?top:grass)
      if(d>59 && roll()<.13)pine(cx+x,y+1,Math.round(6+roll()*14),fir)
    }
    const fade=bg.createLinearGradient(0,143,0,180)
    fade.addColorStop(0,'#00000000');fade.addColorStop(1,'#000000')
    rect(0,143,w,37,fade)
    cross()
  }
  function bloom(){
    // Sprouts grow through the rubble in the last third of the reading.
    const growth=unit((tower.progress-.64)/.36)
    if(!growth)return
    for(const [a,b,c] of sprouts){
      const h=Math.round((growth-c*.48)*(4+b*8))
      if(h<1)continue
      const x=cx+Math.round((a-.5)*110),y=floor+1
      g.fillStyle=b>.55?'#70b534':'#479634'
      g.fillRect(x,y-h,1,h)
      g.fillRect(x+(a>.5?1:-2),y-Math.round(h*.65),2,2)
      g.fillStyle='#bde14d'
      g.fillRect(x,y-h,1,2)
      if(h>6 && c<.35){
        g.fillStyle=a>.5?'#ffcf5e':'#ffedbd'
        g.fillRect(x-1,y-h-1,3,2)
      }
    }
  }
  function resize(){
    if(!canvas.clientHeight){w=0;return}
    w=2*Math.round(height*canvas.clientWidth/canvas.clientHeight/2)
    cx=w/2
    canvas.width=backdrop.width=w
    canvas.height=backdrop.height=height
    g.imageSmoothingEnabled=false
    phase=-1
    render(performance.now())
  }
  function impact(){
    if(!replay.disabled)return
    hit.textContent='Stronghold hit'
    tower.impact()
    replay.disabled=false
  }
  function bolt(t){
    const {x,y}=aim
    if(t<.53){
      const progress=Math.max(0,t/.53)
      const head=x-Math.min(cx,151)*(1-progress)
      const level=y+(133-y)*(1-progress)**2
      glow(g,head,level,19,'#ff9e33')
      for(let i=14;i>=0;i--){
        const f=progress-i*.024
        if(f<0)continue
        const px=Math.round(x-Math.min(cx,151)*(1-f))
        const py=Math.round(y+(133-y)*(1-f)**2)
        g.fillStyle=i>8?'#ff6f36':i>3?'#ffbb40':'#fff9b7'
        g.fillRect(px-2,py-1,5,Math.max(1,5-i/3))
      }
      return
    }
    impact()
    const age=t-.53
    g.globalAlpha=Math.max(0,1-age*2)
    glow(g,x,y,49,'#ffe5a8')
    for(let i=0;i<22;i++){
      const a=i*2.4, r=(i%13+5)*age*6
      g.fillStyle=i%2?'#ffe596':'#ff9f44'
      g.fillRect(Math.round(x+r*Math.cos(a)),Math.round(y+r*Math.sin(a)+age*age*34),2,2)
    }
    g.globalAlpha=1
    if(age>.55)start=null
  }
  function render(now){
    if(!w)return
    tower.step(now)
    const opacity=tower.titleOpacity.toFixed(3)
    if(title.style.opacity!==opacity)title.style.opacity=opacity
    const light=Math.round(tower.progress*180)
    if(light!==phase){phase=light;landscape()}
    g.drawImage(backdrop,0,0)
    // Keep the opening silhouette in shadow. The text lives above this layer.
    g.fillStyle='rgba(3,4,15,'+(.54*(1-unit(tower.progress*1.8)))+')'
    g.fillRect(0,0,w,143)
    const edge=g.createLinearGradient(0,143,0,height)
    edge.addColorStop(0,g.fillStyle)
    edge.addColorStop(1,'#03040f00')
    g.fillStyle=edge
    g.fillRect(0,143,w,height-143)
    // A band of cold mist separates the silhouette from the distant ridges.
    const haze=1-unit(tower.progress*1.5)
    if(haze>0){
      g.save()
      g.globalAlpha=haze
      glow(g,cx,62,110,'#8888c477')
      glow(g,cx,40,84,'#9e638438')
      g.restore()
    }
    tower.draw(g,cx,floor)
    if(haze>0){
      const t=paused ? 0 : now/1000
      g.save()
      g.globalAlpha=haze
      g.scale(1,.16)
      for(let i=0;i<9;i++){
        const x=cx+(i-4)*43+Math.sin(.27*t+i*2)*19
        const y=(i%3===0?125:106)+Math.sin(i*5+t*.24)*12
        glow(g,x,y/.16,90,'#979bc422')
      }
      g.restore()
      // Shade the opening castle and mist without dimming the text or the sunrise.
      g.fillStyle='rgba(0,0,0,'+(.24*haze)+')'
      g.fillRect(0,0,w,height)
    }
    bloom()
    if(start!==null && now>=start)bolt((now-start)/1000)
  }
  function frame(now){
    animation=requestAnimationFrame(frame)
    if(now-last<30)return
    last=now
    render(now)
  }
  function toggle(value){
    paused=value
    tower.pause(value)
    cancelAnimationFrame(animation)
    if(value && start!==null){impact();start=null}
    if(!value)animation=requestAnimationFrame(frame)
    render(performance.now())
  }
  reduced.onchange=()=>toggle(reduced.matches)
  resize()
  new ResizeObserver(resize).observe(canvas)
  toggle(reduced.matches)
  return {
    redraw(){render(performance.now())},
    reset(){tower.reset();start=null;hit.textContent='';replay.disabled=false;this.redraw()},
    strike(repeat=false){
      if(!tower.standing && !tower.reading)tower.reset()
      hit.textContent=''
      replay.disabled=true
      aim={x:cx+Math.round((tower.target.x-59)*1.08),y:Math.max(18,tower.target.y)}
      if(paused){impact();this.redraw();return}
      start=performance.now()+(repeat?0:520)
    }
  }
})()
