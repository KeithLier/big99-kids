// 正版植物大战僵尸冒险模式 1-1 至 1-10 完整 10 关卡编排（8 大主题场景自动切换 · 12 类僵尸渐进难度与终极 Boss 决战）

export const PVZ_LEVELS = [
  {
    id: 1,
    code: '1-1',
    title: '初守前院草坪',
    subtitle: '🏡 美国小镇 · 1 行 9 波，轻松上手豌豆连射横扫小鬼与普通僵尸',
    defaultThemeId: 'town',
    difficultyScale: 1.0,
    difficultyStars: 1,
    difficultyLabel: '入门',
    mode: 'standard',
    activeRows: [2],
    hasShovel: false,
    availablePlants: ['peashooter'],
    unlockPlant: 'sunflower',
    flags: 1,
    waves: [
      { delay: 4.5, spawns: [{ type: 'basic', row: 2 }] },
      { delay: 10.5, spawns: [{ type: 'imp', row: 2 }, { type: 'basic', row: 2, offset: 2.2 }] },
      { delay: 10.5, spawns: [{ type: 'basic', row: 2 }, { type: 'imp', row: 2, offset: 2.0 }] },
      { delay: 11.0, spawns: [{ type: 'basic', row: 2 }, { type: 'basic', row: 2, offset: 2.3 }] },
      { delay: 11.0, spawns: [{ type: 'imp', row: 2 }, { type: 'imp', row: 2, offset: 1.5 }, { type: 'basic', row: 2, offset: 2.8 }] },
      { delay: 11.5, spawns: [{ type: 'basic', row: 2 }, { type: 'basic', row: 2, offset: 1.8 }, { type: 'imp', row: 2, offset: 3.1 }] },
      {
        delay: 11.5,
        spawns: [
          { type: 'basic', row: 2 },
          { type: 'imp', row: 2, offset: 1.3 },
          { type: 'basic', row: 2, offset: 2.5 }
        ]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'basic', row: 2 },
          { type: 'basic', row: 2, offset: 1.5 },
          { type: 'imp', row: 2, offset: 2.6 },
          { type: 'imp', row: 2, offset: 3.6 }
        ]
      },
      {
        delay: 12.5,
        isHugeWave: true,
        isFinal: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 2, offset: 0.7 },
          { type: 'basic', row: 2, offset: 1.5 },
          { type: 'imp', row: 2, offset: 2.2 },
          { type: 'basic', row: 2, offset: 3.0 },
          { type: 'basic', row: 2, offset: 3.8 }
        ]
      }
    ]
  },
  {
    id: 2,
    code: '1-2',
    title: '向日葵与小鬼潮',
    subtitle: '🏡 美国小镇 · 3 行 11 波，向日葵极速产阳迎战三线僵尸大军',
    defaultThemeId: 'town',
    difficultyScale: 1.0,
    difficultyStars: 1,
    difficultyLabel: '轻松',
    mode: 'standard',
    activeRows: [1, 2, 3],
    hasShovel: false,
    availablePlants: ['peashooter', 'sunflower'],
    unlockPlant: 'cherrybomb',
    flags: 1,
    waves: [
      { delay: 5.5, spawns: [{ type: 'basic' }] },
      { delay: 11.0, spawns: [{ type: 'imp' }, { type: 'basic', offset: 2.2 }] },
      { delay: 11.0, spawns: [{ type: 'basic', row: 1 }, { type: 'imp', row: 3, offset: 2.0 }] },
      { delay: 11.0, spawns: [{ type: 'basic' }, { type: 'basic', offset: 2.2 }, { type: 'imp', offset: 3.4 }] },
      {
        delay: 11.5,
        spawns: [{ type: 'basic', row: 2 }, { type: 'imp', row: 1, offset: 1.3 }, { type: 'imp', row: 3, offset: 2.4 }]
      },
      {
        delay: 11.5,
        spawns: [{ type: 'basic', row: 1 }, { type: 'basic', row: 2, offset: 1.6 }, { type: 'basic', row: 3, offset: 3.0 }]
      },
      {
        delay: 12.0,
        spawns: [{ type: 'imp' }, { type: 'basic', offset: 1.2 }, { type: 'imp', offset: 2.2 }, { type: 'basic', offset: 3.3 }]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'basic', row: 1 },
          { type: 'basic', row: 3, offset: 1.2 },
          { type: 'imp', row: 2, offset: 2.1 },
          { type: 'basic', row: 2, offset: 3.2 }
        ]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'imp', row: 1 },
          { type: 'basic', row: 2, offset: 1.0 },
          { type: 'imp', row: 3, offset: 1.8 },
          { type: 'basic', offset: 2.9 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'basic', row: 1 },
          { type: 'basic', row: 2, offset: 1.0 },
          { type: 'basic', row: 3, offset: 2.0 },
          { type: 'imp', row: 1, offset: 2.8 },
          { type: 'imp', row: 3, offset: 3.5 }
        ]
      },
      {
        delay: 13.5,
        isHugeWave: true,
        isFinal: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 1, offset: 0.6 },
          { type: 'imp', row: 3, offset: 0.9 },
          { type: 'basic', row: 1, offset: 1.5 },
          { type: 'basic', row: 2, offset: 1.9 },
          { type: 'basic', row: 3, offset: 2.4 },
          { type: 'imp', row: 2, offset: 3.0 },
          { type: 'basic', row: 1, offset: 3.5 },
          { type: 'basic', row: 3, offset: 4.0 }
        ]
      }
    ]
  },
  {
    id: 3,
    code: '1-3',
    title: '城市公路警戒线',
    subtitle: '🛣️ 城市公路 · 3 行 12 波，路障与读报大叔结伴而来，樱桃炸弹爽快清场',
    defaultThemeId: 'street',
    difficultyScale: 1.0,
    difficultyStars: 2,
    difficultyLabel: '适中',
    mode: 'standard',
    activeRows: [1, 2, 3],
    hasShovel: false,
    availablePlants: ['peashooter', 'sunflower', 'cherrybomb'],
    unlockPlant: 'wallnut',
    flags: 1,
    waves: [
      { delay: 5.5, spawns: [{ type: 'basic' }] },
      { delay: 11.0, spawns: [{ type: 'imp' }, { type: 'basic', offset: 2.3 }] },
      { delay: 11.0, spawns: [{ type: 'basic', row: 1 }, { type: 'basic', row: 3, offset: 2.2 }] },
      { delay: 11.5, spawns: [{ type: 'newspaper', row: 2 }, { type: 'imp', row: 1, offset: 2.2 }] },
      { delay: 11.5, spawns: [{ type: 'conehead', row: 2 }, { type: 'basic', row: 3, offset: 2.4 }] },
      {
        delay: 12.0,
        spawns: [{ type: 'basic', row: 1 }, { type: 'imp', row: 2, offset: 1.3 }, { type: 'newspaper', row: 3, offset: 2.5 }]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'conehead', row: 1 },
          { type: 'basic', row: 2, offset: 1.5 },
          { type: 'imp', row: 3, offset: 2.4 },
          { type: 'basic', row: 3, offset: 3.4 }
        ]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'newspaper', row: 1 },
          { type: 'basic', row: 2, offset: 1.3 },
          { type: 'conehead', row: 3, offset: 2.4 },
          { type: 'imp', row: 2, offset: 3.3 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'imp', row: 1 },
          { type: 'imp', row: 2, offset: 0.9 },
          { type: 'imp', row: 3, offset: 1.7 },
          { type: 'conehead', row: 2, offset: 2.7 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'conehead', row: 1 },
          { type: 'newspaper', row: 2, offset: 1.4 },
          { type: 'basic', row: 3, offset: 2.3 },
          { type: 'basic', row: 1, offset: 3.3 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'basic', row: 1 },
          { type: 'conehead', row: 2, offset: 1.1 },
          { type: 'newspaper', row: 3, offset: 2.1 },
          { type: 'imp', row: 1, offset: 2.9 },
          { type: 'basic', row: 2, offset: 3.7 }
        ]
      },
      {
        delay: 13.5,
        isHugeWave: true,
        isFinal: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 1, offset: 0.6 },
          { type: 'imp', row: 3, offset: 0.9 },
          { type: 'conehead', row: 1, offset: 1.4 },
          { type: 'conehead', row: 3, offset: 1.9 },
          { type: 'newspaper', row: 2, offset: 2.4 },
          { type: 'basic', row: 1, offset: 3.0 },
          { type: 'basic', row: 3, offset: 3.4 },
          { type: 'basic', row: 2, offset: 4.0 },
          { type: 'imp', row: 2, offset: 4.5 }
        ]
      }
    ]
  },
  {
    id: 4,
    code: '1-4',
    title: '月夜星光五线战',
    subtitle: '🌙 月夜草坪 · 5 行 14 波双旗帜，坚果墙与铁铲齐上阵守卫五线草坪',
    defaultThemeId: 'night',
    difficultyScale: 1.05,
    difficultyStars: 2,
    difficultyLabel: '进阶',
    mode: 'standard',
    activeRows: [0, 1, 2, 3, 4],
    hasShovel: true,
    availablePlants: ['peashooter', 'sunflower', 'cherrybomb', 'wallnut'],
    unlockPlant: 'potatomine',
    flags: 2,
    waves: [
      { delay: 5.5, spawns: [{ type: 'basic' }] },
      { delay: 11.0, spawns: [{ type: 'imp' }, { type: 'basic', offset: 2.2 }] },
      { delay: 11.0, spawns: [{ type: 'basic', row: 0 }, { type: 'basic', row: 4, offset: 1.8 }, { type: 'imp', row: 2, offset: 3.0 }] },
      { delay: 11.5, spawns: [{ type: 'newspaper', row: 2 }, { type: 'basic', row: 1, offset: 1.8 }, { type: 'imp', row: 3, offset: 3.0 }] },
      {
        delay: 11.5,
        spawns: [{ type: 'conehead', row: 1 }, { type: 'basic', row: 3, offset: 1.4 }, { type: 'imp', row: 0, offset: 2.4 }, { type: 'basic', row: 4, offset: 3.4 }]
      },
      {
        delay: 12.0,
        spawns: [{ type: 'newspaper', row: 0 }, { type: 'conehead', row: 2, offset: 1.4 }, { type: 'imp', row: 4, offset: 2.2 }, { type: 'basic', row: 1, offset: 3.2 }]
      },
      {
        delay: 13.0,
        isHugeWave: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.6 },
          { type: 'imp', row: 4, offset: 0.9 },
          { type: 'conehead', row: 1, offset: 1.3 },
          { type: 'conehead', row: 3, offset: 1.8 },
          { type: 'newspaper', row: 2, offset: 2.3 },
          { type: 'basic', row: 0, offset: 2.9 },
          { type: 'basic', row: 4, offset: 3.3 },
          { type: 'basic', row: 2, offset: 3.9 }
        ]
      },
      {
        delay: 12.5,
        spawns: [{ type: 'conehead' }, { type: 'imp', offset: 1.1 }, { type: 'basic', offset: 2.1 }, { type: 'newspaper', offset: 3.2 }]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'basic', row: 0 },
          { type: 'conehead', row: 2, offset: 1.2 },
          { type: 'basic', row: 4, offset: 2.1 },
          { type: 'imp', row: 1, offset: 2.9 },
          { type: 'imp', row: 3, offset: 3.4 }
        ]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'newspaper', row: 1 },
          { type: 'newspaper', row: 3, offset: 1.3 },
          { type: 'basic', row: 0, offset: 2.1 },
          { type: 'basic', row: 4, offset: 2.8 },
          { type: 'conehead', row: 2, offset: 3.6 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'conehead', row: 0 },
          { type: 'conehead', row: 4, offset: 1.4 },
          { type: 'imp', row: 1, offset: 2.0 },
          { type: 'imp', row: 2, offset: 2.6 },
          { type: 'basic', row: 3, offset: 3.3 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'basic', row: 1 },
          { type: 'conehead', row: 2, offset: 1.0 },
          { type: 'newspaper', row: 3, offset: 1.9 },
          { type: 'basic', row: 0, offset: 2.7 },
          { type: 'imp', row: 4, offset: 3.3 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'conehead', row: 0 },
          { type: 'newspaper', row: 1, offset: 0.9 },
          { type: 'conehead', row: 3, offset: 1.7 },
          { type: 'basic', row: 2, offset: 2.4 },
          { type: 'imp', row: 4, offset: 3.0 },
          { type: 'basic', row: 4, offset: 3.7 }
        ]
      },
      {
        delay: 13.5,
        isHugeWave: true,
        isFinal: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.5 },
          { type: 'imp', row: 1, offset: 0.8 },
          { type: 'imp', row: 3, offset: 1.1 },
          { type: 'imp', row: 4, offset: 1.4 },
          { type: 'conehead', row: 0, offset: 1.8 },
          { type: 'conehead', row: 4, offset: 2.2 },
          { type: 'newspaper', row: 1, offset: 2.6 },
          { type: 'newspaper', row: 3, offset: 3.0 },
          { type: 'conehead', row: 2, offset: 3.5 },
          { type: 'basic', row: 1, offset: 4.0 },
          { type: 'basic', row: 3, offset: 4.4 }
        ]
      }
    ]
  },
  {
    id: 5,
    code: '1-5',
    title: '落日坚果保龄球',
    subtitle: '🌇 金秋落日 · 15 波僵尸群！保龄与爆炸坚果连环全垒打，末波迎战黑铁骑士',
    defaultThemeId: 'sunset',
    difficultyScale: 1.08,
    difficultyStars: 2,
    difficultyLabel: '趣味',
    mode: 'bowling',
    activeRows: [0, 1, 2, 3, 4],
    hasShovel: false,
    availablePlants: ['bowling_nut', 'bowling_explode'],
    conveyorPool: [
      { id: 'bowling_nut', weight: 72 },
      { id: 'bowling_explode', weight: 28 }
    ],
    conveyorInterval: 1.9,
    unlockPlant: 'snowpea',
    flags: 2,
    waves: [
      { delay: 3.0, spawns: [{ type: 'basic', row: 2 }, { type: 'imp', row: 1, offset: 1.2 }, { type: 'imp', row: 3, offset: 2.0 }] },
      { delay: 6.5, spawns: [{ type: 'basic', row: 0 }, { type: 'basic', row: 2, offset: 0.9 }, { type: 'basic', row: 4, offset: 1.8 }, { type: 'imp', row: 1, offset: 2.4 }] },
      { delay: 7.0, spawns: [{ type: 'conehead', row: 2 }, { type: 'basic', row: 1, offset: 0.9 }, { type: 'basic', row: 3, offset: 1.6 }, { type: 'imp', row: 0, offset: 2.3 }] },
      { delay: 7.5, spawns: [{ type: 'newspaper', row: 0 }, { type: 'conehead', row: 2, offset: 0.8 }, { type: 'newspaper', row: 4, offset: 1.6 }, { type: 'basic', row: 1, offset: 2.2 }, { type: 'basic', row: 3, offset: 2.7 }] },
      {
        delay: 7.5,
        spawns: [
          { type: 'imp', row: 0 },
          { type: 'imp', row: 1, offset: 0.5 },
          { type: 'imp', row: 2, offset: 1.0 },
          { type: 'imp', row: 3, offset: 1.5 },
          { type: 'imp', row: 4, offset: 2.0 },
          { type: 'conehead', row: 2, offset: 2.6 }
        ]
      },
      {
        delay: 8.0,
        spawns: [
          { type: 'conehead', row: 1 },
          { type: 'conehead', row: 3, offset: 0.9 },
          { type: 'basic', row: 0, offset: 1.5 },
          { type: 'basic', row: 2, offset: 2.0 },
          { type: 'basic', row: 4, offset: 2.5 }
        ]
      },
      {
        delay: 9.0,
        isHugeWave: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.4 },
          { type: 'imp', row: 4, offset: 0.7 },
          { type: 'conehead', row: 1, offset: 1.0 },
          { type: 'conehead', row: 3, offset: 1.3 },
          { type: 'newspaper', row: 2, offset: 1.7 },
          { type: 'basic', row: 0, offset: 2.1 },
          { type: 'basic', row: 4, offset: 2.4 },
          { type: 'conehead', row: 2, offset: 2.9 },
          { type: 'imp', row: 1, offset: 3.2 },
          { type: 'imp', row: 3, offset: 3.5 }
        ]
      },
      {
        delay: 8.5,
        spawns: [
          { type: 'screendoor', row: 2 },
          { type: 'basic', row: 0, offset: 0.8 },
          { type: 'basic', row: 4, offset: 1.3 },
          { type: 'conehead', row: 1, offset: 2.0 },
          { type: 'imp', row: 3, offset: 2.6 }
        ]
      },
      {
        delay: 8.0,
        spawns: [
          { type: 'conehead', row: 0 },
          { type: 'newspaper', row: 1, offset: 0.7 },
          { type: 'conehead', row: 2, offset: 1.4 },
          { type: 'newspaper', row: 3, offset: 2.0 },
          { type: 'conehead', row: 4, offset: 2.6 }
        ]
      },
      {
        delay: 8.5,
        spawns: [
          { type: 'screendoor', row: 1 },
          { type: 'screendoor', row: 3, offset: 1.0 },
          { type: 'basic', row: 0, offset: 1.6 },
          { type: 'basic', row: 2, offset: 2.1 },
          { type: 'basic', row: 4, offset: 2.6 }
        ]
      },
      {
        delay: 8.5,
        spawns: [
          { type: 'imp', row: 0 },
          { type: 'imp', row: 2, offset: 0.5 },
          { type: 'imp', row: 4, offset: 1.0 },
          { type: 'conehead', row: 1, offset: 1.5 },
          { type: 'conehead', row: 3, offset: 2.0 },
          { type: 'basic', row: 2, offset: 2.7 }
        ]
      },
      {
        delay: 8.5,
        spawns: [
          { type: 'buckethead', row: 2 },
          { type: 'conehead', row: 0, offset: 0.8 },
          { type: 'conehead', row: 4, offset: 1.4 },
          { type: 'basic', row: 1, offset: 2.0 },
          { type: 'basic', row: 3, offset: 2.5 }
        ]
      },
      {
        delay: 8.5,
        spawns: [
          { type: 'conehead', row: 0 },
          { type: 'screendoor', row: 2, offset: 0.8 },
          { type: 'conehead', row: 4, offset: 1.6 },
          { type: 'newspaper', row: 1, offset: 2.2 },
          { type: 'newspaper', row: 3, offset: 2.7 },
          { type: 'imp', row: 2, offset: 3.2 }
        ]
      },
      {
        delay: 8.5,
        spawns: [
          { type: 'knight', row: 1 },
          { type: 'screendoor', row: 3, offset: 0.9 },
          { type: 'conehead', row: 0, offset: 1.6 },
          { type: 'conehead', row: 4, offset: 2.2 },
          { type: 'imp', row: 2, offset: 2.8 },
          { type: 'basic', row: 2, offset: 3.3 }
        ]
      },
      {
        delay: 9.5,
        isHugeWave: true,
        isFinal: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'knight', row: 2, offset: 0.5 },
          { type: 'imp', row: 0, offset: 0.8 },
          { type: 'imp', row: 4, offset: 1.1 },
          { type: 'screendoor', row: 1, offset: 1.5 },
          { type: 'screendoor', row: 3, offset: 1.9 },
          { type: 'buckethead', row: 0, offset: 2.3 },
          { type: 'conehead', row: 4, offset: 2.6 },
          { type: 'newspaper', row: 2, offset: 3.0 },
          { type: 'basic', row: 1, offset: 3.4 },
          { type: 'basic', row: 3, offset: 3.7 },
          { type: 'imp', row: 0, offset: 4.1 },
          { type: 'imp', row: 4, offset: 4.4 }
        ]
      }
    ]
  },
  {
    id: 6,
    code: '1-6',
    title: '埃及金字塔撑杆跳',
    subtitle: '🏜️ 神秘埃及 · 5 行 15 波双旗帜，寒冰减速配土豆雷拦截撑杆跳与铁门先锋',
    defaultThemeId: 'egypt',
    difficultyScale: 1.12,
    difficultyStars: 3,
    difficultyLabel: '挑战',
    mode: 'standard',
    activeRows: [0, 1, 2, 3, 4],
    hasShovel: true,
    availablePlants: ['peashooter', 'sunflower', 'cherrybomb', 'wallnut', 'potatomine', 'snowpea'],
    unlockPlant: 'chomper',
    flags: 2,
    waves: [
      { delay: 5.5, spawns: [{ type: 'basic' }] },
      { delay: 11.0, spawns: [{ type: 'imp' }, { type: 'basic', offset: 2.2 }] },
      { delay: 11.0, spawns: [{ type: 'basic', row: 1 }, { type: 'newspaper', row: 3, offset: 2.0 }, { type: 'imp', row: 2, offset: 3.1 }] },
      { delay: 11.5, spawns: [{ type: 'conehead', row: 2 }, { type: 'basic', row: 0, offset: 1.7 }, { type: 'basic', row: 4, offset: 2.8 }] },
      { delay: 11.5, spawns: [{ type: 'polevaulter', row: 2 }, { type: 'imp', row: 1, offset: 1.8 }, { type: 'basic', row: 3, offset: 2.9 }] },
      { delay: 12.0, spawns: [{ type: 'conehead', row: 0 }, { type: 'polevaulter', row: 4, offset: 1.8 }, { type: 'basic', row: 2, offset: 2.9 }, { type: 'imp', row: 1, offset: 3.6 }] },
      {
        delay: 12.0,
        spawns: [{ type: 'newspaper', row: 1 }, { type: 'polevaulter', row: 3, offset: 1.4 }, { type: 'conehead', row: 2, offset: 2.4 }, { type: 'imp', row: 0, offset: 3.2 }]
      },
      {
        delay: 13.0,
        isHugeWave: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.5 },
          { type: 'imp', row: 4, offset: 0.8 },
          { type: 'polevaulter', row: 1, offset: 1.2 },
          { type: 'polevaulter', row: 3, offset: 1.7 },
          { type: 'conehead', row: 0, offset: 2.2 },
          { type: 'conehead', row: 4, offset: 2.6 },
          { type: 'newspaper', row: 2, offset: 3.1 },
          { type: 'basic', row: 1, offset: 3.6 },
          { type: 'basic', row: 3, offset: 4.0 }
        ]
      },
      {
        delay: 12.5,
        spawns: [{ type: 'conehead' }, { type: 'polevaulter', offset: 1.6 }, { type: 'imp', offset: 2.5 }, { type: 'basic', offset: 3.3 }]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'polevaulter', row: 0 },
          { type: 'newspaper', row: 2, offset: 1.2 },
          { type: 'polevaulter', row: 4, offset: 2.0 },
          { type: 'basic', row: 1, offset: 2.8 },
          { type: 'imp', row: 3, offset: 3.4 }
        ]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'conehead', row: 1 },
          { type: 'conehead', row: 3, offset: 1.2 },
          { type: 'polevaulter', row: 2, offset: 2.1 },
          { type: 'imp', row: 0, offset: 2.8 },
          { type: 'basic', row: 4, offset: 3.5 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'newspaper', row: 0 },
          { type: 'polevaulter', row: 2, offset: 1.1 },
          { type: 'conehead', row: 4, offset: 1.9 },
          { type: 'basic', row: 1, offset: 2.6 },
          { type: 'imp', row: 3, offset: 3.2 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'imp', row: 0 },
          { type: 'imp', row: 2, offset: 0.7 },
          { type: 'imp', row: 4, offset: 1.4 },
          { type: 'polevaulter', row: 1, offset: 2.0 },
          { type: 'screendoor', row: 3, offset: 2.8 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'conehead', row: 0 },
          { type: 'polevaulter', row: 1, offset: 0.9 },
          { type: 'screendoor', row: 2, offset: 1.7 },
          { type: 'polevaulter', row: 3, offset: 2.4 },
          { type: 'conehead', row: 4, offset: 3.1 },
          { type: 'basic', row: 2, offset: 3.8 }
        ]
      },
      {
        delay: 13.5,
        isHugeWave: true,
        isFinal: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.5 },
          { type: 'imp', row: 2, offset: 0.8 },
          { type: 'imp', row: 4, offset: 1.1 },
          { type: 'polevaulter', row: 0, offset: 1.5 },
          { type: 'polevaulter', row: 4, offset: 1.9 },
          { type: 'buckethead', row: 2, offset: 2.3 },
          { type: 'screendoor', row: 1, offset: 2.7 },
          { type: 'conehead', row: 3, offset: 3.1 },
          { type: 'newspaper', row: 2, offset: 3.5 },
          { type: 'conehead', row: 0, offset: 3.9 },
          { type: 'conehead', row: 4, offset: 4.3 },
          { type: 'basic', row: 1, offset: 4.7 },
          { type: 'basic', row: 3, offset: 5.0 }
        ]
      }
    ]
  },
  {
    id: 7,
    code: '1-7',
    title: '阿拉伯大漠铁骑阵',
    subtitle: '🕌 阿拉伯大漠 · 5 行 16 波 2 大波，高难重甲【黑铁骑士】登场，大嘴花一口破阵！',
    defaultThemeId: 'arabia',
    difficultyScale: 1.18,
    difficultyStars: 3,
    difficultyLabel: '攻坚',
    mode: 'standard',
    activeRows: [0, 1, 2, 3, 4],
    hasShovel: true,
    availablePlants: ['peashooter', 'sunflower', 'cherrybomb', 'wallnut', 'potatomine', 'snowpea', 'chomper'],
    unlockPlant: 'repeater',
    flags: 2,
    waves: [
      { delay: 5.5, spawns: [{ type: 'basic' }, { type: 'imp', offset: 2.0 }] },
      { delay: 11.0, spawns: [{ type: 'basic' }, { type: 'basic', offset: 2.0 }, { type: 'imp', offset: 3.1 }] },
      { delay: 11.0, spawns: [{ type: 'conehead', row: 1 }, { type: 'newspaper', row: 3, offset: 1.9 }, { type: 'imp', row: 2, offset: 3.0 }] },
      { delay: 11.5, spawns: [{ type: 'screendoor', row: 2 }, { type: 'basic', row: 0, offset: 1.6 }, { type: 'basic', row: 4, offset: 2.6 }] },
      {
        delay: 12.0,
        spawns: [{ type: 'polevaulter', row: 1 }, { type: 'conehead', row: 3, offset: 1.5 }, { type: 'basic', row: 2, offset: 2.5 }, { type: 'imp', row: 0, offset: 3.3 }]
      },
      {
        delay: 12.0,
        spawns: [{ type: 'screendoor', row: 0 }, { type: 'newspaper', row: 2, offset: 1.4 }, { type: 'conehead', row: 4, offset: 2.4 }, { type: 'imp', row: 1, offset: 3.1 }]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'conehead', row: 2 },
          { type: 'polevaulter', row: 1, offset: 1.1 },
          { type: 'screendoor', row: 3, offset: 2.0 },
          { type: 'basic', row: 0, offset: 2.8 },
          { type: 'imp', row: 4, offset: 3.4 }
        ]
      },
      {
        delay: 13.0,
        isHugeWave: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.5 },
          { type: 'imp', row: 4, offset: 0.8 },
          { type: 'screendoor', row: 1, offset: 1.2 },
          { type: 'screendoor', row: 3, offset: 1.7 },
          { type: 'polevaulter', row: 2, offset: 2.2 },
          { type: 'conehead', row: 0, offset: 2.7 },
          { type: 'conehead', row: 4, offset: 3.1 },
          { type: 'newspaper', row: 2, offset: 3.6 },
          { type: 'basic', row: 1, offset: 4.1 },
          { type: 'basic', row: 3, offset: 4.4 }
        ]
      },
      {
        delay: 12.5,
        spawns: [{ type: 'screendoor' }, { type: 'polevaulter', offset: 1.5 }, { type: 'imp', offset: 2.3 }, { type: 'basic', offset: 3.1 }]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'conehead', row: 0 },
          { type: 'screendoor', row: 2, offset: 1.2 },
          { type: 'newspaper', row: 4, offset: 2.1 },
          { type: 'imp', row: 1, offset: 2.8 },
          { type: 'basic', row: 3, offset: 3.4 }
        ]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'polevaulter', row: 1 },
          { type: 'polevaulter', row: 3, offset: 1.2 },
          { type: 'screendoor', row: 2, offset: 2.0 },
          { type: 'basic', row: 0, offset: 2.8 },
          { type: 'imp', row: 4, offset: 3.3 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'imp', row: 0 },
          { type: 'imp', row: 1, offset: 0.6 },
          { type: 'imp', row: 3, offset: 1.2 },
          { type: 'knight', row: 2, offset: 1.8 },
          { type: 'conehead', row: 4, offset: 2.6 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'newspaper', row: 0 },
          { type: 'screendoor', row: 1, offset: 1.0 },
          { type: 'buckethead', row: 3, offset: 1.8 },
          { type: 'polevaulter', row: 4, offset: 2.6 },
          { type: 'basic', row: 2, offset: 3.3 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'screendoor', row: 0 },
          { type: 'polevaulter', row: 2, offset: 1.0 },
          { type: 'screendoor', row: 4, offset: 1.9 },
          { type: 'newspaper', row: 1, offset: 2.7 },
          { type: 'basic', row: 3, offset: 3.3 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'conehead', row: 1 },
          { type: 'knight', row: 2, offset: 0.9 },
          { type: 'conehead', row: 3, offset: 1.7 },
          { type: 'polevaulter', row: 0, offset: 2.4 },
          { type: 'imp', row: 4, offset: 3.0 },
          { type: 'basic', row: 4, offset: 3.6 }
        ]
      },
      {
        delay: 13.5,
        isHugeWave: true,
        isFinal: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.4 },
          { type: 'imp', row: 1, offset: 0.7 },
          { type: 'imp', row: 3, offset: 1.0 },
          { type: 'imp', row: 4, offset: 1.3 },
          { type: 'knight', row: 2, offset: 1.6 },
          { type: 'screendoor', row: 1, offset: 2.0 },
          { type: 'screendoor', row: 3, offset: 2.4 },
          { type: 'polevaulter', row: 0, offset: 2.8 },
          { type: 'polevaulter', row: 4, offset: 3.2 },
          { type: 'buckethead', row: 1, offset: 3.6 },
          { type: 'newspaper', row: 3, offset: 4.1 },
          { type: 'basic', row: 2, offset: 4.6 }
        ]
      }
    ]
  },
  {
    id: 8,
    code: '1-8',
    title: '海盗港湾魔盒精英',
    subtitle: '🏴‍☠️ 海盗港湾 · 5 行 18 波 2 大波，【小丑魔盒】与【黑铁骑士】联合突袭甲板！',
    defaultThemeId: 'pirate',
    difficultyScale: 1.24,
    difficultyStars: 4,
    difficultyLabel: '精英',
    mode: 'standard',
    activeRows: [0, 1, 2, 3, 4],
    hasShovel: true,
    availablePlants: ['peashooter', 'sunflower', 'cherrybomb', 'wallnut', 'potatomine', 'snowpea', 'chomper', 'repeater'],
    unlockPlant: 'jalapeno',
    flags: 2,
    waves: [
      { delay: 5.5, spawns: [{ type: 'basic' }, { type: 'imp', offset: 1.8 }] },
      { delay: 11.0, spawns: [{ type: 'imp' }, { type: 'basic', offset: 1.6 }, { type: 'basic', offset: 2.8 }] },
      { delay: 11.0, spawns: [{ type: 'conehead', row: 1 }, { type: 'newspaper', row: 3, offset: 1.8 }, { type: 'imp', row: 2, offset: 2.9 }] },
      { delay: 11.5, spawns: [{ type: 'screendoor', row: 2 }, { type: 'polevaulter', row: 0, offset: 1.7 }, { type: 'basic', row: 4, offset: 2.8 }] },
      { delay: 11.5, spawns: [{ type: 'buckethead', row: 2 }, { type: 'imp', row: 1, offset: 1.5 }, { type: 'imp', row: 3, offset: 2.3 }] },
      {
        delay: 12.0,
        spawns: [{ type: 'conehead', row: 0 }, { type: 'screendoor', row: 3, offset: 1.4 }, { type: 'basic', row: 1, offset: 2.4 }, { type: 'basic', row: 4, offset: 3.2 }]
      },
      {
        delay: 12.0,
        spawns: [{ type: 'buckethead', row: 1 }, { type: 'newspaper', row: 3, offset: 1.4 }, { type: 'imp', row: 0, offset: 2.2 }, { type: 'basic', row: 4, offset: 3.0 }]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'polevaulter', row: 1 },
          { type: 'conehead', row: 3, offset: 1.1 },
          { type: 'screendoor', row: 0, offset: 2.0 },
          { type: 'imp', row: 2, offset: 2.7 },
          { type: 'basic', row: 4, offset: 3.4 }
        ]
      },
      {
        delay: 13.0,
        isHugeWave: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.4 },
          { type: 'imp', row: 4, offset: 0.7 },
          { type: 'buckethead', row: 2, offset: 1.1 },
          { type: 'screendoor', row: 1, offset: 1.6 },
          { type: 'conehead', row: 3, offset: 2.0 },
          { type: 'polevaulter', row: 0, offset: 2.5 },
          { type: 'newspaper', row: 4, offset: 2.9 },
          { type: 'basic', row: 1, offset: 3.4 },
          { type: 'basic', row: 3, offset: 3.8 },
          { type: 'imp', row: 2, offset: 4.2 }
        ]
      },
      {
        delay: 12.5,
        spawns: [{ type: 'buckethead' }, { type: 'polevaulter', offset: 1.6 }, { type: 'imp', offset: 2.4 }, { type: 'basic', offset: 3.2 }]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'jackbox', row: 0 },
          { type: 'buckethead', row: 3, offset: 1.2 },
          { type: 'newspaper', row: 1, offset: 2.1 },
          { type: 'imp', row: 2, offset: 2.8 },
          { type: 'basic', row: 4, offset: 3.4 }
        ]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'screendoor', row: 1 },
          { type: 'conehead', row: 2, offset: 1.1 },
          { type: 'polevaulter', row: 4, offset: 2.0 },
          { type: 'basic', row: 0, offset: 2.8 },
          { type: 'imp', row: 3, offset: 3.4 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'knight', row: 0 },
          { type: 'screendoor', row: 4, offset: 1.4 },
          { type: 'conehead', row: 2, offset: 2.2 },
          { type: 'imp', row: 1, offset: 2.9 },
          { type: 'imp', row: 3, offset: 3.4 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'polevaulter', row: 1 },
          { type: 'polevaulter', row: 3, offset: 1.0 },
          { type: 'jackbox', row: 2, offset: 1.8 },
          { type: 'newspaper', row: 0, offset: 2.6 },
          { type: 'basic', row: 4, offset: 3.3 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'buckethead', row: 3 },
          { type: 'screendoor', row: 1, offset: 1.0 },
          { type: 'conehead', row: 4, offset: 1.8 },
          { type: 'imp', row: 0, offset: 2.4 },
          { type: 'basic', row: 2, offset: 3.1 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'knight', row: 1 },
          { type: 'buckethead', row: 3, offset: 1.4 },
          { type: 'polevaulter', row: 2, offset: 2.2 },
          { type: 'conehead', row: 0, offset: 2.9 },
          { type: 'imp', row: 4, offset: 3.5 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'jackbox', row: 2 },
          { type: 'polevaulter', row: 0, offset: 0.9 },
          { type: 'polevaulter', row: 4, offset: 1.6 },
          { type: 'conehead', row: 1, offset: 2.3 },
          { type: 'newspaper', row: 3, offset: 3.0 },
          { type: 'imp', row: 2, offset: 3.6 }
        ]
      },
      {
        delay: 13.5,
        isHugeWave: true,
        isFinal: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.4 },
          { type: 'imp', row: 1, offset: 0.7 },
          { type: 'imp', row: 3, offset: 1.0 },
          { type: 'imp', row: 4, offset: 1.3 },
          { type: 'knight', row: 1, offset: 1.7 },
          { type: 'knight', row: 3, offset: 2.1 },
          { type: 'jackbox', row: 2, offset: 2.5 },
          { type: 'buckethead', row: 0, offset: 3.0 },
          { type: 'buckethead', row: 4, offset: 3.4 },
          { type: 'polevaulter', row: 0, offset: 3.9 },
          { type: 'polevaulter', row: 4, offset: 4.3 },
          { type: 'newspaper', row: 2, offset: 4.7 },
          { type: 'basic', row: 1, offset: 5.1 }
        ]
      }
    ]
  },
  {
    id: 9,
    code: '1-9',
    title: '狂野西部巨人初现',
    subtitle: '🤠 狂野西部 · 5 行 20 波 3 大波，精英齐聚且末波【伽刚特尔巨人 BOSS】震撼登场！',
    defaultThemeId: 'west',
    difficultyScale: 1.3,
    difficultyStars: 4,
    difficultyLabel: '高难',
    mode: 'standard',
    activeRows: [0, 1, 2, 3, 4],
    hasShovel: true,
    availablePlants: ['peashooter', 'sunflower', 'cherrybomb', 'wallnut', 'potatomine', 'snowpea', 'chomper', 'repeater', 'jalapeno'],
    unlockPlant: 'squash',
    flags: 3,
    waves: [
      { delay: 5.5, spawns: [{ type: 'basic' }, { type: 'imp', offset: 1.8 }] },
      { delay: 11.0, spawns: [{ type: 'imp' }, { type: 'basic', offset: 1.5 }, { type: 'basic', offset: 2.6 }] },
      { delay: 11.0, spawns: [{ type: 'conehead', row: 1 }, { type: 'newspaper', row: 3, offset: 1.7 }, { type: 'imp', row: 2, offset: 2.8 }] },
      { delay: 11.5, spawns: [{ type: 'screendoor', row: 2 }, { type: 'polevaulter', row: 4, offset: 1.7 }, { type: 'basic', row: 0, offset: 2.7 }] },
      {
        delay: 11.5,
        spawns: [{ type: 'buckethead', row: 2 }, { type: 'basic', row: 1, offset: 1.3 }, { type: 'imp', row: 3, offset: 2.2 }, { type: 'basic', row: 0, offset: 3.1 }]
      },
      {
        delay: 12.0,
        spawns: [{ type: 'conehead', row: 0 }, { type: 'polevaulter', row: 4, offset: 1.3 }, { type: 'screendoor', row: 2, offset: 2.2 }, { type: 'imp', row: 1, offset: 3.0 }]
      },
      {
        delay: 13.0,
        isHugeWave: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.4 },
          { type: 'imp', row: 2, offset: 0.7 },
          { type: 'imp', row: 4, offset: 1.0 },
          { type: 'buckethead', row: 1, offset: 1.4 },
          { type: 'screendoor', row: 3, offset: 1.9 },
          { type: 'conehead', row: 0, offset: 2.4 },
          { type: 'conehead', row: 4, offset: 2.8 },
          { type: 'polevaulter', row: 2, offset: 3.3 },
          { type: 'newspaper', row: 1, offset: 3.8 },
          { type: 'basic', row: 3, offset: 4.2 }
        ]
      },
      {
        delay: 12.5,
        spawns: [{ type: 'buckethead' }, { type: 'polevaulter', offset: 1.5 }, { type: 'newspaper', offset: 2.4 }, { type: 'imp', offset: 3.2 }]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'conehead', row: 1 },
          { type: 'buckethead', row: 3, offset: 1.1 },
          { type: 'polevaulter', row: 0, offset: 2.0 },
          { type: 'basic', row: 4, offset: 2.8 },
          { type: 'imp', row: 2, offset: 3.4 }
        ]
      },
      {
        delay: 12.0,
        spawns: [
          { type: 'screendoor', row: 0 },
          { type: 'conehead', row: 2, offset: 1.1 },
          { type: 'screendoor', row: 4, offset: 1.9 },
          { type: 'polevaulter', row: 1, offset: 2.7 },
          { type: 'imp', row: 3, offset: 3.3 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'knight', row: 1 },
          { type: 'buckethead', row: 4, offset: 1.3 },
          { type: 'jackbox', row: 2, offset: 2.1 },
          { type: 'conehead', row: 3, offset: 2.9 },
          { type: 'imp', row: 0, offset: 3.5 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'imp', row: 0 },
          { type: 'imp', row: 1, offset: 0.5 },
          { type: 'imp', row: 3, offset: 1.0 },
          { type: 'polevaulter', row: 2, offset: 1.6 },
          { type: 'buckethead', row: 3, offset: 2.3 },
          { type: 'conehead', row: 4, offset: 3.1 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'football', row: 2 },
          { type: 'screendoor', row: 0, offset: 0.9 },
          { type: 'conehead', row: 4, offset: 1.7 },
          { type: 'polevaulter', row: 3, offset: 2.5 },
          { type: 'newspaper', row: 1, offset: 3.2 }
        ]
      },
      {
        delay: 13.5,
        isHugeWave: true,
        spawns: [
          { type: 'flag', row: 1 },
          { type: 'imp', row: 0, offset: 0.4 },
          { type: 'imp', row: 2, offset: 0.7 },
          { type: 'imp', row: 4, offset: 1.0 },
          { type: 'knight', row: 2, offset: 1.4 },
          { type: 'football', row: 0, offset: 1.9 },
          { type: 'jackbox', row: 4, offset: 2.4 },
          { type: 'polevaulter', row: 1, offset: 2.9 },
          { type: 'polevaulter', row: 3, offset: 3.3 },
          { type: 'buckethead', row: 3, offset: 3.8 },
          { type: 'newspaper', row: 2, offset: 4.3 },
          { type: 'basic', row: 0, offset: 4.7 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'knight', row: 1 },
          { type: 'polevaulter', row: 3, offset: 1.2 },
          { type: 'screendoor', row: 0, offset: 2.0 },
          { type: 'conehead', row: 4, offset: 2.8 },
          { type: 'imp', row: 2, offset: 3.4 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'buckethead', row: 0 },
          { type: 'jackbox', row: 2, offset: 1.2 },
          { type: 'polevaulter', row: 4, offset: 2.0 },
          { type: 'newspaper', row: 1, offset: 2.8 },
          { type: 'imp', row: 3, offset: 3.4 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'polevaulter', row: 1 },
          { type: 'polevaulter', row: 3, offset: 0.9 },
          { type: 'football', row: 4, offset: 1.7 },
          { type: 'screendoor', row: 2, offset: 2.5 },
          { type: 'conehead', row: 0, offset: 3.2 },
          { type: 'imp', row: 2, offset: 3.7 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'knight', row: 1 },
          { type: 'buckethead', row: 3, offset: 1.1 },
          { type: 'jackbox', row: 0, offset: 1.9 },
          { type: 'conehead', row: 4, offset: 2.5 },
          { type: 'polevaulter', row: 2, offset: 3.1 },
          { type: 'imp', row: 1, offset: 3.6 }
        ]
      },
      {
        delay: 12.5,
        spawns: [
          { type: 'screendoor', row: 0 },
          { type: 'knight', row: 2, offset: 1.0 },
          { type: 'football', row: 4, offset: 1.9 },
          { type: 'polevaulter', row: 1, offset: 2.6 },
          { type: 'newspaper', row: 3, offset: 3.2 },
          { type: 'imp', row: 0, offset: 3.7 }
        ]
      },
      {
        delay: 14.0,
        isHugeWave: true,
        isFinal: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'gargantuar', row: 2, offset: 0.6 },
          { type: 'imp', row: 0, offset: 0.8 },
          { type: 'imp', row: 1, offset: 1.1 },
          { type: 'imp', row: 3, offset: 1.4 },
          { type: 'imp', row: 4, offset: 1.7 },
          { type: 'knight', row: 0, offset: 2.1 },
          { type: 'knight', row: 4, offset: 2.5 },
          { type: 'jackbox', row: 1, offset: 2.9 },
          { type: 'buckethead', row: 3, offset: 3.3 },
          { type: 'football', row: 3, offset: 3.8 },
          { type: 'polevaulter', row: 1, offset: 4.2 },
          { type: 'screendoor', row: 0, offset: 4.6 },
          { type: 'conehead', row: 4, offset: 5.0 }
        ]
      }
    ]
  },
  {
    id: 10,
    code: '1-10',
    title: '月夜巨人终极决战',
    subtitle: '🌙 月夜终战 · 22 波 3 大波全 12 类僵尸齐聚！双巨人 BOSS 压阵，全植物传送带终极对决',
    defaultThemeId: 'night',
    difficultyScale: 1.35,
    difficultyStars: 5,
    difficultyLabel: '终极',
    mode: 'conveyor',
    activeRows: [0, 1, 2, 3, 4],
    hasShovel: true,
    availablePlants: ['peashooter', 'cherrybomb', 'wallnut', 'potatomine', 'snowpea', 'chomper', 'repeater', 'jalapeno', 'squash'],
    conveyorPool: [
      { id: 'repeater', weight: 22 },
      { id: 'snowpea', weight: 19 },
      { id: 'peashooter', weight: 7 },
      { id: 'wallnut', weight: 12 },
      { id: 'squash', weight: 12 },
      { id: 'chomper', weight: 7 },
      { id: 'potatomine', weight: 6 },
      { id: 'cherrybomb', weight: 8 },
      { id: 'jalapeno', weight: 7 }
    ],
    conveyorInterval: 1.75,
    unlockPlant: 'trophy',
    flags: 3,
    waves: [
      { delay: 4.0, spawns: [{ type: 'basic', row: 2 }, { type: 'imp', row: 1, offset: 1.2 }, { type: 'imp', row: 3, offset: 2.0 }] },
      { delay: 8.0, spawns: [{ type: 'conehead', row: 3 }, { type: 'basic', row: 0, offset: 1.2 }, { type: 'newspaper', row: 2, offset: 2.2 }] },
      { delay: 9.0, spawns: [{ type: 'conehead', row: 1 }, { type: 'polevaulter', row: 4, offset: 1.4 }, { type: 'basic', row: 2, offset: 2.2 }, { type: 'imp', row: 0, offset: 2.9 }] },
      { delay: 9.5, spawns: [{ type: 'screendoor', row: 2 }, { type: 'conehead', row: 0, offset: 1.3 }, { type: 'newspaper', row: 3, offset: 2.2 }, { type: 'imp', row: 4, offset: 3.0 }] },
      {
        delay: 10.0,
        spawns: [
          { type: 'football', row: 1 },
          { type: 'basic', row: 3, offset: 1.2 },
          { type: 'conehead', row: 4, offset: 2.1 },
          { type: 'imp', row: 0, offset: 2.8 }
        ]
      },
      {
        delay: 10.0,
        spawns: [
          { type: 'buckethead', row: 0 },
          { type: 'polevaulter', row: 2, offset: 1.2 },
          { type: 'screendoor', row: 3, offset: 2.0 },
          { type: 'basic', row: 4, offset: 2.8 },
          { type: 'imp', row: 1, offset: 3.3 }
        ]
      },
      {
        delay: 11.5,
        isHugeWave: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'imp', row: 0, offset: 0.4 },
          { type: 'imp', row: 1, offset: 0.7 },
          { type: 'imp', row: 3, offset: 1.0 },
          { type: 'imp', row: 4, offset: 1.3 },
          { type: 'football', row: 2, offset: 1.6 },
          { type: 'knight', row: 0, offset: 2.1 },
          { type: 'jackbox', row: 4, offset: 2.5 },
          { type: 'polevaulter', row: 1, offset: 3.0 },
          { type: 'conehead', row: 3, offset: 3.4 },
          { type: 'newspaper', row: 2, offset: 3.9 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'knight', row: 0 },
          { type: 'football', row: 3, offset: 1.3 },
          { type: 'polevaulter', row: 1, offset: 2.2 },
          { type: 'imp', row: 4, offset: 2.9 }
        ]
      },
      {
        delay: 10.5,
        spawns: [
          { type: 'buckethead', row: 1 },
          { type: 'jackbox', row: 4, offset: 1.2 },
          { type: 'conehead', row: 2, offset: 2.0 },
          { type: 'newspaper', row: 0, offset: 2.8 },
          { type: 'imp', row: 3, offset: 3.3 }
        ]
      },
      {
        delay: 10.5,
        spawns: [
          { type: 'football', row: 0 },
          { type: 'polevaulter', row: 2, offset: 1.1 },
          { type: 'knight', row: 4, offset: 1.9 },
          { type: 'screendoor', row: 3, offset: 2.7 },
          { type: 'imp', row: 1, offset: 3.3 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'buckethead', row: 2 },
          { type: 'football', row: 4, offset: 1.3 },
          { type: 'jackbox', row: 1, offset: 2.1 },
          { type: 'basic', row: 3, offset: 2.8 },
          { type: 'imp', row: 0, offset: 3.4 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'imp', row: 0 },
          { type: 'imp', row: 2, offset: 0.5 },
          { type: 'imp', row: 4, offset: 1.0 },
          { type: 'knight', row: 1, offset: 1.5 },
          { type: 'buckethead', row: 3, offset: 2.2 },
          { type: 'newspaper', row: 2, offset: 3.0 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'football', row: 1 },
          { type: 'screendoor', row: 3, offset: 1.2 },
          { type: 'jackbox', row: 0, offset: 2.0 },
          { type: 'polevaulter', row: 4, offset: 2.7 },
          { type: 'conehead', row: 2, offset: 3.3 }
        ]
      },
      {
        delay: 12.0,
        isHugeWave: true,
        spawns: [
          { type: 'flag', row: 3 },
          { type: 'gargantuar', row: 2, offset: 0.6 },
          { type: 'imp', row: 0, offset: 0.9 },
          { type: 'imp', row: 4, offset: 1.2 },
          { type: 'football', row: 0, offset: 1.6 },
          { type: 'knight', row: 4, offset: 2.1 },
          { type: 'jackbox', row: 1, offset: 2.6 },
          { type: 'screendoor', row: 3, offset: 3.0 },
          { type: 'polevaulter', row: 3, offset: 3.5 },
          { type: 'buckethead', row: 1, offset: 3.9 },
          { type: 'conehead', row: 0, offset: 4.3 },
          { type: 'newspaper', row: 4, offset: 4.7 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'knight', row: 1 },
          { type: 'football', row: 2, offset: 1.2 },
          { type: 'conehead', row: 0, offset: 2.0 },
          { type: 'newspaper', row: 4, offset: 2.8 },
          { type: 'imp', row: 3, offset: 3.4 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'football', row: 3 },
          { type: 'jackbox', row: 0, offset: 1.1 },
          { type: 'polevaulter', row: 4, offset: 1.9 },
          { type: 'conehead', row: 1, offset: 2.7 },
          { type: 'imp', row: 2, offset: 3.3 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'knight', row: 1 },
          { type: 'buckethead', row: 3, offset: 1.0 },
          { type: 'football', row: 4, offset: 1.8 },
          { type: 'polevaulter', row: 0, offset: 2.5 },
          { type: 'imp', row: 2, offset: 3.2 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'football', row: 0 },
          { type: 'jackbox', row: 2, offset: 1.1 },
          { type: 'knight', row: 3, offset: 1.9 },
          { type: 'conehead', row: 1, offset: 2.6 },
          { type: 'newspaper', row: 4, offset: 3.2 },
          { type: 'imp', row: 0, offset: 3.7 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'knight', row: 0 },
          { type: 'buckethead', row: 2, offset: 1.0 },
          { type: 'knight', row: 4, offset: 1.8 },
          { type: 'polevaulter', row: 1, offset: 2.5 },
          { type: 'polevaulter', row: 3, offset: 3.0 },
          { type: 'imp', row: 2, offset: 3.6 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'football', row: 1 },
          { type: 'jackbox', row: 3, offset: 1.0 },
          { type: 'football', row: 4, offset: 1.8 },
          { type: 'conehead', row: 0, offset: 2.5 },
          { type: 'newspaper', row: 2, offset: 3.1 },
          { type: 'imp', row: 1, offset: 3.6 }
        ]
      },
      {
        delay: 11.0,
        spawns: [
          { type: 'football', row: 2 },
          { type: 'knight', row: 0, offset: 0.9 },
          { type: 'knight', row: 4, offset: 1.6 },
          { type: 'jackbox', row: 1, offset: 2.3 },
          { type: 'polevaulter', row: 3, offset: 2.8 },
          { type: 'screendoor', row: 2, offset: 3.4 },
          { type: 'imp', row: 0, offset: 3.9 }
        ]
      },
      {
        delay: 13.0,
        isHugeWave: true,
        isFinal: true,
        spawns: [
          { type: 'flag', row: 2 },
          { type: 'gargantuar', row: 1, offset: 0.6 },
          { type: 'gargantuar', row: 3, offset: 1.3 },
          { type: 'imp', row: 0, offset: 0.9 },
          { type: 'imp', row: 2, offset: 1.5 },
          { type: 'imp', row: 4, offset: 1.9 },
          { type: 'knight', row: 0, offset: 2.3 },
          { type: 'knight', row: 4, offset: 2.7 },
          { type: 'jackbox', row: 2, offset: 3.1 },
          { type: 'football', row: 1, offset: 3.5 },
          { type: 'football', row: 3, offset: 3.9 },
          { type: 'buckethead', row: 0, offset: 4.3 },
          { type: 'screendoor', row: 4, offset: 4.7 },
          { type: 'polevaulter', row: 2, offset: 5.1 },
          { type: 'newspaper', row: 2, offset: 5.5 }
        ]
      }
    ]
  }
]

export function getLevelById(id) {
  return PVZ_LEVELS.find(l => l.id === Number(id)) || PVZ_LEVELS[0]
}
