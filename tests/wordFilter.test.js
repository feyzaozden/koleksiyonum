import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { findBlockedWord, parseWord } from '../backend/src/word-filter.js'

test('blocked words are caught through common disguises, innocent words are not', () => {
  const words = ['salak*', 'bot', 'gerri'].map(parseWord)
  for (const text of ['Salak mısın', 'SALAKLAR', 'çok salaaaak', 's.a.l.a.k', 's a l a k', 'sal@k', 'S4LAK!', 'iyi,salak', 'sa\u200blak', 'b0t', '(bot)', 'BOT.'])
    assert.ok(findBlockedWord(text, words), text)
  for (const text of ['Botanik güzeldi', 'robot', 'asalak bitki', '10/10', '4 5 0 1', '', 'geri dönmeliyim', 'a b film', '🙂🙂🙂'])
    assert.equal(findBlockedWord(text, words), null, text)
  assert.equal(parseWord('  İki* '), 'iki*'); for (const bad of ['iki kelime', '*', 'a', '123', 'a*b', 'x'.repeat(41)]) assert.equal(parseWord(bad), null, bad)
})

test('the built-in list leaves ordinary review vocabulary alone', async () => {
  const words = []
  for (const file of ['043_comment_moderation', '045_more_blocked_words']) {
    const sql = await readFile(new URL(`../backend/migrations/${file}.sql`, import.meta.url), 'utf8')
    words.push(...Buffer.from(/decode\('([^']+)'/.exec(sql)[1], 'base64').toString('utf8').split('\n'))
  }
  assert.ok(words.length < 400 && new Set(words).size === words.length)
  assert.ok(words.length > 20 && words.every(word => parseWord(word) === word))
  assert.ok(words.every(word => findBlockedWord('bu ' + word.replace('*', '') + ' yani', words)))
  for (const text of ['Çok sıkıcıydı, sık sık izlerim', 'cok sikici, beni sikti, hic sikmiyor', 'Sıkı bir film', 'Götürdüğü yer güzel, götürüyor', 'Ama amaç amatörce', 'Got izledim', 'Boksör Piccolo', 'Nigeria ve Niger', 'Moby Dick, Hitchcock', 'Ağır siklet, eski sikke', 'Kemal amca amcasıyla', 'Puslu kıtalar', 'Focus, bit, bir çift', 'Ocak ayında', 'aquaman', 'Amina ve Amin', 'Sirtaki', 'sikisik bir kurgu', 'Yararak ilerliyor', 'kavata', 'Piçsinek', 'dallanan hikaye', 'Shitsuren', 'Nigar Hanım', 'Taşra taşa taştı', 'GoT une série', 'Pustular', 'Zuhal'])
    assert.equal(findBlockedWord(text, words), null, text)
})
