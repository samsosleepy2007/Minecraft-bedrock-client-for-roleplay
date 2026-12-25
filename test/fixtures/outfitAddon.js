/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
// Self-made add-ons for the "no armor slot" converter (NOT real third-party add-ons), with the odd things outside packs do.
import JSZip from 'jszip';
import { encode } from 'fast-png';

export function picture(size = 64, clear = () => false) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) data.set([x * 3, y * 3, 90, clear(x, y) ? 0 : 255], (y * size + x) * 4);
  return encode({ width: size, height: size, data, channels: 4, depth: 8 });
}
const cube = (origin, size, uv, more) => ({ origin, size, uv, ...more });

/** A whole body: head, body, arms, legs, hair with springs, a legacy (1.8) model for the back piece. */
export const BODY = {
  format_version: '1.12.0',
  'minecraft:geometry': [{
    description: { identifier: 'geometry.t.body', texture_width: 64, texture_height: 64 },
    bones: [
      { name: 'root', pivot: [0, 0, 0] }, { name: 'waist', parent: 'root', pivot: [0, 12, 0] },
      { name: 'Body', parent: 'waist', pivot: [0, 24, 0], cubes: [cube([-4, 12, -2], [8, 12, 4], [16, 16], { inflate: 0.2 })] },
      { name: 'head', parent: 'Body', pivot: [0, 24, 0], cubes: [cube([-4, 24, -4], [8, 8, 8], [0, 0], { inflate: 0.2 })] },
      { name: 'hair', parent: 'head', pivot: [0, 31, 4], rotation: [5, 0, 0], cubes: [cube([-4, 20, 4], [8, 11, 1], [0, 32])] },
      { name: 'rightarm', parent: 'Body', pivot: [-5, 22, 0], cubes: [cube([-8, 12, -2], [4, 12, 4], [40, 16])] },
      { name: 'leftarm', parent: 'Body', pivot: [5, 22, 0], cubes: [cube([4, 12, -2], [4, 12, 4], [40, 16])] },
      { name: 'sleeve_r', parent: 'rightarm', pivot: [-6, 14, 0], cubes: [cube([-9, 11, -3], [6, 3, 6], [0, 0])] },
      { name: 'rightleg', parent: 'root', pivot: [-1.9, 12, 0], cubes: [cube([-3.9, 0, -2], [4, 12, 4], [0, 16])] },
      { name: 'leftleg', parent: 'root', pivot: [1.9, 12, 0], cubes: [cube([-0.1, 0, -2], [4, 12, 4], [0, 16])] },
      { name: 'float', pivot: [0, 40, 0], cubes: [cube([-1, 40, -1], [2, 2, 2], [0, 0])] },
    ],
  }],
};
const OLD = { format_version: '1.8.0', 'geometry.t.wing': { texturewidth: 64, textureheight: 64, bones: [{ name: 'body', pivot: [0, 24, 0] }, { name: 'wing', parent: 'body', pivot: [0, 20, 2], cubes: [cube([-8, 10, 2], [16, 12, 0], [0, 0])] }] },
  'geometry.t.wing2:geometry.t.wing': { bones: [{ name: 'tip', parent: 'wing', pivot: [8, 20, 2], cubes: [cube([8, 10, 2], [4, 4, 0], [0, 0])] }] } };

const attachable = (id) => ({ format_version: '1.10.0', 'minecraft:attachable': { description: {
  identifier: id, materials: { default: 'entity_alphatest', glow: 'entity_emissive_alpha' },
  textures: { default: 'textures/t/body', alt: 'textures/t/alt', enchanted: 'textures/misc/enchanted_item_glint' },
  geometry: { default: 'geometry.t.body', back: 'geometry.t.wing2' },
  animations: { spring: 'animation.t.spring', mood: 'controller.animation.t.mood', smile: 'animation.t.smile', gone: 'animation.t.gone', move: 'animation.player.move.arms' },
  particle_effects: { dust: 't:dust' },
  scripts: {
    parent_setup: 'variable.helmet_layer_visible = 0.0;',
    initialize: ['v.Sway = 0;', 'variable.count = 1', "v.word = 'v.keep'"],
    pre_animation: ['v.sway = v.Sway + (q.modified_move_speed - v.sway) * 0.2;', 'v.look = c.owning_entity -> v.tcos0;', 't.x = v.never_set + v.attack_time;', 'v.fp = c.is_first_person;', "v.main = c.item_slot == 'chest';", 'return 1;'],
    animate: ['spring', { mood: "!c.is_first_person && q.is_owner_identifier_any('minecraft:player')" }, 'move', 'gone'],
  },
  render_controllers: ['controller.render.t.body', { 'controller.render.armor': 'v.count > 0' }],
} } });
const ANIM = { format_version: '1.8.0', animations: {
  'animation.t.spring': { loop: true, anim_time_update: 'q.life_time * v.count', bones: { hair: { rotation: ['v.sway * 10', 0, 0] }, RightArm: { rotation: [0, 0, 'v.look'] }, nothing: { rotation: [1, 1, 1] } }, timeline: { '0.0': ['v.count = 2;', '/say hi', '@s t:event'] }, particle_effects: { '0.0': { effect: 'dust' } } },
  'animation.t.smile': { animation_length: 1, loop: 'hold_on_last_frame', bones: { head: { position: { '0.0': [0, 0, 0], '1.0': { pre: [0, 'v.sway', 0], post: [0, 1, 0], lerp_mode: 'catmullrom' } } } } },
} };
const AC = { format_version: '1.10.0', animation_controllers: { 'controller.animation.t.mood': { initial_state: 'calm', states: {
  calm: { animations: [], transitions: [{ happy: 'v.count > 1' }] },
  happy: { variables: { curve: { input: 'q.anim_time', remap_curve: { 0: 0, 1: 1 } } }, animations: ['smile', { spring: 'v.curve' }], on_entry: ['v.count = 0;', '/say yes'], sound_effects: [{ effect: 'x' }], transitions: [{ calm: 'q.any_animation_finished' }] },
} } } };
const RC = { format_version: '1.8.0', render_controllers: { 'controller.render.t.body': {
  arrays: { textures: { 'Array.skins': ['Texture.default', 'Texture.alt'] } }, geometry: 'q.is_sneaking ? Geometry.back : geometry.default',
  materials: [{ '*': 'variable.is_enchanted ? Material.missing : Material.default' }, { hair: 'Material.glow' }], textures: ['Array.skins[v.count]'], part_visibility: [{ '*': true }, { 'head*': '!v.fp' }, { HAIR: 'v.count < 5' }], overlay_color: { r: 'v.sway', g: '0', b: '0', a: '0' },
} } };
const item = (id, slot, name) => ({ format_version: '1.20.50', 'minecraft:item': { description: { identifier: id }, components: { 'minecraft:icon': 'coat', 'minecraft:display_name': { value: name }, 'minecraft:wearable': { slot: 'slot.armor.' + slot } } } });
const manifest = (type, name) => ({ format_version: 2, header: { name, uuid: '0', version: [1, 0, 0] }, modules: [{ type, uuid: '1', version: [1, 0, 0] }] });

export async function zipOf(files) {
  const z = new JSZip();
  for (const [p, d] of Object.entries(files)) z.file(p, typeof d === 'string' || d instanceof Uint8Array ? d : JSON.stringify(d));
  return z.generateAsync({ type: 'uint8array' });
}
export const coatFiles = () => ({
  'BP/manifest.json': manifest('data', 'coat'), 'BP/scripts/main.js': '// skills', ...Object.fromEntries(['head', 'chest', 'legs', 'feet'].map((s) => [`BP/items/coat_${s}.json`, item('t:coat_' + s, s, `§lCoat (${s})`)])),
  'RP/manifest.json': manifest('resources', 'coat'), ...Object.fromEntries(['head', 'chest', 'legs', 'feet'].map((s) => [`RP/attachables/${s}.json`, attachable('t:coat_' + s)])),
  'RP/models/entity/body.geo.json': BODY, 'RP/models/entity/old.json': '// old\n' + JSON.stringify(OLD), 'RP/animations/a.json': ANIM, 'RP/animation_controllers/c.json': AC, 'RP/render_controllers/r.json': RC,
  'RP/textures/t/body.png': picture(), 'RP/textures/t/alt.png': picture(32), 'RP/textures/coat_icon.png': picture(16), 'RP/textures/item_texture.json': { texture_data: { coat: { textures: 'textures/coat_icon' } } },
});
/** A head for one slot: face cube + long hair, in a pack that has no behavior pack. */
export const hairFiles = (id = 't:hair') => ({
  'manifest.json': manifest('resources', 'hair'),
  'attachables/hair.json': { format_version: '1.10.0', 'minecraft:attachable': { description: { identifier: id, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/t/hair' }, geometry: { default: 'geometry.t.hair' }, scripts: { animate: [] }, render_controllers: ['controller.render.armor'] } } },
  'models/hair.json': { format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: 'geometry.t.hair', texture_width: 64, texture_height: 64 }, bones: [{ name: 'head', pivot: [0, 24, 0], cubes: [cube([-4, 24, -4], [8, 8, 8], [0, 0])] }, { name: 'long', parent: 'head', pivot: [0, 30, 4], cubes: [cube([-4, 8, 4], [8, 22, 0], [0, 0])] }] }] },
  'textures/t/hair.png': picture(),
});
export const playerFilesOf = (description) => ({ 'manifest.json': manifest('resources', 'player'), 'entity/player.entity.json': { format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: 'minecraft:player', ...description } } } });
