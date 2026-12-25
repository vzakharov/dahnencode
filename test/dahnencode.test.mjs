import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import dahnencode, { decode, decodeBigInt, encode } from '../dahnencode.js'

const recorded = JSON.parse(readFileSync(new URL('encoded-by-1.0.5.json', import.meta.url), 'utf8'))
const recordedSafeIntegers = recorded.filter(([number]) => Number.isSafeInteger(number))

const avoided = ['fag', 'hit', 'kaf', 'neg', 'nig', 'pin']
const respelled = (phrase) => phrase.replace(new RegExp(avoided.join('|'), 'g'), (trigram) => `j${trigram.slice(1)}`)

test('numbers encode exactly as in 1.0.5, but for the respelled trigrams', () => {
  for (const [number, phrase] of recorded) assert.equal(encode(number), respelled(phrase), `encode(${number})`)
})

test('a bigint encodes the same as the equal safe integer', () => {
  for (const [number, phrase] of recordedSafeIntegers) assert.equal(encode(BigInt(number)), respelled(phrase), `encode(${number}n)`)
})

test('six of the 2000 trigrams begin with j, and all differ', () => {
  const trigrams = Array.from({ length: 2000 }, (_, i) => encode(2000 + i).slice(1))
  assert.deepEqual(trigrams.filter((trigram) => trigram.includes('j')), ['jag', 'jit', 'jaf', 'jeg', 'jig', 'jin'])
  assert.equal(new Set(trigrams).size, 2000)
})

test('a respelled trigram decodes the same with its own first letter, wherever it comes', () => {
  for (const trigram of avoided) {
    for (const phrase of [trigram, `${trigram}-babbab`, `bab${trigram}`, `c-${trigram}${trigram}`]) {
      const number = decode(phrase)
      assert.equal(decode(respelled(phrase)), number)
      assert.equal(encode(number), encode(BigInt(number)))
      assert.ok(encode(number).endsWith(respelled(phrase).slice(-3)))
      assert.doesNotMatch(encode(number), new RegExp(avoided.join('|')))
    }
  }
})

test('any other j is ignored', () => {
  assert.equal(decode('jab'), decode('ab'))
  assert.equal(decode('faj'), decode('fa'))
})

test('safe integers survive a round trip', () => {
  for (const [number, phrase] of recordedSafeIntegers) {
    assert.equal(decode(phrase), number)
    assert.equal(decodeBigInt(phrase), BigInt(number))
  }
})

test('leading zero letters are dropped', () => {
  assert.equal(encode(0), 'b')
  assert.equal(encode(0n), 'b')
  assert.equal(encode(2000), 'cbab')
  assert.equal(encode(8e9), 'cbab-babbab')
})

test('the README examples hold', () => {
  assert.equal(encode(1234567890), 'fam-rufyup')
  assert.equal(encode(new Date('2022-02-01T12:00:00.000Z')), 'dahnen-gabbab')
  assert.equal(encode(123456789012345678901234567890n), 'gud-hakfem-kevwag-yodsam-rufyup')
  assert.equal(decode('dahnen-wowsom'), 1643719353368)
  assert.equal(decode('hellow-worlod'), 4219107344762)
  assert.equal(new Date(decode('mother-fucker')).toISOString(), '2191-08-20T13:32:42.632Z')
  assert.equal(decodeBigInt('gud-hakfem-kevwag-yodsam-rufyup'), 123456789012345678901234567890n)
})

test('decode strips every dash', () => {
  assert.equal(decode('hod-yuzyas-sopnuq'), Number.MAX_SAFE_INTEGER)
  assert.equal(decode('hodyuzyassopnuq'), Number.MAX_SAFE_INTEGER)
})

test('past the safe range, decode gives the closest number and decodeBigInt the exact one', () => {
  const exact = 2n ** 53n + 1n
  assert.equal(decode(encode(exact)), 2 ** 53)
  assert.equal(decodeBigInt(encode(exact)), exact)
})

test('big numbers survive a round trip', () => {
  for (let power = 1n; power < 10n ** 400n; power *= 7n) {
    for (const number of [power - 1n, power, power + 1n]) {
      const phrase = encode(number)
      assert.match(phrase, /^[a-z]{1,7}(-[a-z]{6})*$/)
      assert.equal(decodeBigInt(phrase), number)
    }
  }
})

test('trigrams roll over at every power of 2000', () => {
  for (let trigrams = 1n; trigrams <= 40n; trigrams++) {
    const smallest = 2000n ** trigrams
    assert.equal(encode(smallest).replaceAll('-', ''), 'c' + 'bab'.repeat(Number(trigrams)))
    assert.equal(encode(smallest - 1n).replaceAll('-', ''), 'zuz'.repeat(Number(trigrams)))
  }
})

test('what cannot be encoded is refused', () => {
  for (const value of [-1, -0.5, -1n, NaN, Infinity, -Infinity, new Date('never')]) {
    assert.throws(() => encode(value), { name: 'RangeError', message: /^Can only encode zero and finite positive numbers, got / })
  }
})

test('require and the default import give the same functions', () => {
  const required = createRequire(import.meta.url)('../dahnencode.js')
  for (const source of [required, dahnencode]) {
    assert.equal(source.encode, encode)
    assert.equal(source.decode, decode)
    assert.equal(source.decodeBigInt, decodeBigInt)
  }
})
