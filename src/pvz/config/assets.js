// 本地精简版 pvz 正版素材统一映射清单（已从 82MB 原始素材压缩提取至 public/pvz-assets/，仅 4.18MB）

export const PVZ_ASSET_PREFIX = '/pvz-assets/'

export const PVZ_IMAGES = {
  // 6 大原版高清战场场景（已转为渐进式 JPG，尺寸保持 1280x720 / 1080x720 不变）
  scene_town: 'scene/meiguoxiaozhen.jpg',
  scene_street: 'gui/sence03.jpg',
  scene_egypt: 'scene/shenmiaiji.jpg',
  scene_arabia: 'gui/sence01.jpg',
  scene_pirate: 'scene/haidaowan.jpg',
  scene_west: 'scene/kuangyexibu.jpg',

  // 4 款原版除草机
  mower_town: 'scene/smallcars1.png',
  mower_egypt: 'scene/smallcars2.png',
  mower_pirate: 'scene/smallcars3.png',
  mower_west: 'scene/smallcars4.png',

  // 10 种经典正版高清植物立绘（232x312 透明 PNG）
  plant_peashooter: 'plantscard/_0061_peashooter01.png',
  plant_sunflower: 'plantscard/_0084_sunflower.png',
  plant_cherrybomb: 'plantscard/_0076_cherrybomb.png',
  plant_wallnut: 'plantscard/_0086_wallnut.png',
  plant_potatomine: 'plantscard/_0078_potatomine.png',
  plant_snowpea: 'plantscard/_0060_snow-pea.png',
  plant_chomper: 'plantscard/dazuihua.png',
  plant_repeater: 'plantscard/_0091_repeater.png',
  plant_jalapeno: 'plantscard/_0065_jalapeno01.png',
  plant_squash: 'plantscard/_0066_squash01.png',

  // 原版植物卡片底框 & 阴影
  card_green: 'cardbakcground/card_green.png',
  card_blue: 'cardbakcground/card_bule.png',
  card_purple: 'cardbakcground/card_purple.png',
  card_gold: 'cardbakcground/card_gold.png',
  card_gray: 'cardbakcground/card_gray.png',
  pot_shadow: 'unit_sharder/Pot_shadow.png',

  // 原版精灵图集（僵尸骨骼 & 子弹 & 溅射 & 冰晶）
  sheet_zombie_basic: 'flash/zombie_tutorial_flag.png',
  sheet_zombie_football: 'flash/zombie_football.png',
  sheet_pea: 'flash/pea_projectile.png',
  sheet_splat: 'flash/splat_pea.png',
  sheet_ice: 'flash/hanbingsheshou.png',

  // 原版胜负牌匾与 UI 装饰
  result_win: 'gui/result_win..png',
  result_failed: 'gui/result_failedbg..png',
  boss_sunflower: 'adventureboss/adventure_chapters_boss_01.png',
  boss_zombie: 'adventureboss/adventure_chapters_boss_10.png'
}

export const PVZ_SOUNDS = {
  // 3 首轻量化原版循环 BGM 覆盖 8 大主题场景（较原 7 首大文件直降 77% 体积）
  bgm_town: 'sounds/PrizeMenu.MP3',
  bgm_street: 'sounds/PrizeMenu.MP3',
  bgm_night: 'sounds/Pirate_HugeWave2_Loop.MP3',
  bgm_sunset: 'sounds/PrizeMenu.MP3',
  bgm_egypt: 'sounds/WesternHugeWaveVarLoop.MP3',
  bgm_arabia: 'sounds/WesternHugeWaveVarLoop.MP3',
  bgm_pirate: 'sounds/Pirate_HugeWave2_Loop.MP3',
  bgm_west: 'sounds/WesternHugeWaveVarLoop.MP3',
  huge_wave: 'sounds/awooga.MP3',
  sun_collect: 'sounds/RA_Sun_A5.MP3',
  plant_place: 'sounds/PVZ_Town_Harvesting_04.MP3',
  win: 'sounds/Music_Win_PvZ1.MP3',
  lose: 'sounds/Music_Lose_PvZ1.MP3',
  click: 'sounds/buttonclick.MP3',
  pause: 'sounds/pause.MP3',
  chime: 'sounds/chime.MP3',
  reward: 'sounds/UI_Game_Reward_All.MP3',
  dave_hello: 'sounds/CrazyDave_Pitched_3000ms_03.MP3'
}

export const PVZ_THEMES = [
  {
    id: 'town',
    icon: '🏡',
    name: '经典美国小镇',
    subtitle: '阳光青草坪 · 前院启程',
    sceneKey: 'scene_town',
    mowerKey: 'mower_town',
    bgmKey: 'bgm_town',
    atmosphere: null,
    tileSamples: {
      light: { sx: 185, sy: 148, sw: 96, sh: 136 },
      dark: { sx: 295, sy: 148, sw: 96, sh: 136 }
    }
  },
  {
    id: 'street',
    icon: '🛣️',
    name: '城市公路防线',
    subtitle: '柏油街头 · 路障警戒线',
    sceneKey: 'scene_street',
    mowerKey: 'mower_town',
    bgmKey: 'bgm_street',
    atmosphere: null,
    chalkGrid: true,
    tileSamples: {
      light: { sx: 150, sy: 210, sw: 96, sh: 110 },
      dark: { sx: 265, sy: 325, sw: 96, sh: 110 }
    }
  },
  {
    id: 'night',
    icon: '🌙',
    name: '月夜星光草坪',
    subtitle: '繁星夜色 · 静谧月光战',
    sceneKey: 'scene_town',
    mowerKey: 'mower_town',
    bgmKey: 'bgm_night',
    atmosphere: 'night',
    tileSamples: {
      light: { sx: 185, sy: 148, sw: 96, sh: 136 },
      dark: { sx: 295, sy: 148, sw: 96, sh: 136 }
    }
  },
  {
    id: 'sunset',
    icon: '🌇',
    name: '金秋落日小镇',
    subtitle: '夕阳余晖 · 暖秋前院',
    sceneKey: 'scene_town',
    mowerKey: 'mower_town',
    bgmKey: 'bgm_sunset',
    atmosphere: 'sunset',
    tileSamples: {
      light: { sx: 185, sy: 148, sw: 96, sh: 136 },
      dark: { sx: 295, sy: 148, sw: 96, sh: 136 }
    }
  },
  {
    id: 'egypt',
    icon: '🏜️',
    name: '神秘埃及金字塔',
    subtitle: '阳光石板地 · 古墓探险',
    sceneKey: 'scene_egypt',
    mowerKey: 'mower_egypt',
    bgmKey: 'bgm_egypt',
    atmosphere: null,
    tileSamples: {
      light: { sx: 185, sy: 148, sw: 96, sh: 136 },
      dark: { sx: 295, sy: 148, sw: 96, sh: 136 }
    }
  },
  {
    id: 'arabia',
    icon: '🕌',
    name: '阿拉伯蛇谷大漠',
    subtitle: '异域宫殿 · 赤沙奇兵',
    sceneKey: 'scene_arabia',
    mowerKey: 'mower_egypt',
    bgmKey: 'bgm_arabia',
    atmosphere: null,
    tileSamples: {
      light: { sx: 140, sy: 240, sw: 96, sh: 110 },
      dark: { sx: 250, sy: 340, sw: 96, sh: 110 }
    }
  },
  {
    id: 'pirate',
    icon: '🏴‍☠️',
    name: '海盗港湾甲板',
    subtitle: '加勒比木甲板 · 碧海战船',
    sceneKey: 'scene_pirate',
    mowerKey: 'mower_pirate',
    bgmKey: 'bgm_pirate',
    atmosphere: null,
    bridgeSplitCol: 5,
    tileSamples: {
      light: { sx: 185, sy: 165, sw: 96, sh: 136 },
      dark: { sx: 295, sy: 165, sw: 96, sh: 136 },
      bridgeLight: { sx: 690, sy: 165, sw: 96, sh: 136 },
      bridgeDark: { sx: 800, sy: 165, sw: 96, sh: 136 }
    }
  },
  {
    id: 'west',
    icon: '🤠',
    name: '狂野西部小镇',
    subtitle: '荒漠沙土地 · 牛仔攻防',
    sceneKey: 'scene_west',
    mowerKey: 'mower_west',
    bgmKey: 'bgm_west',
    atmosphere: null,
    tileSamples: {
      light: { sx: 185, sy: 148, sw: 96, sh: 136 },
      dark: { sx: 295, sy: 148, sw: 96, sh: 136 }
    }
  }
]

export function getPvzThemeById(themeId) {
  return PVZ_THEMES.find(t => t.id === themeId) || PVZ_THEMES[0]
}

export function getPvzAssetUrl(relPath) {
  return `${PVZ_ASSET_PREFIX}${relPath}`
}

export function listAllRequiredPvzFiles() {
  return Array.from(new Set([...Object.values(PVZ_IMAGES), ...Object.values(PVZ_SOUNDS)]))
}
