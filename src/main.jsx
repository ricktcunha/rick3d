import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Building2, DoorOpen, Scan, Camera, ChevronLeft, ChevronRight, CircleHelp, Eye, EyeOff,
  Maximize, Minimize, SlidersHorizontal, Sun, Moon, Sunset, Lightbulb, LightbulbOff,
  X, ArrowUpRight, Move3d, Footprints, MousePointer2, MoveHorizontal, Play, Pause, Ruler, RotateCcw, Sofa, List,
  Gamepad2, House, LogOut, ArrowDownToLine, ArrowUpFromLine, Hand, Sparkles, Calculator } from 'lucide-react'
import '@fontsource-variable/inter'
import { assetUrl } from './assets.js'
import { rooms } from './plan.js'
import { closeups, inventory } from './furniture/layout.js'
import { plannedCloseups, mixedInventory } from './furniture/plannedLayout.js'
import { savedBudget, storageKey } from './budget.js'
import { Budget } from './Budget.jsx'
import { stairView, streetView } from './path.js'
import { front, useDrawing } from './front.js'
import { savedQuality, profiles } from './visualizacao/quality.js'
import { Plan } from './Plan.jsx'
import { createViewer, views } from './viewer.js'
import './style.css'

const MacBook=React.lazy(()=>import('./MacBook.jsx').then(module=>({default:module.MacBook})))
const versions=[['nao','Sem móveis'],['sim','Meus móveis',Sofa],['planejado','Planejado',Sparkles]]
const thumbnail=(v,version)=>assetUrl(`/vistas/${v.id}${v.area?{nao:'',sim:'-com',planejado:'-planejado'}[version]:''}.webp`)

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

function clock(hour) {
  return `${String(Math.floor(hour)).padStart(2,'0')}:${String(hour%1*60).padStart(2,'0')}`
}
function Lighting({viewer,inside,isOn,hour,setHour}) {
  const SunIcon=hour>=19?Moon:hour>=17||hour<9?Sunset:Sun
  function update(h,l) {
    setHour(h)
    viewer.current.setLight(h,l)
  }
  return <div className="day glass">
    <div className="clock">
      <SunIcon size={19}/>
      <output>{clock(hour)}</output>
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

function PlayHUD({viewer,game,room,hour,hide}) {
  const {label,crouched,seated,locked,lit}=game
  const posture=seated?'Levantar':crouched?'Ficar em pé':'Agachar'
  const PostureIcon=seated || crouched?ArrowUpFromLine:ArrowDownToLine
  const Lamp=lit?Lightbulb:LightbulbOff
  return <>
    <React.Suspense fallback={null}>
      <MacBook viewer={viewer} game={game} time={clock(hour)}/>
    </React.Suspense>
    {!game.notebook && <div className="play-hud">
    <div className="play-room hud-panel"><House size={18}/><strong>{room.name}</strong><span>{clock(hour)}</span></div>
    <button className="play-exit hud-panel" onClick={()=>viewer.current.endPlay()}>
      <LogOut size={17}/>Sair<kbd>Esc</kbd>
    </button>
    {!game.hideAim && <div className={`reticle${label?' focused':''}`}/>}
    {game.notice && <span className="play-notice hud-panel" role="status">{game.notice}</span>}
    {(label || game.extra) && <div className={game.atDesk?'actions desk-action':'actions'}>
      {label && <button className="play-action hud-panel" onClick={()=>viewer.current.interact()}>
        <Hand size={18}/><kbd>E</kbd>{label}
      </button>}
      {game.extra && <button className="play-action hud-panel" onClick={()=>viewer.current.secondary()}>
        <kbd>Q</kbd>{game.extra}
      </button>}
    </div>}
    <div className="play-controls hud-panel">
      <IconButton icon={EyeOff} label="Ocultar interface (H)" onClick={hide}/>
      <span><kbd>WASD</kbd> Andar</span>
      <span><MousePointer2 size={15}/>{locked?'Olhar':'Arraste para olhar'}</span>
      {!seated && !crouched && <span><kbd>Shift</kbd> Correr</span>}
      {!label && <span><kbd>E</kbd> Interagir</span>}
      <button aria-label={posture} onClick={()=>viewer.current.toggleCrouch()}>
        <PostureIcon size={18}/><kbd>{seated?'Espaço':'C'}</kbd>{posture}
      </button>
      <button aria-label={lit?'Apagar luz':'Acender luz'} aria-pressed={lit} onClick={()=>viewer.current.toggleLight()}>
        <Lamp size={18}/><kbd>L</kbd>Luz
      </button>
    </div>
    <span className="touch-hint">Arraste para olhar · Toque nos objetos</span>
    </div>}
  </>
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
  const valid=value=>versions.some(([id])=>id===value)
  if(valid(param)) return param
  try {
    const saved=localStorage.getItem('casa:moveis')
    if(valid(saved)) return saved
  } catch { /* armazenamento opcional */ }
  return 'sim'
}

function Inventory({inspect,planned,reuse}) {
  const pieces=planned?mixedInventory(reuse):inventory
  const cm=v=>Math.round(v*100)
  return <div className="inventory">
    <p>Medidas aproximadas em centímetros, largura × profundidade. Selecione uma peça para ver como fica no apê.</p>
    {planned && <p>Planejado · Proposta de mobiliário. Confira os vãos e as instalações antes de comprar.</p>}
    {rooms.map(room=>{
      const items=pieces.filter(o=>o.room===room.id)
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
  const [version,setVersion]=useState(savedFurnishing)
  const planned=version==='planejado'
  const [choice,setChoice]=useState(savedBudget)
  const [budget,setBudget]=useState(false)
  const costEvents=useRef({})
  const [adjusted,setAdjusted]=useState(false)
  const [game,setGame]=useState(null)
  const [hidden,setHidden]=useState(false)
  const shopping=budget && planned && !!current.area && !game && !plan
  const canHide=ready && !plan && !shopping && !menu && !measure && !game?.notebook
  useEffect(()=>{
    if(!canHide){setHidden(false);return}
    function toggle(e){
      if(e.repeat || e.ctrlKey || e.altKey || e.metaKey)return
      if(e.code==='KeyH' || (hidden && e.code==='Escape')){
        e.stopPropagation()
        setHidden(value=>!value)
      }
    }
    window.addEventListener('keydown',toggle,true)
    return ()=>window.removeEventListener('keydown',toggle,true)
  },[canHide,hidden])
  const [lit,setLit]=useState(false)
  const [hour,setHour]=useState(15)
  const outside=!!current.orbit
  const walking=current.walk || !!tour
  const mode=plan?'plan':outside?'outside':walking?'street':'inside'
  const slides=outside?views:rooms
  const modal=useRef()
  useEffect(()=>{
    try {
      viewer.current=createViewer(canvas.current,{
        ready:()=>setReady(true), error:setError, ruler:setMeasure, tour:setTour, play:setGame, roomLight:setLit, hour:setHour,
        view:v=>{setCurrent(v); if(v.area) setRoom(v)},
        price:hit=>costEvents.current.price?.(hit),pick:id=>costEvents.current.pick?.(id),
      },version,choice.reuse)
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
    viewer.current?.reuse(choice.reuse)
    try {localStorage.setItem(storageKey,JSON.stringify(choice))} catch { /* armazenamento opcional */ }
  },[choice])
  useEffect(()=>{
    if(!current.area)setBudget(false)
  },[current])
  useEffect(()=>{
    viewer.current?.setPause(plan||!!menu)
    if (menu) modal.current.showModal()
    else modal.current.close()
  },[plan,menu])
  useEffect(()=>{
    selectedThumb.current?.scrollIntoView({block:'nearest',inline:'nearest'})
  },[current,plan,!!game,hidden])
  useEffect(()=>{
    if(!adjusted)return
    const timer=setTimeout(()=>setAdjusted(false),3400)
    return ()=>clearTimeout(timer)
  },[adjusted])
  function compare(value) {
    if(value===version)return
    setAdjusted(viewer.current.setFurnished(value))
    if(plan)setPose(viewer.current.pose())
    setVersion(value)
    try {localStorage.setItem('casa:moveis',value)} catch { /* armazenamento opcional */ }
    const url=new URL(window.location.href)
    url.searchParams.set('moveis',value)
    history.replaceState(null,'',url)
  }
  function inspect(room,item) {
    if(version==='nao') compare('sim')
    setAdjusted(false)
    setMenu('')
    setPlan(false)
    const focus=(planned&&!(item.id==='fan'&&choice.reuse.includes('fan'))?plannedCloseups:closeups)[item.id]??['rack','sink','shower'].includes(item.id)
    viewer.current.select(room,focus)
  }
  function select(view) {
    setPlan(false)
    viewer.current.select(view)
  }
  function advance(step) {
    select(slides[(slides.indexOf(current)+step+slides.length)%slides.length])
  }
  return <main className={shopping?'shopping':game?'playing':plan?'plan':measure?'measuring':''}>
    <canvas ref={canvas} tabIndex={0} aria-label="Passeio pelo residencial em 3D"/>
    {!plan && !hidden && <div className="fade"/>}
    {ready && !outside && !plan && !shopping && !game?.notebook && <Joystick viewer={viewer}/>}
    {hidden?<button className="restore-ui glass" aria-label="Mostrar interface (H)" title="Mostrar interface (H)" onClick={()=>setHidden(false)}>
      <Eye size={19}/><span>Mostrar interface · H</span>
    </button>:shopping?<Budget viewer={viewer} events={costEvents} current={current} choice={choice} setChoice={setChoice} close={()=>setBudget(false)}/>:
    game?<PlayHUD viewer={viewer} game={game} room={current} hour={hour} hide={()=>setHidden(true)}/>:<>
    {plan && <Plan select={select} pose={pose} furnished={version!=='nao'} planned={planned} reuse={choice.reuse}/>}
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
        {canHide && <IconButton icon={EyeOff} label="Ocultar interface (H)" onClick={()=>setHidden(true)}/>}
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
        {versions.map(([id,name,Icon])=><button key={id} aria-pressed={version===id} onClick={()=>compare(id)}>
          {Icon && <Icon size={16}/>}{name}
        </button>)}
        <IconButton label={furnitureMenu} icon={List} onClick={()=>setMenu(furnitureMenu)}/>
        {planned&&<button className="cost-entry" onClick={()=>{
          if(plan)select(room)
          setBudget(true)
        }}><Calculator size={16}/>Orçamento</button>}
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
          {planned && current.detail.id==='piso'?'Ver o laminado':current.detail.name} <ArrowUpRight size={15}/></button></>}</p>}
    </div>
    <Lighting viewer={viewer} inside={!!current.area} isOn={lit} hour={hour} setHour={setHour}/>
    {!plan && <>
      {measure && <Measure value={measure} close={()=>viewer.current.ruler(false)}/>}
      <section className="gallery" aria-label={walking?'Percurso':outside?'Vistas do prédio':'Ambientes'}>
        <div className="gallery-actions">
        {tour?<div className="tip"><Footprints/>Use o controle para assumir a caminhada</div>:
        <div className="tip">{outside?<Move3d/>:<MoveHorizontal/>}
          <span className="desktop">{outside?'Arraste para girar · Role para aproximar':'Arraste para olhar · Clique no piso ou use WASD'}</span>
          <span className="mobile">{outside?'Arraste para girar · Pinça para aproximar':'Arraste para olhar · Toque no piso para andar'}</span>
        </div>}
        {ready && !walking && !measure && <button className="play-entry" onClick={()=>viewer.current.startPlay()}>
          <Gamepad2 size={19}/>Jogar no apê
        </button>}
        </div>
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
              className="thumb" aria-pressed={current===v} style={{backgroundImage:`url(${thumbnail(v,version)})`}}>
              <span>{v.name}</span>
            </button>)}
          </div>
          <IconButton icon={ChevronRight} label="Próxima vista" onClick={()=>advance(1)}/>
        </div>}
      </section>
    </>}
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
      {menu===furnitureMenu?<Inventory inspect={inspect} planned={planned} reuse={choice.reuse}/>:menu==='Como navegar'?<>
          <p><Move3d/>No prédio, arraste para girar e use a roda ou a pinça para aproximar. Toque numa miniatura para voltar ao enquadramento original.</p>
          <p><Footprints/>Em Rua, use “Ir até o apê” para seguir o percurso guiado. Arraste ou caminhe para assumir o controle. O portão e as portas se abrem ao se aproximar.</p>
          <p><MoveHorizontal/>Para andar, clique no piso, use WASD, as setas ou o controle de toque. Arraste para olhar.</p>
          <p><EyeOff/>Use H para ocultar ou mostrar a interface. Para voltar, também dá para tocar no canto superior direito. O controle de caminhada continua no mesmo lugar.</p>
          <p><Gamepad2/>Em Jogar no apê, mire e use E ou clique para interagir. Use Shift para correr, C para agachar, Espaço para levantar, L para a luz do cômodo e Esc para sair. No celular, toque nos objetos.</p>
          <p><Hand/>Use Q para trocar a foto da TV, beber suco com a geladeira aberta ou descansar na cama. No Quarto 2, sente na cadeira e use E para abrir o MacBook. Esc volta ao apê.</p>
          <p><Ruler/>Com a régua ativa, marque duas superfícies para medir a distância em linha reta no modelo. Use Esc para sair.</p>
          <p><MousePointer2/>Escolha um ambiente na planta ou nas miniaturas. A câmera salva a vista atual em PNG.</p>
          <p><Sofa/>Compare Sem móveis, Meus móveis e Planejado no apartamento ou na planta. A lista mostra as medidas de cada peça. No Planejado você também pode sentar à mesa da cozinha e no banco do Quarto 2.</p>
          <p><Sun/>Arraste o horário para mudar a luz. A lâmpada controla as luzes do apartamento. A vizinhança, o sol e os detalhes sem cota são ilustrativos.</p>
        </>:<>
          <p>Em Automática, o passeio fica mais leve ao andar ou girar a câmera. Quando você para, a imagem ganha nitidez e os reflexos voltam.</p>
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
