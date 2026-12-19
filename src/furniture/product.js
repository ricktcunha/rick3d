import { group } from '../materials.js'

// A identidade comercial pertence ao grupo, inclusive depois de unir ferragens.
export function tag(object,id) {
  object.userData.product=id
  return object
}
export const part=(parent,id,...position)=>tag(group(parent,...position),id)
