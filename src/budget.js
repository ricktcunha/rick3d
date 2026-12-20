import products from './products.json' with {type:'json'}
import { rooms } from './plan.js'

export const checkedOn='19/12/2026'
const cents=value=>Math.round(value*100)
const decimal=value=>value.toLocaleString('pt-BR',{maximumFractionDigits:3})
const brl=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'})
export const money=value=>brl.format(value/100)

// As peças de um mesmo conjunto saem juntas quando o móvel é substituído.
export const alternatives={
  sofa:'Sofá preto com almofadas e mesa dobrável',
  rack:'Rack com controles, Xbox e Mac mini',
  tv:'Minha TV de 43″',
  table:'Mesa de madeira de 148 × 57 cm, livre para jantar',
  fridge:'Geladeira Panasonic branca',
  cooker:'Fogão Brastemp de piso com forno',
  air:'Minha air fryer', kettle:'Minha chaleira',
  bed:'Cama de solteiro com colcha e travesseiros',
  wardrobe:'Guarda-roupa de três portas de 113 cm',
  rug:'Tapete felpudo de 130 × 184 cm',fan:'Ventilador de coluna',
  desk:'Escrivaninha de 150 cm com apoio de pés',
  chair:'Cadeira de tela com apoio de cabeça',
  laptop:'Meu MacBook',monitor:'Meu monitor',mouse:'Meu mouse',mousepad:'Meu mousepad',
  mic:'Meu microfone com braço',speakers:'Minhas caixas de som',phones:'Meu fone',
  mirror:'Armário de espelho metálico',shower:'Minha ducha elétrica',
}
// A proposta original já traz parte dos eletros e do escritório do apartamento atual.
export const initialReuse=['fridge','air','kettle','chair','laptop','monitor','mouse','mousepad','mic','speakers','phones','mirror','shower']
export const storageKey='casa:orcamento:1'
export function savedBudget(){
  try {
    const {reuse,quotes}=JSON.parse(localStorage.getItem(storageKey))
    if(Array.isArray(reuse) && quotes && typeof quotes==='object')
      return {reuse:Object.keys(alternatives).filter(id=>reuse.includes(id)),quotes}
  } catch { /* Armazenamento opcional. */ }
  return {reuse:initialReuse,quotes:{}}
}

const lines=[]
let room
function add(id,label,product=id,count=1,options={}){
  const {model,price,store,url}=typeof product==='string'?products[product]:product
  lines.push({room,id,label,model,store,url,count,unit:'un.',price:price==null?null:cents(price),...options})
}
const estimate=(model,price,store,url)=>({model,price,store,url})
const carpentry='https://www.cronoshare.com.br/quanto-custa/moveis-planejados'
function mdf(id,label,width,height,options={}){
  add(id,label,estimate(`MDF · ${decimal(width)} × ${decimal(height)} m`,900,'Cronoshare',carpentry),
    Math.round(width*height*10000)/10000,{unit:'m²',kind:'estimate',
      note:'Área frontal × R$ 900/m² (faixa: R$ 800–1.000). Confirmar ferragens, recortes e montagem.',...options})
}
function quote(id,label,model){
  add(id,label,{model},1,{kind:'pending'})
}
function existing(id,label,model){
  add(id,label,{model,price:0},1,{kind:'existing'})
}
function stone(id,label,w,d,options={}){
  add(id,label,estimate(`Granito Branco Itaúnas · ${decimal(w)} × ${decimal(d)} m`,675,'Collection',
    'https://blog.collection.com.br/quanto-custa-granito-itaunas/'),Math.round(w*d*10000)/10000,
    {kind:'estimate',unit:'m²',note:'Pedra beneficiada: R$ 450–900/m². Recortes e instalação à parte.',...options})
}
function lighting(strip=false,pendants=0){
  add(`light-${room}`,'Plafon','light')
  if(strip){
    const reuse=({sala:'rack',quarto2:'desk'})[room]
    add(`strip-${room}`,'Fita de LED','strip',1,{reuse,note:'Um rolo de 5 m para este ambiente. Validar potência e proteção da instalação.'})
    add(`driver-${room}`,'Fonte para LED','driver',1,{reuse})
  }
  if(pendants){
    add(`pendant-${room}`,'Pendente','pendant',pendants)
    add(`bulb-${room}`,'Lâmpada do pendente','bulb',pendants)
  }
}
function windowSet(){
  add(`curtain-${room}`,'Cortina',room==='quarto2'?'shortCurtain':'curtain',1,
    {note:'Conferir altura do varão e barra. Ajustar a cortina à janela.'})
  add(`rod-${room}`,'Varão de cortina','rod')
}

const dryRooms=rooms.filter(r=>['sala','quarto1','quarto2'].includes(r.id))
const area=r=>Number(r.area.replace(',','.'))
const areaTotal=dryRooms.reduce((sum,r)=>sum+Math.round(area(r)*100),0)/100
const loss=1.10
export const floorOrder={area:areaTotal,boxes:Math.ceil(areaTotal*loss/2.51),underlay:Math.ceil(areaTotal*loss/1.2)}
function flooring(){
  const size=area(rooms.find(r=>r.id===room))
  const before=dryRooms.slice(0,dryRooms.findIndex(r=>r.id===room)).reduce((sum,r)=>sum+area(r),0)
  const allocate=total=>Math.round(total*Math.round((before+size)*100)/Math.round(areaTotal*100))
    -Math.round(total*Math.round(before*100)/Math.round(areaTotal*100))
  // Um único pedido, inclusive para os recortes. O último cômodo recebe o
  // resíduo do arredondamento para que os subtotais fechem até o centavo.
  function share(key,label,qty,unit,detail){
    const total=cents(products[key].price)*qty
    const split=allocate(total)
    add(`${key}-${room}`,label,key,qty,{unit,split,note:`${detail} Pedido conjunto: ${money(total)}. Rateio: ${decimal(size)} de 26,70 m².`})
  }
  share('floor','Piso laminado',floorOrder.boxes,'cx.','10% de perda → 29,37 m². 12 caixas cobrem 30,12 m².')
  share('underlay','Manta',floorOrder.underlay,'cx.','10% de perda. Cada embalagem cobre 1,20 m².')
  share('skirting','Rodapé',Math.ceil(36*loss/2.4),'barras','Perímetro aproximado de 36 m + 10%. Barras de 2,40 m.')
  const bar=cents(products.trim.price)
  add(`trim-${room}`,'Perfil de transição','trim',1,{unit:'barra',note:'Uma barra de 2,10 m na sala e outra dividida entre os quartos. Confirmar o desnível na passagem.',
    split:room==='sala'?bar:room==='quarto1'?Math.ceil(bar/2):Math.floor(bar/2)})
  add(`install-${room}`,'Instalação do piso',estimate('Mão de obra · laminado',32.50,'Cronoshare',
    'https://www.cronoshare.com.br/quanto-custa/colocar-piso-laminado'),size,
    {kind:'estimate',unit:'m²',split:allocate(cents(areaTotal*32.50)),note:'R$ 30–35/m² sobre a área útil, sem regularização.'})
}

room='sala'
add('sofa','Sofá','sofa',1,{reuse:'sofa',note:'Referência: 190 × 87 cm. O sofá da proposta ocupa 204 × 94 cm.'})
add('pads','Almofadas bouclé','pad',2,{reuse:'sofa'})
add('lumbar','Almofada retangular','lumbar',1,{reuse:'sofa'})
add('throw','Manta de sofá','throw',1,{reuse:'sofa'})
add('art','Quadros do sofá','art',2)
add('molding','Boiserie','molding',2,{note:'Molduras prontas menores que os frisos desenhados.'})
const rack={reuse:'rack'}
add('rack','Painel com rack','rack',1,{...rack,note:'Iris 141 × 29 cm em off-white. Para o painel de 172 cm com gavetas pretas e ripado até o teto, peça uma cotação.'})
add('tv','TV de 55″','tv',1,{reuse:'tv'})
add('sound','Soundbar','sound',1,rack)
add('rackBooks','Livros decorativos','books',3,rack)
add('rackPlants','Vasos do painel','plant',2,rack)
add('side','Mesa lateral')
add('sidePlant','Vaso da mesa lateral','plant')
windowSet()
lighting(true)
flooring()
quote('freight','Frete e montagem geral','Entregas em Pouso Alegre, subida e montagem de móveis de todos os ambientes')
quote('electrical','Elétrica e acabamentos gerais','Circuitos, luminárias, pintura e ajustes de paredes e contrapiso do apartamento')

room='cozinha'
add('washer','Lava e seca','washer',1,{note:'Vão desenhado: 60 × 64 cm. Verificar espaço para mangueiras, ventilação, tensão e abertura da porta.'})
stone('washerTop','Tampo da lavanderia',.63,.676)
add('cloth','Panos de copa','cloth',3)
add('fridge','Geladeira','fridge',1,{reuse:'fridge'})
mdf('fridgeTop','Armário sobre a geladeira',.732,.793)
const stove={reuse:'cooker'}
add('cooker','Cooktop de indução','cooker',1,{...stove,note:'220 V. Conferir circuito, potência, recorte e afastamentos.'})
add('base','Balcão do cooktop','base',1,{...stove,note:'60 cm em vão de 66 cm. Confirmar recorte e acabamentos laterais.'})
stone('cookTop','Tampo do cooktop',.66,.675,stove)
add('hood','Depurador')
add('oven','Forno de embutir','oven',1,{...stove,note:'Conferir o nicho de 61 cm com o manual. Ao usar o Brastemp, o nicho fica livre.'})
mdf('ovenCase','Nicho do forno',.61,.768)
add('drawers','Gaveteiros','drawers',2,{note:'Dois módulos de 40 cm em vãos de 40,5 cm.'})
stone('prep','Bancada de preparo',1.432,.62)
add('air','Air fryer','air',1,{reuse:'air'})
add('kettle','Chaleira elétrica','kettle',1,{reuse:'kettle'})
add('jars','Potes com tampa','jar',8)
mdf('sink','Gabinete da pia',1.115,.748)
stone('stone','Granito da pia',1.115,.674)
add('basin','Cuba inox','basin',1,{note:'40 × 34 cm. Redimensionar o recorte de 47 × 32 cm antes de encomendar a pedra.'})
add('drain','Sifão')
add('tap','Torneira de parede')
add('board','Tábua de corte')
add('soap','Porta-detergentes','soap',2)
add('plates','Pratos da bancada','dessert',4)
mdf('upper','Aéreo da pia',1.725,1.082)
mdf('hoodCase','Aéreo do depurador',.666,.90)
mdf('shelves','Nicho de temperos',.262,2.36)
add('herb','Vaso do nicho','smallPlant')
mdf('buffet','Balcão do café',1.56,.76)
stone('coffeeTop','Tampo do café',1.56,.41)
mdf('shelf','Prateleira do café',1.56,.215,{note:'Área do tampo em MDF; conferir suportes.'})
add('coffee','Cafeteira expresso')
add('cup','Xícara de café')
add('mugs','Canecas','mug',4,{note:'Preço de referência em outra cor. Na proposta, preto e marfim.'})
add('coffeePlant','Vaso do café','plant')
add('coffeeArt','Quadro do café','print')
add('table','Mesa de jantar','table',1,{reuse:'table',note:'Tampo retangular de 120 × 75 cm. A proposta tem cantos arredondados e base ripada.'})
add('chairs','Cadeiras de jantar','chairs',1,{unit:'par',note:'Preço do par em outra cor. Confirmar valor do acabamento grafite.'})
add('mat','Jogos americanos','mat',2)
add('plate','Pratos rasos','plate',2)
add('dessert','Pratos de sobremesa','dessert',2)
add('cutlery','Talheres')
add('glass','Copos','glass',2)
add('tablePlant','Centro de mesa','plant')
add('tableArt','Quadro da mesa','art')
lighting(true,1)
quote('kitchenWork','Instalação da cozinha','Retirada do tanque, hidráulica, recortes, instalação da pedra e dos eletros, gás ou indução')

room='corredor'
add('runner','Passadeira','runner',2,{note:'Duas peças de 1,50 m para o trecho de 3,21 m.'})
add('gallery','Quadros do corredor','art',3)
lighting()

room='quarto1'
const bed={reuse:'bed'}
add('bed','Cama box com colchão','bed',1,bed)
add('head','Cabeceira estofada','head',1,bed)
add('linen','Jogo de cama','linen',1,bed)
add('cover','Colcha','cover',1,bed)
add('pillow','Travesseiros','pillow',2,bed)
add('green','Almofadas grafite','green',2,{...bed,note:'Referência de preço em outra cor.'})
add('clay','Almofada terracota','clay',1,bed)
add('blanket','Peseira','blanket',1,bed)
mdf('panel','Painel da cabeceira',2.842,1.066)
add('bedArt','Quadro sobre a cama','art')
mdf('wardrobe','Guarda-roupa de correr',2.10,2.684,{reuse:'wardrobe',note:'Profundidade 57 cm, 3 portas e maleiro. R$ 900/m² de frente; cotar trilhos e ferragens.'})
mdf('night','Criados suspensos',.52,.188,{count:2,unit:'un.',price:cents(.52*.188*900),note:'Duas gavetas em MDF; estimativa pela frente de 52 × 18,8 cm. Solicitar cotação.'})
add('nightBooks','Livros do criado','books')
add('fan','Ventilador','fan',1,{reuse:'fan'})
add('rug','Tapete','rug',1,{reuse:'rug'})
windowSet()
lighting(true,2)
flooring()

room='quarto2'
mdf('desk','Bancada com gaveteiros',2.08,.765,{reuse:'desk'})
mdf('slats','Painel ripado',2.08,1.091,{reuse:'desk'})
mdf('overhead','Armários e prateleira',2.08,.592,{reuse:'desk'})
add('deskPlant','Vaso da prateleira','smallPlant',1,{reuse:'desk'})
add('deskBooks','Livros da bancada','books',4,{reuse:'desk'})
for(const [id,label] of Object.entries({chair:'Cadeira de escritório',laptop:'Notebook',monitor:'Monitor',mouse:'Mouse',mousepad:'Mousepad',phones:'Fone de ouvido',mic:'Microfone',arm:'Braço articulado',speakers:'Caixas de som'}))
  add(id,label,id,1,{reuse:id==='arm'?'mic':id})
existing('personal','Objetos pessoais','Telefone, cabos e acessórios já disponíveis')
mdf('library','Estante com portas',.78,2.685)
add('libraryBooks','Livros da estante','books',9)
add('libraryPlant','Vaso da estante','smallPlant')
mdf('bench','Banco com baú',1.72,.371)
quote('upholstery','Estofamento do banco','Assento em linho de 172 × 50 cm')
add('benchGreen','Almofada grafite','green',1,{note:'Referência de preço em outra cor.'})
add('benchClay','Almofada terracota','clay')
windowSet()
lighting(true)
flooring()

room='banheiro'
add('screen','Box de correr','screen',1,{note:'Referência de São Paulo. Confirmar atendimento em MG, medição, altura e instalação com vidraceiro local.'})
mdf('vanity','Gabinete suspenso',.55,.473,{note:'55 × 42 cm, 2 gavetas. Cotar MDF resistente à umidade e recorte para o sifão.'})
add('mirror','Espelheira','mirror',1,{reuse:'mirror',note:'Angel 60 × 53 × 15 cm. Verificar os 60 cm na parede e o interruptor.'})
add('shower','Chuveiro elétrico','shower',1,{reuse:'shower'})
add('holder','Porta-xampus','holder',2)
add('shampoo','Frascos de banho','shampoo',4)
add('bar','Kit com toalheiro')
add('towel','Toalha de banho','towel',1,{note:'Referência de preço em outra cor. Na proposta, grafite.'})
add('bathmat','Tapete de banho')
add('seat','Assento sanitário')
add('dispenser','Saboneteira líquida')
add('brush','Porta-escovas')
add('bathPlant','Vaso da pia','smallPlant')
existing('toilet','Vaso sanitário','Louça com caixa acoplada mantida no projeto')
existing('lavatory','Lavatório','Cuba de louça existente sobre o gabinete')
existing('bathTap','Torneira do banheiro','Torneira de parede existente')
lighting(true)
quote('bathWork','Instalação do banheiro','Serviços de hidráulica e vidraçaria não incluídos pelo fornecedor')
for(room of ['cozinha','banheiro','corredor'])
  existing(`ceramic-${room}`,'Piso cerâmico','Revestimento existente preservado')

export const catalogue=lines
export function calculate({reuse,quotes}){
  const totals={total:0,saved:0,published:0,estimate:0,quoted:0,pending:0}
  const subtotals=Object.fromEntries(rooms.map(r=>[r.id,0]))
  const items=lines.map(line=>{
    const {id,price,count,split}=line
    const quoted=Number.isSafeInteger(quotes[id]) && quotes[id]>=0 && quotes[id]<=999999999
    const kind=quoted?'quoted':line.kind??'published'
    const cost=quoted?quotes[id]:split??Math.round(price*count)
    const kept=!!line.reuse && reuse.includes(line.reuse)
    const amount=kept?0:cost
    totals.saved+=cost-amount
    totals.total+=amount
    subtotals[line.room]+=amount
    if(kind==='pending') totals.pending++
    else if(kind!=='existing') totals[kind]+=amount
    return {...line,kind,amount,cost,kept}
  })
  return {items,totals,subtotals}
}
