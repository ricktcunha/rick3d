import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three'

// Pintura em coordenadas da malha: nariz em x=0 e olhos em y=0.
// A semente fixa mantém os fios no mesmo lugar a cada visita.
export function portrait() {
  const canvas=document.createElement('canvas')
  canvas.width=2048
  canvas.height=1152
  const c=canvas.getContext('2d')
  c.scale(1.6,1.6)
  c.translate(640,360)
  c.lineCap='round'
  let seed=185
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const smooth=MathUtils.smoothstep
  function shade(x,y,w,h,color,angle=0) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(w,h)
    const gradient=c.createRadialGradient(0,0,0,0,0,1)
    gradient.addColorStop(0,color)
    gradient.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=gradient
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
  function fill(color,path) {
    c.fillStyle=color
    c.fill(new Path2D(path))
  }
  function line(color,width,x,y,cx,cy,dx,dy) {
    c.strokeStyle=color
    c.lineWidth=width
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo(cx,cy,dx,dy)
    c.stroke()
  }
  function dot(color,x,y,r) {
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,2*Math.PI)
    c.fill()
  }
  c.fillStyle='#c89373'
  c.fillRect(-640,-360,1280,720)
  // Luz suave vinda de cima: testa, maçãs do rosto e queixo mais claros.
  shade(-45,-170,250,175,'#f3cdb0a0')
  shade(-118,72,100,92,'#ecbc9c70')
  shade(124,76,96,88,'#e7b19058')
  shade(0,78,19,72,'#f7d0b28c')
  shade(0,318,185,82,'#a36d55a0')
  shade(0,-342,410,112,'#a7745a80')
  // Calor discreto nas bochechas, sombra do nariz e maxilar.
  shade(112,96,92,66,'#c06d5650')
  shade(-112,96,92,66,'#c06d5650')
  shade(0,112,56,25,'#b26a5766')
  shade(0,145,72,22,'#834a3a70')
  shade(0,238,62,18,'#6b3a2d80')
  shade(0,281,66,38,'#f4c3a27a')
  shade(0,-58,240,120,'#f2c9ab55')
  for(const y of [-64,-38]) line('#7e42302a',1.4,-112,y,0,y-7,112,y+1)
  // Granularidade fina para a pele não parecer plástico.
  for(let i=0;i<22000;i++){
    const x=random()*980-490, y=random()*720-360
    dot(random()<.5?'#8f604b18':'#ffe0c61c',x,y,.4+random()*1.3)
  }
  for(const s of [-1,1]) {
    c.save()
    c.scale(s,1)
    shade(149,68,108,62,'#b9655238')
    shade(88,-4,100,42,'#8a554330')
    shade(50,-26,48,26,'#8b503c36',.38)
    shade(41,68,20,56,'#8c56433a',-.22)
    shade(83,136,15,52,'#915a4840',-.52)
    shade(34,138,17,7,'#4c1e1960',-.24)
    line('#6a3c3170',2.2,18,143,34,133,46,137)
    line('#8d504050',1.6,50,135,66,127,56,110)
    line('#7e423650',1.6,22,-27,12,-46,18,-64)
    line('#8e5a4860',1.7,55,12,100,29,143,7)
    line('#7c4d3e45',1.5,26,88,40,102,54,118)
    // Pálpebras, esclera quente e íris castanha com o reflexo da janela.
    const eye='M 42,3 Q 78,-20 142,-4 Q 100,19 42,3 Z'
    fill('#e2d6cc',eye)
    c.save()
    c.clip(new Path2D(eye))
    shade(92,-1,42,15,'#7c524155')
    dot('#3b2417',91,0,13.6)
    dot('#654129',91,0,11.2)
    dot('#8a5e3c',89,1,7.4)
    dot('#130e0d',91,0,6.4)
    dot('#fff6e6',86.5,-4.5,2.8)
    dot('#ffe9d0aa',98,5,1.2)
    c.restore()
    line('#3d221d',3.4,43,3,80,-18,142,-3)
    line('#8d594b66',1.2,46,7,94,17,138,0)
    shade(94,-15,62,10,'#3a1c1340')
    // Sobrancelha: base suave e fios soltos em vez de uma faixa sólida.
    fill('#4f332766','M 33,-27 Q 76,-50 124,-46 Q 158,-43 183,-30 Q 124,-36 96,-27 Q 68,-22 33,-27Z')
    for(let i=0;i<420;i++) {
      const t=random(),x=32+140*t,y=-31-13*Math.sin(t*Math.PI)+random()*13-6.5
      const col=random()<.22?'#8f6951b0':'#2e1d178c'
      line(col,.9+random()*.5,x,y,x+4+random()*3,y-3-random()*4,x+7+t*10,y-7-t*9)
    }
    c.restore()
  }
  shade(0,128,26,10,'#f7cdb066')
  dot('#9a604f',198,21,2.8)
  fill('#8c5349','M-70 203 Q-32 200 -13 197 L0 199 L13 197 Q40 200 70 203 Q3 221 -70 203')
  fill('#a9675d','M-64 207 Q0 218 64 206 Q8 247 -64 207')
  line('#5a2b2555',2.4,-72,204,1,218,70,204)
  shade(-6,218,38,6,'#e79c8b66')

  // Limite irregular do corte curto, costeletas, bigode e barba aparada.
  function density(x,y) {
    const a=Math.abs(x)
    const hairline=-196-24*Math.exp(-(((a-149)/51)**2))+235*smooth(a,162,287)+5*Math.sin(x*.036)
    const hair=1-smooth(y,hairline-20,hairline+20)
    const side=smooth(a,181,274)*smooth(y,-88,26)
    const jaw=smooth(y,265-.0046*a*a,313-.0041*a*a)
    const cheek=smooth(a,85,218)*smooth(y,122-a*.42,190-a*.46)
    const chin=(1-smooth(a,16,50))*smooth(y,227,242)*(1-smooth(y,254,279))
    const corner=smooth(a,64,105)*smooth(y,177,214)*(1-smooth(y,243,280))
    const moustache=(1-smooth(a,98,138))*smooth(y,140+a*.19,157+a*.21)*
      (1-smooth(y,180+.0015*a*a,192+.002*a*a))
    return Math.max(hair,side,jaw,cheek*.78,corner*.68,chin,moustache)
  }
  // A base de cor e os fios usam a mesma máscara, com densidade menor nas bochechas.
  for(let y=-360;y<360;y+=3) for(let x=-640;x<640;x+=3) {
    const d=density(x,y)
    if(!d) continue
    c.globalAlpha=d*(.68+random()*.28)
    c.fillStyle=y<0?'#52392f':'#362521'
    c.fillRect(x,y,3.1,3.1)
  }
  c.globalAlpha=1
  const colors=['#241916','#2c1e1a','#3a2722','#432c23','#533c32','#7b5947','#a58670']
  for(let i=0;i<47000;i++) {
    const x=random()*860-430, y=random()*700-350
    const d=density(x,y)
    if(d<random()*.78) continue
    const beard=y>0
    const direction=beard?Math.sign(x)*(Math.abs(x)<130?.7:-.32):.57
    const dx=(direction+random()-.5)*11, dy=(beard?1:-1)*(6+random()*12)
    c.globalAlpha=.32+random()*.55
    const color=colors[Math.floor(random()**1.5*colors.length)]
    line(color,.8+random()*1.7,x,y,x+dx*.4+random()*6-3,y+dy*.58,x+dx,y+dy)
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  return map
}
