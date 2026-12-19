import { canStand, roomAt, stove } from '../plan.js'

// Cada peça olha para +Z no referencial local. O centro, a largura e a
// profundidade em metros servem à maquete, à planta e à circulação.
export function item(id,name,x,z,w,d,turn,notes) {
  const [dx,dz]=turn%2?[d,w]:[w,d]
  return {id,name,x,z,w,d,turn,notes,room:roomAt(x,z).id,
    bounds:[x-dx/2,z-dz/2,x+dx/2,z+dz/2]}
}

export const layout=[
  item('rug','Tapete',2.45,10.61,1.30,1.84,0,'Felpa bege acinzentada'),
  item('sofa','Sofá de dois lugares',3.62,10.67,1.90,1.10,-1,'Capa preta, almofadas e mesa dobrável'),
  item('rack','Rack e TV',1.56,10.38,1.66,.36,1,'TV de cerca de 43″, Mac mini, Xbox Series S, dois controles, discos e quadros'),
  item('fridge','Geladeira Panasonic',3.86,7.03,.68,.70,0,'Branca, duas portas com puxadores verticais, cerca de 1,78 m de altura'),
  item('table','Mesa de cozinha',3.47,9,1.48,.57,2,'Madeira clara, air fryer, espremedor, base de liquidificador, cortador, chaleira e mantimentos'),
  item('cart','Fogão elétrico',4.43,9.05,.37,.46,2,'Uma zona, frigideira com tampa e carrinho branco com cestos'),
  item('cooker','Fogão Brastemp',stove.x+stove.w/2,stove.z+stove.d/2,stove.d,stove.w,-1,'De piso, quatro bocas, inox, cinco botões pretos e forno com porta de vidro'),
  item('cleaning','Rodo e vassoura',4.94,9.21,.48,.19,2,'Guardados ao lado do carrinho'),
  item('bed','Cama de solteiro',3.175,.50,.92,1.92,-1,'Cabeceira junto à parede lateral, colcha quadriculada e manta dobrada aos pés'),
  item('wardrobe','Guarda-roupa',3.575,3.242,1.13,.52,2,'Três portas em madeira e grafite, três gavetas'),
  item('cabinet','Armário baixo',1.807,.225,.74,.39,0,'Cesto de higiene, dois capacetes, tênis sob os nichos e quadros'),
  item('vacuum','Aspirador vertical',2.265,3.35,.29,.24,2,'Preto, com cabo enrolado ao lado do guarda-roupa'),
  item('coat','Cabideiro',1.692,2.007,.62,.62,1,'Chapéu, mochila, bolsa, guarda-chuva e cordões'),
  item('fan','Ventilador de coluna',1.623,1.416,.50,.50,1,'Voltado para a cama, com base redonda e coluna regulável'),
  item('desk','Escrivaninha',2.4,4.04,1.50,.62,0,'Monitor, notebook, microfone, fone, caixas de som, apoio de pés e controle de PS4 na parede'),
  item('chair','Cadeira giratória',2.4,4.79,.66,.68,2,'Encosto de tela, apoio de cabeça preto e base cromada'),
  item('cases','Capas de instrumentos',3.69,4.04,.88,.61,0,'Suporte e três capas de tamanhos diferentes'),
  item('ball','Bola',3.42,4.51,.22,.22,0,'Branca, preta e vermelha'),
]
export const furnitureBounds=layout.filter(o=>o.id!=='rug').map(o=>o.bounds)

// Peças sobre outros móveis ou suspensas não ocupam uma segunda área no piso.
export const inventory=[...layout,
  {id:'xbox',room:'sala',name:'Xbox Series S',w:.151,d:.065,notes:'Na vertical, 27,5 cm de altura, com dois controles brancos no rack'},
  {id:'mini',room:'sala',name:'Mac mini',w:.197,d:.197,notes:'Alumínio prateado, geração estimada pelo tamanho na foto'},
  {id:'appliances',room:'cozinha',name:'Air fryer e espremedor',w:.304,d:.38,notes:'Medidas da air fryer. Espremedor de cerca de 22 × 32 cm com apoio para o copo'},
  {id:'sink',room:'cozinha',name:'Armários da pia',w:1.167,d:.469,notes:'Balcão inferior, armário aéreo, escorredor, pratos e jarra'},
  {id:'ps4',room:'quarto2',name:'Controle de PS4',w:.162,d:.098,notes:'DualShock 4 preto em suporte de parede acima do monitor'},
  {id:'bar',room:'quarto2',name:'Barra de porta',w:.74,d:.054,notes:'Com faixa elástica verde recolhida junto ao batente'},
  {id:'shower',room:'banheiro',name:'Chuveiro elétrico',w:.158,d:.486,notes:'Ducha branca com espalhador retangular. Verifique a altura do ponto na obra.'},
  {id:'mirror',room:'banheiro',name:'Armário com espelho',w:.392,d:.107,notes:'Moldura metálica, frascos, escovas e prateleira sob o lavatório'},
]

// As vistas de detalhe também funcionam na versão vazia, para comparar
// exatamente o trecho de parede ou piso que receberá cada peça.
export const closeups={
  xbox:{id:'xbox',eye:[2.07,9.69],target:[1.55,.647,9.87],cameraHeight:.90,zoom:1.19},
  mini:{id:'macmini',eye:[1.98,10.02],target:[1.615,.566,10.029],cameraHeight:.847,zoom:2.07},
  bar:{id:'barra',eye:[2.23,5.89],target:[1.075,1.587,5.907],cameraHeight:1.58,zoom:1.18},
  mirror:{id:'espelho',eye:[.394,1.677],target:[1.127,1.372,2.036],cameraHeight:1.493,zoom:.79},
  ps4:{id:'ps4',eye:[2.91,4.53],target:[2.57,1.693,3.75],cameraHeight:1.65,zoom:2.29},
  fridge:{id:'geladeira',eye:[2.67,8.38],target:[3.86,.93,7.11],cameraHeight:1.32,zoom:.99},
  table:{id:'mesa',eye:[4.77,7.44],target:[3.59,.837,9],cameraHeight:1.41,zoom:1.08},
  appliances:{id:'eletros',eye:[3.46,7.717],target:[3.51,1.01,9.03],cameraHeight:1.47,zoom:1.13},
  cart:{id:'eletrico',eye:[4.78,7.91],target:[4.37,.797,9.04],cameraHeight:1.402,zoom:1.16},
  cooker:{id:'fogao',eye:[4.95,8.34],target:[5.83,.57,8.67],cameraHeight:1.22,zoom:1.01},
  sofa:{id:'sofa',eye:[2.01,10.07],target:[3.63,.6,10.68],cameraHeight:1.28,zoom:1.06},
  bed:{id:'cama',eye:[2.26,2.108],target:[3.2,.515,.54],cameraHeight:1.28,zoom:1.26},
  wardrobe:{id:'guarda-roupa',eye:[2.7,1.183],target:[3.408,1.085,3.22],cameraHeight:1.32,zoom:1.04},
  cabinet:{id:'capacetes',eye:[2.17,1.185],target:[1.806,.775,.255],cameraHeight:1.155,zoom:1.03},
  coat:{id:'cabideiro',eye:[3.53,2.475],target:[1.705,.969,1.901],cameraHeight:1.36,zoom:1.09},
  fan:{eye:[3.03,1.71],target:[1.629,.789,1.416],cameraHeight:1.29,zoom:1.08},
  cases:{eye:[2.81,5.65],target:[3.69,.69,4.08],cameraHeight:1.17,zoom:1.26},
  desk:{id:'escrivaninha',eye:[1.95,5.38],target:[2.42,1.05,4.03],cameraHeight:1.55,zoom:1.17},
  chair:{id:'cadeira',eye:[1.37,5.17],target:[2.39,.64,4.79],cameraHeight:1.17,zoom:1.07},
}
closeups.ball=closeups.cases
closeups.vacuum={eye:[2.81,2.165],target:[2.265,.602,3.35],cameraHeight:1.01,zoom:1.12}
closeups.cleaning={eye:[4.84,7.74],target:[4.99,.756,9.214],cameraHeight:1.39,zoom:1.07}

// Só reposiciona se o visitante da versão vazia estiver dentro de uma peça.
export function freeSpot(x,z,bounds=furnitureBounds) {
  const room=roomAt(x,z)
  const free=(a,b)=>canStand(a,b,.155,bounds) && roomAt(a,b)===room
  if(free(x,z)) return [x,z]
  for(let i=1;i<=60;i++) {
    for(let k=0;k<48;k++) {
      const a=k*Math.PI/24
      const px=x+i*.025*Math.cos(a),pz=z+i*.025*Math.sin(a)
      if(free(px,pz)) return [px,pz]
    }
  }
  return room.eye
}
