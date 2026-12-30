// The score. One chord a bar, sixteen bars, then round again.
// Tunes are "note:beats"; rhythm strings have sixteen steps to the bar.
export const SONGS = {
  garage: { bpm: 100, root: 2, minor: false, swing: 0.16, pad: 'soft', arp: 'keys', lead: 'whistle',
    chords: 'Dmaj7 Bm7 Gmaj7 A7 Dmaj7 Bm7 Gmaj7 A7 Em7 A7 Dmaj7 Bm7 Gmaj7 A7 D D',
    bass: 'r..r..5...o.r...', arpPat: '..2...3...2..4..', drums: { k: 'x.....x..x......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx', c: '............x...' },
    tune: `F#4:.5 A4:.5 B4:1 A4:2 | F#4:.5 A4:.5 B4:1 D5:2 | B4:.5 D5:.5 E5:1 D5:1 B4:1 | A4:3 -:1 | F#5:1 E5:1 D5:2 | D5:.5 E5:.5 F#5:1 D5:2 | B4:1 D5:1 G5:1 F#5:1 | E5:3 -:1
      | G5:1 F#5:.5 E5:.5 B4:2 | C#5:1 E5:1 A4:2 | D5:1 F#5:1 A5:1 F#5:1 | F#5:1.5 D5:.5 B4:2 | B4:1 D5:1 G5:2 | A5:1 G5:1 E5:1 C#5:1 | D5:3 A4:1 | D5:2 -:2` },
  hills: { bpm: 132, root: 7, minor: false, pad: 'saw', arp: 'pluck', lead: 'brass',
    chords: 'G D Em C G D C D Em C G D C D Em D',
    bass: 'r.r.r.r.r.r.r.o.', arpPat: '0.2.3.2.4.3.2.1.', drums: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', c: '....x.......x...', sh: 'x.xxx.xxx.xxx.xx' },
    tune: `G4:1 D5:2 B4:1 | A4:1 D5:2 F#5:1 | G5:1.5 F#5:.5 E5:1 B4:1 | C5:1 E5:1 G5:2 | B5:2 A5:1 G5:1 | F#5:1.5 E5:.5 D5:2 | E5:1 G5:1 C6:1 B5:1 | A5:3 D5:1
      | E5:1 G5:1 B5:2 | C6:1 B5:1 G5:2 | D5:1 G5:1 B5:1 A5:.5 G5:.5 | F#5:2 A5:2 | G5:1 E5:1 C5:1 E5:1 | D5:1 F#5:1 A5:2 | B5:1.5 A5:.5 G5:1 E5:1 | F#5:1 A5:1 D5:2` },
  jungle: { bpm: 116, root: 9, minor: true, pad: 'soft', arp: 'marimba', lead: 'flute',
    chords: 'Am Am D D Am Am G G F G Am C F G Am Am',
    bass: 'r..r..r.o..r..5.', arpPat: '0.23.2.40.23.2.1', drums: { k: 'x..x..x...x..x..', t: 'x..x..x.x.x.x.xx', u: '..x..x.x...x.x..', s: '............x...', sh: 'x.xxx.xxx.xxx.xx', w: '..x..x....x..x..' },
    tune: `A4:.5 C5:.5 D5:.5 E5:1.5 -:1 | G5:.5 E5:.5 D5:.5 C5:.5 A4:2 | A4:.5 D5:.5 F#5:1 E5:1 D5:1 | F#5:1 A5:1 D5:2 | E5:.5 G5:.5 A5:1.5 G5:.5 E5:1 | D5:.5 E5:.5 C5:1 A4:2 | B4:1 D5:1 G5:1 D5:1 | B4:1.5 A4:.5 G4:1 -:1
      | A5:1.5 G5:.5 F5:1 C5:1 | B4:1 D5:1 G5:2 | E5:1 A5:1 C6:2 | B5:.5 G5:.5 E5:1 G5:2 | F5:1 A5:1 C6:1 A5:1 | G5:1 B5:1 D5:2 | C5:1 E5:1 A5:2 | A5:1 E5:1 A4:2` },
  desert: { bpm: 126, root: 9, minor: true, pad: 'choir', arp: 'guitar', lead: 'twang',
    chords: 'Am G F E Am G F E Dm Am E Am Dm F E E',
    bass: 'r..rr..rr..rr.5.', arpPat: '0.120.120.120.12', drums: { k: 'x..xx..xx..xx..x', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', c: '....x.......x...', t: '..............xx' },
    tune: `A4:1.5 B4:.5 C5:1 E5:1 | D5:1.5 C5:.5 B4:2 | C5:1.5 B4:.5 A4:1 C5:1 | B4:1 G#4:1 E4:2 | A4:.5 E5:1.5 C5:1 A4:1 | B4:.5 D5:1.5 G5:2 | F5:1 E5:.5 D5:.5 C5:1 A4:1 | G#4:1 B4:1 E5:2
      | D5:1 F5:1 A5:2 | E5:1 C5:1 A4:2 | G#4:1 B4:1 E5:1 F5:.5 E5:.5 | C5:1 A4:1 E5:2 | F5:1.5 E5:.5 D5:1 A4:1 | C5:1 F5:1 A5:2 | G#5:1.5 A5:.5 B5:2 | E5:1 B4:1 G#4:1 E4:1` },
  snow: { bpm: 124, root: 4, minor: true, pad: 'strings', arp: 'bell', lead: 'strings',
    chords: 'Em C G D Em C Am B C D Em G Am C B B',
    bass: 'r.......r...5...', arpPat: '0.2.4.2.3.2.4.1.', drums: { k: 'x.........x.....', s: '........x.......', j: 'x.x.x.x.x.x.x.x.', t: 'x.....x.........', h: '..x...x...x...x.' },
    tune: `E5:2 B4:1 G4:1 | C5:1 E5:1 G5:2 | B5:1.5 A5:.5 G5:1 D5:1 | F#5:1 A5:1 D5:2 | G5:1 B5:1 E5:2 | E5:1 G5:1 C6:2 | C6:1 B5:1 A5:1 E5:1 | D#5:1 F#5:1 B5:2
      | G5:1.5 E5:.5 C5:1 G5:1 | A5:1.5 F#5:.5 D5:1 A5:1 | B5:2 G5:1 E5:1 | D5:1 G5:1 B5:2 | C6:1 A5:1 E5:2 | G5:1 E5:1 C5:2 | D#5:1 F#5:1 A5:1 B5:1 | B5:2 F#5:1 B4:1` },
  moon: { bpm: 138, root: 2, minor: true, pad: 'saw', arp: 'square', lead: 'super',
    chords: 'Dm Bb F C Dm Bb Gm A Bb C Dm F Gm Bb A A',
    bass: 'rroorroorroorroo', arpPat: '0123432101234321', drums: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', c: '....x.......x...', sh: '.xxx.xxx.xxx.xxx' },
    tune: `D5:1.5 A4:.5 D5:1 F5:1 | F5:1.5 D5:.5 Bb4:2 | A4:1 C5:1 F5:1 A5:1 | G5:1.5 E5:.5 C5:2 | D5:1 F5:1 A5:2 | Bb5:1.5 A5:.5 F5:1 D5:1 | G5:1 Bb5:1 D6:1 Bb5:1 | A5:1 C#5:1 E5:2
      | D5:1 F5:1 Bb5:2 | C5:1 E5:1 G5:2 | A5:1.5 F5:.5 D5:2 | C5:1 F5:1 A5:2 | Bb5:1 G5:1 D5:2 | F5:1 Bb5:1 D6:2 | C#5:1 E5:1 A5:1 E5:1 | A5:3 A4:1` },
  candy: { bpm: 128, root: 0, minor: false, swing: 0.2, pad: 'soft', arp: 'bell', lead: 'whistle',
    chords: 'C Am F G C Am Dm G F G Em Am F G C C',
    bass: 'r...5...r...5.o.', arpPat: '0.2.4.2.3.2.4.2.', drums: { k: 'x...x...x...x...', c: '....x.......x...', h: '..x...x...x...x.', w: 'x.x..x..x.x..x..', j: 'x...x...x...x...' },
    tune: `E5:.5 G5:.5 E5:1 C5:2 | C5:.5 E5:.5 A5:1 E5:2 | F5:.5 A5:.5 C6:1 A5:1 F5:1 | D5:1 G5:1 B5:2 | C6:1 G5:1 E5:2 | A5:1 E5:1 C5:2 | D5:1 F5:1 A5:1 F5:1 | G5:3 -:1
      | A5:1.5 G5:.5 F5:1 C5:1 | B5:1.5 A5:.5 G5:1 D5:1 | G5:1 B5:1 E5:2 | C6:1 B5:1 A5:2 | A5:.5 C6:.5 A5:1 F5:2 | G5:.5 B5:.5 D6:1 B5:1 G5:1 | C6:1 G5:1 E5:1 G5:1 | C5:3 -:1` },
  spooky: { bpm: 112, root: 9, minor: true, swing: 0.3, pad: 'choir', arp: 'marimba', lead: 'whistle',
    chords: 'Am Am Dm Am F E Am E Dm Am Dm Am F Dm E E',
    bass: 'r...5...r...5...', arpPat: '0..2..4.0..2..5.', drums: { k: 'x.......x.......', s: '............x...', w: 'x..x..x.x..x..x.', h: '....x.......x...', u: '..............xx' },
    tune: `A4:1 E5:1 C5:1 A4:1 | E5:1.5 D5:.5 C5:2 | D5:1 F5:1 A5:2 | E5:3 -:1 | F5:1 A5:1 C5:2 | B4:1 E5:1 G#5:2 | A5:.5 G#5:.5 A5:1 E5:2 | B4:3 -:1
      | A5:1 F5:1 D5:2 | C5:1 E5:1 A5:2 | F5:1.5 E5:.5 D5:1 A4:1 | E5:1 C5:1 A4:2 | C5:1 F5:1 A5:1 C6:1 | D6:1.5 A5:.5 F5:2 | G#5:1 B5:1 E5:2 | E5:1 B4:1 G#4:2` },
  volcano: { bpm: 122, root: 7, minor: true, pad: 'strings', arp: 'guitar', lead: 'brass',
    chords: 'Gm Gm Eb F Gm Gm Cm D Eb F Gm Bb Cm Eb D D',
    bass: 'r..r..r.r..r..5.', arpPat: '0.120.120.120.12', drums: { k: 'x..x..x...x..x..', t: 'x.xx..x.x.xx..xx', u: '...x..x....x..x.', s: '....x.......x...', sh: 'x.x.x.x.x.x.x.x.' },
    tune: `G4:1 Bb4:1 D5:2 | G5:1.5 F5:.5 D5:2 | Eb5:1 G5:1 Bb5:2 | A5:1 F5:1 C5:2 | D5:1 G5:1 Bb5:1 G5:1 | D5:3 -:1 | Eb5:1 C5:1 G5:2 | F#5:1 A5:1 D5:2
      | Bb5:1.5 G5:.5 Eb5:2 | C6:1.5 A5:.5 F5:2 | D5:1 G5:1 Bb5:2 | F5:1 Bb5:1 D6:2 | C6:1 G5:1 Eb5:2 | G5:1 Bb5:1 G5:2 | F#5:1 A5:1 D6:1 A5:1 | D5:3 D5:1` },
  galaxy: { bpm: 140, root: 2, minor: false, pad: 'saw', arp: 'pluck', lead: 'super',
    chords: 'D A Bm G D A G A Bm G D A G A D D',
    bass: 'r.rr.rr.r.rr.ro.', arpPat: '0123454301234543', drums: { k: 'x...x...x...x...', s: '....x.......x...', c: '....x.......x..x', h: '..x...x...x...x.', sh: '.xxx.xxx.xxx.xxx' },
    tune: `F#5:1 A5:1 D5:2 | E5:1 C#5:1 A4:2 | D5:1 F#5:1 B5:2 | B5:1 A5:.5 G5:.5 D5:2 | A5:1.5 F#5:.5 D5:1 F#5:1 | E5:1 A5:1 C#6:2 | B5:1 D6:1 G5:2 | A5:3 -:1
      | B5:1 F#5:1 D5:2 | G5:1 B5:1 D6:2 | A5:1 F#5:1 D5:1 A5:1 | C#6:1.5 B5:.5 A5:1 E5:1 | B5:1 G5:1 D5:2 | C#6:1 A5:1 E5:2 | D6:1.5 A5:.5 F#5:1 A5:1 | D6:3 -:1` },
};
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pc = (n) => (PC[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12) % 12;
export const midi = (n) => pc(n) + 12 * (+n.at(-1) + 1);
export function chord(name) {
  const [, r, q] = name.match(/^([A-G][#b]?)(.*)$/), root = pc(r), iv = { '': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10] }[q];
  return { root, pcs: iv.map((i) => (root + i) % 12) };
}
export const chordsOf = (s) => s.chords.split(' ').map(chord);
export const barsOf = (s) => s.tune.split('|').map((b) => b.trim().split(/\s+/).map((x) => { const [n, l] = x.split(':'); return { m: n === '-' ? null : midi(n), beats: +l }; }));
