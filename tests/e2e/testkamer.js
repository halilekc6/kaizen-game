// Test-only region, injected into the page by the e2e tests (never shipped). Also an example of an ASCII-layout region.
() => {
  K.defRegion({
    id: 'testkamer', name: 'Testkamer', seed: 7, fill: 'dark',
    layout: [
      '##########',
      '#........#',
      '#..L.....#',
      '#....s...#',
      '#.A......#',
      '#......P.#',
      '##########'
    ],
    legend: { '#': { g: 'dark', o: 'wall', p: { court: true } }, '.': 'dark', L: { g: 'dark', o: 'lever', p: { flag: 'test_hendel' } }, s: { g: 'dark', spawn: 'slime' }, A: { g: 'dark', entry: 'aankomst' }, P: 'dark' },
    spawn: [2.5, 4.5],
    portals: [{ x: 7, y: 5, to: 'dal', entry: 'terug' }],
    entries: {},
    ambience: { sky: 0x202030, fog: [20, 60], hemi: [0x8888aa, 0x222222, 0.6], sun: [0xffffff, 1.2] }
  });
  K.REGIONS.get('dal').entries.terug = [34.5, 24.5];
  return true;
}
