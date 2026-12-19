import { item, layout, closeups } from './layout.js'

const keep=id=>layout.find(piece=>piece.id===id)
// Peças no chão, em metros. As passadeiras e os tapetes não impedem a circulação.
export const plannedLayout=[
  item('sofa','Sofá em linho',3.69,10.63,2.04,.94,-1,'Dois assentos largos, almofadas e manta'),
  item('rack','Painel de TV',1.55,10.39,1.72,.36,1,'Ripado de carvalho, TV de 55″ e gaveteiro suspenso'),
  item('side','Mesa lateral',3.71,11.89,.38,.38,0,'Mesa redonda com vaso junto à cortina'),
  keep('fridge'),
  item('table','Mesa de jantar',2.82,7.06,1.20,.74,0,'Tampo ovalado em carvalho, dois lugares e pendente'),
  item('diningLeft','Cadeira de jantar',2.5,7.72,.45,.49,2,'Assento estofado e encosto curvo'),
  item('diningRight','Cadeira de jantar',3.14,7.72,.45,.49,2,'Assento estofado e encosto curvo'),
  item('washer','Lava e seca',5.91,6.94,.60,.64,-1,'Abertura frontal sob a bancada, no lugar do tanque'),
  item('sink','Gabinete da pia',5.915,7.815,1.115,.64,-1,'Cuba inox, portas verde-sálvia e aéreos em carvalho'),
  item('cooker','Cooktop',5.915,8.716,.66,.64,-1,'Quatro zonas de aquecimento e depurador'),
  item('prep','Bancada de preparo',4.87,9.004,1.42,.62,2,'Forno embutido, gavetas e pequenos eletros sob a janela'),
  item('buffet','Balcão do café',3.355,9.105,1.56,.41,2,'Louças, cafeteira, prateleira e nichos para mantimentos'),
  item('rug','Tapete de trama natural',2.775,1.49,2.06,1.75,0,'Trama geométrica em tons naturais sob a cama'),
  item('bed','Cama de casal',2.775,1.06,1.38,1.88,0,'Cabeceira estofada, roupa de cama em linho e peseira'),
  item('wardrobe','Guarda-roupa planejado',3.105,3.232,2.10,.57,2,'Três portas de correr, puxadores embutidos e maleiro até o teto'),
  item('nightLeft','Criado suspenso',1.755,.27,.52,.39,0,'Gaveta em carvalho com luminária pendente'),
  item('nightRight','Criado suspenso',3.795,.27,.52,.39,0,'Gaveta em carvalho com luminária pendente'),
  item('desk','Escritório planejado',2.225,4.04,2.08,.64,0,'Bancada, gavetas, painel e armários aéreos com iluminação'),
  keep('chair'),
  item('library','Estante sob medida',3.675,3.948,.78,.48,0,'Livros, objetos e portas inferiores'),
  item('bench','Banco de leitura',3.855,5.19,1.72,.55,-1,'Assento junto à janela com baú e almofadas'),
  item('screen','Box de vidro',.887,.786,.61,.03,0,'Box de 1,20 m com duas folhas de correr, mostrado aberto'),
  item('vanity','Gabinete suspenso',.979,2.03,.55,.42,-1,'Gaveteiro de madeira sob a cuba e espelheira iluminada'),
]
export const plannedBounds=plannedLayout.filter(o=>o.id!=='rug').map(o=>o.bounds)

// Mesmas dimensões dos móveis existentes, em posições compatíveis com a proposta.
function relocated(id,x,z,turn){
  const o=keep(id)
  return item(id,o.name,x,z,o.w,o.d,turn,o.notes)
}
export const replacements={
  sofa:keep('sofa'),rack:keep('rack'),fan:keep('fan'),desk:keep('desk'),wardrobe:keep('wardrobe'),
  rug:relocated('rug',2.775,1.49,0),
  bed:relocated('bed',2.775,1.09,0),
  table:relocated('table',2.705,7.13,0),
  cooker:relocated('cooker',5.915,8.716,-1),
}
export function mixedLayout(reuse){
  const pieces=plannedLayout.map(o=>reuse.includes(o.id) && replacements[o.id] || o)
  if(reuse.includes('fan'))pieces.push(replacements.fan)
  return pieces
}
export function mixedInventory(reuse){
  const pieces=mixedLayout(reuse).map(o=>{
    if(o.id==='rack')return {...o,notes:`${reuse.includes('rack')?'Rack com Xbox e Mac mini':'Painel de carvalho'} · TV de ${reuse.includes('tv')?43:55}″`}
    if(o.id==='fridge'&&!reuse.includes('fridge'))return {...o,name:'Geladeira Consul',notes:'Referência de compra: duplex CRM40MB, 333 litros'}
    if(o.id==='table'&&reuse.includes('table'))return {...o,notes:'Mesa de madeira com dois lugares e pendente'}
    if(o.id==='prep'&&reuse.includes('cooker'))return {...o,notes:'Nicho livre, gavetas e pequenos eletros sob a janela'}
    return o
  })
  return [...pieces,...plannedInventory.slice(plannedLayout.length).filter(o=>!reuse.includes(o.id))]
}

export const plannedViews={
  sala:{eye:[1.99,9.45],target:[2.99,.775,10.97],portraitTarget:[3.32,.78,10.82],cameraHeight:1.31,zoom:.714},
  cozinha:{eye:[1.58,8.94],target:[3.59,1.05,7.69],portraitTarget:[3.59,1.03,7.42],cameraHeight:1.45,zoom:.76},
  quarto1:{eye:[1.49,3.15],target:[2.86,.99,.96],cameraHeight:1.43,zoom:.82},
  quarto2:{eye:[1.48,6.017],target:[2.87,1.08,4.32],cameraHeight:1.43,zoom:.79},
  banheiro:{eye:[.38,2.53],target:[.75,1.09,1.03],cameraHeight:1.45,zoom:.76},
}

const dining={id:'mesa',eye:[3.68,8.64],target:[2.77,.86,7.04],cameraHeight:1.37,zoom:.91,playTarget:[3.14,.6,7.72]}
const headboard={id:'cama',eye:[2.73,2.74],target:[2.77,.87,.59],cameraHeight:1.45,zoom:.95}
export const plannedCloseups={
  rack:{eye:[2.96,10.53],target:[1.51,1.12,10.33],cameraHeight:1.23,zoom:.92},
  piso:{id:'piso',eye:[1.42,5.95],target:[3.23,.06,5.34],cameraHeight:1.1,zoom:.94},
  laminate:{id:'laminado',eye:[1.961,11.69],target:[3.05,.28,10.33],cameraHeight:1.08,zoom:.85},
  sofa:closeups.sofa,fridge:closeups.fridge,desk:closeups.desk,chair:closeups.chair,
  table:dining,diningLeft:{...dining,playTarget:[2.5,.6,7.72]},diningRight:dining,
  washer:{id:'lava-e-seca',eye:[4.46,7.79],target:[5.88,.66,6.96],cameraHeight:1.18,zoom:1.15},
  sink:{id:'pia',eye:[4.35,7.82],target:[6,1.08,7.82],cameraHeight:1.39,zoom:.78},
  cooker:{id:'fogao',eye:[4.64,7.91],target:[5.86,.85,8.67],cameraHeight:1.25,zoom:1.02},
  prep:{id:'bancada',eye:[4.8,7.12],target:[4.8,.85,9.01],cameraHeight:1.47,zoom:.97},
  buffet:{id:'cafe',eye:[3.58,7.64],target:[3.38,1.03,9.18],cameraHeight:1.33,zoom:.9},
  bed:headboard,nightLeft:headboard,nightRight:headboard,rug:headboard,
  wardrobe:{id:'guarda-roupa',eye:[3.905,1.15],target:[3.12,1.3,3.23],cameraHeight:1.42,zoom:.86},
  fan:{eye:[1.87,1.56],target:[1.75,.89,.28],cameraHeight:1.22,zoom:1.26},
  library:{id:'estante',eye:[2.96,5.87],target:[3.68,1.26,4.02],zoom:.89},
  bench:{id:'leitura',eye:[1.48,5.78],target:[3.84,.85,5.21],cameraHeight:1.25,zoom:1.07,playTarget:[3.84,.51,5.46]},
  screen:{id:'box',eye:[.36,2.29],target:[.76,1.23,.69],cameraHeight:1.38,zoom:.83},
  vanity:{id:'gabinete',eye:[.31,1.33],target:[.932,.99,2.044],cameraHeight:1.18,zoom:.74},
  side:{eye:[2.02,11.69],target:[3.7,.78,11.8],cameraHeight:1.23,zoom:1.04},
}
export const plannedDetails={pia:plannedCloseups.sink,piso:plannedCloseups.piso}
export const tabletopFan={id:'fan',name:'Ventilador de mesa',room:'quarto1',x:1.755,z:.27,w:.315,d:.28,
  notes:'Sobre o criado suspenso, voltado para a cama'}
export const plannedInventory=[...plannedLayout,
  tabletopFan,
  {id:'laminate',name:'Laminado amadeirado',w:.19,d:1.38,room:'sala',notes:'Réguas em tom castanho na sala e nos dois quartos'},
  {id:'piso',name:'Laminado do escritório',w:.19,d:1.38,room:'quarto2',notes:'Ver os veios e as emendas das réguas junto à janela'},
]
