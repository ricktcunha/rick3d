import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { deal, flip, initialScreens, nextPhoto, photos } from '../src/media.js'

test('as três telas têm imagens distintas e a galeria é circular',()=>{
  assert.equal(new Set(Object.values(initialScreens)).size,3)
  for(const {url} of photos) assert.ok(existsSync(new URL(`../public${url}`,import.meta.url)))
  assert.equal(nextPhoto(photos.length-1),0)
  assert.equal(nextPhoto(0,-1),photos.length-1)
})

test('uma tentativa errada mantém duas cartas abertas e impede uma terceira',()=>{
  const game=deal()
  const first=flip(game,0)
  assert.equal(flip(first,0),first)
  const other=game.deck.findIndex(id=>id!==game.deck[0])
  const miss=flip(first,other)
  assert.deepEqual(miss.turned,[0,other])
  assert.equal(miss.moves,1)
  assert.equal(flip(miss,other===1?2:1),miss)
})

test('é possível completar o jogo e cada par conta uma única vez',()=>{
  let game=deal()
  for(let i=0;i<photos.length;i++) {
    const a=game.deck.indexOf(i), b=game.deck.lastIndexOf(i)
    assert.notEqual(a,b)
    game=flip(flip(game,a),b)
    assert.equal(game.matched.length,2*(i+1))
    assert.equal(flip(game,a),game)
    assert.equal(game.moves,i+1)
  }
  assert.equal(game.matched.length,game.deck.length)
})
