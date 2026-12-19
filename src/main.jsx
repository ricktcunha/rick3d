import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Building2, DoorOpen, Scan, Camera, ChevronLeft, ChevronRight, CircleHelp,
  Maximize, Minimize, SlidersHorizontal, Sun, Moon, Sunset, Lightbulb, LightbulbOff,
  X, ArrowUpRight, Move3d, Footprints, MousePointer2, MoveHorizontal, Play, Pause, Ruler, RotateCcw, Sofa, List } from 'lucide-react'
import '@fontsource-variable/inter'
import { rooms } from './plan.js'
import { closeups, inventory } from './furniture/layout.js'
import { stairView, streetView } from './path.js'
import { front, useDrawing } from './front.js'
import { savedQuality, profiles } from './visualizacao/quality.js'
import { Plan } from './Plan.jsx'
import { createViewer, views } from './viewer.js'
import './style.css'

const modes=[['outside','Prédio',Building2],['street','Rua',Footprints],['inside','Apartamento',DoorOpen],['plan','Planta',Scan]]
const tips={
  rua:'Passe pelo portão',garagem:'Siga até a porta de vidro',hall:front.firstFlight<0?'Suba pela esquerda':'Suba pela direita',
  escada:'Faça a curva no patamar',andar:'Entre pela porta que se abre',subsolo:'Volte pela escada',
}
function IconButton({label,icon:Icon,...props}) {
  return <button title={label} aria-label={label} className="icon" {...props}><Icon size={19}/></button>
}
function Joystick({viewer}) {
  const thumb=useRef()
  function slide(e) {
    const el=e.currentTarget
    if (!el.hasPointerCapture(e.pointerId)) return
    const r=el.getBoundingClientRect()
    const x=e.clientX-r.left-r.width/2, y=e.clientY-r.top-r.height/2
    const len=Math.max(27,Math.hypot(x,y))
    thumb.current.style.transform=`translate(${x/len*27}px,${y/len*27}px)`
    viewer.current.joystick(x/len,y/len)
  }
  function stop(){
    thumb.current.style.transform=''
    viewer.current.joystick(0,0)
  }
  return <div className="stick" aria-label="Controle de caminhada" onPointerDown={e=>{
    e.currentTarget.setPointerCapture(e.pointerId)
    slide(e)
  }} onPointerMove={slide} onLostPointerCapture={stop}>
    <div ref={thumb}><Footprints size={18}/></div>
  </div>
}

function Lighting({viewer,inside}) {
  const [hour,setHour]=useState(15)
  const [override,setOverride]=useState(null)
  const isOn=override??(hour>=18.5)
  const SunIcon=hour>=19?Moon:hour>=17||hour<9?Sunset:Sun
  function update(h,l) {
    setHour(h)
    setOverride(l)
    viewer.current.setLight(h,l)
  }
  return <div className="day glass">
    <div className="clock">
      <SunIcon size={19}/>
      <output>{String(Math.floor(hour)).padStart(2,'0')}:{String(hour%1*60).padStart(2,'0')}</output>
      {inside && <IconButton icon={isOn?Lightbulb:LightbulbOff} label={isOn?'Apagar luzes':'Acender luzes'} aria-pressed={isOn} onClick={()=>update(hour,!isOn)}/>}
    </div>
    <div className="track">
      <IconButton label="Manhã" icon={Sun} onClick={()=>update(7,null)}/>
      <input aria-label="Horário da iluminação" type="range" min="7" max="20" value={hour} step=".25"
        onChange={e=>update(+e.target.value,null)} style={{'--progress':`${(hour-7)/13*100}%`}}/>
      <IconButton label="Noite" icon={Moon} onClick={()=>update(20,null)}/>
    </div>
  </div>
}

function Measure({value,close}) {
  const {points,length}=value
  const [a,b]=points
  return <>
    <svg className="measure" aria-hidden="true">
      {a?.visible && b?.visible && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y}/>}
      {points.map((p,i)=>p.visible && <circle key={i} cx={p.x} cy={p.y} r="5"/>)}
    </svg>
    <div className="measure-label glass">
      <Ruler size={16}/>
      <span aria-live="polite">{b?`${length.toFixed(2).replace('.',',')} m`:a?'Marque o segundo ponto':'Marque dois pontos no 3D'}</span>
      {b && <small>Toque para medir de novo</small>}
      <IconButton icon={X} label="Fechar régua" onClick={close}/>
    </div>
  </>
}

const furnitureMenu='Móveis e medidas'
function savedFurnishing() {
  const param=new URLSearchParams(window.location.search).get('moveis')
  if(param==='sim'||param==='nao') return param==='sim'
  try {return localStorage.getItem('casa:moveis')!=='nao'} catch {return true}
}

function Inventory({inspect}) {
  const cm=v=>Math.round(v*100)
  return <div className="inventory">
    <p>Medidas aproximadas em centímetros, largura × profundidade. Selecione uma peça para ver como fica no apê.</p>
    {rooms.map(room=>{
      const items=inventory.filter(o=>o.room===room.id)
      if(!items.length) return null
      return <section key={room.id}>
        <h4>{room.name}</h4>
        {items.map(item=><button key={item.id} onClick={()=>inspect(room,item)}>
          <b>{item.name}</b><span>{cm(item.w)} × {cm(item.d)} cm</span>
          <small>{item.notes}</small>
        </button>)}
      </section>
    })}
  </div>
}

function App() {
  const canvas=useRef(), viewer=useRef(), selectedThumb=useRef()
  const [ready,setReady]=useState(false)
  const [error,setError]=useState('')
  const [current,setCurrent]=useState(views[0])
  const [room,setRoom]=useState(rooms[0])
  const [plan,setPlan]=useState(false)
  const [pose,setPose]=useState(null)
  const [tour,setTour]=useState('')
  const [measure,setMeasure]=useState(null)
  const [menu,setMenu]=useState('')
  const [quality,setQuality]=useState(savedQuality)
  const [full,setFull]=useState(false)
  const [furnished,setFurnished]=useState(savedFurnishing)
  const [adjusted,setAdjusted]=useState(false)
  const outside=!!current.orbit
  const walking=current.walk || !!tour
  const mode=plan?'plan':outside?'outside':walking?'street':'inside'
  const slides=outside?views:rooms
  const modal=useRef()
  useEffect(()=>{
    try {
      viewer.current=createViewer(canvas.current,{
        ready:()=>setReady(true), error:setError, ruler:setMeasure, tour:setTour,
        view:v=>{setCurrent(v); if(v.area) setRoom(v)},
      },furnished)
    } catch(e) {
      console.error(e)
      setError('Não foi possível iniciar o 3D. Verifique se o WebGL 2 está ativado.')
    }
    const sync=()=>setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',sync)
    return ()=>{
      viewer.current?.dispose()
      document.removeEventListener('fullscreenchange',sync)
    }
  },[])
  useEffect(()=>{
    viewer.current?.setPause(plan||!!menu)
    if (menu) modal.current.showModal()
    else modal.current.close()
  },[plan,menu])
  useEffect(()=>{
    selectedThumb.current?.scrollIntoView({block:'nearest',inline:'nearest'})
  },[current,plan])
  useEffect(()=>{
    if(!adjusted)return
    const timer=setTimeout(()=>setAdjusted(false),3400)
    return ()=>clearTimeout(timer)
  },[adjusted])
  function compare(enabled) {
    if(enabled===furnished)return
    setAdjusted(viewer.current.setFurnished(enabled))
    if(plan)setPose(viewer.current.pose())
    setFurnished(enabled)
    const value=enabled?'sim':'nao'
    try {localStorage.setItem('casa:moveis',value)} catch { /* armazenamento opcional */ }
    const url=new URL(window.location.href)
    url.searchParams.set('moveis',value)
    history.replaceState(null,'',url)
  }
  function inspect(room,item) {
    compare(true)
    setAdjusted(false)
    setMenu('')
    setPlan(false)
    const focus=closeups[item.id]??['rack','sink','shower'].includes(item.id)
    viewer.current.select(room,focus)
  }
  function select(view) {
    setPlan(false)
    viewer.current.select(view)
  }
  function advance(step) {
    select(slides[(slides.indexOf(current)+step+slides.length)%slides.length])
  }
  return <main className={plan?'plan':measure?'measuring':''}>
    <canvas ref={canvas} tabIndex={0} aria-label="Passeio pelo residencial em 3D"/>
    {!plan && <div className="fade"/>}
    {plan && <Plan select={select} pose={pose} furnished={furnished}/>}
    <header>
      <div className="brand">
        <img src="/casa.svg" alt="" width="43" height="43"/>
        <div><h1>Santa Branca</h1><small>Pouso Alegre, MG</small></div>
      </div>
      <nav className="glass" aria-label="Visualização">
        {modes.map(([id,name,Icon])=><button key={id} aria-pressed={mode===id} onClick={()=>{
          if(id==='plan') {
            setPose(viewer.current.pose())
            setPlan(true)
          } else if(plan && (outside?'outside':walking?'street':'inside')===id) setPlan(false)
          else select(id==='outside'?views[0]:id==='street'?streetView:room)
        }}><Icon/>{name}</button>)}
      </nav>
      <div className="tools glass">
        {!plan && !current.study && <IconButton icon={Ruler} label="Medir distância" aria-pressed={!!measure} onClick={()=>viewer.current.ruler(!measure)}/>}
        {!plan && <IconButton icon={Camera} label="Salvar imagem" onClick={()=>viewer.current.save()}/>}
        <IconButton icon={SlidersHorizontal} label="Qualidade do 3D" onClick={()=>setMenu('Qualidade do 3D')}/>
        <IconButton icon={CircleHelp} label="Como navegar" onClick={()=>setMenu('Como navegar')}/>
        {document.fullscreenEnabled && <IconButton icon={full?Minimize:Maximize} label={full?'Sair da tela cheia':'Tela cheia'}
          onClick={()=>full?document.exitFullscreen():document.documentElement.requestFullscreen()}/>}
      </div>
    </header>
    {ready && (plan || mode==='inside') && <div className="comparison">
      <div className="glass" role="group" aria-label="Mobília do apartamento">
        <button aria-pressed={!furnished} onClick={()=>compare(false)}>Sem móveis</button>
        <button aria-pressed={furnished} onClick={()=>compare(true)}><Sofa size={16}/>Com móveis</button>
        <IconButton label={furnitureMenu} icon={List} onClick={()=>setMenu(furnitureMenu)}/>
      </div>
      {adjusted && <small role="status">A câmera foi para o espaço livre mais próximo.</small>}
    </div>}
    <div className="caption" aria-live="polite">
      <span className="eyebrow">{plan?'54,90 m² · Pé-direito 2,70 m':current.study?'Estudo de cores':outside?'Vista externa':walking?'Percurso a pé':'Último andar · Direita'}</span>
      <h2>{plan?'Apartamento':current.title||current.name}</h2>
      {plan?<p>Cotas em metros · Selecione um cômodo</p>:current.study?
        <button className="enter" onClick={()=>select(views[0])}>Ver no terreno <ArrowUpRight size={16}/></button>:outside?
        <button className="enter" onClick={()=>select(streetView)}>Caminhar da rua <ArrowUpRight size={16}/></button>:walking?
        current===stairView && !tour && !useDrawing?
          <a className="enter" href={front.firstFlight<0?'?escada=foto#escada':'./#escada'}>Ver subida à {front.firstFlight<0?'direita':'esquerda'} <ArrowUpRight size={15}/></a>
          :<p>{tips[current.id]||'Chegando ao apê'}</p>:
        <p>{current.area} m²{current.detail && <> · <button className="enter" onClick={()=>viewer.current.select(current,true)}>
          {current.detail.name} <ArrowUpRight size={15}/></button></>}</p>}
    </div>
    <Lighting viewer={viewer} inside={!!current.area}/>
    {!plan && <>
      {measure && <Measure value={measure} close={()=>viewer.current.ruler(false)}/>}
      {ready && !outside && <Joystick viewer={viewer}/>}
      <section className="gallery" aria-label={walking?'Percurso':outside?'Vistas do prédio':'Ambientes'}>
        {tour?<div className="tip"><Footprints/>Use o controle para assumir a caminhada</div>:
        <div className="tip">{outside?<Move3d/>:<MoveHorizontal/>}
          <span className="desktop">{outside?'Arraste para girar · Role para aproximar':'Arraste para olhar · Clique no piso ou use WASD'}</span>
          <span className="mobile">{outside?'Arraste para girar · Pinça para aproximar':'Arraste para olhar · Toque no piso para andar'}</span>
        </div>}
        {walking?<div className="rail route">
          {current===streetView && !tour
            ?<button className="stairs-link" onClick={()=>select(stairView)}>Escada <ArrowUpRight size={15}/></button>
            :<IconButton icon={RotateCcw} label="Voltar à rua" onClick={()=>select(streetView)}/>}
          <button className="guide" onClick={()=>viewer.current.tour()}>
            {tour==='playing'?<Pause size={17}/>:<Play size={17}/>}
            {tour==='playing'?'Pausar percurso':tour?'Continuar percurso':current.id==='rua'?'Ir até o apê':'Refazer da rua ao apê'}
          </button>
        </div>:<div className="rail">
          <IconButton icon={ChevronLeft} label="Vista anterior" onClick={()=>advance(-1)}/>
          <div className="strip">
            {slides.map(v=><button key={v.id} onClick={()=>select(v)} ref={v===current?selectedThumb:null}
              className="thumb" aria-pressed={current===v} style={{backgroundImage:`url(/vistas/${v.id}${furnished && v.area?'-com':''}.webp)`}}>
              <span>{v.name}</span>
            </button>)}
          </div>
          <IconButton icon={ChevronRight} label="Próxima vista" onClick={()=>advance(1)}/>
        </div>}
      </section>
    </>}
    {(!ready || error) && <div className="loading" role="status">
      <img src="/casa.svg" width="55" height="55" alt=""/>
      <strong>Santa Branca</strong>
      <span>{error||'Preparando o passeio…'}</span>
      {error?<button onClick={()=>location.reload()}>Tentar novamente</button>:<div/>}
    </div>}
    <dialog ref={modal} onCancel={()=>setMenu('')} onClick={e=>{if(e.target===modal.current)setMenu('')}}>
      <article>
        <div className="dialog-title"><h3>{menu}</h3><IconButton icon={X} label="Fechar" onClick={()=>setMenu('')}/></div>
        {menu===furnitureMenu?<Inventory inspect={inspect}/>:menu==='Como navegar'?<>
          <p><Move3d/>No prédio, arraste para girar e use a roda ou a pinça para aproximar. Toque numa miniatura para voltar ao enquadramento original.</p>
          <p><Footprints/>Em Rua, use “Ir até o apê” para seguir o percurso guiado. Arraste ou caminhe para assumir o controle. O portão e as portas se abrem ao se aproximar.</p>
          <p><MoveHorizontal/>Para andar, clique no piso, use WASD, as setas ou o controle de toque. Arraste para olhar.</p>
          <p><Ruler/>Com a régua ativa, marque duas superfícies para medir a distância em linha reta no modelo. Use Esc para sair.</p>
          <p><MousePointer2/>Escolha um ambiente na planta ou nas miniaturas. A câmera salva a vista atual em PNG.</p>
          <p><Sofa/>Use Sem móveis e Com móveis no apartamento ou na planta. A lista mostra as dimensões estimadas de cada peça. A câmera só muda de posição se estiver dentro de um móvel ao ativá-lo.</p>
          <p><Sun/>Arraste o horário para mudar a luz. A lâmpada controla as luzes do apartamento. A vizinhança, o sol e os detalhes sem cota são ilustrativos.</p>
        </>:<>
          <p>O modo automático ajusta a resolução e os reflexos durante a navegação.</p>
          {[['auto','Automática'],...Object.entries(profiles).reverse().map(([id,p])=>[id,p.label]),['eco','Economia de bateria']].map(([id,label])=>
            <label key={id}><input type="radio" name="quality" checked={quality===id} onChange={()=>{
              viewer.current.setQuality(id)
              setQuality(id)
            }}/>{label}</label>)}
        </>}
      </article>
    </dialog>
  </main>
}

const root=createRoot(document.getElementById('root'))
root.render(<App/>)
// Liberar a cena WebGL e os controles antes de recarregar o módulo no Vite.
if (import.meta.hot) import.meta.hot.dispose(()=>root.unmount())
