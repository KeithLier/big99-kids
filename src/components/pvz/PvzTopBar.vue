<template>
  <div class="pvz-topbar">
    <!-- 左侧：阳光计数器 / 特殊模式徽章 -->
    <div class="sun-bank-box" :class="{ special: mode !== 'standard' }">
      <template v-if="mode === 'standard'">
        <div class="sun-icon-spin">☀️</div>
        <div class="sun-count-num">{{ sun }}</div>
      </template>
      <template v-else>
        <div class="special-mode-icon">{{ mode === 'bowling' ? '🎳' : '⚙️' }}</div>
        <div class="special-mode-text">{{ mode === 'bowling' ? '保龄球' : '传送带' }}</div>
      </template>
    </div>

    <!-- 中间：原版种子卡片槽 OR 传送带卡槽 -->
    <div v-if="mode === 'standard'" class="seed-slots-row">
      <button
        v-for="pid in availablePlants"
        :key="pid"
        type="button"
        class="seed-packet"
        :class="{
          selected: selectedPlant === pid,
          disabled: !isCardReady(pid)
        }"
        :disabled="!isCardReady(pid)"
        @click="$emit('select-plant', pid)"
        @pointerdown="onCardPointerDown($event, pid, null)"
      >
        <img
          :src="getCardBgUrl(pid)"
          alt=""
          class="packet-bg"
          draggable="false"
        />
        <img
          :src="getPlantImgUrl(pid)"
          :alt="getPlantName(pid)"
          class="packet-plant-img"
          draggable="false"
        />
        <span class="packet-name">{{ getPlantName(pid) }}</span>
        <span class="packet-cost">{{ getPlantCost(pid) }}</span>

        <!-- 冷却遮罩 -->
        <div
          v-if="(cooldowns[pid] || 0) > 0"
          class="packet-cd-mask"
          :style="{ height: getCooldownPct(pid) + '%' }"
        >
          <span class="cd-sec">{{ Math.ceil(cooldowns[pid]) }}s</span>
        </div>
      </button>
    </div>

    <!-- 传送带模式（第 5 关保龄球 & 第 10 关终极决战） -->
    <div v-else class="conveyor-track">
      <div v-if="conveyorCards.length === 0" class="conveyor-empty">
        ⚙️ 传送带正在运送植物卡牌...
      </div>
      <button
        v-for="card in conveyorCards"
        :key="card.uid"
        type="button"
        class="seed-packet conveyor-card"
        :class="{
          selected: selectedConveyorUid === card.uid,
          explosive: card.plantId === 'bowling_explode',
          disabled: status !== 'playing'
        }"
        :disabled="status !== 'playing'"
        @click="$emit('select-conveyor', card)"
        @pointerdown="onCardPointerDown($event, card.plantId, card.uid)"
      >
        <img :src="getCardBgUrl(card.plantId)" alt="" class="packet-bg" draggable="false" />
        <img
          :src="getPlantImgUrl(card.plantId)"
          :alt="getPlantName(card.plantId)"
          class="packet-plant-img"
          :class="{ 'red-nut-tint': card.plantId === 'bowling_explode' }"
          draggable="false"
        />
        <span class="packet-name">{{ getPlantName(card.plantId) }}</span>
        <span class="packet-cost free-tag">免费</span>
      </button>
    </div>

    <!-- 右侧工具栏：铁铲 + 波次进度 + 控制按钮 -->
    <div class="hud-right-tools">
      <button
        v-if="hasShovel"
        type="button"
        class="shovel-btn"
        :class="{ active: shovelMode }"
        :disabled="status !== 'playing'"
        title="点击后点草坪植物即可铲除"
        @click="$emit('toggle-shovel')"
      >
        <span class="shovel-icon">🪓</span>
        <span class="shovel-label">铁铲</span>
      </button>

      <div class="wave-progress-box">
        <div class="wave-meta">
          <span class="level-code-tag">{{ levelCode }} · 第{{ currentWave }}/{{ totalWaves }}波</span>
          <span class="kill-tag">击退 {{ killedZombies }}</span>
        </div>
        <div class="wave-bar-track">
          <div class="wave-bar-fill" :style="{ width: Math.round(waveProgress * 100) + '%' }"></div>
          <template v-if="flagPositions.length > 0">
            <span
              v-for="(fp, idx) in flagPositions"
              :key="idx"
              class="wave-flag-marker"
              :class="{ reached: waveProgress >= fp - 0.001 }"
              :style="{ left: Math.round(fp * 100) + '%' }"
              :title="`第 ${idx + 1} 大波僵尸旗帜`"
            >🚩</span>
          </template>
          <span v-else-if="flags > 0" class="wave-flag-marker" style="left: 100%" title="大波僵尸旗帜">🚩</span>
        </div>
      </div>

      <div class="mini-ctrl-btns">
        <button
          type="button"
          class="ctrl-btn"
          :disabled="status !== 'playing'"
          title="切换游戏倍速"
          @click="$emit('toggle-speed')"
        >
          {{ speedMultiplier > 1 ? '⏩ 1.5x' : '▶ 1x' }}
        </button>
        <button
          type="button"
          class="ctrl-btn"
          :class="{ 'menu-ctrl-btn': isFullscreen }"
          :disabled="status !== 'playing' && status !== 'paused'"
          :title="isFullscreen ? '暂停 / 退出全屏 / 返回大厅' : '暂停/继续'"
          @click="$emit('toggle-pause')"
        >
          {{ isFullscreen ? (paused ? '▶️ 继续' : '⏸️ 菜单') : (paused ? '▶️' : '⏸️') }}
        </button>
        <!-- 全屏模式下隐藏直接单点退出全屏与关闭按钮，统一收入「⏸️ 菜单」防止 iPad 触屏误触 -->
        <button
          v-if="!isFullscreen"
          type="button"
          class="ctrl-btn fullscreen-btn"
          title="沉浸全屏草坪"
          aria-label="进入全屏"
          @click="$emit('toggle-fullscreen')"
        >
          ⛶ 全屏
        </button>
        <button
          v-if="!isFullscreen"
          type="button"
          class="ctrl-btn exit-btn"
          title="关闭本局并停止音乐"
          aria-label="关闭本局"
          @click="$emit('exit-level')"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { PLANTS_CONFIG } from '../../pvz/config/plants.js'
import { PVZ_IMAGES, getPvzAssetUrl } from '../../pvz/config/assets.js'

const props = defineProps({
  status: { type: String, default: 'playing' },
  mode: { type: String, default: 'standard' },
  levelCode: { type: String, default: '1-1' },
  sun: { type: Number, default: 100 },
  availablePlants: { type: Array, default: () => [] },
  cooldowns: { type: Object, default: () => ({}) },
  conveyorCards: { type: Array, default: () => [] },
  selectedPlant: { type: String, default: null },
  selectedConveyorUid: { type: Number, default: null },
  hasShovel: { type: Boolean, default: false },
  shovelMode: { type: Boolean, default: false },
  waveProgress: { type: Number, default: 0 },
  currentWave: { type: Number, default: 0 },
  totalWaves: { type: Number, default: 1 },
  flagPositions: { type: Array, default: () => [] },
  flags: { type: Number, default: 0 },
  killedZombies: { type: Number, default: 0 },
  speedMultiplier: { type: Number, default: 1 },
  paused: { type: Boolean, default: false },
  isFullscreen: { type: Boolean, default: false }
})

const emit = defineEmits([
  'select-plant',
  'select-conveyor',
  'start-drag',
  'toggle-shovel',
  'toggle-speed',
  'toggle-pause',
  'toggle-fullscreen',
  'exit-level'
])

function getPlantName(pid) {
  return PLANTS_CONFIG[pid]?.name || pid
}

function getPlantCost(pid) {
  return PLANTS_CONFIG[pid]?.cost ?? 0
}

function getPlantImgUrl(pid) {
  const key = PLANTS_CONFIG[pid]?.imageKey
  return key && PVZ_IMAGES[key] ? getPvzAssetUrl(PVZ_IMAGES[key]) : ''
}

function isCardReady(pid) {
  if (props.status !== 'playing') return false
  if (props.mode !== 'standard') return true
  const cost = getPlantCost(pid)
  return props.sun >= cost && (props.cooldowns[pid] || 0) <= 0
}

function getCardBgUrl(pid) {
  if (props.mode === 'standard' && !isCardReady(pid)) {
    return getPvzAssetUrl(PVZ_IMAGES.card_gray)
  }
  const key = PLANTS_CONFIG[pid]?.cardBgKey || 'card_green'
  return getPvzAssetUrl(PVZ_IMAGES[key] || PVZ_IMAGES.card_green)
}

function getCooldownPct(pid) {
  const maxCd = PLANTS_CONFIG[pid]?.cooldown || 1
  const left = props.cooldowns[pid] || 0
  return Math.min(100, Math.max(0, (left / maxCd) * 100))
}

function onCardPointerDown(e, pid, conveyorUid) {
  if (props.status !== 'playing') return
  if (props.mode === 'standard' && !isCardReady(pid)) return
  if (e.pointerType === 'touch' && typeof e.preventDefault === 'function') {
    e.preventDefault()
  }
  emit('start-drag', {
    plantId: pid,
    conveyorUid,
    clientX: e.clientX,
    clientY: e.clientY,
    pointerId: e.pointerId,
    pointerType: e.pointerType || 'mouse'
  })
}
</script>

<style scoped>
.pvz-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  background: linear-gradient(180deg, #8b5a2b 0%, #6b411e 55%, #543114 100%);
  border: 3px solid #3f220d;
  border-radius: 16px;
  box-shadow: inset 0 2px 4px rgba(255, 224, 178, 0.35), 0 6px 16px rgba(15, 23, 42, 0.25);
  color: #fffbeb;
  flex-wrap: nowrap;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.sun-bank-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 72px;
  padding: 6px 10px;
  border-radius: 12px;
  background: linear-gradient(180deg, #fef3c7 0%, #fde68a 100%);
  border: 2px solid #b45309;
  box-shadow: inset 0 2px 4px rgba(255, 255, 255, 0.8);
  color: #78350f;
}

.sun-bank-box.special {
  background: linear-gradient(180deg, #e0f2fe 0%, #bae6fd 100%);
  border-color: #0369a1;
  color: #0c4a6e;
}

.sun-icon-spin {
  font-size: 22px;
  line-height: 1;
}

.sun-count-num {
  font-size: 18px;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
  margin-top: 2px;
}

.special-mode-icon {
  font-size: 20px;
  line-height: 1;
}

.special-mode-text {
  font-size: 12px;
  font-weight: 900;
  margin-top: 2px;
}

.seed-slots-row,
.conveyor-track {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 2px 4px;
  scrollbar-width: none;
  touch-action: pan-x;
  -webkit-overflow-scrolling: touch;
}

.seed-slots-row::-webkit-scrollbar,
.conveyor-track::-webkit-scrollbar {
  display: none;
}

.conveyor-track {
  background: repeating-linear-gradient(
    90deg,
    #334155 0px,
    #334155 16px,
    #475569 16px,
    #475569 32px
  );
  border: 2px solid #1e293b;
  border-radius: 10px;
  min-height: 78px;
  padding: 4px 8px;
}

.conveyor-empty {
  font-size: 12.5px;
  font-weight: 700;
  color: #cbd5e1;
  padding: 0 12px;
}

.seed-packet {
  position: relative;
  width: 64px;
  height: 74px;
  border: none;
  border-radius: 10px;
  padding: 0;
  background: transparent;
  cursor: pointer;
  flex-shrink: 0;
  overflow: hidden;
  transition: transform 0.14s ease, box-shadow 0.14s ease;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  touch-action: none;
}

.seed-packet:not(:disabled):hover {
  transform: translateY(-2px);
}

.seed-packet.selected {
  transform: translateY(-4px) scale(1.05);
  box-shadow: 0 0 0 3px #facc15, 0 8px 16px rgba(250, 204, 21, 0.45);
  z-index: 2;
}

.seed-packet.explosive {
  box-shadow: 0 0 0 2px #ef4444;
}

.seed-packet.disabled {
  cursor: not-allowed;
  filter: grayscale(0.6) brightness(0.8);
}

.packet-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  pointer-events: none;
}

.packet-plant-img {
  position: relative;
  z-index: 1;
  width: 48px;
  height: 52px;
  object-fit: contain;
  margin-top: 2px;
  filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.28));
  pointer-events: none;
}

.packet-plant-img.red-nut-tint {
  filter: hue-rotate(-35deg) saturate(2.8) drop-shadow(0 0 4px rgba(239, 68, 68, 0.8));
}

.packet-name {
  position: absolute;
  left: 2px;
  right: 2px;
  bottom: 16px;
  z-index: 2;
  font-size: 10px;
  font-weight: 900;
  color: #ffffff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.packet-cost {
  position: absolute;
  left: 4px;
  right: 4px;
  bottom: 2px;
  z-index: 2;
  background: rgba(255, 251, 235, 0.92);
  color: #78350f;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 900;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}

.packet-cost.free-tag {
  background: #fef08a;
  color: #854d0e;
}

.packet-cd-mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 3;
  background: rgba(15, 23, 42, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
}

.cd-sec {
  font-size: 13px;
  font-weight: 900;
  color: #fef08a;
}

.hud-right-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.shovel-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 58px;
  border-radius: 12px;
  border: 2px solid #92400e;
  background: linear-gradient(180deg, #d97706 0%, #92400e 100%);
  color: #fffbeb;
  cursor: pointer;
  font-weight: 900;
  transition: transform 0.14s ease, box-shadow 0.14s ease;
}

.shovel-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.shovel-btn.active {
  background: linear-gradient(180deg, #ef4444 0%, #b91c1c 100%);
  border-color: #fef08a;
  box-shadow: 0 0 0 3px rgba(250, 204, 21, 0.65);
  transform: scale(1.06);
}

.shovel-icon {
  font-size: 20px;
  line-height: 1;
}

.shovel-label {
  font-size: 11px;
  margin-top: 2px;
}

.wave-progress-box {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 152px;
  padding: 6px 12px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.35);
  border: 1px solid rgba(255, 251, 235, 0.2);
}

.wave-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.level-code-tag {
  color: #fde047;
}

.kill-tag {
  color: #e2e8f0;
}

.wave-bar-track {
  position: relative;
  height: 10px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.65);
  overflow: visible;
}

.wave-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #84cc16, #22c55e);
  transition: width 0.25s ease;
}

.wave-flag-marker {
  position: absolute;
  top: -7px;
  transform: translateX(-55%);
  font-size: 12px;
  opacity: 0.72;
  transition: transform 0.2s ease, opacity 0.2s ease;
  pointer-events: none;
}

.wave-flag-marker.reached {
  opacity: 1;
  transform: translateX(-55%) translateY(-3px) scale(1.14);
}

.mini-ctrl-btns {
  display: flex;
  align-items: center;
  gap: 5px;
}

.ctrl-btn {
  height: 36px;
  padding: 0 9px;
  border-radius: 10px;
  border: 1.5px solid rgba(255, 251, 235, 0.3);
  background: rgba(15, 23, 42, 0.42);
  color: #fffbeb;
  font-size: 12.5px;
  font-weight: 800;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
}

.ctrl-btn.menu-ctrl-btn {
  background: rgba(15, 23, 42, 0.62);
  border-color: rgba(254, 240, 138, 0.55);
  padding: 0 11px;
}

.ctrl-btn.fullscreen-btn.active {
  background: rgba(22, 163, 74, 0.85);
  border-color: rgba(187, 247, 208, 0.7);
}

.ctrl-btn:hover:not(:disabled) {
  background: rgba(15, 23, 42, 0.68);
}

.ctrl-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ctrl-btn.exit-btn {
  background: rgba(185, 28, 28, 0.8);
  border-color: rgba(254, 202, 202, 0.5);
}

.ctrl-btn.exit-btn:hover {
  background: rgba(220, 38, 38, 0.95);
}

@media (max-width: 1180px) {
  .pvz-topbar {
    padding: 5px 8px;
    gap: 6px;
  }
  .sun-bank-box {
    min-width: 58px;
    padding: 4px 7px;
  }
  .sun-icon-spin {
    font-size: 18px;
  }
  .sun-count-num {
    font-size: 15px;
  }
  .seed-packet {
    width: 54px;
    height: 64px;
  }
  .conveyor-track {
    min-height: 68px;
  }
  .packet-plant-img {
    width: 40px;
    height: 42px;
  }
  .packet-name {
    font-size: 9px;
    bottom: 14px;
  }
  .packet-cost {
    font-size: 10px;
  }
  .shovel-btn {
    width: 46px;
    height: 52px;
  }
  .wave-progress-box {
    min-width: 122px;
    padding: 4px 8px;
  }
  .ctrl-btn {
    height: 34px;
    padding: 0 8px;
    font-size: 12px;
  }
}

@media (max-width: 900px) {
  .pvz-topbar {
    padding: 5px 6px;
    gap: 5px;
    flex-wrap: wrap;
  }
  .seed-packet {
    width: 50px;
    height: 60px;
  }
  .conveyor-track {
    min-height: 64px;
  }
  .packet-plant-img {
    width: 36px;
    height: 38px;
  }
  .wave-progress-box {
    display: none;
  }
}
</style>
