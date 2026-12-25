# About

Convert numbers into easy-to-pronounce phrases with the following characteristics:
* A phrase consists of one more more words separated by dashes.
* Each word consists of up to six letters. (Only the first word can consist of seven letters.)
* Each word is formed of CONSONANT-VOWEL-CONSONANT trigrams.
* Consonants are: `[bcdfghklmnpqrstvwxyz]` (note the absence of `j`: it was saving itself for the last item on this list).
* Vowels are `[aeiou]`.
* Six trigrams are slurs, or start words you’d rather not generate, so they borrow the missing `j` for their first letter: `jag`, `jit`, `jaf`, `jeg`, `jig` and `jin`. Phrases generated before 1.2.0, with the original letters, still decode to the same numbers.

Thus, every trigram stores 2000 possible combinations.

# Installation

```
npm install dahnencode
```

# Usage

## Encode

```
import { encode, decode } from 'dahnencode'

console.log( encode(1234567890) )
// 'fam-rufyup'

console.log( encode(new Date('2022-02-01T12:00:00.000Z')) )
// 'dahnen-gabbab'

// A BigInt can be as big as you like
console.log( encode(123456789012345678901234567890n) )
// 'gud-hakfem-kevwag-yodsam-rufyup'
```

Above `Number.MAX_SAFE_INTEGER` (that’s `hod-yuzyas-sopnuq`), use a BigInt: ordinary numbers are no longer exact there. Fractions are dropped. Negative numbers, `NaN` and `Infinity` throw a `RangeError`.

## Decode

```
console.log( decode('dahnen-wowsom') )
// 1643719353368

console.log( decode('hellow-worlod') )
// 4219107344762

console.log( new Date(decode('mother-fucker')) )
// Sat Aug 20 2191 16:32:42 GMT+0300 (Moscow Standard Time)
// (Mark the date!)
```

`decode` always returns an ordinary number, so above `Number.MAX_SAFE_INTEGER` you get the closest one JavaScript has. To get the exact value as a BigInt, use `decodeBigInt`:

```
import { decodeBigInt } from 'dahnencode'

console.log( decodeBigInt('gud-hakfem-kevwag-yodsam-rufyup') )
// 123456789012345678901234567890n
```

`require('dahnencode')` works, too, and TypeScript types are included.

# Why the fuck?

When building/testing, you can now generate IDs that you can actually pronounce. You can also find out which IDs were generated when, either roughly (“Oh, it’s dahne, I remember it was somewhere last month”) or precisely (using decode).

Specifically, using `encode(new Date())` will give an ID that is specific to the current millisecond. Combined with e.g. [lodash](https://github.com/lodash/lodash)’s `_.uniqueId`, it can be used to generate unique *and* readable IDs for your app.

# What does “dahnen” mean?

According to Wikipedia, [Dahnen](https://en.wikipedia.org/wiki/Dahnen) is a municipality in the district of Bitburg-Prüm, in Rhineland-Palatinate, western Germany. However, in this case, the name was chosen just because it was the first word encoded at the time of creation (see second example above).

# If you read this far...

Fun fact, if you encode an id based on the current timestamp, every:
- Last trigram is rotated every 2000 milliseconds, or 2 seconds.
- Last word is rotated every 2000*2000=4e6 ms, or ~1 hour
- Last trigram of the first word is rotated every 2000*2000*2000=8e9 ms, or ~90 days
- The whole phrase is rotated every 2000*2000*2000*2000=16e12 ms, or ~500 years

So you are likely to not see a 13-letter word unless you are REALLY patient.