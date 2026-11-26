/* objects.ts — generic map object kinds (non-gatherable, non-station). */
import { defObject, NPCS } from '../registry';
import { flag, setFlag, talk } from '../quests';
import { sfx } from '../core/audio';
import { emit } from '../core/events';

// Impassable border; rendered as instanced trees (grass) or boulders (other ground) by the 'edge' batch model.
defObject('edge', { high: true, batch: 'edge', minimap: (_o, ground) => ground === 'grass' ? '#24401f' : '#3a3638' });
// Ruin rubble or (with court:true) a tall throne-court wall.
defObject('wall', { high: true, model: 'wall', minimap: '#1b1a1e' });
// Building footprint tile; houses are drawn from region.buildings.
defObject('bld', { high: true, minimap: '#8a6f4d' });
// Gate: open while flag o.flag is set.
defObject('gate', { solid: o => !flag(o.flag), high: o => !flag(o.flag), blocksShots: o => !flag(o.flag), model: 'gate', minimap: '#1b1a1e' });
// NPC tile (o.id = npc id). Interaction = talk.
defObject('npc', { model: 'npc', interact: o => talk(o.id), prompt: o => '[E] Praten met ' + NPCS.get(o.id).name });
// Lever: toggles o.on and flag o.flag (if given). State persists per region. For dungeon puzzles.
defObject('lever', {
  model: 'lever', minimap: '#c9a54a', persist: ['on'],
  init(o) { o.on = !!o.on; },
  interact(o) {
    o.on = !o.on;
    if (o.flag) setFlag(o.flag, o.on);
    sfx(o.on ? 660 : 440, 0.08, 'square', 0.04);
    emit('object:use', o);
  },
  prompt: o => '[E] Hendel ' + (o.on ? 'terugzetten' : 'overhalen')
});
