/* Every block: id, average colour, pattern for the stand-in texture, slab id, first data version it exists in, and the
   first one with the slab. Versions before 1.21 do not matter, because the tool starts there. */
const DYE = {
  white: ['cfd5d6', 'e9ecec', 'd1b2a1'],
  light_gray: ['7d7d73', '8e8e86', '876b62'],
  gray: ['373a3e', '3e4447', '3a2a24'],
  black: ['080a0f', '141519', '251610'],
  brown: ['603c20', '724728', '4d3324'],
  red: ['8e2121', 'a02722', '8f3d2f'],
  orange: ['e06101', 'f07613', 'a15325'],
  yellow: ['f1af15', 'f8c628', 'ba8523'],
  lime: ['5ea919', '70b919', '677535'],
  green: ['495b24', '546d1b', '4c532a'],
  cyan: ['157788', '158991', '575b5b'],
  light_blue: ['2489c7', '3aafd9', '716d8a'],
  blue: ['2d2f8f', '35399d', '4a3c5b'],
  purple: ['64209c', '792aac', '764656'],
  magenta: ['a9309f', 'bd44b3', '95586c'],
  pink: ['d6658f', 'ed8dac', 'a24e4f'],
}
const B = []
const add = (k, s) =>
  s
    .trim()
    .split(/\s+/)
    .forEach((e) => {
      const [id, c, sl, v, sv] = e.split(',')
      B.push({ id, c, k, s: sl === '-' ? '' : sl || '', v: +v || 0, sv: +sv || +v || 0 })
    })
for (const d in DYE) add('c', `${d}_concrete,${DYE[d][0]},${d}_concrete_slab,0,5023`)
add(
  'r',
  'stone,7e7e7e,stone_slab andesite,888989,andesite_slab diorite,bdbcbd,diorite_slab granite,956756,granite_slab tuff,6c6d67,tuff_slab,0 calcite,dfe0dc cobbled_deepslate,4d4d51,cobbled_deepslate_slab blackstone,2a2429,blackstone_slab basalt,505156 smooth_basalt,48484e coal_block,101010 dripstone_block,866b5c netherrack,622626 end_stone,dcdf9e soul_soil,4c3a2f packed_mud,8e6b50,-,0 obsidian,0f0b19 sandstone,d8cb9b,sandstone_slab red_sandstone,b5621f,red_sandstone_slab',
)
add(
  'g',
  'cobblestone,807f80,cobblestone_slab mossy_cobblestone,6e765f,mossy_cobblestone_slab gravel,84807f dirt,866043 coarse_dirt,77553b rooted_dirt,90684d podzol,5c3f18 sand,dbcfa3 red_sand,be6621 mud,3c3a3d,-,0 moss_block,596e2d',
)
add(
  's',
  'smooth_stone,9f9f9f,smooth_stone_slab polished_andesite,848786,polished_andesite_slab polished_diorite,c1c1c3,polished_diorite_slab polished_granite,9a6b59,polished_granite_slab polished_deepslate,484849,polished_deepslate_slab polished_blackstone,353139,polished_blackstone_slab polished_tuff,626864,polished_tuff_slab,0 polished_basalt,58585b quartz_block,ece6df,quartz_slab smooth_quartz,ece6df,smooth_quartz_slab smooth_sandstone,e0d6aa,smooth_sandstone_slab cut_sandstone,d9ce9f,cut_sandstone_slab iron_block,dcdcdc gold_block,f6d03d copper_block,c06c50 cut_copper,bf6b51,cut_copper_slab',
)
add(
  'b',
  'stone_bricks,7a7a7a,stone_brick_slab mossy_stone_bricks,737969,mossy_stone_brick_slab cracked_stone_bricks,767676 bricks,976253,brick_slab deepslate_bricks,474747,deepslate_brick_slab polished_blackstone_bricks,302b32,polished_blackstone_brick_slab nether_bricks,2c161a,nether_brick_slab red_nether_bricks,450709,red_nether_brick_slab end_stone_bricks,dae0a2,end_stone_brick_slab quartz_bricks,eae5dd mud_bricks,89684f,mud_brick_slab,0 tuff_bricks,62675f,tuff_brick_slab,0 resin_bricks,cd5818,resin_brick_slab,4189',
)
add(
  't',
  'deepslate_tiles,373738,deepslate_tile_slab prismarine_bricks,63ac9e,prismarine_brick_slab dark_prismarine,335c4c,dark_prismarine_slab purpur_block,aa7eaa,purpur_slab',
)
add(
  'p',
  'oak_planks,a2834f,oak_slab spruce_planks,735531,spruce_slab birch_planks,c0af79,birch_slab jungle_planks,a07351,jungle_slab acacia_planks,a85a32,acacia_slab dark_oak_planks,432b14,dark_oak_slab crimson_planks,653147,crimson_slab warped_planks,2b6963,warped_slab mangrove_planks,763631,mangrove_slab,0 cherry_planks,e3b3ad,cherry_slab,0 bamboo_planks,c1ad50,bamboo_slab,0 pale_oak_planks,e4dad8,pale_oak_slab,4189',
)
add('c', 'terracotta,985e44')
for (const d in DYE) add('c', `${d}_terracotta,${DYE[d][2]}`)
for (const d in DYE) add('w', `${d}_wool,${DYE[d][1]},${d}_wool_slab,0,5023`)
add(
  'l',
  'sea_lantern,acc8be glowstone,ac8354 redstone_lamp,5f371e ochre_froglight,fbf5ce,-,0 verdant_froglight,e5f4e4,-,0 pearlescent_froglight,f6f0f0,-,0 shroomlight,f19347',
)

add(
  'g',
  'dirt_path,947a41 clay,a0a6b3 snow_block,f9fefe packed_ice,8db4fa pale_moss_block,6a6f68,-,4189 potent_sulfur,c7b63f,-,4903',
)
add('r', 'resin_block,d9631a,-,4189 sulfur,cdbd4e,sulfur_slab,4903 cinnabar,8f3a34,cinnabar_slab,4903')
add(
  's',
  'chiseled_resin_bricks,c8551a,-,4189 polished_sulfur,d3c45a,polished_sulfur_slab,4903 chiseled_sulfur,c9ba50,-,4903 polished_cinnabar,97403a,polished_cinnabar_slab,4903 chiseled_cinnabar,8a3832,-,4903 chiseled_tuff,59605b chiseled_stone_bricks,777677 exposed_cut_copper,9b7a65,exposed_cut_copper_slab weathered_cut_copper,6d916b,weathered_cut_copper_slab oxidized_cut_copper,4f997e,oxidized_cut_copper_slab',
)
add(
  'b',
  'sulfur_bricks,c4b548,sulfur_brick_slab,4903 cinnabar_bricks,85352f,cinnabar_brick_slab,4903 cracked_deepslate_bricks,404041',
)
add('t', 'cracked_deepslate_tiles,343434')
add('p', 'poplar_planks,b9b0a2,poplar_slab,5023')

/* When blocks that only come from the player's game file were added. */
const NEWER = [
  [/poplar|(concrete|wool)_(slab|stairs)$/, 5023],
  [/sulfur|cinnabar/, 4903],
  [/_shelf$/, 4554],
  [/dried_ghast/, 4435],
  [/pale_|resin|creaking/, 4189],
]
export const sinceOf = (id) => NEWER.find(([match]) => match.test(id))?.[1] || 0
export const hasBlock = (id, version) => !!by[id] && by[id].v <= version

export const BUILT_IN = B.length
export const BLOCKS = B
export const by = {}
B.forEach((b) => (by[b.id] = b))

const SPECIAL = {
  quartz_block: 'Block of Quartz',
  iron_block: 'Block of Iron',
  gold_block: 'Block of Gold',
  coal_block: 'Block of Coal',
  copper_block: 'Block of Copper',
}
export const nameOf = (id) =>
  SPECIAL[id] ||
  id
    .split('_')
    .map((w) => (w == 'of' ? w : w[0].toUpperCase() + w.slice(1)))
    .join(' ')
/* [release, data version] */
export const VERSIONS = [
  ['26.3', 5023],
  ['26.2', 4903],
  ['26.1.2', 4790],
  ['26.1', 4786],
  ['1.21.11', 4671],
  ['1.21.10', 4556],
  ['1.21.9', 4554],
  ['1.21.8', 4440],
  ['1.21.7', 4438],
  ['1.21.6', 4435],
  ['1.21.5', 4325],
  ['1.21.4', 4189],
  ['1.21.3', 4082],
  ['1.21.2', 4080],
  ['1.21.1', 3955],
  ['1.21', 3953],
]
export const OLDEST = 3953
export const NEWEST = 5023
