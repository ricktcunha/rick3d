import React, { useEffect, useRef, useState } from 'react'
import { BatteryFull, ChevronLeft, ChevronRight, ExternalLink, Gamepad2, Hash, Images,
  Laptop, MessageCircle, Monitor, RotateCcw, Send, Tv, Wifi, X } from 'lucide-react'
import { deal, flip, nextPhoto, photos } from './media.js'
import './macbook.css'

const apps=[['Discord',MessageCircle],['Fotos',Images],['Memória',Gamepad2]]
const channels={
  geral:[
    {name:'Lia',text:'Chegou no apê! Já escolheu a foto da TV?'},
    {name:'Gui',text:'Eu colocaria a praia. 🌊 Dá pra mandar direto pelo app Fotos.'},
  ],
  jogos:[{name:'Gui',text:'Fiz os quatro pares em 8 tentativas. Será que você consegue em menos?'}],
  fotos:[{name:'Lia',text:'Essa é minha favorita. Qual vai ser seu papel de parede?',photo:2}],
}

function reply(channel,text) {
  if(/foto|tv|parede/i.test(text)) return {name:'Lia',text:'Abre Fotos e escolhe uma das quatro paisagens. Quero ver a sua aqui!'}
  if(/jog|memória|partida/i.test(text)) return {name:'Gui',text:'Bora! Abre o jogo de memória aí no Mac e manda o placar em #jogos.'}
  if(/oi\b|opa|olá|e aí/i.test(text)) return {name:'Lia',text:'Opa! Tudo bem? A gente tá tentando bater o recorde do Gui.'}
  if(channel==='jogos') return {name:'Gui',text:'Minha dica: tenta memorizar uma fileira de cada vez.'}
  return {name:'Lia',text:'Quando der uma pausa, tem suco na geladeira. 😄'}
}

function Chat({logs,channel,select,send,open}) {
  const [draft,setDraft]=useState('')
  const list=useRef()
  useEffect(()=>{
    list.current.scrollTop=list.current.scrollHeight
  },[logs,channel])
  function submit(event) {
    event.preventDefault()
    const text=draft.trim()
    if(!text) return
    send(channel,{text},reply(channel,text))
    setDraft('')
  }
  return <div className="chat">
    <aside>
      <strong>Turma do apê</strong>
      {Object.keys(channels).map(id=><button key={id} aria-pressed={id===channel}
        onClick={()=>{select(id); setDraft('')}}><Hash size={16}/>{id}</button>)}
    </aside>
    <div className="conversation">
      <div className="chat-title"><strong># {channel}</strong><small>Simulação local</small>
        <a href="https://discord.com/app" target="_blank" rel="noopener noreferrer">Discord real <ExternalLink size={13}/></a>
      </div>
      <div className="messages" ref={list} role="log">
        {logs[channel].map(({name,text,photo},i)=><div key={i} className="message" data-author={name}>
          <span>{name[0]}</span><div><b>{name}</b><p>{text}</p>
            {photo!=null && <img src={photos[photo].url} alt={photos[photo].title}/>}
          </div>
        </div>)}
        {channel!=='geral' && <button className="chat-link" onClick={()=>open(channel==='jogos'?'Memória':'Fotos')}>
          {channel==='jogos'?'Jogar agora':'Abrir fotos'}
        </button>}
      </div>
      <form onSubmit={submit}>
        <input aria-label={`Mensagem em #${channel}`} value={draft} maxLength={400}
          placeholder={`Conversar em #${channel}`} onChange={e=>setDraft(e.target.value)}/>
        <button aria-label="Enviar mensagem" disabled={!draft.trim()}><Send size={18}/></button>
      </form>
    </div>
  </div>
}

function Album({game,viewer,post}) {
  const [index,setIndex]=useState(game.laptop)
  const photo=photos[index]
  return <div className="album">
    <div className="photo-stage">
      <img src={photo.url} alt={photo.title}/>
      <button aria-label="Foto anterior" onClick={()=>setIndex(nextPhoto(index,-1))}><ChevronLeft/></button>
      <button aria-label="Próxima foto" onClick={()=>setIndex(nextPhoto(index))}><ChevronRight/></button>
      <strong>{photo.title}</strong>
    </div>
    <div className="thumbnails">
      {photos.map(({url,title},i)=><button key={url} aria-pressed={index===i} onClick={()=>setIndex(i)}>
        <img src={url} alt={title}/>
      </button>)}
    </div>
    <div className="destinations">
      {[['laptop','Fundo do Mac',Laptop],['monitor','Monitor',Monitor],['tv','TV da sala',Tv]].map(([id,name,Icon])=>
        <button key={id} aria-pressed={index===game[id] && (id!=='tv' || game.tvOn)}
          onClick={()=>viewer.current.showPhoto(id,index)}><Icon size={16}/>{name}</button>)}
      <button onClick={()=>post('fotos',{photo:index,text:photo.title})}><MessageCircle size={16}/>Enviar em #fotos</button>
    </div>
  </div>
}

function Memory({round,setRound,post}) {
  const {deck,turned,matched,moves}=round
  const done=matched.length===deck.length
  useEffect(()=>{
    if(turned.length!==2) return
    const timer=setTimeout(()=>setRound(prev=>({...prev,turned:[]})),850)
    return ()=>clearTimeout(timer)
  },[turned,setRound])
  return <div className="memory">
    <div className="score" role="status">
      <strong>{done?'Você completou!':`${matched.length/2} / ${photos.length} pares`}</strong>
      <span>Tentativas: {moves}</span>
      <button onClick={()=>setRound(deal())}><RotateCcw size={15}/>Reiniciar</button>
    </div>
    <div className="cards">
      {deck.map((id,i)=>{
        const found=matched.includes(i), visible=found || turned.includes(i)
        return <button key={i} disabled={visible || turned.length===2} data-found={found}
          aria-label={`Carta ${i+1}${visible?`: ${photos[id].title}`:''}`} onClick={()=>setRound(flip(round,i))}>
          {visible?<img src={photos[id].url} alt=""/>:<Gamepad2/>}
        </button>
      })}
    </div>
    {done?<button className="chat-link" onClick={()=>post('jogos',{text:`Fiz os 4 pares em ${moves} tentativas!`})}>
      Compartilhar em #jogos
    </button>:<p>Vire duas cartas para encontrar as fotos iguais.</p>}
  </div>
}

export function MacBook({viewer,game,time}) {
  const dialog=useRef()
  const [app,open]=useState('')
  const [channel,select]=useState('geral')
  const [logs,setLogs]=useState(channels)
  const [round,setRound]=useState(deal)
  function send(id,message,answer) {
    setLogs(prev=>({...prev,[id]:[...prev[id],{name:'Você',...message},answer]}))
  }
  function post(id,message) {
    send(id,message,id==='fotos'?{name:'Lia',text:'Essa vai ficar linda na TV!'}:
      {name:'Gui',text:round.moves<8?'Bateu meu recorde! 🏆':'Boa! Bora mais uma?'})
    select(id)
    open('Discord')
  }
  const close=()=>viewer.current.useNotebook(false)
  useEffect(()=>{
    if(game.notebook) dialog.current.showModal()
    else dialog.current.close()
  },[game.notebook])
  return <dialog ref={dialog} className="mac" aria-label="MacBook" onCancel={close}>
    {game.notebook && <div className="desktop-screen" style={{backgroundImage:`url(${photos[game.laptop].url})`}}>
      <div className="mac-bar">
        <Laptop size={18}/><strong>MacBook</strong>
        <span><Wifi size={15}/><BatteryFull size={18}/>{time}</span>
        <button onClick={close}>Voltar ao apê <kbd>Esc</kbd></button>
      </div>
      {app?<section className="mac-window">
        <div className="mac-title">
          <button aria-label="Fechar aplicativo" onClick={()=>open('')}><X size={13}/></button>
          {app}
        </div>
        {app==='Discord'?<Chat {...{logs,channel,select,send,open}}/>:app==='Fotos'?
          <Album {...{game,viewer,post}}/>:<Memory {...{round,setRound,post}}/>}
      </section>:<div className="mac-clock">{time}</div>}
      <div className="dock">
        {apps.map(([name,Icon])=><button key={name} aria-pressed={app===name} onClick={()=>open(name)}>
          <span><Icon size={24}/></span>{name}
        </button>)}
      </div>
    </div>}
  </dialog>
}
