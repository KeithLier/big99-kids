<template>
  <div
    ref="pvzPageRef"
    class="pvz-page"
    :class="{
      'battle-active': isPvzUnlocked && viewMode === 'battle',
      'fullscreen-stage': isFullscreen && viewMode === 'battle',
      'native-fullscreen': enteredNativeFullscreen && isFullscreen && viewMode === 'battle'
    }"
    :style="battlePageStyle"
  >
    <!-- 场景 1：今日学习积分未超过门槛 -> 锁屏激励引导页 -->
    <section v-if="!isPvzUnlocked" class="pvz-lock-shell">
      <div class="lock-card">
        <div class="lock-art-row">
          <img :src="assetUrl(PVZ_IMAGES.boss_sunflower)" alt="向日葵" class="lock-mascot" />
          <div class="lock-badge-center">
            <span class="lock-emoji">🔒</span>
            <span class="lock-tag">学习阳光门槛</span>
          </div>
          <img :src="assetUrl(PVZ_IMAGES.boss_zombie)" alt="僵尸" class="lock-mascot" />
        </div>

        <h1 class="lock-title">
          再赚 <strong>{{ pointsNeededToUnlock }}</strong> 积分，即可开启植物大战僵尸！
        </h1>
        <p class="lock-desc">
          每天在学习乐园里新增满 <strong>{{ PVZ_UNLOCK_THRESHOLD }} 积分</strong>即可解锁游玩！每局消耗 <strong>{{ PVZ_LEVEL_TICKET_COST }} 积分</strong>，挑战成功额外奖励 <strong>+{{ PVZ_WIN_REWARD_POINTS }} 积分</strong>，挑战失败不加分。
        </p>

        <div class="lock-progress-panel">
          <div class="lock-progress-head">
            <span>☀️ 今日已新增学习积分</span>
            <strong>{{ todayEarnedPoints }} / {{ PVZ_UNLOCK_THRESHOLD }} 分</strong>
          </div>
          <div class="lock-progress-bar">
            <div class="lock-progress-fill" :style="{ width: unlockProgressPercent + '%' }"></div>
          </div>
        </div>

        <div class="study-shortcuts">
          <button type="button" class="study-jump-card" @click="goStudy('/pinyin')">
            <span class="s-ico">🔤</span>
            <strong>拼音启蒙</strong>
            <span class="s-pts">每课 +10~20 ☀️</span>
          </button>
          <button type="button" class="study-jump-card" @click="goStudy('/english')">
            <span class="s-ico">🌈</span>
            <strong>英语剧场</strong>
            <span class="s-pts">情景剧 +25 ☀️</span>
          </button>
          <button type="button" class="study-jump-card" @click="goStudy('/poetry')">
            <span class="s-ico">📜</span>
            <strong>古诗词画卷</strong>
            <span class="s-pts">背诵 +15~25 ☀️</span>
          </button>
          <button type="button" class="study-jump-card" @click="goStudy('/big99')">
            <span class="s-ico">🎠</span>
            <strong>大九九速算</strong>
            <span class="s-pts">金格 +20 ☀️</span>
          </button>
          <button type="button" class="study-jump-card" @click="goStudy('/geography')">
            <span class="s-ico">🗺️</span>
            <strong>中国地理</strong>
            <span class="s-pts">新省 +15 ☀️</span>
          </button>
        </div>

        <div class="parent-gate-footer">
          <button type="button" class="parent-key-btn" @click="openParentGate">
            🔑 家长试玩钥匙（答对算术题可临时体验）
          </button>
        </div>
      </div>
    </section>

    <!-- 场景 2：已解锁 -> 10 关冒险大厅 -->
    <section v-else-if="viewMode === 'lobby'" class="pvz-lobby">
      <div class="lobby-hero">
        <div class="lobby-hero-left">
          <div class="lobby-pill-row">
            <span class="unlocked-pill">☀️ 今日已获 {{ todayEarnedPoints }} 分 · 已解锁</span>
            <span class="sun-budget-pill" :class="{ low: !canAffordPvzRound }">
              💰 可用积分 {{ todayAvailablePoints }}（每局 -{{ PVZ_LEVEL_TICKET_COST }} · 胜 +{{ PVZ_WIN_REWARD_POINTS }} · 败 0）
            </span>
            <span v-if="pvzProgress.hasTrophy" class="trophy-pill">🏆 黄金向日葵奖杯</span>
          </div>
          <h1 class="lobby-title">🌻 植物大战僵尸 · 10 关冒险保卫战</h1>
          <p class="lobby-sub">
            使用本地原版植物、僵尸与草坪音效！每通关 1 关解锁新植物并奖励 <strong>+{{ PVZ_WIN_REWARD_POINTS }} 积分</strong>；每开一局消耗 <strong>{{ PVZ_LEVEL_TICKET_COST }} 积分</strong>，积分用完需先去学习赚取。
          </p>
        </div>

        <div class="lobby-hero-actions">
          <button
            v-if="canAffordPvzRound"
            type="button"
            class="lobby-action-btn primary"
            @click="startLevel(highestPlayableLevel)"
          >
            ▶ 挑战第 {{ highestPlayableLevel }} 关（-{{ PVZ_LEVEL_TICKET_COST }} 分）
          </button>
          <button
            v-else
            type="button"
            class="lobby-action-btn need-study-btn"
            @click="goStudy('/pinyin')"
          >
            📚 积分不足（还差 {{ pointsNeededForNextRound }} 分），去学习
          </button>
          <button type="button" class="lobby-action-btn" @click="showAlmanac = true; playClick()">
            📖 植物与僵尸图鉴 ({{ unlockedPlantIds.length }}/10)
          </button>
          <button type="button" class="lobby-action-btn" @click="playDaveVoice">
            🗣️ 疯狂戴夫打招呼
          </button>
          <button type="button" class="lobby-action-btn close-lobby-btn" @click="closePvzToHome">
            ✕ 关闭游戏
          </button>
        </div>
      </div>

      <!-- 积分消耗完毕 / 不足 50 分引导去学习重新获取 -->
      <div v-if="!canAffordPvzRound" class="insufficient-points-banner">
        <div class="insufficient-head">
          <strong>⚡ 当前可用积分 {{ todayAvailablePoints }} 分，还差 {{ pointsNeededForNextRound }} 分就能再开一局（每局需 {{ PVZ_LEVEL_TICKET_COST }} 分）！</strong>
          <span>挑一个喜欢的学科学习一下，赚满 {{ PVZ_LEVEL_TICKET_COST }} 分马上回来继续保卫草坪吧：</span>
        </div>
        <div class="study-shortcuts compact">
          <button type="button" class="study-jump-card" @click="goStudy('/pinyin')">
            <span class="s-ico">🔤</span>
            <strong>拼音启蒙</strong>
            <span class="s-pts">每课 +10~20 ☀️</span>
          </button>
          <button type="button" class="study-jump-card" @click="goStudy('/english')">
            <span class="s-ico">🌈</span>
            <strong>英语剧场</strong>
            <span class="s-pts">情景剧 +25 ☀️</span>
          </button>
          <button type="button" class="study-jump-card" @click="goStudy('/poetry')">
            <span class="s-ico">📜</span>
            <strong>古诗词画卷</strong>
            <span class="s-pts">背诵 +15~25 ☀️</span>
          </button>
          <button type="button" class="study-jump-card" @click="goStudy('/big99')">
            <span class="s-ico">🎠</span>
            <strong>大九九速算</strong>
            <span class="s-pts">金格 +20 ☀️</span>
          </button>
          <button type="button" class="study-jump-card" @click="goStudy('/geography')">
            <span class="s-ico">🗺️</span>
            <strong>中国地理</strong>
            <span class="s-pts">新省 +15 ☀️</span>
          </button>
        </div>
      </div>

      <!-- 8 大原版场景皮肤选择器（支持每关自动切换或手动锁定） -->
      <div class="theme-picker-bar">
        <div class="theme-bar-head">
          <div class="theme-bar-label">🏞️ 8 大战场场景（默认每关自动换景，也可手动锁定最爱场景）：</div>
          <button
            type="button"
            class="auto-theme-pill"
            :class="{ active: pvzProgress.themeId === 'auto' }"
            @click="selectTheme('auto')"
          >
            ✨ 随关卡自动切换（推荐 · 8大场景全体验）
          </button>
        </div>
        <div class="theme-cards-row">
          <button
            v-for="th in PVZ_THEMES"
            :key="th.id"
            type="button"
            class="theme-chip"
            :class="{ active: pvzProgress.themeId === th.id }"
            @click="selectTheme(th.id)"
          >
            <img
              :src="assetUrl(PVZ_IMAGES[th.sceneKey])"
              :alt="th.name"
              class="theme-thumb"
              :class="th.atmosphere ? `thumb-${th.atmosphere}` : ''"
            />
            <div class="theme-info">
              <strong>{{ th.icon }} {{ th.name }}</strong>
              <span>{{ th.subtitle }}</span>
            </div>
          </button>
        </div>
      </div>

      <!-- 10 关冒险路线矩阵 -->
      <div class="levels-section-head">
        <h2>🗺️ 冒险模式 1-1 ~ 1-10 闯关路线</h2>
        <div class="levels-head-right">
          <span>已通关 {{ pvzProgress.maxClearedLevel }} / 10 关</span>
          <button type="button" class="mini-parent-btn" @click="openParentGate">🔑 家长管理</button>
        </div>
      </div>

      <div class="levels-grid">
        <div
          v-for="lv in PVZ_LEVELS"
          :key="lv.id"
          class="level-card"
          :class="{
            cleared: lv.id <= pvzProgress.maxClearedLevel,
            current: lv.id === highestPlayableLevel,
            locked: lv.id > highestPlayableLevel,
            'no-ticket': lv.id <= highestPlayableLevel && !canAffordPvzRound
          }"
          @click="lv.id <= highestPlayableLevel && startLevel(lv.id)"
        >
          <div class="level-top-row">
            <div class="level-code-group">
              <span class="level-code">{{ lv.code }}</span>
              <span class="level-wave-tag">{{ lv.waves.length }}波 · {{ getLevelZombieCount(lv) }}只</span>
            </div>
            <span class="level-status-tag">
              {{ lv.id <= pvzProgress.maxClearedLevel ? '✅ 已通关' : lv.id === highestPlayableLevel ? '🔥 当前挑战' : '🔒 未解锁' }}
            </span>
          </div>

          <div class="level-scene-row">
            <span class="level-scene-badge">
              {{ getPvzThemeById(lv.defaultThemeId).icon }} {{ getPvzThemeById(lv.defaultThemeId).name }}
            </span>
            <span v-if="levelHasBoss(lv)" class="level-boss-badge">👑 巨人BOSS</span>
          </div>

          <div class="level-diff-row">
            <span class="level-diff-stars" :class="`diff-${lv.difficultyStars || 1}`">
              {{ getDifficultyStarsText(lv.difficultyStars) }}
            </span>
            <span class="level-diff-label" :class="`diff-${lv.difficultyStars || 1}`">
              {{ lv.difficultyLabel || '适中' }}
            </span>
          </div>

          <h3 class="level-title">{{ lv.title }}</h3>
          <p class="level-desc">{{ lv.subtitle }}</p>

          <div class="level-unlock-box">
            <template v-if="lv.unlockPlant === 'trophy'">
              <span class="trophy-mini">🏆</span>
              <span>通关奖：黄金向日葵奖杯</span>
            </template>
            <template v-else>
              <img
                :src="assetUrl(PVZ_IMAGES[PLANTS_CONFIG[lv.unlockPlant].imageKey])"
                :alt="PLANTS_CONFIG[lv.unlockPlant].name"
                class="unlock-plant-thumb"
              />
              <span>解锁：<strong>{{ PLANTS_CONFIG[lv.unlockPlant].name }}</strong></span>
            </template>
          </div>
        </div>
      </div>
    </section>

    <!-- 场景 3：实战草坪战场 -->
    <section v-else class="pvz-battle-shell">
      <PvzTopBar
        :status="battleState.status"
        :mode="battleState.mode"
        :level-code="battleState.levelCode"
        :sun="battleState.sun"
        :available-plants="battleState.availablePlants"
        :cooldowns="battleState.cooldowns"
        :conveyor-cards="battleState.conveyorCards"
        :selected-plant="selectedPlant"
        :selected-conveyor-uid="selectedConveyorUid"
        :has-shovel="battleState.hasShovel"
        :shovel-mode="shovelMode"
        :wave-progress="battleState.waveProgress"
        :current-wave="battleState.currentWave"
        :total-waves="battleState.totalWaves"
        :flag-positions="battleState.flagPositions"
        :flags="battleState.flags"
        :killed-zombies="battleState.killedZombies"
        :speed-multiplier="battleState.speedMultiplier"
        :paused="battleState.status === 'paused'"
        :is-fullscreen="isFullscreen"
        @select-plant="onSelectPlant"
        @select-conveyor="onSelectConveyor"
        @start-drag="onStartDragFromBar"
        @toggle-shovel="onToggleShovel"
        @toggle-speed="onToggleSpeed"
        @toggle-pause="onTogglePause"
        @toggle-fullscreen="toggleFullscreen"
        @exit-level="requestExitBattle"
      />

      <!-- 战场主画布 -->
      <div ref="stageViewportRef" class="battle-stage-viewport">
        <div
          ref="stageBoxRef"
          class="battle-canvas-stage"
          :style="fullscreenStageStyle"
          @contextmenu.prevent
        >
          <div v-if="assetLoadPct < 100" class="loading-overlay">
            <div class="loading-box">
              <div class="loading-emoji">🌻</div>
              <p>正在加载原版草坪、植物与僵尸素材... {{ assetLoadPct }}%</p>
            </div>
          </div>

          <canvas
            ref="canvasRef"
            :width="CANVAS_W"
            :height="CANVAS_H"
            class="pvz-canvas"
            @pointermove="onCanvasPointerMove"
            @pointerdown="onCanvasPointerDown"
            @pointerup="onCanvasPointerUp"
            @pointercancel="onCanvasPointerUp"
            @pointerleave="onCanvasPointerLeave"
          ></canvas>

          <!-- 一大波僵尸警报横幅 -->
          <transition name="banner-pop">
            <div v-if="battleState.banner" class="wave-banner" :class="battleState.banner.type">
              {{ battleState.banner.text }}
            </div>
          </transition>

          <!-- 战局内悬浮提示（全屏原生顶层内同样清晰可见） -->
          <transition name="banner-pop">
            <div v-if="stageToastMsg" class="stage-toast-pill">
              {{ stageToastMsg }}
            </div>
          </transition>

          <!-- 底部操作引导条 -->
          <div v-if="battleState.status === 'playing'" class="battle-hint-strip">
            <span v-if="shovelMode">🪓 铁铲模式：点击草坪上已种植的植物即可铲除（点击右键或再次点铁铲取消）</span>
            <span v-else-if="selectedPlant">
              🌱 已选中「{{ PLANTS_CONFIG[selectedPlant]?.name }}」，点击{{ battleState.mode === 'bowling' ? '红线左侧草坪滚出坚果' : '草坪空地即可种植' }}
            </span>
            <span v-else-if="isFullscreen">
              💡 拖放植物卡到草坪种植，滑过阳光连收 +25；点右上角「⏸️ 菜单」可暂停或退出全屏
            </span>
            <span v-else>
              💡 提示：点击或拖拽上方植物卡到草坪种植；点击或滑过草坪金色阳光可 +25 阳光！
            </span>
          </div>

          <!-- 暂停遮罩（全屏模式下「退出全屏」统一收纳于此，杜绝 iPad 误触） -->
          <div v-if="battleState.status === 'paused'" class="battle-modal-backdrop">
            <div class="pause-modal">
              <h2>⏸️ 战斗已暂停</h2>
              <p>当前关卡：{{ battleState.levelCode }} {{ battleState.levelTitle }}（第 {{ battleState.currentWave }}/{{ battleState.totalWaves }} 波）</p>
              <p class="modal-points-note">当前剩余可用积分：<strong>{{ todayAvailablePoints }}</strong> 分（重开需消耗 {{ PVZ_LEVEL_TICKET_COST }} 分）</p>
              <div class="modal-btns">
                <button type="button" class="m-btn primary" @click="onTogglePause">▶ 继续战斗</button>
                <button
                  v-if="isFullscreen"
                  type="button"
                  class="m-btn"
                  @click="exitFullscreenAndResume"
                >
                  ↙ 退出全屏
                </button>
                <button
                  type="button"
                  class="m-btn"
                  :disabled="!canAffordPvzRound"
                  @click="requestRestartLevel"
                >
                  {{ canAffordPvzRound ? `↺ 重新本关 (-${PVZ_LEVEL_TICKET_COST}分)` : '🔒 积分不足重开' }}
                </button>
                <button type="button" class="m-btn danger" @click="requestExitBattle">✕ 关闭返回大厅</button>
              </div>
            </div>
          </div>

          <!-- 胜利原版牌匾弹窗 -->
          <div v-if="battleState.status === 'won'" class="battle-modal-backdrop">
            <div class="plaque-modal win-plaque">
              <img :src="assetUrl(PVZ_IMAGES.result_win)" alt="战斗胜利" class="plaque-bg" />
              <div class="plaque-content">
                <p class="plaque-subtitle">太棒了！守卫 {{ battleState.levelCode }} 成功（击退 {{ battleState.killedZombies }} 只僵尸）！</p>
                <div class="win-points-pill">
                  🎉 通关奖励 +{{ PVZ_WIN_REWARD_POINTS }} 积分 · 当前可用 {{ todayAvailablePoints }} 分
                </div>
                <div class="unlock-reward-showcase">
                  <template v-if="battleState.unlockPlant === 'trophy'">
                    <div class="reward-trophy">🏆</div>
                    <h3>恭喜全通关！赢得黄金向日葵奖杯！</h3>
                    <p>你已经精通全部 10 关经典植物战术，可以随时自由重玩任意关卡！</p>
                  </template>
                  <template v-else-if="battleState.unlockPlant && PLANTS_CONFIG[battleState.unlockPlant]">
                    <img
                      :src="assetUrl(PVZ_IMAGES[PLANTS_CONFIG[battleState.unlockPlant].imageKey])"
                      :alt="PLANTS_CONFIG[battleState.unlockPlant].name"
                      class="reward-plant-img"
                    />
                    <h3>解锁新植物：{{ PLANTS_CONFIG[battleState.unlockPlant].name }}</h3>
                    <p>{{ PLANTS_CONFIG[battleState.unlockPlant].desc }}</p>
                  </template>
                </div>
                <div class="modal-btns">
                  <button
                    v-if="currentLevelId < 10 && canAffordPvzRound"
                    type="button"
                    class="m-btn primary"
                    @click="startLevel(currentLevelId + 1)"
                  >
                    🚀 挑战下一关 ({{ getLevelById(currentLevelId + 1).code }} · -{{ PVZ_LEVEL_TICKET_COST }}分)
                  </button>
                  <button
                    v-else-if="currentLevelId < 10 && !canAffordPvzRound"
                    type="button"
                    class="m-btn primary"
                    @click="exitBattle"
                  >
                    📚 积分不足 {{ PVZ_LEVEL_TICKET_COST }} 分，回大厅去学习
                  </button>
                  <button type="button" class="m-btn" @click="exitBattle">🗺️ 返回 10 关大厅</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 失败原版墓碑牌匾弹窗 -->
          <div v-if="battleState.status === 'lost'" class="battle-modal-backdrop">
            <div class="plaque-modal lose-plaque">
              <img :src="assetUrl(PVZ_IMAGES.result_failed)" alt="战斗失败" class="plaque-bg" />
              <div class="plaque-content lose-content">
                <h3>🧟 僵尸吃掉了你的脑子！</h3>
                <p>本次挑战未获得积分（剩余可用积分：<strong>{{ todayAvailablePoints }}</strong> 分）。前期多种向日葵攒阳光，再试一次一定能赢！</p>
                <div class="modal-btns">
                  <button
                    v-if="canAffordPvzRound"
                    type="button"
                    class="m-btn primary"
                    @click="restartCurrentLevel"
                  >
                    ↺ 再挑战一次 (-{{ PVZ_LEVEL_TICKET_COST }}分)
                  </button>
                  <button
                    v-else
                    type="button"
                    class="m-btn primary"
                    @click="exitBattle"
                  >
                    📚 积分不足（还差 {{ pointsNeededForNextRound }} 分），去学习赚积分
                  </button>
                  <button type="button" class="m-btn" @click="exitBattle">🗺️ 返回大厅</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 退出 / 离开 / 重开二次确认弹窗（防止误触关闭、导航或浏览器返回键丢失进度与积分） -->
          <div
            v-if="exitConfirm.visible"
            class="battle-modal-backdrop confirm-backdrop"
            @click.self="cancelExitConfirm"
          >
            <div class="exit-confirm-modal" role="alertdialog" aria-modal="true" :aria-label="exitConfirm.title">
              <div class="confirm-icon">⚠️</div>
              <h3>{{ exitConfirm.title }}</h3>
              <p>{{ exitConfirm.message }}</p>
              <div class="modal-btns">
                <button type="button" class="m-btn primary" @click="cancelExitConfirm">
                  {{ exitConfirm.cancelText }}
                </button>
                <button type="button" class="m-btn danger" @click="confirmExitAction">
                  {{ exitConfirm.confirmText }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 拖拽中的原版植物随手虚影 -->
    <img
      v-if="dragGhost"
      :src="assetUrl(PVZ_IMAGES[PLANTS_CONFIG[dragGhost.plantId]?.imageKey])"
      alt=""
      class="drag-ghost-img"
      :class="{ 'red-nut-ghost': dragGhost.plantId === 'bowling_explode' }"
      :style="{ left: dragGhost.x + 'px', top: dragGhost.y + 'px' }"
    />

    <!-- 植物与僵尸图鉴弹窗 -->
    <div v-if="showAlmanac" class="overlay-modal" @click.self="showAlmanac = false">
      <div class="almanac-dialog">
        <div class="almanac-head">
          <h2>📖 植物大战僵尸 · 原版图鉴</h2>
          <button type="button" class="close-x" @click="showAlmanac = false">✕</button>
        </div>

        <h3 class="almanac-subhead">🌱 10 大经典植物（已解锁 {{ unlockedPlantIds.length }}/10）</h3>
        <div class="almanac-grid">
          <div
            v-for="pid in ADVENTURE_PLANT_ORDER"
            :key="pid"
            class="almanac-item"
            :class="{ locked: !unlockedPlantIds.includes(pid) }"
          >
            <img :src="assetUrl(PVZ_IMAGES[PLANTS_CONFIG[pid].imageKey])" :alt="PLANTS_CONFIG[pid].name" class="almanac-img" />
            <div class="almanac-info">
              <div class="almanac-name-row">
                <strong>{{ PLANTS_CONFIG[pid].name }}</strong>
                <span class="almanac-cost">☀️ {{ PLANTS_CONFIG[pid].cost }}</span>
              </div>
              <span class="almanac-role">{{ PLANTS_CONFIG[pid].role }}</span>
              <p>{{ PLANTS_CONFIG[pid].desc }}</p>
            </div>
          </div>
        </div>

        <h3 class="almanac-subhead">🧟 {{ Object.keys(ZOMBIES_CONFIG).length }} 类经典与高难入侵僵尸</h3>
        <div class="zombie-guide-grid">
          <div
            v-for="z in Object.values(ZOMBIES_CONFIG)"
            :key="z.id"
            class="zombie-guide-card"
            :class="`tier-${z.tier || 'normal'}`"
          >
            <div class="almanac-name-row">
              <div class="zombie-title-wrap">
                <strong>{{ z.name }}</strong>
                <span class="zombie-tier-badge" :class="`tier-${z.tier || 'normal'}`">
                  {{ getZombieTierLabel(z.tier) }}
                </span>
              </div>
              <span class="almanac-cost">HP {{ z.bodyHp + z.armorHp }}</span>
            </div>
            <p>{{ z.desc }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 家长试玩钥匙弹窗（算术验证） -->
    <div v-if="showParentGate" class="overlay-modal" @click.self="showParentGate = false">
      <div class="parent-dialog">
        <h3>🔑 家长体验与验收验证</h3>
        <p>请回答下方家长算术题，可为今日学习账本增加 +120 体验积分或一键开放全部 10 关预览：</p>
        <div class="math-challenge-row">
          <span class="math-expr">{{ parentMath.a }} × {{ parentMath.b }} = ?</span>
          <input
            v-model="parentAnswer"
            type="number"
            inputmode="numeric"
            class="math-input"
            placeholder="输入答案"
            @keyup.enter="verifyParentGate('points')"
          />
        </div>
        <p v-if="parentError" class="parent-err">{{ parentError }}</p>
        <div class="modal-btns">
          <button type="button" class="m-btn primary" @click="verifyParentGate('points')">☀️ 赠 +120 今日积分</button>
          <button type="button" class="m-btn" @click="verifyParentGate('all')">🗺️ 解锁全 10 关体验</button>
          <button type="button" class="m-btn" @click="showParentGate = false">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, onUnmounted, onDeactivated, watch, nextTick } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import PvzTopBar from '../components/pvz/PvzTopBar.vue'
import {
  useDailyPoints,
  PVZ_UNLOCK_THRESHOLD,
  PVZ_LEVEL_TICKET_COST,
  PVZ_WIN_REWARD_POINTS
} from '../composables/useDailyPoints.js'
import { useKidsProfile } from '../composables/useKidsProfile.js'
import { useSound } from '../composables/useSound.js'
import { PVZ_IMAGES, PVZ_THEMES, getPvzThemeById, getPvzAssetUrl } from '../pvz/config/assets.js'
import { PLANTS_CONFIG, ADVENTURE_PLANT_ORDER } from '../pvz/config/plants.js'
import { ZOMBIES_CONFIG } from '../pvz/config/zombies.js'
import { PVZ_LEVELS, getLevelById } from '../pvz/config/levels.js'
import { usePvzProgress } from '../pvz/composables/usePvzProgress.js'
import { sharedPvzAssets } from '../pvz/engine/AssetManager.js'
import { pvzAudio } from '../pvz/engine/PvzAudio.js'
import { GameEngine, CANVAS_W, CANVAS_H, pointToCell, computeFittedStageSize } from '../pvz/engine/GameEngine.js'
import { PvzRenderer } from '../pvz/engine/Renderer.js'

const router = useRouter()
const { showToast } = useKidsProfile()
const { soundEnabled } = useSound()
const {
  todayEarnedPoints,
  todayAvailablePoints,
  isPvzUnlocked,
  pointsNeededToUnlock,
  unlockProgressPercent,
  canAffordPvzRound,
  pointsNeededForNextRound,
  earnDailyPoints,
  spendDailyPoints,
  rewardPvzWin,
  computeInitialSunBudget,
  refreshDailyPoints
} = useDailyPoints()

const {
  progress: pvzProgress,
  unlockedPlantIds,
  highestPlayableLevel,
  markLevelCleared,
  setThemeId,
  unlockAllLevelsForDemo
} = usePvzProgress()

const viewMode = ref('lobby') // 'lobby' | 'battle'
const currentLevelId = ref(1)
const assetLoadPct = ref(0)
const showAlmanac = ref(false)
const showParentGate = ref(false)
const parentMath = reactive({ a: 12, b: 7 })
const parentAnswer = ref('')
const parentError = ref('')
const isFullscreen = ref(false)

const pvzPageRef = ref(null)
const canvasRef = ref(null)
const stageBoxRef = ref(null)
const stageViewportRef = ref(null)
const stageFitSize = reactive({ width: 0, height: 0 })
const battleViewportHeight = ref(0)
const enteredNativeFullscreen = ref(false)
const stageToastMsg = ref('')
const selectedPlant = ref(null)
const selectedConveyorUid = ref(null)
const shovelMode = ref(false)
const hoverCell = ref(null)
const dragGhost = ref(null)

let isMounted = false
let battleSessionId = 0
let isStartingLevel = false
let engine = null
let renderer = null
let rafId = null
let lastTs = 0
let lastHudSyncTs = 0
let lastConveyorSig = ''
let lastBannerText = ''
let dragStartState = null
let suppressNextCardClick = false
let isPointerDownOnCanvas = false
let pageScrollSnapshot = null
let stageResizeObserver = null
let stageToastTimer = null
let shownIpadFullscreenTip = false

const battleState = reactive({
  status: 'playing',
  mode: 'standard',
  levelCode: '1-1',
  levelTitle: '',
  sun: 100,
  availablePlants: [],
  cooldowns: {},
  conveyorCards: [],
  hasShovel: false,
  waveProgress: 0,
  currentWave: 0,
  totalWaves: 1,
  flagPositions: [],
  flags: 0,
  killedZombies: 0,
  speedMultiplier: 1,
  unlockPlant: null,
  banner: null
})

const exitConfirm = reactive({
  visible: false,
  action: null, // 'lobby' | 'route' | 'restart'
  title: '',
  message: '',
  cancelText: '▶ 继续战斗',
  confirmText: '✕ 确认退出',
  wasPlaying: false
})
let pendingRouteLeaveResolver = null

const isBattleInProgress = computed(
  () =>
    isPvzUnlocked.value &&
    viewMode.value === 'battle' &&
    (battleState.status === 'playing' || battleState.status === 'paused')
)

const initialSunPreview = computed(() => Math.min(350, Math.max(150, computeInitialSunBudget() + 50)))

const battlePageStyle = computed(() => {
  if (!isPvzUnlocked.value || viewMode.value !== 'battle') return undefined
  if (battleViewportHeight.value > 0) {
    return { height: `${battleViewportHeight.value}px` }
  }
  return undefined
})

const fullscreenStageStyle = computed(() => {
  if (!isPvzUnlocked.value || viewMode.value !== 'battle') return undefined
  if (stageFitSize.width > 0 && stageFitSize.height > 0) {
    return {
      width: `${stageFitSize.width}px`,
      height: `${stageFitSize.height}px`
    }
  }
  return undefined
})

function showBattleHint(msg, durationMs = 2600) {
  stageToastMsg.value = msg
  if (stageToastTimer) clearTimeout(stageToastTimer)
  stageToastTimer = setTimeout(() => {
    stageToastMsg.value = ''
    stageToastTimer = null
  }, durationMs)
}

function getLevelZombieCount(lv) {
  return lv.waves.reduce((sum, w) => sum + w.spawns.length, 0)
}

function levelHasBoss(lv) {
  return lv.waves.some(w => w.spawns.some(s => s.type === 'gargantuar'))
}

function getDifficultyStarsText(stars = 1) {
  const n = Math.max(1, Math.min(5, Number(stars) || 1))
  return '★'.repeat(n) + '☆'.repeat(5 - n)
}

function getZombieTierLabel(tier) {
  if (tier === 'boss') return '终极BOSS'
  if (tier === 'hard') return '高难'
  if (tier === 'elite') return '精英'
  return '普通'
}

function getEffectiveThemeId(levelObj) {
  if (pvzProgress.value.themeId && pvzProgress.value.themeId !== 'auto') {
    return pvzProgress.value.themeId
  }
  return levelObj?.defaultThemeId || 'town'
}

function assetUrl(relPath) {
  return getPvzAssetUrl(relPath)
}

function playClick() {
  pvzAudio.playMp3('click', 0.45)
}

function playDaveVoice() {
  pvzAudio.playMp3('dave_hello', 0.65)
  showToast('🗣️ 疯狂戴夫：“歪比巴卜！快用学习阳光保卫我们的草坪吧！”')
}

function goStudy(path) {
  pvzAudio.stopAll()
  router.push(path)
}

function closePvzToHome() {
  shutdownPvz()
  router.push('/')
}

function selectTheme(id) {
  playClick()
  setThemeId(id)
}

function openParentGate() {
  parentMath.a = 11 + Math.floor(Math.random() * 8)
  parentMath.b = 3 + Math.floor(Math.random() * 6)
  parentAnswer.value = ''
  parentError.value = ''
  showParentGate.value = true
}

function verifyParentGate(action) {
  if (Number(parentAnswer.value) !== parentMath.a * parentMath.b) {
    parentError.value = '答案不对哦，请再算一下~'
    return
  }
  showParentGate.value = false
  if (action === 'points') {
    earnDailyPoints('bonus', 120, '家长试玩体验钥匙 +120')
    showToast('☀️ 已增加 120 点今日学习阳光，植物大战僵尸已解锁！')
  } else {
    if (!isPvzUnlocked.value) {
      earnDailyPoints('bonus', 120, '家长全关体验钥匙 +120')
    }
    unlockAllLevelsForDemo()
    showToast('🗺️ 已开放全部 10 关体验模式（含 1-5 坚果保龄球与 1-10 传送带决战）！')
  }
}

/**
 * 同步引擎状态到 Vue HUD：
 * - 离散关键状态（阳光、状态、击杀、波次）发生变动时立即更新
 * - 高频连续数值（冷却百分比、传送带槽位、横幅计时）按 ~12.5Hz 节流且脏检查，避免 60fps 触发全量 VDOM 重绘
 */
function syncBattleState(force = false, nowTs = 0) {
  if (!engine) return

  if (battleState.status !== engine.status) battleState.status = engine.status
  if (battleState.sun !== engine.sun) battleState.sun = engine.sun
  if (battleState.killedZombies !== engine.killedZombies) battleState.killedZombies = engine.killedZombies
  if (battleState.speedMultiplier !== engine.speedMultiplier) battleState.speedMultiplier = engine.speedMultiplier

  const curWave = Math.min(engine.totalWaveCount, engine.waveIndex)
  if (battleState.currentWave !== curWave) {
    battleState.currentWave = curWave
    battleState.waveProgress = engine.getWaveProgress()
  }

  const bannerText = engine.banner ? engine.banner.text : ''
  if (bannerText !== lastBannerText) {
    lastBannerText = bannerText
    battleState.banner = engine.banner ? { text: engine.banner.text, type: engine.banner.type } : null
  }

  if (!force && nowTs > 0 && nowTs - lastHudSyncTs < 80) {
    return
  }
  lastHudSyncTs = nowTs

  if (force) {
    battleState.mode = engine.level.mode
    battleState.levelCode = engine.level.code
    battleState.levelTitle = engine.level.title
    battleState.availablePlants = engine.level.availablePlants
    battleState.hasShovel = engine.level.hasShovel
    battleState.totalWaves = engine.totalWaveCount
    battleState.flagPositions = engine.getFlagPositions()
    battleState.flags = engine.level.flags
    battleState.unlockPlant = engine.level.unlockPlant
    battleState.waveProgress = engine.getWaveProgress()
  }

  if (engine.level.mode === 'standard') {
    const nextCd = {}
    let cdChanged = force
    for (const pid of engine.level.availablePlants) {
      const val = Math.round((engine.cooldowns[pid] || 0) * 10) / 10
      nextCd[pid] = val
      if (battleState.cooldowns[pid] !== val) cdChanged = true
    }
    if (cdChanged) {
      battleState.cooldowns = nextCd
    }
  } else {
    const sig = engine.conveyorCards.map(c => c.uid).join(',')
    if (force || sig !== lastConveyorSig) {
      lastConveyorSig = sig
      battleState.conveyorCards = engine.conveyorCards.map(c => ({ uid: c.uid, plantId: c.plantId }))
    }
  }
}

function stopLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

function preventDragTouchScroll(e) {
  if (dragStartState && e.cancelable) {
    e.preventDefault()
  }
}

function cleanupDragListeners() {
  window.removeEventListener('pointermove', onWindowDragMove)
  window.removeEventListener('pointerup', onWindowDragEnd)
  window.removeEventListener('pointercancel', onWindowDragCancel)
  window.removeEventListener('touchmove', preventDragTouchScroll)
  dragStartState = null
  dragGhost.value = null
  isPointerDownOnCanvas = false
}

function resetExitConfirm(resolveRouteAs = null) {
  exitConfirm.visible = false
  exitConfirm.action = null
  exitConfirm.wasPlaying = false
  if (pendingRouteLeaveResolver) {
    const resolver = pendingRouteLeaveResolver
    pendingRouteLeaveResolver = null
    if (resolveRouteAs !== null) {
      resolver(Boolean(resolveRouteAs))
    }
  }
}

function openExitConfirm({ action, title, message, confirmText }) {
  const wasPlaying = Boolean(engine && engine.status === 'playing')
  if (wasPlaying) {
    engine.status = 'paused'
    cleanupDragListeners()
    pvzAudio.setPaused(true)
    syncBattleState(true)
  }
  exitConfirm.action = action
  exitConfirm.title = title
  exitConfirm.message = message
  exitConfirm.cancelText = wasPlaying ? '▶ 继续战斗' : '↩ 留在本局'
  exitConfirm.confirmText = confirmText
  exitConfirm.wasPlaying = wasPlaying
  exitConfirm.visible = true
}

function requestExitBattle() {
  playClick()
  if (!isBattleInProgress.value) {
    exitBattle()
    return
  }
  openExitConfirm({
    action: 'lobby',
    title: '确定要退出当前战斗吗？',
    message: `退出后本局进度不会保存（已消耗的 ${PVZ_LEVEL_TICKET_COST} 积分不退还），确定返回大厅吗？`,
    confirmText: '✕ 确认退出'
  })
}

function requestRestartLevel() {
  playClick()
  if (!canAffordPvzRound.value) {
    showBattleHint(`☀️ 可用积分不足 ${PVZ_LEVEL_TICKET_COST} 分，无法重新开局！`)
    return
  }
  if (!isBattleInProgress.value) {
    restartCurrentLevel()
    return
  }
  openExitConfirm({
    action: 'restart',
    title: '确定要重新开始本关吗？',
    message: `当前战局进度将被清空，且重新开局需要再消耗 ${PVZ_LEVEL_TICKET_COST} 积分。`,
    confirmText: '↺ 确认重开'
  })
}

function cancelExitConfirm() {
  playClick()
  const shouldResume = exitConfirm.wasPlaying
  resetExitConfirm(false)
  if (shouldResume && engine && engine.status === 'paused') {
    engine.status = 'playing'
    lastTs = 0
    pvzAudio.setPaused(false)
    syncBattleState(true)
  }
}

function confirmExitAction() {
  playClick()
  const action = exitConfirm.action
  if (action === 'route') {
    const resolver = pendingRouteLeaveResolver
    pendingRouteLeaveResolver = null
    exitConfirm.visible = false
    exitConfirm.action = null
    exitConfirm.wasPlaying = false
    shutdownPvz()
    if (resolver) resolver(true)
    return
  }
  resetExitConfirm(false)
  if (action === 'restart') {
    restartCurrentLevel()
  } else {
    exitBattle()
  }
}

function shutdownPvz() {
  resetExitConfirm(true)
  battleSessionId++
  isStartingLevel = false
  stopLoop()
  cleanupDragListeners()
  if (stageToastTimer) {
    clearTimeout(stageToastTimer)
    stageToastTimer = null
  }
  stageToastMsg.value = ''
  exitFullscreenMode()
  lockPageScroll(false)
  disconnectStageResizeObserver()
  engine = null
  pvzAudio.stopAll()
}

function renderFrame(ts) {
  if (!engine || viewMode.value !== 'battle') return
  const dt = lastTs ? (ts - lastTs) / 1000 : 0.016
  lastTs = ts

  if (engine.status === 'playing') {
    engine.step(dt)
  }
  syncBattleState(false, ts)

  const canvas = canvasRef.value
  if (canvas && renderer) {
    const ctx = canvas.getContext('2d')
    renderer.render(ctx, engine, {
      themeId: getEffectiveThemeId(engine.level),
      hoverCell: hoverCell.value,
      selectedPlant: selectedPlant.value,
      selectedConveyorUid: selectedConveyorUid.value,
      shovelMode: shovelMode.value
    })
  }

  rafId = requestAnimationFrame(renderFrame)
}

async function startLevel(levelId) {
  if (isStartingLevel) return

  // 严格校验今日解锁门槛（满 100 积分）与单局门票（消耗 50 积分，不足则禁止开局）
  if (!isPvzUnlocked.value) {
    showToast(`🔒 每天新增满 ${PVZ_UNLOCK_THRESHOLD} 积分才能解锁植物大战僵尸哦！`)
    return
  }

  const lv = getLevelById(levelId)
  const initialSun = Math.min(350, Math.max(150, computeInitialSunBudget() + 50))
  const ticketRes = spendDailyPoints(
    PVZ_LEVEL_TICKET_COST,
    `挑战 ${lv.code} ${lv.title}（消耗 ${PVZ_LEVEL_TICKET_COST} 积分）`
  )
  if (!ticketRes.ok) {
    const need = Math.max(1, PVZ_LEVEL_TICKET_COST - todayAvailablePoints.value)
    showToast(`☀️ 可用积分不足 ${PVZ_LEVEL_TICKET_COST} 分（当前 ${todayAvailablePoints.value} 分），再学习赚 ${need} 分才能继续玩哦！`)
    if (viewMode.value === 'battle') {
      exitBattle()
    }
    return
  }

  isStartingLevel = true
  const sessionId = ++battleSessionId
  let winRewardGranted = false

  stopLoop()
  cleanupDragListeners()
  pvzAudio.stopAll()

  try {
    currentLevelId.value = lv.id
    selectedPlant.value = null
    selectedConveyorUid.value = null
    shovelMode.value = false
    hoverCell.value = null
    lastConveyorSig = ''
    lastBannerText = ''
    viewMode.value = 'battle'

    await sharedPvzAssets.loadAll(pct => {
      assetLoadPct.value = pct
    })

    // 若加载期间用户已点击关闭或切换路由，则立即中止，绝不残留背景音乐或渲染循环
    if (!isMounted || sessionId !== battleSessionId || viewMode.value !== 'battle') {
      return
    }

    if (!renderer) {
      renderer = new PvzRenderer(sharedPvzAssets)
    }

    engine = new GameEngine(lv.id, {
      initialSun,
      onEvent: (type, payload) => {
        if (sessionId !== battleSessionId) return
        pvzAudio.handleEngineEvent(type, payload)
        if (type === 'win' && !winRewardGranted) {
          winRewardGranted = true
          markLevelCleared(lv.id, engine?.killedZombies || 0)
          rewardPvzWin(`${lv.code} ${lv.title}`)
          pvzAudio.playMp3('reward', 0.5)
        }
      }
    })

    syncBattleState(true, 0)
    await nextTick()

    if (!isMounted || sessionId !== battleSessionId || viewMode.value !== 'battle') {
      engine = null
      pvzAudio.stopAll()
      return
    }

    const theme = getPvzThemeById(getEffectiveThemeId(lv))
    pvzAudio.setMuted(!soundEnabled.value)
    pvzAudio.setPaused(false)
    pvzAudio.playBgm(theme.bgmKey)

    stopLoop()
    lastTs = 0
    rafId = requestAnimationFrame(renderFrame)
  } finally {
    if (sessionId === battleSessionId) {
      isStartingLevel = false
    }
  }
}

function restartCurrentLevel() {
  startLevel(currentLevelId.value)
}

function exitBattle() {
  resetExitConfirm(false)
  battleSessionId++
  isStartingLevel = false
  stopLoop()
  cleanupDragListeners()
  if (stageToastTimer) {
    clearTimeout(stageToastTimer)
    stageToastTimer = null
  }
  stageToastMsg.value = ''
  exitFullscreenMode()
  lockPageScroll(false)
  disconnectStageResizeObserver()
  viewMode.value = 'lobby'
  selectedPlant.value = null
  selectedConveyorUid.value = null
  shovelMode.value = false
  hoverCell.value = null
  engine = null
  // 点击关闭退出关卡时立即彻底停止所有背景音乐与音效
  pvzAudio.stopAll()
}

function onSelectPlant(pid) {
  if (!engine || engine.status !== 'playing') return
  if (suppressNextCardClick) {
    suppressNextCardClick = false
    return
  }
  playClick()
  shovelMode.value = false
  selectedConveyorUid.value = null
  selectedPlant.value = selectedPlant.value === pid ? null : pid
}

function onSelectConveyor(card) {
  if (!engine || engine.status !== 'playing') return
  if (suppressNextCardClick) {
    suppressNextCardClick = false
    return
  }
  playClick()
  shovelMode.value = false
  if (selectedConveyorUid.value === card.uid) {
    selectedConveyorUid.value = null
    selectedPlant.value = null
  } else {
    selectedConveyorUid.value = card.uid
    selectedPlant.value = card.plantId
  }
}

function onStartDragFromBar({ plantId, conveyorUid, clientX, clientY, pointerId = null, pointerType = 'mouse' }) {
  if (!engine || engine.status !== 'playing') return
  cleanupDragListeners()
  dragStartState = {
    plantId,
    conveyorUid,
    startX: clientX,
    startY: clientY,
    pointerId,
    isTouch: pointerType === 'touch',
    dragging: false
  }
  window.addEventListener('pointermove', onWindowDragMove)
  window.addEventListener('pointerup', onWindowDragEnd)
  window.addEventListener('pointercancel', onWindowDragCancel)
  window.addEventListener('touchmove', preventDragTouchScroll, { passive: false })
}

function onWindowDragMove(e) {
  if (!dragStartState || !engine || engine.status !== 'playing') return
  if (dragStartState.pointerId !== null && e.pointerId !== dragStartState.pointerId) return
  if (dragStartState.isTouch && e.cancelable) {
    e.preventDefault()
  }
  const dropY = dragStartState.isTouch ? e.clientY - 24 : e.clientY
  if (!dragStartState.dragging) {
    if (Math.hypot(e.clientX - dragStartState.startX, e.clientY - dragStartState.startY) < 8) {
      return
    }
    dragStartState.dragging = true
    shovelMode.value = false
    selectedPlant.value = dragStartState.plantId
    selectedConveyorUid.value = dragStartState.conveyorUid
    dragGhost.value = {
      plantId: dragStartState.plantId,
      conveyorUid: dragStartState.conveyorUid,
      x: e.clientX,
      y: dropY
    }
  }
  if (dragGhost.value) {
    dragGhost.value.x = e.clientX
    dragGhost.value.y = dropY
  }
  updateHoverCellFromClient(e.clientX, dropY)
}

function onWindowDragCancel(e) {
  if (dragStartState && dragStartState.pointerId !== null && e.pointerId !== dragStartState.pointerId) return
  cleanupDragListeners()
  hoverCell.value = null
}

function onWindowDragEnd(e) {
  if (dragStartState && dragStartState.pointerId !== null && e.pointerId !== dragStartState.pointerId) return
  const state = dragStartState
  const ghost = dragGhost.value
  cleanupDragListeners()
  hoverCell.value = null
  if (!state || !state.dragging || !ghost || !engine || engine.status !== 'playing') return
  suppressNextCardClick = true
  setTimeout(() => {
    suppressNextCardClick = false
  }, 60)
  const dropY = state.isTouch ? e.clientY - 24 : e.clientY
  const cell = clientToLawnCell(e.clientX, dropY)
  if (cell) {
    const res = engine.placePlant(ghost.plantId, cell.row, cell.col, ghost.conveyorUid)
    if (res.ok) {
      selectedPlant.value = null
      selectedConveyorUid.value = null
      syncBattleState(true)
    } else if (res.reason === 'behind_bowling_line') {
      showBattleHint('🎳 坚果保龄球请在红色虚线左侧投掷哦！')
    } else if (res.reason === 'inactive_row') {
      showBattleHint('🌱 请把植物种在绿色草坪上哦！')
    } else if (res.reason === 'occupied') {
      showBattleHint('🌿 这个格子里已经有植物啦，换个空位试试！')
    }
  }
}

function onToggleShovel() {
  if (!engine || engine.status !== 'playing') return
  playClick()
  selectedPlant.value = null
  selectedConveyorUid.value = null
  shovelMode.value = !shovelMode.value
}

function onToggleSpeed() {
  if (!engine || engine.status !== 'playing') return
  playClick()
  engine.speedMultiplier = engine.speedMultiplier > 1 ? 1 : 1.5
  syncBattleState(true)
}

function onTogglePause() {
  if (!engine || (engine.status !== 'playing' && engine.status !== 'paused')) return
  if (engine.status === 'playing') {
    engine.status = 'paused'
    cleanupDragListeners()
    pvzAudio.setPaused(true)
    pvzAudio.playMp3('pause', 0.5)
  } else {
    engine.status = 'playing'
    lastTs = 0
    pvzAudio.playMp3('pause', 0.5)
    pvzAudio.setPaused(false)
  }
  syncBattleState(true)
}

function getNativeFullscreenElement() {
  if (typeof document === 'undefined') return null
  return document.fullscreenElement || document.webkitFullscreenElement || null
}

function getVisibleViewportHeight() {
  if (typeof window === 'undefined') return 0
  const vv = window.visualViewport
  return Math.floor(vv && vv.height > 0 ? vv.height : window.innerHeight)
}

function lockPageScroll(locked) {
  if (typeof document === 'undefined' || !document.body || !document.documentElement) return
  if (locked) {
    if (pageScrollSnapshot === null) {
      pageScrollSnapshot = {
        bodyOverflow: document.body.style.overflow,
        bodyOverscroll: document.body.style.overscrollBehavior,
        htmlOverflow: document.documentElement.style.overflow,
        htmlOverscroll: document.documentElement.style.overscrollBehavior
      }
    }
    document.body.style.overflow = 'hidden'
    document.body.style.overscrollBehavior = 'none'
    document.documentElement.style.overflow = 'hidden'
    document.documentElement.style.overscrollBehavior = 'none'
    if (typeof window !== 'undefined' && window.scrollY > 0) {
      window.scrollTo(0, 0)
    }
  } else if (pageScrollSnapshot !== null) {
    document.body.style.overflow = pageScrollSnapshot.bodyOverflow
    document.body.style.overscrollBehavior = pageScrollSnapshot.bodyOverscroll
    document.documentElement.style.overflow = pageScrollSnapshot.htmlOverflow
    document.documentElement.style.overscrollBehavior = pageScrollSnapshot.htmlOverscroll
    pageScrollSnapshot = null
  }
}

function disconnectStageResizeObserver() {
  if (stageResizeObserver) {
    stageResizeObserver.disconnect()
    stageResizeObserver = null
  }
}

function updateBattleStageSize() {
  if (!isPvzUnlocked.value || viewMode.value !== 'battle') {
    battleViewportHeight.value = 0
    stageFitSize.width = 0
    stageFitSize.height = 0
    return
  }

  const visibleH = getVisibleViewportHeight()
  if (isFullscreen.value) {
    battleViewportHeight.value = visibleH
  } else if (pvzPageRef.value && visibleH > 0) {
    const topOffset = Math.max(0, Math.floor(pvzPageRef.value.getBoundingClientRect().top))
    battleViewportHeight.value = Math.max(300, visibleH - topOffset)
  }

  const viewportEl = stageViewportRef.value
  if (!viewportEl) return
  const rect = viewportEl.getBoundingClientRect()
  const fitted = computeFittedStageSize(rect.width, rect.height, CANVAS_W / CANVAS_H)
  stageFitSize.width = fitted.width
  stageFitSize.height = fitted.height
}

function scheduleBattleStageFit() {
  nextTick(() => {
    updateBattleStageSize()
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => updateBattleStageSize())
    }
  })
}

async function tryElementFullscreen(el) {
  if (!el) return false
  try {
    if (typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen({ navigationUI: 'hide' })
      } catch (err) {
        if (err && err.name === 'TypeError') {
          await el.requestFullscreen()
        } else {
          throw err
        }
      }
      return Boolean(getNativeFullscreenElement())
    }
    if (typeof el.webkitRequestFullscreen === 'function') {
      el.webkitRequestFullscreen()
      return true
    }
  } catch {}
  return false
}

async function requestNativeFullscreen() {
  if (typeof document === 'undefined') return false
  // 优先对游戏主容器请求原生全屏（iPadOS Safari 对容器元素兼容更好，且带 navigationUI: hide）
  const containerOk = await tryElementFullscreen(pvzPageRef.value)
  if (containerOk) return true
  return tryElementFullscreen(document.documentElement)
}

function exitNativeFullscreen() {
  if (typeof document === 'undefined' || !getNativeFullscreenElement()) return
  try {
    if (typeof document.exitFullscreen === 'function') {
      const p = document.exitFullscreen()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    } else if (typeof document.webkitExitFullscreen === 'function') {
      document.webkitExitFullscreen()
    }
  } catch {}
}

async function enterFullscreenMode() {
  isFullscreen.value = true
  lockPageScroll(true)
  scheduleBattleStageFit()
  const requested = await requestNativeFullscreen()
  if (!isFullscreen.value) return

  const isNativeNow = Boolean(getNativeFullscreenElement())
  if (isNativeNow) {
    enteredNativeFullscreen.value = true
    showBattleHint('已进入全屏模式 · 点右上角「⏸️ 菜单」可暂停或退出全屏', 2600)
  } else if (!requested) {
    // iPad 上 Chrome/Edge/微信等 WKWebView 浏览器或 iOS Safari 禁止网页隐藏地址栏
    const isStandalone =
      (typeof window !== 'undefined' && window.navigator?.standalone === true) ||
      (typeof window !== 'undefined' && window.matchMedia?.('(display-mode: fullscreen), (display-mode: standalone)').matches)
    if (!isStandalone && !shownIpadFullscreenTip) {
      shownIpadFullscreenTip = true
      showBattleHint('已开启沉浸满屏！iPad 彻底隐藏地址栏请用 Safari 或「分享 → 添加到主屏幕」打开', 4600)
    } else {
      showBattleHint('已进入沉浸满屏 · 点右上角「⏸️ 菜单」可退出全屏', 2400)
    }
  }
  scheduleBattleStageFit()
}

function exitFullscreenMode() {
  const shouldExitNative = enteredNativeFullscreen.value || Boolean(getNativeFullscreenElement())
  enteredNativeFullscreen.value = false
  isFullscreen.value = false
  if (shouldExitNative) {
    exitNativeFullscreen()
  }
  if (viewMode.value === 'battle') {
    scheduleBattleStageFit()
  } else {
    battleViewportHeight.value = 0
    stageFitSize.width = 0
    stageFitSize.height = 0
  }
}

function exitFullscreenAndResume() {
  playClick()
  exitFullscreenMode()
  if (engine && engine.status === 'paused') {
    engine.status = 'playing'
    lastTs = 0
    pvzAudio.setPaused(false)
    syncBattleState(true)
  }
}

function toggleFullscreen() {
  playClick()
  if (isFullscreen.value) {
    exitFullscreenMode()
  } else {
    enterFullscreenMode()
  }
}

function handleFullscreenChange() {
  const nativeEl = getNativeFullscreenElement()
  if (nativeEl && isFullscreen.value) {
    enteredNativeFullscreen.value = true
    scheduleBattleStageFit()
    return
  }
  if (!nativeEl && enteredNativeFullscreen.value) {
    enteredNativeFullscreen.value = false
    if (isFullscreen.value) {
      isFullscreen.value = false
      scheduleBattleStageFit()
    }
    return
  }
  if (viewMode.value === 'battle') {
    scheduleBattleStageFit()
  }
}

function handleViewportResize() {
  if (isPvzUnlocked.value && viewMode.value === 'battle') {
    updateBattleStageSize()
  }
}

function clientToCanvasPos(clientX, clientY) {
  const canvas = canvasRef.value
  if (!canvas) return null
  const rect = canvas.getBoundingClientRect()
  if (!rect.width || !rect.height) return null
  if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
    return null
  }
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((clientY - rect.top) / rect.height) * CANVAS_H
  }
}

function clientToLawnCell(clientX, clientY) {
  const pos = clientToCanvasPos(clientX, clientY)
  return pos ? pointToCell(pos.x, pos.y) : null
}

function updateHoverCellFromClient(clientX, clientY) {
  hoverCell.value = clientToLawnCell(clientX, clientY)
}

function onCanvasPointerMove(e) {
  updateHoverCellFromClient(e.clientX, e.clientY)
  // 支持按住滑过草坪连收多颗阳光，触屏扩大拾取半径更顺滑
  if (isPointerDownOnCanvas && engine && engine.status === 'playing' && !selectedPlant.value && !shovelMode.value) {
    const pos = clientToCanvasPos(e.clientX, e.clientY)
    const radius = e.pointerType === 'touch' ? 68 : 54
    if (pos && engine.collectSunAt(pos.x, pos.y, radius) > 0) {
      syncBattleState(false)
    }
  }
}

function onCanvasPointerLeave() {
  hoverCell.value = null
  isPointerDownOnCanvas = false
}

function onCanvasPointerDown(e) {
  if (!engine || engine.status !== 'playing') return
  if (e.pointerType === 'touch' && e.cancelable) {
    e.preventDefault()
  }
  // 右键取消选中
  if (e.button === 2) {
    selectedPlant.value = null
    selectedConveyorUid.value = null
    shovelMode.value = false
    return
  }

  isPointerDownOnCanvas = true
  const pos = clientToCanvasPos(e.clientX, e.clientY)
  if (!pos) return

  // 1. 优先收集阳光球
  const sunRadius = e.pointerType === 'touch' ? 68 : 54
  const collected = engine.collectSunAt(pos.x, pos.y, sunRadius)
  if (collected > 0) {
    syncBattleState(false)
    return
  }

  // 2. 草坪格子交互（铲除或种植）
  const cell = pointToCell(pos.x, pos.y)
  if (!cell) return

  if (shovelMode.value) {
    if (engine.removePlantAt(cell.row, cell.col)) {
      shovelMode.value = false
      syncBattleState(true)
    }
    return
  }

  if (selectedPlant.value) {
    const res = engine.placePlant(selectedPlant.value, cell.row, cell.col, selectedConveyorUid.value)
    if (res.ok) {
      selectedPlant.value = null
      selectedConveyorUid.value = null
      syncBattleState(true)
    } else if (res.reason === 'behind_bowling_line') {
      showBattleHint('🎳 坚果保龄球请在红色虚线左侧投掷哦！')
    } else if (res.reason === 'inactive_row') {
      showBattleHint('🌱 请把植物种在绿色草坪上哦！')
    } else if (res.reason === 'occupied') {
      showBattleHint('🌿 这个格子里已经有植物啦，换个空位试试！')
    }
  }
}

function onCanvasPointerUp() {
  isPointerDownOnCanvas = false
}

function handleKeyDown(e) {
  if (e.key === 'Escape') {
    if (exitConfirm.visible) {
      cancelExitConfirm()
    } else if (selectedPlant.value || shovelMode.value) {
      selectedPlant.value = null
      selectedConveyorUid.value = null
      shovelMode.value = false
    } else if (showAlmanac.value) {
      showAlmanac.value = false
    } else if (showParentGate.value) {
      showParentGate.value = false
    } else if (isFullscreen.value) {
      exitFullscreenMode()
    }
  }
}

function handleBeforeUnload(e) {
  if (!isBattleInProgress.value) return
  e.preventDefault()
  e.returnValue = ''
}

function handleVisibilityChange() {
  if (typeof document === 'undefined') return
  if (document.hidden) {
    if (engine && viewMode.value === 'battle' && engine.status === 'playing') {
      engine.status = 'paused'
      cleanupDragListeners()
      pvzAudio.setPaused(true)
      syncBattleState(true)
    } else {
      pvzAudio.stopAll()
    }
  }
}

watch(soundEnabled, enabled => {
  pvzAudio.setMuted(!enabled)
})

watch([isPvzUnlocked, viewMode, isFullscreen, stageViewportRef], ([unlocked, mode, , el]) => {
  disconnectStageResizeObserver()
  if (unlocked && mode === 'battle') {
    lockPageScroll(true)
    scheduleBattleStageFit()
    if (el && typeof ResizeObserver !== 'undefined') {
      stageResizeObserver = new ResizeObserver(() => {
        updateBattleStageSize()
      })
      stageResizeObserver.observe(el)
    }
  } else {
    lockPageScroll(false)
    battleViewportHeight.value = 0
    stageFitSize.width = 0
    stageFitSize.height = 0
  }
})

onBeforeRouteLeave(() => {
  if (isBattleInProgress.value) {
    // 弹窗已打开时重复按返回键，直接拦截，等待用户确认
    if (exitConfirm.visible) return false
    return new Promise(resolve => {
      pendingRouteLeaveResolver = resolve
      openExitConfirm({
        action: 'route',
        title: '确定要离开当前战斗吗？',
        message: `离开游戏页面将结束本局战斗（进度不会保存，已消耗的 ${PVZ_LEVEL_TICKET_COST} 积分不退还）。`,
        confirmText: '✕ 确认离开'
      })
    })
  }
  shutdownPvz()
  return true
})

onDeactivated(() => {
  shutdownPvz()
})

onBeforeUnmount(() => {
  shutdownPvz()
})

onMounted(() => {
  isMounted = true
  refreshDailyPoints()
  pvzAudio.setMuted(!soundEnabled.value)
  pvzAudio.stopAll()
  sharedPvzAssets.loadAll(pct => {
    assetLoadPct.value = pct
  })
  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('beforeunload', handleBeforeUnload)
  window.addEventListener('resize', handleViewportResize)
  window.addEventListener('orientationchange', handleViewportResize)
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', handleViewportResize)
    window.visualViewport.addEventListener('scroll', handleViewportResize)
  }
  document.addEventListener('visibilitychange', handleVisibilityChange)
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange)
})

onUnmounted(() => {
  isMounted = false
  shutdownPvz()
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  window.removeEventListener('resize', handleViewportResize)
  window.removeEventListener('orientationchange', handleViewportResize)
  if (window.visualViewport) {
    window.visualViewport.removeEventListener('resize', handleViewportResize)
    window.visualViewport.removeEventListener('scroll', handleViewportResize)
  }
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  document.removeEventListener('webkitfullscreenchange', handleFullscreenChange)
})
</script>

<style scoped>
.pvz-page {
  max-width: 1280px;
  width: 100%;
  margin: 0 auto;
  padding: 16px 20px 36px;
}

/* 战斗态单屏锁死不上下滚动（普通模式与全屏模式均适配 iPad 触屏拖拽） */
.pvz-page.battle-active {
  max-width: 1320px;
  padding: 6px 10px 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  touch-action: none;
  overscroll-behavior: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.pvz-page.fullscreen-stage,
.pvz-page:fullscreen,
.pvz-page:-webkit-full-screen {
  position: fixed;
  inset: 0;
  z-index: 2600;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  max-width: none;
  overflow: hidden;
  background: #1a2e05;
  padding: max(8px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
}

.pvz-page::backdrop {
  background: #1a2e05;
}

/* iPadOS Safari 原生全屏时给顶部留出安全距，避开系统左上角取消全屏热区 */
.pvz-page.fullscreen-stage.native-fullscreen {
  padding-top: max(18px, env(safe-area-inset-top));
  padding-left: max(20px, env(safe-area-inset-left));
  padding-right: max(20px, env(safe-area-inset-right));
}

.pvz-page.battle-active .pvz-battle-shell,
.pvz-page.fullscreen-stage .pvz-battle-shell {
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: 6px;
  touch-action: none;
}

.pvz-page.battle-active :deep(.pvz-topbar),
.pvz-page.fullscreen-stage :deep(.pvz-topbar) {
  width: 100%;
  flex-shrink: 0;
}

.battle-stage-viewport {
  width: 100%;
}

.pvz-page.battle-active .battle-stage-viewport,
.pvz-page.fullscreen-stage .battle-stage-viewport {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  touch-action: none;
}

.pvz-page.battle-active .battle-canvas-stage,
.pvz-page.fullscreen-stage .battle-canvas-stage {
  width: auto;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  flex-shrink: 0;
}

/* 锁屏激励页 */
.pvz-lock-shell {
  display: flex;
  justify-content: center;
  padding: 12px 0;
}

.lock-card {
  width: 100%;
  max-width: 820px;
  background: linear-gradient(180deg, #ffffff 0%, #f7fee7 100%);
  border: 2px solid #bbf7d0;
  border-radius: 28px;
  padding: 28px 24px;
  text-align: center;
  box-shadow: 0 18px 42px rgba(22, 101, 52, 0.1);
}

.lock-art-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
  margin-bottom: 16px;
}

.lock-mascot {
  width: 92px;
  height: 112px;
  object-fit: cover;
  border-radius: 16px;
  border: 3px solid #fef08a;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.14);
}

.lock-badge-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.lock-emoji {
  width: 64px;
  height: 64px;
  border-radius: 20px;
  background: linear-gradient(135deg, #fef3c7, #fde68a);
  border: 2px solid #f59e0b;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
}

.lock-tag {
  font-size: 12px;
  font-weight: 900;
  color: #b45309;
  background: #fef3c7;
  padding: 2px 10px;
  border-radius: 999px;
}

.lock-title {
  font-size: 24px;
  font-weight: 900;
  color: #0f172a;
  margin: 0 0 8px;
}

.lock-title strong {
  color: #d97706;
  font-size: 28px;
}

.lock-desc {
  font-size: 14.5px;
  color: #475569;
  max-width: 560px;
  margin: 0 auto 20px;
  line-height: 1.6;
}

.lock-progress-panel {
  max-width: 540px;
  margin: 0 auto 22px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 14px 16px;
}

.lock-progress-head {
  display: flex;
  justify-content: space-between;
  font-size: 13.5px;
  font-weight: 800;
  color: #334155;
  margin-bottom: 8px;
}

.lock-progress-bar {
  height: 14px;
  border-radius: 999px;
  background: #f1f5f9;
  overflow: hidden;
}

.lock-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #f59e0b, #84cc16, #10b981);
  transition: width 0.35s ease;
}

.study-shortcuts {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 18px;
}

.study-jump-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 8px;
  border-radius: 16px;
  border: 1.5px solid #e2e8f0;
  background: #ffffff;
  cursor: pointer;
  transition: all 0.16s ease;
}

.study-jump-card:hover {
  transform: translateY(-2px);
  border-color: #10b981;
  box-shadow: 0 8px 18px rgba(16, 185, 129, 0.12);
}

.s-ico {
  font-size: 24px;
}

.study-jump-card strong {
  font-size: 13px;
  color: #0f172a;
}

.s-pts {
  font-size: 11.5px;
  font-weight: 800;
  color: #059669;
}

.parent-gate-footer {
  padding-top: 8px;
}

.parent-key-btn,
.mini-parent-btn {
  border: 1px dashed #cbd5e1;
  background: rgba(255, 255, 255, 0.8);
  color: #64748b;
  font-size: 12.5px;
  font-weight: 700;
  padding: 6px 14px;
  border-radius: 999px;
  cursor: pointer;
}

.parent-key-btn:hover,
.mini-parent-btn:hover {
  color: #0f172a;
  border-color: #94a3b8;
}

/* 10 关冒险大厅 */
.pvz-lobby {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.lobby-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
  padding: 20px 24px;
  border-radius: 24px;
  background: linear-gradient(135deg, #ecfccb 0%, #dcfce7 55%, #fef9c3 100%);
  border: 2px solid #86efac;
  box-shadow: 0 12px 28px rgba(22, 163, 74, 0.1);
}

.lobby-pill-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.unlocked-pill,
.sun-budget-pill,
.trophy-pill {
  font-size: 12px;
  font-weight: 800;
  padding: 4px 12px;
  border-radius: 999px;
}

.unlocked-pill {
  background: #15803d;
  color: #ffffff;
}

.sun-budget-pill {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fcd34d;
}

.sun-budget-pill.low {
  background: #fee2e2;
  color: #b91c1c;
  border-color: #fca5a5;
}

.lobby-action-btn.need-study-btn {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #ffffff;
  border-color: #b45309;
}

.insufficient-points-banner {
  background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
  border: 2px solid #f59e0b;
  border-radius: 20px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 8px 20px rgba(245, 158, 11, 0.12);
}

.insufficient-head {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: #78350f;
}

.insufficient-head strong {
  font-size: 15px;
  color: #b45309;
}

.insufficient-head span {
  font-size: 13px;
}

.study-shortcuts.compact {
  margin-bottom: 0;
}

.level-card.no-ticket {
  opacity: 0.72;
  border-style: dashed;
}

.modal-points-note {
  font-size: 12.5px;
  color: #92400e;
  margin: 4px 0 8px;
}

.win-points-pill {
  display: inline-block;
  margin: 0 auto 6px;
  padding: 3px 12px;
  border-radius: 999px;
  background: #fef3c7;
  border: 1.5px solid #f59e0b;
  color: #92400e;
  font-size: 12px;
  font-weight: 900;
}

.trophy-pill {
  background: #f59e0b;
  color: #ffffff;
}

.lobby-title {
  font-size: 24px;
  font-weight: 900;
  color: #14532d;
  margin: 0 0 6px;
}

.lobby-sub {
  font-size: 13.5px;
  color: #365314;
  margin: 0;
}

.lobby-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.lobby-action-btn {
  padding: 10px 16px;
  border-radius: 14px;
  border: 1.5px solid #86efac;
  background: #ffffff;
  color: #14532d;
  font-size: 13.5px;
  font-weight: 800;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.lobby-action-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 14px rgba(21, 128, 61, 0.16);
}

.lobby-action-btn.primary {
  background: linear-gradient(135deg, #16a34a, #15803d);
  color: #ffffff;
  border-color: #14532d;
}

.lobby-action-btn.close-lobby-btn {
  background: #fff1f2;
  color: #be123c;
  border-color: #fecdd3;
}

.lobby-action-btn.close-lobby-btn:hover {
  background: #ffe4e6;
  box-shadow: 0 6px 14px rgba(190, 18, 60, 0.14);
}

/* 8 大主题选择条 */
.theme-picker-bar {
  background: #ffffff;
  border: 1.5px solid #e2e8f0;
  border-radius: 20px;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.theme-bar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.theme-bar-label {
  font-size: 13.5px;
  font-weight: 900;
  color: #334155;
}

.auto-theme-pill {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1.5px solid #cbd5e1;
  background: #f8fafc;
  color: #475569;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
  transition: all 0.15s ease;
}

.auto-theme-pill.active {
  border-color: #16a34a;
  background: #dcfce7;
  color: #15803d;
  box-shadow: 0 0 0 2px rgba(22, 163, 74, 0.18);
}

.theme-cards-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.theme-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: 14px;
  border: 2px solid #e2e8f0;
  background: #f8fafc;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s ease;
}

.theme-chip.active {
  border-color: #16a34a;
  background: #f0fdf4;
  box-shadow: 0 0 0 2px rgba(22, 163, 74, 0.2);
}

.theme-thumb {
  width: 60px;
  height: 36px;
  object-fit: cover;
  border-radius: 8px;
  flex-shrink: 0;
}

.theme-thumb.thumb-night {
  filter: brightness(0.62) hue-rotate(155deg) saturate(1.4);
}

.theme-thumb.thumb-sunset {
  filter: sepia(0.35) saturate(1.45) hue-rotate(-14deg);
}

.theme-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.theme-info strong {
  font-size: 12.5px;
  color: #0f172a;
}

.theme-info span {
  font-size: 11px;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.levels-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.levels-section-head h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 900;
  color: #0f172a;
}

.levels-head-right {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  font-weight: 800;
  color: #475569;
}

.levels-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.level-card {
  background: #ffffff;
  border: 2px solid #e2e8f0;
  border-radius: 18px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  transition: transform 0.16s ease, box-shadow 0.16s ease;
}

.level-card:not(.locked):hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 22px rgba(15, 23, 42, 0.1);
}

.level-card.cleared {
  border-color: #86efac;
  background: #f0fdf4;
}

.level-card.current {
  border-color: #f59e0b;
  background: #fffbeb;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.25);
}

.level-card.locked {
  opacity: 0.62;
  cursor: not-allowed;
  background: #f8fafc;
}

.level-top-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
}

.level-code-group {
  display: flex;
  align-items: center;
  gap: 6px;
}

.level-code {
  font-size: 15px;
  font-weight: 900;
  color: #15803d;
}

.level-wave-tag {
  font-size: 10.5px;
  font-weight: 800;
  color: #92400e;
  background: #fef3c7;
  border: 1px solid #fde68a;
  padding: 1px 6px;
  border-radius: 999px;
}

.level-scene-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}

.level-scene-badge {
  font-size: 11px;
  font-weight: 800;
  color: #0f766e;
  background: #f0fdfa;
  border: 1px solid #99f6e4;
  padding: 1px 8px;
  border-radius: 999px;
}

.level-boss-badge {
  font-size: 10.5px;
  font-weight: 900;
  color: #991b1b;
  background: #fee2e2;
  border: 1px solid #fca5a5;
  padding: 1px 7px;
  border-radius: 999px;
}

.level-diff-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.level-diff-stars {
  font-size: 11.5px;
  letter-spacing: 1px;
  font-weight: 900;
}

.level-diff-label {
  font-size: 10.5px;
  font-weight: 800;
  padding: 1px 7px;
  border-radius: 999px;
}

.level-diff-stars.diff-1,
.level-diff-stars.diff-2 {
  color: #16a34a;
}
.level-diff-label.diff-1,
.level-diff-label.diff-2 {
  color: #166534;
  background: #dcfce7;
}

.level-diff-stars.diff-3 {
  color: #d97706;
}
.level-diff-label.diff-3 {
  color: #92400e;
  background: #fef3c7;
}

.level-diff-stars.diff-4 {
  color: #ea580c;
}
.level-diff-label.diff-4 {
  color: #9a3412;
  background: #ffedd5;
}

.level-diff-stars.diff-5 {
  color: #dc2626;
}
.level-diff-label.diff-5 {
  color: #991b1b;
  background: #fee2e2;
}

.level-status-tag {
  font-size: 11px;
  font-weight: 800;
  color: #475569;
}

.level-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 900;
  color: #0f172a;
}

.level-desc {
  margin: 0;
  font-size: 12px;
  color: #64748b;
  line-height: 1.45;
  flex: 1;
}

.level-unlock-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px dashed #cbd5e1;
  font-size: 12px;
  color: #334155;
}

.unlock-plant-thumb {
  width: 30px;
  height: 36px;
  object-fit: contain;
}

.trophy-mini {
  font-size: 22px;
}

/* 战场区域 */
.pvz-battle-shell {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.battle-canvas-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 18px;
  overflow: hidden;
  background: #14532d;
  border: 3px solid #3f220d;
  box-shadow: 0 14px 36px rgba(15, 23, 42, 0.24);
}

.pvz-canvas {
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
  user-select: none;
  cursor: pointer;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  z-index: 30;
  background: rgba(20, 83, 45, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fef08a;
}

.loading-box {
  text-align: center;
  font-weight: 800;
}

.loading-emoji {
  font-size: 42px;
  margin-bottom: 8px;
}

.wave-banner {
  position: absolute;
  top: 18%;
  left: 50%;
  transform: translateX(-50%);
  z-index: 15;
  padding: 10px 28px;
  border-radius: 16px;
  font-size: 22px;
  font-weight: 900;
  color: #ffffff;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.85);
  background: rgba(185, 28, 28, 0.88);
  border: 3px solid #fef08a;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
  pointer-events: none;
  white-space: nowrap;
}

.wave-banner.info {
  background: rgba(21, 128, 61, 0.9);
}

.stage-toast-pill {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 35;
  max-width: 92%;
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.88);
  border: 1.5px solid rgba(254, 240, 138, 0.55);
  color: #fef9c3;
  font-size: 13px;
  font-weight: 800;
  text-align: center;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  pointer-events: none;
}

.battle-hint-strip {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 8px;
  z-index: 10;
  background: rgba(15, 23, 42, 0.68);
  color: #fef9c3;
  font-size: 12.5px;
  font-weight: 700;
  padding: 6px 14px;
  border-radius: 999px;
  text-align: center;
  pointer-events: none;
}

/* 弹窗 & 原版牌匾 */
.battle-modal-backdrop,
.overlay-modal {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(15, 23, 42, 0.68);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.battle-modal-backdrop {
  position: absolute;
  z-index: 40;
}

.battle-modal-backdrop.confirm-backdrop {
  z-index: 65;
  background: rgba(15, 23, 42, 0.78);
}

.exit-confirm-modal {
  background: #fffbeb;
  border: 3px solid #dc2626;
  border-radius: 22px;
  padding: 22px 24px;
  text-align: center;
  max-width: 420px;
  width: 100%;
  color: #451a03;
  box-shadow: 0 20px 44px rgba(15, 23, 42, 0.42);
}

.exit-confirm-modal .confirm-icon {
  font-size: 38px;
  line-height: 1;
  margin-bottom: 8px;
}

.exit-confirm-modal h3 {
  margin: 0 0 8px;
  font-size: 18px;
  font-weight: 900;
  color: #991b1b;
}

.exit-confirm-modal p {
  margin: 0 0 14px;
  font-size: 13.5px;
  line-height: 1.55;
  color: #78350f;
}

.pause-modal,
.parent-dialog {
  background: #fffbeb;
  border: 3px solid #92400e;
  border-radius: 22px;
  padding: 24px;
  text-align: center;
  max-width: 440px;
  width: 100%;
  color: #451a03;
}

.plaque-modal {
  position: relative;
  width: min(520px, 92%);
  aspect-ratio: 4 / 3;
  display: flex;
  align-items: center;
  justify-content: center;
}

.plaque-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
}

.plaque-content {
  position: relative;
  z-index: 2;
  width: 78%;
  margin-top: 24%;
  text-align: center;
  color: #451a03;
}

.plaque-content.lose-content {
  color: #fffbeb;
  margin-top: 22%;
}

.plaque-subtitle {
  font-size: 13px;
  font-weight: 800;
  margin: 0 0 8px;
}

.unlock-reward-showcase {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin-bottom: 12px;
}

.reward-plant-img {
  width: 68px;
  height: 80px;
  object-fit: contain;
}

.reward-trophy {
  font-size: 46px;
}

.unlock-reward-showcase h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 900;
}

.unlock-reward-showcase p {
  margin: 0;
  font-size: 12px;
  color: #78350f;
}

.modal-btns {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 10px;
}

.m-btn {
  padding: 8px 16px;
  border-radius: 12px;
  border: 2px solid #92400e;
  background: #fef3c7;
  color: #78350f;
  font-size: 13px;
  font-weight: 900;
  cursor: pointer;
}

.m-btn.primary {
  background: linear-gradient(135deg, #16a34a, #15803d);
  color: #ffffff;
  border-color: #14532d;
}

.m-btn.danger {
  background: #fee2e2;
  color: #b91c1c;
  border-color: #fca5a5;
}

.drag-ghost-img {
  position: fixed;
  z-index: 5000;
  width: 66px;
  height: 78px;
  object-fit: contain;
  transform: translate(-50%, -50%);
  pointer-events: none;
  opacity: 0.88;
  filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.35));
}

.drag-ghost-img.red-nut-ghost {
  filter: hue-rotate(-35deg) saturate(2.8) drop-shadow(0 8px 14px rgba(239, 68, 68, 0.55));
}

/* 图鉴弹窗 */
.almanac-dialog {
  background: #fffbeb;
  border: 3px solid #92400e;
  border-radius: 24px;
  max-width: 900px;
  width: 100%;
  max-height: 85vh;
  overflow-y: auto;
  padding: 20px 24px;
}

.almanac-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.almanac-head h2 {
  margin: 0;
  font-size: 20px;
  color: #451a03;
}

.close-x {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1.5px solid #d97706;
  background: #fef3c7;
  font-weight: 900;
  cursor: pointer;
}

.almanac-subhead {
  font-size: 15px;
  font-weight: 900;
  color: #78350f;
  margin: 14px 0 10px;
}

.almanac-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.almanac-item {
  display: flex;
  gap: 12px;
  align-items: center;
  background: #ffffff;
  border: 1.5px solid #fde68a;
  border-radius: 14px;
  padding: 10px;
}

.almanac-item.locked {
  opacity: 0.55;
  filter: grayscale(0.8);
}

.almanac-img {
  width: 54px;
  height: 66px;
  object-fit: contain;
  flex-shrink: 0;
}

.almanac-info {
  flex: 1;
  min-width: 0;
}

.almanac-name-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.almanac-cost {
  font-size: 12px;
  font-weight: 900;
  color: #b45309;
  background: #fef3c7;
  padding: 2px 8px;
  border-radius: 999px;
}

.almanac-role {
  display: inline-block;
  font-size: 11px;
  font-weight: 800;
  color: #15803d;
  margin: 2px 0;
}

.almanac-info p,
.zombie-guide-card p {
  margin: 4px 0 0;
  font-size: 12px;
  color: #475569;
  line-height: 1.45;
}

.zombie-guide-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.zombie-guide-card {
  background: #ffffff;
  border: 1.5px solid #cbd5e1;
  border-radius: 14px;
  padding: 10px 12px;
}

.zombie-guide-card.tier-hard {
  border-color: #fdba74;
  background: #fff7ed;
}

.zombie-guide-card.tier-boss {
  border-color: #f87171;
  background: #fef2f2;
}

.zombie-title-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.zombie-tier-badge {
  font-size: 10px;
  font-weight: 900;
  padding: 1px 6px;
  border-radius: 999px;
  flex-shrink: 0;
}

.zombie-tier-badge.tier-normal {
  color: #475569;
  background: #f1f5f9;
}

.zombie-tier-badge.tier-elite {
  color: #0369a1;
  background: #e0f2fe;
}

.zombie-tier-badge.tier-hard {
  color: #9a3412;
  background: #ffedd5;
}

.zombie-tier-badge.tier-boss {
  color: #ffffff;
  background: #dc2626;
}

.math-challenge-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin: 14px 0;
}

.math-expr {
  font-size: 22px;
  font-weight: 900;
  color: #b45309;
}

.math-input {
  width: 110px;
  padding: 8px 12px;
  border-radius: 10px;
  border: 2px solid #d97706;
  font-size: 18px;
  font-weight: 900;
  text-align: center;
}

.parent-err {
  color: #dc2626;
  font-size: 13px;
  font-weight: 800;
  margin: 0 0 8px;
}

@media (max-width: 1024px) {
  .levels-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .theme-cards-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .pvz-page {
    padding: 10px 10px 24px;
  }
  .study-shortcuts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .study-jump-card:last-child {
    grid-column: span 2;
  }
  .almanac-grid,
  .zombie-guide-grid {
    grid-template-columns: 1fr;
  }
  .wave-banner {
    font-size: 15px;
    padding: 6px 14px;
  }
}
</style>
