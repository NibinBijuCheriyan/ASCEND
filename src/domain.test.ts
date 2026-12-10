import { describe, expect, it } from 'vitest'
import { cards, drawCard, levelForXp, odds, quests, rankForLevel } from './domain'

describe('game progression',()=>{
 it('uses the configured XP curve and rank bands',()=>{
  expect(levelForXp(0)).toEqual({level:1,current:0,needed:150})
  expect(levelForXp(150)).toEqual({level:2,current:0,needed:200})
  expect(rankForLevel(1)).toBe('E')
  expect(rankForLevel(25)).toBe('S')
 })
 it('keeps the configured chest probabilities at 100 percent',()=>{
  expect(odds.reduce((sum,row)=>sum+row.chance,0)).toBe(100)
 })
 it('selects a card from the deterministically selected rarity',()=>{
  const card=drawCard(()=>0.999999)
  expect(card.rarity).toBe('Mythic')
  expect(cards.some(x=>x.id===card.id)).toBe(true)
 })
 it('includes a beginner open-and-close fist quest with a safe alternative',()=>{
  const quest=quests.find(x=>x.id==='fist-of-first-light')
  expect(quest).toMatchObject({exercise:'fist',target:10,unit:'reps',difficulty:'Beginner'})
  expect(quest?.description).toContain('close it into a fist')
  expect(quest?.alternative).toContain('Do not force your fingers')
 })
})
