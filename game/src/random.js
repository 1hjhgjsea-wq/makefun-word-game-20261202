// A tiny seeded random generator (mulberry32) so a game and its screenshots are
// reproducible from one seed: the same seed always picks the same start word and hints.
/** A random function returning [0, 1) from an integer seed. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One item of `list`, chosen with `rng`. */
export function pick(list, rng) {
  return list[Math.floor(rng() * list.length)];
}
