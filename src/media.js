import { assetUrl } from './assets.js'

export const photos=[
  {title:'Costa Verde',url:'/vistas/ap-tela-praia.webp'},
  {title:'Serra da Mantiqueira',url:'/vistas/ap-tela-serra.webp'},
  {title:'Aurora boreal',url:'/vistas/ap-tela-aurora.webp'},
  {title:'Tóquio à noite',url:'/vistas/ap-tela-cidade.webp'},
].map(photo=>({...photo,url:assetUrl(photo.url)}))

export const initialScreens={tv:0,laptop:2,monitor:3}
export function nextPhoto(current,step=1) {
  return (current+step+photos.length)%photos.length
}

export function deal() {
  const deck=photos.flatMap((_,i)=>[i,i])
  for(let i=deck.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  return {deck,turned:[],matched:[],moves:0}
}

export function flip(game,index) {
  const {deck,turned,matched,moves}=game
  if(turned.includes(index) || matched.includes(index) || turned.length===2) return game
  if(!turned.length) return {...game,turned:[index]}
  const pair=[turned[0],index]
  return deck[turned[0]]===deck[index]
    ? {...game,turned:[],matched:[...matched,...pair],moves:moves+1}
    : {...game,turned:pair,moves:moves+1}
}
