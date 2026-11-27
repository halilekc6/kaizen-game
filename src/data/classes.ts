/* classes.ts — playable classes, combat styles and gear tiers. */
import { defClass, defStyle, defTier } from '../registry';
defClass({ id: 'krijger', name: 'KRIJGER', fav: 'aanval', desc: 'Meeste levenspunten. Leert Aanval 25% sneller.', hp: 34, speed: 185, color: '#c0392b', style: 0, look: { shirt: 0x7a2b24, pants: 0x34343a, hair: 0x2a1c12 } });
defClass({ id: 'boog', name: 'BOOGSCHUTTER', fav: 'boog', desc: 'Snelste loper. Leert Boog 25% sneller.', hp: 28, speed: 215, color: '#2e8b57', style: 1, look: { shirt: 0x2f5a36, pants: 0x4a3a28, hair: 0x2a1c12 } });
defClass({ id: 'magier', name: 'MAGIËR', fav: 'magie', desc: 'Breekbaar. Leert Magie 25% sneller.', hp: 24, speed: 195, color: '#5b4bd6', style: 2, look: { shirt: 0x35307e, pants: 0x272453, hair: 0x2a1c12 } });

defStyle({ id: 'zwaard', name: 'Zwaard', skill: 'aanval', base: 5, cd: 0.40, tool: 'sword', melee: { range: 74, arc: 1.05 }, sfx: [300, 0.07, 'triangle', 0.05, 200] });
defStyle({ id: 'boog', name: 'Boog', skill: 'boog', base: 4, cd: 0.34, tool: 'bow', shot: { kind: 'arrow', speed: 640, r: 5, life: 0.9, pierce: false, off: 14, hitColor: '#c9b58a' }, sfx: [700, 0.06, 'triangle', 0.04, -300] });
defStyle({ id: 'staf', name: 'Staf', skill: 'magie', base: 6, cd: 0.60, tool: 'staff', shot: { kind: 'fire', speed: 400, r: 9, life: 1.2, pierce: true, off: 16, trail: '#ff7b1c', hitColor: '#ff9d2e' }, sfx: [240, 0.14, 'sawtooth', 0.04, 260] });

defTier(0, { name: 'Oefen', color: '#b08a5a', wep: 1, arm: 1, metal: [0x9a7a52, { metalness: 0.2, roughness: 0.7 }], orb: [0xff8a2a, { emissive: 0xff6a10, emissiveIntensity: 2.2 }] });
defTier(1, { name: 'Brons', color: '#cd7f32', wep: 1.4, arm: 0.8, metal: [0xc0844a, { metalness: 0.85, roughness: 0.35 }], orb: [0xffc84a, { emissive: 0xffb020, emissiveIntensity: 2.4 }] });
defTier(2, { name: 'IJzer', color: '#d9dee3', wep: 2, arm: 0.6, metal: [0xd4d9e0, { metalness: 0.9, roughness: 0.25 }], orb: [0x8be4ff, { emissive: 0x40c8ff, emissiveIntensity: 2.6 }] });
defTier(3, { name: 'Staal', color: '#8fa3b8', wep: 2.6, arm: 0.5, req: 18, metal: [0x8fa3b8, { metalness: 0.9, roughness: 0.3 }], orb: [0xa8ffcf, { emissive: 0x40ff9a, emissiveIntensity: 2.6 }] });
defTier(4, { name: 'Maanzilver', color: '#c9e4ff', wep: 3.3, arm: 0.42, req: 25, metal: [0xc9e4ff, { metalness: 0.95, roughness: 0.18 }], orb: [0xc9b8ff, { emissive: 0x9a7bff, emissiveIntensity: 2.8 }] });
defTier(5, { name: 'Vonkstaal', color: '#ff8a3d', wep: 4.0, arm: 0.35, req: 31, metal: [0xff8a3d, { metalness: 0.8, roughness: 0.3, emissive: 0x7a2a00, emissiveIntensity: 0.6 }], orb: [0xffd08a, { emissive: 0xff8a3d, emissiveIntensity: 3 }] });
