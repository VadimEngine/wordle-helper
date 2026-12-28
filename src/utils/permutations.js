const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');

// Every way to fill the slots with letters that have not been eliminated,
// whether or not the result is a real word. There can be millions, so they are
// counted without being generated, and at most `limit` are returned: all of
// them if they fit, otherwise a sample spread evenly through the alphabet.
//   slots:       fixed letter per slot ('' when unknown)
//   keyMarks:    { letter: 'dark' | 'yellow' | 'green' }
//   slotYellows: per slot, letters that are in the word but not in that slot
export const getPermutations = (slots, keyMarks, slotYellows, limit) => {
  const required = [...new Set([
    ...Object.keys(keyMarks).filter(l => keyMarks[l] !== 'dark'),
    ...slotYellows.flat(),
  ])];
  if (required.length > slots.length) return { total: 0, sample: [] };

  // Letters each slot can hold
  const options = slots.map((slot, i) => ALPHABET.filter(l =>
    (!slot || slot.toLowerCase() === l)
    && keyMarks[l] !== 'dark'
    && !slotYellows[i].includes(l)));

  // `used` is a bitmask of the required letters placed so far
  const allUsed = (1 << required.length) - 1;
  const use = (used, letter) => {
    const n = required.indexOf(letter);
    return n < 0 ? used : used | (1 << n);
  };

  // How many ways slots i and onward can be filled
  const memo = new Map();
  const countFrom = (i, used) => {
    if (i === slots.length) return used === allUsed ? 1 : 0;
    const key = `${i},${used}`;
    if (!memo.has(key)) {
      memo.set(key, options[i].reduce((sum, l) => sum + countFrom(i + 1, use(used, l)), 0));
    }
    return memo.get(key);
  };

  // The permutation at position `index` in alphabetical order
  const permutationAt = (index) => {
    let word = '';
    let used = 0;
    for (let i = 0; i < slots.length; i++) {
      for (const letter of options[i]) {
        const count = countFrom(i + 1, use(used, letter));
        if (index < count) {
          word += letter;
          used = use(used, letter);
          break;
        }
        index -= count;
      }
    }
    return word;
  };

  const total = countFrom(0, 0);
  const shown = Math.min(total, limit);
  const sample = Array.from({ length: shown }, (_, n) =>
    permutationAt(Math.floor((n * total) / shown)));
  return { total, sample };
};
