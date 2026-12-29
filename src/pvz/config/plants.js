// 10 种正版经典植物 + 第 5 关保龄球专用坚果配置（少儿适中难度 · 充沛阳光与爽快火力版）

export const PLANTS_CONFIG = {
  peashooter: {
    id: 'peashooter',
    name: '豌豆射手',
    cost: 100,
    cooldown: 4.5,
    hp: 340,
    attackInterval: 1.2,
    damage: 26,
    imageKey: 'plant_peashooter',
    cardBgKey: 'card_green',
    role: '基础远程',
    desc: '向僵尸连发高能绿豌豆，射速快火力足，是你守卫草坪的主力防线！'
  },
  sunflower: {
    id: 'sunflower',
    name: '向日葵',
    cost: 50,
    cooldown: 4.5,
    hp: 340,
    sunInterval: 10.5,
    sunValue: 25,
    imageKey: 'plant_sunflower',
    cardBgKey: 'card_gold',
    role: '高速产阳',
    desc: '每 10.5 秒产出 25 点金色阳光，种上一排就能让阳光源源不断！'
  },
  cherrybomb: {
    id: 'cherrybomb',
    name: '樱桃炸弹',
    cost: 125,
    cooldown: 18,
    hp: 340,
    fuseTime: 0.65,
    damage: 1800,
    imageKey: 'plant_cherrybomb',
    cardBgKey: 'card_purple',
    role: '3×3 瞬爆',
    desc: '短暂膨胀后剧烈爆炸，瞬间清空周围 3×3 范围内的整群僵尸！'
  },
  wallnut: {
    id: 'wallnut',
    name: '坚果墙',
    cost: 50,
    cooldown: 14,
    hp: 4500,
    imageKey: 'plant_wallnut',
    cardBgKey: 'card_green',
    role: '超高血盾',
    desc: '拥有坚硬无比的外壳，可以稳稳挡住大群僵尸，为后排争取输出时间。'
  },
  potatomine: {
    id: 'potatomine',
    name: '土豆雷',
    cost: 25,
    cooldown: 14,
    hp: 340,
    armTime: 6.5,
    damage: 1800,
    imageKey: 'plant_potatomine',
    cardBgKey: 'card_green',
    role: '埋伏秒杀',
    desc: '只需 25 阳光！快速埋伏就绪后，踩上的僵尸会被瞬间炸飞。'
  },
  snowpea: {
    id: 'snowpea',
    name: '寒冰射手',
    cost: 150,
    cooldown: 5.0,
    hp: 340,
    attackInterval: 1.2,
    damage: 26,
    slowDuration: 8,
    imageKey: 'plant_snowpea',
    cardBgKey: 'card_blue',
    role: '冰冻减速',
    desc: '发射晶莹寒冰豌豆，造成可观伤害的同时令僵尸移动与啃咬速度减半！'
  },
  chomper: {
    id: 'chomper',
    name: '大嘴花',
    cost: 125,
    cooldown: 5.5,
    hp: 380,
    chewDuration: 13,
    imageKey: 'plant_chomper',
    cardBgKey: 'card_purple',
    role: '近战吞噬',
    desc: '一口吞掉前方一整只僵尸！快速消化后立刻继续出击。'
  },
  repeater: {
    id: 'repeater',
    name: '双发射手',
    cost: 175,
    cooldown: 5.0,
    hp: 340,
    attackInterval: 1.2,
    damage: 26,
    burstCount: 2,
    imageKey: 'plant_repeater',
    cardBgKey: 'card_blue',
    role: '双倍火力',
    desc: '每次攻击连续发射两颗高能豌豆，横扫成群僵尸火力翻倍！'
  },
  jalapeno: {
    id: 'jalapeno',
    name: '火爆辣椒',
    cost: 100,
    cooldown: 18,
    hp: 340,
    fuseTime: 0.6,
    damage: 1800,
    imageKey: 'plant_jalapeno',
    cardBgKey: 'card_purple',
    role: '整行烈焰',
    desc: '瞬间引燃一整条草坪的炽热火焰，烧光整行所有僵尸！'
  },
  squash: {
    id: 'squash',
    name: '窝瓜',
    cost: 50,
    cooldown: 14,
    hp: 340,
    damage: 1800,
    imageKey: 'plant_squash',
    cardBgKey: 'card_blue',
    role: '重压秒杀',
    desc: '脾气暴躁！发现靠近的僵尸会高高跃起，精准压扁目标区域。'
  },
  // 第 5 关「坚果保龄球」专用传送带卡牌
  bowling_nut: {
    id: 'bowling_nut',
    name: '保龄坚果',
    cost: 0,
    cooldown: 0,
    hp: 9999,
    damage: 650,
    imageKey: 'plant_wallnut',
    cardBgKey: 'card_green',
    isBowling: true,
    role: '弹射撞击',
    desc: '向右高速滚动，一击撞飞路障与普通僵尸，并斜向反弹继续连击！'
  },
  bowling_explode: {
    id: 'bowling_explode',
    name: '爆炸坚果',
    cost: 0,
    cooldown: 0,
    hp: 9999,
    damage: 1800,
    imageKey: 'plant_wallnut',
    cardBgKey: 'card_purple',
    isBowling: true,
    isExplosive: true,
    role: '范围爆破',
    desc: '通体火红的爆炸坚果！滚到第一只僵尸面前时引发 3×3 爽快大爆炸！'
  }
}

export const ADVENTURE_PLANT_ORDER = [
  'peashooter',
  'sunflower',
  'cherrybomb',
  'wallnut',
  'potatomine',
  'snowpea',
  'chomper',
  'repeater',
  'jalapeno',
  'squash'
]
