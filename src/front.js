// A perspectiva define a divisão da pintura. A foto da obra vizinha
// orienta os tons; os níveis do terreno continuam sendo os da prancha.
const params=new URLSearchParams(globalThis.location?.search)
export const useDrawing=params.get('fachada')==='prancha'
export const facadePaint={
  // Dimensões em metros a partir do eixo do prédio e do piso do pátio.
  middle:7.32, plinth:1.08,
  // Albedo do reboco antes da luz quente da tarde.
  ivory:0xb5bec2, graphite:0x303335,
}
// O sentido da foto interna pode ser conferido sem mudar o telhado ou os vãos.
const firstFlight=useDrawing || params.get('escada')==='foto' ? 1 : -1

export const front=useDrawing ? {
  pitch:Math.tan(8*Math.PI/180), eave:3.005, overhang:.2,
  firstFlight, living:{x:2.92,w:1.2,h:1.3,sill:1},
  stair:{w:.6,h:.6,sill:1.38},
} : {
  // Proporções estimadas pela largura de 8,90 m. As vergas das três
  // janelas superiores se alinham, assim como as do térreo e da entrada.
  pitch:.33, eave:3.18, overhang:.59,
  firstFlight, living:{x:2.73,w:1.2,h:1.05,sill:1.05},
  stair:{w:.78,h:.65,sill:1.45},
}
