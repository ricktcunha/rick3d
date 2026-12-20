import React from 'react'
import { basin, bounds, counter, laundry, outline, rooms, shaft, shower, sink, toilet, walls } from './plan.js'
import { layout } from './furniture/layout.js'
import { mixedLayout } from './furniture/plannedLayout.js'

function Dimension({x,z,end,vertical=false}) {
  const length=end-(vertical?z:x)
  return <g className="dimension" transform={`translate(${x} ${z}) rotate(${vertical?90:0})`}>
    <path d={`M0 -.074 V.074 M0 0 H${length} M${length} -.074 V.074`}/>
    <text x={length/2} y={-.085}>{length.toFixed(2).replace('.',',')}</text>
  </g>
}

function Furniture({planned,reuse}) {
  return <g stroke="#736852" strokeWidth=".016" fill="#dac6aa">
    {(planned?mixedLayout(reuse):layout).map(({id,x,z,w,d,turn,name})=>{
      const designed=planned&&!reuse.includes(id)
      const black=designed&&['sink','cooker','prep','buffet','wardrobe','library','rack','vanity'].includes(id)
      const a=-w/2,b=-d/2
      const circle=['coat','fan','ball','chair','side'].includes(id)
      return <g key={id} transform={`translate(${x} ${z}) rotate(${-90*turn})`}>
        <title>{name}</title>
        {circle?<circle r={w/2} fill={designed?'#a79a88':'#acb7ac'}/>:
          <rect x={a} y={b} width={w} height={d} rx={designed&&id==='table'?'.22':'.046'}
            fill={black?'#403f40':id==='rug'?'#ede5d9':id==='sofa'||id==='bench'?(designed?'#cbbda9':'#89948f'):id==='screen'?'#476360':undefined}/>}
        {id==='bed'&&<>
          <rect x={a+.04} y={b+.05} width={w-.08} height=".39" rx=".07" fill="#fffefa"/>
          <path d={`M${a} -.35h${w}M${a} .51h${w}`}/>
          {designed && <path d="M0 -.89v.39"/>}
        </>}
        {id==='sofa'&&<path fill="none" d={`M-.75 ${b}v${d}M.75 ${b}v${d}M0 ${b}v${d}M-.75 -.24h1.5`}/>}
        {id==='rack'&&<path d={planned&&!reuse.includes('tv')?'M-.54 -.06h1.22':'M-.69 -.06h.96'} strokeWidth=".045"/>}
        {id==='nightLeft'&&!reuse.includes('fan')&&<circle r=".14" fill="#fcfaf2"/>}
        {id==='desk'&&<><path d="M-.33 -.21h.66" strokeWidth=".055"/><rect x="-.18" y="-.06" width=".36" height=".25" fill="#f6f2ea"/></>}
        {id==='wardrobe'&&<path d={designed?'M-.35 -.28v.56M.35 -.28v.56M-1 .23h2':'M-.55 -.24L.55 .24M-.55 .24L.55 -.24'}/>}
        {id==='washer'&&<><rect x="-.28" y="-.3" width=".56" height=".6" fill="#f8f7ef"/><path d="M-.2 .26h.4" strokeWidth=".046"/></>}
        {id.startsWith('dining')&&<rect x="-.204" y="-.23" width=".408" height=".394" rx=".102" fill="#f3ede1"/>}
        {id==='cooker'&&<>
          {[-.123,.123].map(a=>[-.167,.066].map(b=><circle key={`${a},${b}`} cx={a} cy={b} r=".086" fill="#fffcf5"/>))}
          {[-2,-1,0,1,2].map(i=><circle key={i} cx={i*.091} cy=".232" r=".021" fill="#35423c"/>)}
        </>}
        {id==='cart'&&<circle r=".134" fill="#89948f"/>}
        {id==='fridge'&&<path d="M-.32 .28h.64M-.28 .33h.19" strokeWidth=".025"/>}
        {id==='table'&&planned&&[-.32,.32].map(x=><circle key={x} cx={x} r=".135" fill="#fffefa"/>)}
        {id==='table'&&!planned&&<>
          <rect x="-.55" y="-.173" width=".31" height=".35" rx=".059" fill="#89948f"/>
          <circle cy=".027" r=".104" fill="#fffcf5"/>
          <circle cx=".494" cy=".062" r=".067"/>
        </>}
        {id==='cases'&&[-.26,0,.26].map(a=><ellipse key={a} cx={a} cy={a?-.1:.11} rx=".163" ry=".09" fill="#89948f"/>)}
      </g>
    })}
    <path d={planned?'M1.08 .21H.8':'M1.08 .21H.8M1.07 5.6v.74'} strokeWidth=".032"/>
    <rect x=".708" y=".131" width=".189" height=".158" rx=".018"/>
  </g>
}

export function Plan({select,pose,furnished,planned,reuse=[]}) {
  return (
    <div className="drawing">
      <svg viewBox="-.88 -.86 8.04 14.32" role="group" aria-label="Planta do último andar, apartamento à direita visto da rua">
        <Dimension x={0} z={-.4} end={1.2}/>
        <Dimension x={1.35} z={-.4} end={4.2}/>
        <Dimension x={-.68} z={0} end={2.5} vertical/>
        <Dimension x={-.68} z={2.65} end={7.53} vertical/>
        <Dimension x={4.58} z={0} end={3.54} vertical/>
        <Dimension x={4.58} z={3.69} end={6.47} vertical/>
        <Dimension x={6.63} z={6.62} end={9.33} vertical/>
        <Dimension x={4.58} z={9.48} end={12.23} vertical/>
        <Dimension x={1.35} z={12.92} end={4.2}/>
        <polygon points={outline.map(p=>p.join(',')).join(' ')} fill="#fffefa"/>
        <g fill="#f0ede5">
          <rect width="1.2" height="2.5"/>
          <path d="M1 6.62H6.25V9.33H1.35V7.53H1Z"/>
        </g>
        {planned && <path d="M1.35 0H4.2V3.54H1.15V2.65H1.35ZM1.15 3.69H4.2V6.47H1.15ZM1.35 9.41H4.2V12.23H1.35Z" fill="#eedcc4"/>}
        <g stroke="#a09787" strokeWidth=".017" fill="#fffcf5">
          {!planned && <rect x={counter.x} y={counter.z} width={counter.w} height={counter.d}/>}
          <rect x={shaft.x} y={shaft.z} width={shaft.w} height={shaft.d} fill="#cbc8bf"/>
          {!planned && <><rect x={laundry.x} y={laundry.z} width={laundry.w} height={laundry.d} rx=".05"/>
          <path d="M5.78 6.67v.45m.03 0v-.45m.03 0v.45"/></>}
          <ellipse cx={toilet.x+.24} cy={toilet.z+toilet.d/2} rx=".24" ry=".18"/>
          <rect x=".995" y={toilet.z} width=".2" height={toilet.d} rx=".03"/>
          <rect width="1.2" height={shower.depth} fill="#dae9ea"/>
          <circle cx="1.047" cy=".16" r=".059"/>
          <path d="M1.2 .21h-.08M1.2 .4h-.08" strokeWidth=".035"/>
          {furnished && <Furniture planned={planned} reuse={reuse}/>}
          <rect x={sink.x-sink.w/2} y={sink.z-sink.d/2} width={sink.w} height={sink.d} rx=".06"/>
          <rect x={basin.x} y={basin.z} width={basin.w} height={basin.d} rx=".065"/>
        </g>
        <Dimension x={1.15} z={furnished?5.35:4.24} end={4.2}/>
        <Dimension x={1.35} z={furnished?9.72:9.02} end={6.25}/>
        {rooms.map(room => {
          const [x,z]=room.label
          const angle=['banheiro','corredor'].includes(room.id)? -90:0
          return (
            <g key={room.id} transform={`translate(${x} ${z}) rotate(${angle})`}
              className="floor-link" role="button" tabIndex={0} aria-label={`Entrar: ${room.name}`}
              onClick={()=>select(room)} onKeyDown={e=>{
                if(e.key==='Enter'|| e.key===' ') {e.preventDefault(); select(room)}
              }}>
              <rect x="-.77" y="-.315" width="1.54" height=".63" rx=".12"/>
              <text y="-.017">{room.name}</text>
              <text y=".215" className="area">{room.area} m²</text>
            </g>
          )
        })}
        {walls.map((wall,i)=>{
          const {from,to,opening:o,axis}=wall
          const rect=(a,b,color='#35423c')=>{
            const [x,y,r,d]=bounds(wall,a,b)
            return <rect x={x} y={y} width={r-x+.003} height={d-y+.003} fill={color}/>
          }
          if (!o) return <g key={i}>{rect(from,to)}</g>
          const l=o.at-o.w/2,r=l+o.w
          return <g key={i}>
            {rect(from,l)}{rect(r,to)}
            {o.type==='window' ? <>
              {rect(l,r,'#a3caca')}
              <path stroke="#fff" strokeWidth=".056" d={axis==='x'?`M${l} ${wall.base+.075}h${o.w}`:`M${wall.base+.075} ${l}v${o.w}`}/>
            </> : <g transform={axis==='x'?`translate(${l} ${wall.base}) rotate(-90) scale(1 -1)`:`translate(${wall.base+.15} ${r})`}>
              <path fill="none" stroke="#99958d" strokeWidth=".014" d={`M0 ${-o.w}A${o.w} ${o.w} 0 0 1 ${o.w} 0`}/>
              <path stroke="#a37553" strokeWidth=".04" d={`M0 0H${o.w}`}/>
            </g>}
          </g>
        })}
        {pose && <g transform={`translate(${pose.x} ${pose.z}) rotate(${-pose.yaw*180/Math.PI})`} className="position">
          <path fill="#40866855" d="M0 0L-.36 -.51Q0 -.72 .36 -.51Z"/>
          <circle r=".101" fill="#28634e" stroke="white" strokeWidth=".033"/>
        </g>}
        <text x="2.8" y="13.31" className="street">RUA DOS DOURADOS</text>
        <text x="-.11" y="11.75" className="note">Entrada →</text>
      </svg>
    </div>
  )
}
