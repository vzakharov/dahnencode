const consonants = 'bcdfghklmnpqrstvwxyz'
const vowels = 'aeiou'
const letters = [consonants, vowels, consonants]

// Trigrams that are slurs, or start a word better not generated. They begin with `j`,
// which no other trigram has, so that every other phrase stays as it is. No two may end
// alike: `decode` tells them apart by their last two letters.
const avoided = ['fag', 'hit', 'kaf', 'neg', 'nig', 'pin']
const avoidedByEnding = new Map(avoided.map(trigram => [trigram.slice(1), trigram]))

/**
 * Converts a number into an easy-to-pronounce phrase.
 *
 * A fraction is dropped, and a `Date` counts as its milliseconds since the epoch.
 * Above `Number.MAX_SAFE_INTEGER`, pass a `bigint` to get an exact result.
 *
 * @throws {RangeError} if the value is negative, infinite or not a number.
 */
export function encode(value: number | bigint | Date): string {
  const phrase = typeof value === 'bigint' ? spellBigInt(value) : spellNumber(Number(value))

  return reverse(reverse(respell(phrase)).replace(/.{6}(?=.{2,}$)/g, '$&-'))
}

/**
 * Converts a phrase back into a number.
 *
 * Above `Number.MAX_SAFE_INTEGER`, the result is the closest number JavaScript has
 * to the encoded one, which may not be the same. Use `decodeBigInt` for the exact value.
 */
export function decode(text: string): number {
  return Number(decodeBigInt(text))
}

/**
 * Converts a phrase of any length back into the exact number it stands for, as a `bigint`.
 * A phrase with a trigram that `encode` respells gives the same number either way.
 */
export function decodeBigInt(text: string): bigint {
  const phrase = text
    .replace(/[^a-z]/g, '')
    .replace(/j([aeiou][a-z])/g, (trigram, ending) => avoidedByEnding.get(ending) ?? trigram)
    .replace(/j/g, '')
  let index = 0
  let multiplier = 1n
  let result = 0n

  for (const letter of reverse(phrase)) {
    result += BigInt(letters[index].indexOf(letter)) * multiplier
    multiplier *= BigInt(letters[index].length)
    index = (index + 1) % letters.length
  }

  return result
}

// Bundlers take a default import from here; without it, `import dahnencode from 'dahnencode'`,
// which 1.0.5 allowed, would be undefined.
export default { encode, decode, decodeBigInt }

// Not simply spellBigInt(BigInt(number)): from about 1e25 up, floating-point division
// gives other letters, and phrases already generated from such numbers must not change.
function spellNumber(number: number): string {
  if (!(number >= 0 && number < Infinity)) throw unencodable(number)

  let index = letters.length - 1
  let divider = 1

  while (number >= divider * letters[index].length) {
    divider *= letters[index].length
    index = index ? index - 1 : letters.length - 1
  }

  let phrase = ''
  let remainder = number

  while (divider >= 1) {
    phrase += letters[index][Math.floor(remainder / divider)]
    remainder %= divider
    index = (index + 1) % letters.length
    divider /= letters[index].length
  }

  return phrase
}

function spellBigInt(number: bigint): string {
  if (number < 0n) throw unencodable(number)

  let index = letters.length - 1
  let phrase = ''
  let rest = number

  do {
    const base = BigInt(letters[index].length)
    phrase = letters[index][Number(rest % base)] + phrase
    rest /= base
    index = index ? index - 1 : letters.length - 1
  } while (rest > 0n)

  return phrase
}

/** Has each avoided trigram of `phrase`, which has no dashes yet, begin with `j`. */
function respell(phrase: string): string {
  return phrase.replace(new RegExp(avoided.join('|'), 'g'), trigram => `j${trigram.slice(1)}`)
}

function unencodable(value: number | bigint): RangeError {
  return new RangeError(`Can only encode zero and finite positive numbers, got ${value}`)
}

function reverse(text: string): string {
  return text.split('').reverse().join('')
}
