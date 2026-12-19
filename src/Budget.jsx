import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight, Eye, Recycle, RotateCcw, X } from 'lucide-react'
import { alternatives, calculate, checkedOn, initialReuse, money } from './budget.js'
import { rooms } from './plan.js'
import { plannedCloseups } from './furniture/plannedLayout.js'
import { closeups } from './furniture/layout.js'
import './budget.css'

const kinds={published:'Preço publicado',estimate:'Estimativa',pending:'A cotar',quoted:'Minha cotação',existing:'Já disponível'}
const value=item=>item.kind==='pending'?'A cotar':money(item.amount)
const allReuse=Object.keys(alternatives)
const views={
  sofa:'pads lumbar throw art molding',rack:'tv sound rackBooks rackPlants',side:'sidePlant',
  table:'chairs plate glass cutlery mat dessert tableArt tablePlant pendant-cozinha bulb-cozinha',
  sink:'tap stone basin drain soap board plates upper',washer:'cloth washerTop',fridge:'fridgeTop',
  cooker:'cookTop base hood hoodCase shelves herb',prep:'drawers ovenCase oven air kettle jars',
  buffet:'shelf coffeeTop coffee cup coffeeArt coffeePlant mugs',
  bed:'cover blanket clay linen head green panel pillow bedArt night nightBooks pendant-quarto1 bulb-quarto1',
  desk:'monitor laptop speakers mic arm phones mouse mousepad deskPlant deskBooks slats overhead personal',
  library:'libraryPlant libraryBooks',bench:'benchClay benchGreen upholstery',
  screen:'holder shampoo shower',vanity:'bathPlant brush dispenser mirror lavatory bathTap',
}
function focus(item){
  if(item.id==='fan' && item.kept)return closeups.fan
  if(item.id.startsWith('floor-'))return item.room==='sala'?plannedCloseups.laminate:item.room==='quarto2'?plannedCloseups.piso:plannedCloseups.rug
  const id=Object.keys(views).find(key=>views[key].split(' ').includes(item.id))??item.id
  return plannedCloseups[id]
}
function PriceTip({events,items}){
  const [id,setId]=useState(null)
  const ref=useRef()
  useLayoutEffect(()=>{
    events.current.price=hit=>{
      setId(hit?.id)
      if(!hit)return
      const el=ref.current
      el.style.left=`${Math.max(8,Math.min(innerWidth-244,hit.x+15))}px`
      el.style.top=`${Math.max(8,hit.y>innerHeight-115?hit.y-105:hit.y+16)}px`
    }
    return ()=>{delete events.current.price}
  },[])
  const item=items.find(i=>i.id===id)
  return <div ref={ref} className="price-tip" role="tooltip" hidden={!item}>
    {item && <><strong>{item.label}</strong><span>{value(item)}</span>
      <small>{item.kept?'Reaproveitado':item.kind==='published'?item.store:kinds[item.kind]}
        {item.split!=null?' · parte do cômodo':item.unit==='par'?' · o par':
          item.count>1&&item.unit==='un.'&&!item.kept&&item.kind==='published'?` · ${item.count} × ${money(item.price)}`:''}</small></>}
  </div>
}
function Quote({item,update}){
  const [text,setText]=useState(item.kind==='quoted'?(item.cost/100).toFixed(2).replace('.',','):'')
  const valid=/^\d{1,7}([,.]\d{1,2})?$/.test(text)
  return <form className="quote" onSubmit={e=>{
    e.preventDefault()
    if(valid)update(Math.round(Number(text.replace(',','.'))*100))
  }}>
    <input type="text" inputMode="decimal" aria-label="Cotação total do item em reais" placeholder="Total do item (R$)" value={text} onChange={e=>setText(e.target.value)}/>
    <button disabled={!valid}>Aplicar</button>
    {item.kind==='quoted'&&<button type="button" aria-label="Restaurar valor original" onClick={()=>update(undefined)}><RotateCcw size={15}/></button>}
  </form>
}
function Details({item,items,choose,update,see}){
  const {reuse,kept,store,price,count,unit}=item
  const group=items.filter(i=>i.reuse===reuse)
  const saving=group.reduce((sum,i)=>sum+i.cost,0)
  return <div className="cost-details">
    <p>{item.model}</p>
    {price!=null && item.kind!=='existing' && <p>{count.toLocaleString('pt-BR',{maximumFractionDigits:4})} {unit} × {money(price)}
      {store==='Mobly'?' · Pix ou 1×':store==='KaBuM!'?' · Pix':''}</p>}
    {item.note && <p>{item.note}</p>}
    <div className="cost-links">
      {item.url&&<a href={item.url} target="_blank" rel="noopener noreferrer">{store}<ArrowUpRight size={14}/></a>}
      {item.kind!=='pending'&&<button onClick={see}><Eye size={15}/>Ver no 3D</button>}
    </div>
    {reuse&&<>
      <p><b>Meu item:</b> {alternatives[reuse]}.</p>
      {group.length>1&&<p>Troca em conjunto: {group.map(i=>i.label.toLowerCase()).join(', ')}.</p>}
      <button className="swap" onClick={()=>choose(reuse)}>{kept?<RotateCcw size={15}/>:<Recycle size={16}/>}
        {kept?'Comprar novo':'Reaproveitar'} · {kept?'+':'−'} {money(saving)}</button>
    </>}
    {!kept && item.kind!=='existing' && <Quote key={item.kind} item={item} update={update}/>}
  </div>
}

export function Budget({viewer,events,current,choice,setChoice,close}){
  const {items,totals,subtotals}=useMemo(()=>calculate(choice),[choice])
  const [expanded,setExpanded]=useState(current.id)
  const [selected,setSelected]=useState(null)
  const [filter,setFilter]=useState('all')
  const active=useRef(),list=useRef()
  const navigate=(room,pose)=>viewer.current.select(room,pose)
  const cycle=delta=>navigate(rooms[(rooms.indexOf(current)+delta+rooms.length)%rooms.length])
  const setReuse=reuse=>setChoice({...choice,reuse})
  const choose=id=>setReuse(choice.reuse.includes(id)?choice.reuse.filter(k=>k!==id):[...choice.reuse,id])
  useLayoutEffect(()=>{
    viewer.current.shopping(true)
    const escape=e=>{if(e.key==='Escape')close()}
    window.addEventListener('keydown',escape)
    return ()=>{
      viewer.current?.shopping(false)
      window.removeEventListener('keydown',escape)
    }
  },[])
  useEffect(()=>{
    setExpanded(current.id)
    setSelected(null)
    setFilter('all')
  },[current.id])
  useLayoutEffect(()=>{
    events.current.pick=id=>{
      const line=items.find(i=>i.id===id)
      if(!line)return
      setFilter('all')
      setExpanded(line.room)
      setSelected(id)
      if(id===selected)active.current?.scrollIntoView({block:'nearest'})
    }
    return ()=>{delete events.current.pick}
  },[items,selected])
  useLayoutEffect(()=>{
    if(active.current)active.current.scrollIntoView({block:'nearest'})
    else if(!selected)list.current.scrollTop=0
  },[selected,expanded,filter])
  const filters=[['all','Itens'],['rooms','Cômodos'],['reuse','Reutilizar'],['pending',`A cotar (${totals.pending})`]]
  return <>
    <PriceTip events={events} items={items}/>
    <div className="cost-tour glass">
      <button aria-label="Cômodo anterior" onClick={()=>cycle(-1)}><ChevronLeft size={18}/></button>
      <button onClick={()=>navigate(current)}>{current.name}</button>
      <button aria-label="Próximo cômodo" onClick={()=>cycle(1)}><ChevronRight size={18}/></button>
    </div>
    <aside className="budget" aria-label="Orçamento do apartamento">
      <div className="cost-heading">
        <div className="cost-top"><h2>Orçamento</h2><button aria-label="Fechar orçamento" onClick={close}><X size={20}/></button></div>
        <div className="cost-total" aria-live="polite"><strong>{money(totals.total)}</strong>
          <span>{totals.pending?'Total parcial':'Total previsto'}<br/>{totals.pending} a cotar</span></div>
        <p>Economia de {money(totals.saved)} sobre {money(totals.total+totals.saved)}</p>
        <div className="scenarios">
          <button onClick={()=>setReuse([])} aria-pressed={!choice.reuse.length}>Tudo novo</button>
          <button onClick={()=>setReuse(allReuse)} aria-pressed={choice.reuse.length===allReuse.length}>Usar o que tenho</button>
          <button aria-label="Restaurar escolhas iniciais" title="Restaurar escolhas iniciais" onClick={()=>setReuse(initialReuse)}><RotateCcw size={15}/></button>
        </div>
      </div>
      <div className="cost-filters">{filters.map(([key,label])=><button key={key} aria-pressed={filter===key}
        onClick={()=>{setSelected(null);setFilter(key)}}>{label}</button>)}</div>
      <div className="cost-list" ref={list}>
        <details className="breakdown"><summary>Composição e fontes · {checkedOn}</summary>
          <p>Preços publicados: {money(totals.published)}<br/>Estimativas: {money(totals.estimate)}<br/>Cotações salvas: {money(totals.quoted)}</p>
          <p>Referências de compra no Brasil. O 3D ilustra a proposta; medidas, cores e modelos podem variar. Confira estoque, tensão, encaixe e entrega em Pouso Alegre.</p>
          <p>Itens a cotar ficam fora do total. Abra uma linha para informar o valor do lote no cômodo. Frete, montagem e serviços gerais ficam na Sala. As escolhas são salvas neste navegador.</p>
        </details>
        {rooms.map(room=>{
          const lines=items.filter(i=>i.room===room.id && (filter==='reuse'?i.reuse:filter==='pending'?i.kind==='pending':true))
          if(!lines.length)return null
          const open=filter!=='rooms' && (expanded===room.id || filter==='pending')
          return <section key={room.id} className="cost-room">
            <button className="cost-room-title" aria-expanded={open} onClick={()=>{
              setSelected(null)
              if(filter==='rooms'||filter==='pending')setFilter('all')
              setExpanded(open&&filter!=='pending'?null:room.id)
              if(!open||filter==='pending')navigate(room)
            }}><ChevronDown size={16}/>{room.name}<b>{money(subtotals[room.id])}</b></button>
            {open && lines.map(item=>{
              const chosen=selected===item.id
              return <div key={item.id} className={'cost-item'+(chosen?' chosen':'')} ref={chosen?active:null}>
                <button className="cost-line" aria-expanded={chosen} onClick={()=>setSelected(chosen?null:item.id)}>
                  <span>{item.label}{item.count>1 && item.unit==='un.'?` × ${item.count}`:''}</span>
                  <b>{value(item)}</b>
                  <small>{item.kept?<><Check size={13}/>Reaproveitado</>:item.kind==='published'?item.store:kinds[item.kind]}
                    {item.reuse&&!item.kept?' · posso usar o meu':''}{item.split!=null?' · rateio':''}</small>
                </button>
                {chosen && <Details item={item} items={items} choose={choose} see={()=>navigate(room,focus(item))}
                  update={cost=>setChoice({...choice,quotes:{...choice.quotes,[item.id]:cost}})}/>}
              </div>
            })}
          </section>
        })}
        {filter==='pending'&&!totals.pending&&<p>Todas as cotações foram preenchidas.</p>}
      </div>
    </aside>
  </>
}
