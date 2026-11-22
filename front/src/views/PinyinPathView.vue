<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { PINYIN_PATH } from '../data/pinyinPath.js'
import { useSound } from '../composables/useSound.js'
import { completedPinyinLessons, completePinyinLesson, flushProgress, progressStatus } from '../services/progressStore.js'

const stages = [
  { id: 'preschool', label: '大班启蒙', description: '听声音、拍一拍、和家人一起玩。' },
  { id: 'primary', label: '小学衔接', description: '从声母、韵母开始，练习拼读、标调和字形。' }
]

const { speakSystemOnly, stopSpeech, soundEnabled } = useSound()
const stage = ref('preschool')
const activeLesson = ref(null)
const screen = ref('learn')
const questionIndex = ref(0)
const picked = ref('')
const audioHint = ref(false)
const heading = ref(null)

const lessons = computed(() => PINYIN_PATH[stage.value])
const stageInfo = computed(() => stages.find(item => item.id === stage.value))
const wasCompleted = id => completedPinyinLessons.value[id] === true
const doneCount = computed(() => lessons.value.filter(item => wasCompleted(item.id)).length)
const recommended = computed(() => lessons.value.find(item => !wasCompleted(item.id)))
const question = computed(() => activeLesson.value?.questions[questionIndex.value])
const isCorrect = computed(() => Boolean(picked.value && picked.value === question.value?.answer))
const nextLesson = computed(() => lessons.value[lessons.value.findIndex(item => item.id === activeLesson.value?.id) + 1])
const syncMessage = computed(() => ({
  saving: '正在保存到你的账号…',
  saved: '学习进度已保存',
  error: '学习进度暂未同步。'
})[progressStatus.value])

async function focusHeading() {
  await nextTick()
  heading.value?.focus()
}

function selectStage(id) {
  if (id === stage.value) return
  stage.value = id
  if (activeLesson.value) returnToPath()
}

function openLesson(lesson) {
  stopSpeech()
  activeLesson.value = lesson
  screen.value = 'learn'
  resetQuestion(0)
  void focusHeading()
}

function returnToPath() {
  stopSpeech()
  activeLesson.value = null
  void focusHeading()
}

function resetQuestion(index) {
  questionIndex.value = index
  picked.value = ''
  audioHint.value = false
}

function startPractice() {
  stopSpeech()
  resetQuestion(0)
  screen.value = 'practice'
  void focusHeading()
}

function nextQuestion() {
  if (!isCorrect.value) return
  stopSpeech()
  if (questionIndex.value + 1 === activeLesson.value.questions.length) {
    if (completePinyinLesson(activeLesson.value.id)) void flushProgress()
    screen.value = 'done'
  } else {
    resetQuestion(questionIndex.value + 1)
  }
  void focusHeading()
}

function speak(text) {
  audioHint.value = !soundEnabled.value
  if (!audioHint.value) {
    speakSystemOnly(text, 'zh-CN', { rate: 0.82, onError: () => { audioHint.value = true } })
  }
}

onBeforeUnmount(stopSpeech)
</script>

<template>
  <div class="pinyin-path">
    <header class="path-header">
      <div>
        <h1>拼音学习</h1>
        <p>从耳朵听、嘴巴说开始，慢慢学会拼和读。</p>
      </div>
      <RouterLink class="toolbox-link" to="/pinyin/toolbox">字卡与练习工具箱 <span aria-hidden="true">→</span></RouterLink>
    </header>

    <nav class="stage-select" aria-label="拼音学习阶段">
      <button v-for="item in stages" :key="item.id" type="button" :aria-pressed="stage === item.id" @click="selectStage(item.id)">
        <strong>{{ item.label }}</strong>
        <span>{{ item.description }}</span>
      </button>
    </nav>

    <section v-if="!activeLesson" class="path-board" aria-labelledby="path-title">
      <div class="board-heading">
        <div>
          <h2 id="path-title" ref="heading" tabindex="-1">{{ stageInfo.label }}路线</h2>
          <p>{{ doneCount }} / {{ lessons.length }} 节已完成</p>
        </div>
        <button v-if="recommended" class="button-main" type="button" @click="openLesson(recommended)">
          {{ doneCount ? '继续学习' : '开始第一节' }} <span aria-hidden="true">→</span>
        </button>
      </div>
      <progress class="path-progress" :value="doneCount" :max="lessons.length" aria-label="本阶段完成进度" />
      <ol class="lesson-list">
        <li v-for="(lesson, index) in lessons" :key="lesson.id">
          <button type="button" class="lesson-link" @click="openLesson(lesson)">
            <span class="lesson-number" aria-hidden="true">{{ index + 1 }}</span>
            <span>{{ lesson.title }}</span>
            <span class="lesson-state">{{ wasCompleted(lesson.id) ? '已完成' : '开始' }}</span>
          </button>
        </li>
      </ol>
    </section>

    <section v-else class="path-board" aria-labelledby="lesson-title">
      <button type="button" class="button-muted back" @click="returnToPath">← 返回路线</button>
      <template v-if="screen === 'learn'">
        <h2 id="lesson-title" ref="heading" tabindex="-1">{{ activeLesson.title }}</h2>
        <p class="goal">{{ activeLesson.goal }}</p>
        <div class="examples">
          <article v-for="(example, index) in activeLesson.examples" :key="index" class="example">
            <p class="example-code" lang="zh-Latn-pinyin">{{ example.code }}</p>
            <p v-if="example.word" class="example-word">{{ example.word }}</p>
            <p>{{ example.tip }}</p>
            <button v-if="example.word" class="button-muted" type="button" :aria-label="`听示范：${example.word}`" @click="speak(example.word)">听示范</button>
          </article>
        </div>
        <p v-if="audioHint" role="status">声音暂不可用。可以请家人读出卡片上的词。</p>
        <button type="button" class="button-main" @click="startPractice">来玩一玩 <span aria-hidden="true">→</span></button>
      </template>

      <template v-else-if="screen === 'practice'">
        <p class="exercise-count">第 {{ questionIndex + 1 }} / {{ activeLesson.questions.length }} 题</p>
        <h2 id="lesson-title" ref="heading" tabindex="-1">{{ question.prompt }}</h2>
        <div class="audio-controls">
          <button class="button-muted" type="button" @click="speak(question.audio ? `${question.prompt}。${question.audio}` : question.prompt)">
            {{ question.audio ? '听题和声音' : '听题目' }}
          </button>
          <button v-if="stage === 'preschool'" class="button-muted" type="button"
            @click="speak(question.options.map((option, index) => `第${index + 1}个，${option}`).join('。'))">听选项</button>
        </div>
        <details v-if="question.audio" :key="questionIndex">
          <summary>需要文字提示</summary>
          <p>{{ question.audio }}</p>
        </details>
        <p v-if="audioHint" role="status">声音暂不可用。可以看文字提示，或请家人读题。</p>
        <div class="options" role="group" aria-label="选择答案">
          <button v-for="(option, index) in question.options" :key="option" type="button" :aria-pressed="picked === option"
            :disabled="isCorrect" @click="picked = option">
            <span class="option-number" aria-hidden="true">{{ index + 1 }}</span>{{ option }}
          </button>
        </div>
        <p class="answer-feedback" role="status">{{ picked ? (isCorrect ? `答对啦！${question.explanation}` : '再试一次。你也可以再听一遍。') : '' }}</p>
        <button v-if="isCorrect" class="button-main" type="button" @click="nextQuestion">
          {{ questionIndex + 1 === activeLesson.questions.length ? '完成这一节' : '下一题' }} <span aria-hidden="true">→</span>
        </button>
      </template>

      <template v-else>
        <h2 id="lesson-title" ref="heading" tabindex="-1">这一节完成啦！</h2>
        <p class="goal">{{ activeLesson.title }}</p>
        <p v-if="syncMessage" role="status">{{ syncMessage }}</p>
        <button v-if="progressStatus === 'error'" class="button-muted" type="button" @click="flushProgress">重试同步</button>
        <button v-if="nextLesson" class="button-main" type="button" @click="openLesson(nextLesson)">下一节 <span aria-hidden="true">→</span></button>
        <button v-else class="button-main" type="button" @click="returnToPath">查看学习路线</button>
      </template>
    </section>
  </div>
</template>

<style scoped>
.pinyin-path {
  --path-blue: #234ca5;
  --path-ink: #162540;
  --path-subtle: #405474;
  --path-border: #d1dff4;
  width: min(100% - 2rem, 58rem);
  margin: 1rem auto 4rem;
  color: var(--path-ink);
  line-height: 1.6;
}

.path-header, .path-board {
  padding: clamp(1rem, 4vw, 2rem);
  border-radius: 24px;
}

.path-header {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  flex-wrap: wrap;
  align-items: center;
  background: #e9f2ff;
  border: 1px solid var(--path-border);
}

h1, h2, p { margin: 0; }
h1 { font-size: clamp(2rem, 7vw, 3.25rem); line-height: 1.2; }
h2 { font-size: clamp(1.45rem, 4vw, 2rem); line-height: 1.35; }
.path-header p, .board-heading p, .goal, .exercise-count { color: var(--path-subtle); margin-top: 0.45rem; }
.toolbox-link { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 44px; color: var(--path-blue); font-weight: 750; }

.stage-select, .examples, .lesson-list, .options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}

.stage-select { margin: 1rem 0; }
button { font: inherit; cursor: pointer; touch-action: manipulation; }
button:focus-visible, a:focus-visible, summary:focus-visible, h2:focus { outline: 3px solid var(--path-blue); outline-offset: 3px; }
.stage-select button, .lesson-link, .options button, .button-muted {
  color: var(--path-ink);
  background: white;
  border: 1px solid var(--path-border);
  border-radius: 15px;
  min-height: 48px;
}

.stage-select button { padding: 0.75rem; text-align: start; }
.stage-select strong, .stage-select span { display: block; }
.stage-select span { color: var(--path-subtle); }
.stage-select button[aria-pressed="true"] { border-color: var(--path-blue); background: #eff5ff; box-shadow: inset 0 -3px 0 var(--path-blue); }

.path-board { background: #fff; border: 1px solid var(--path-border); box-shadow: 0 10px 32px #254a8011; }
.board-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem 1rem; }
.button-main, .button-muted { padding: 0.55rem 1rem; font-weight: 750; }
.button-main { min-height: 48px; color: #fff; background: var(--path-blue); border: 1px solid var(--path-blue); border-radius: 14px; box-shadow: 0 3px 0 #173572; }
.button-muted { color: var(--path-blue); background: #edf4ff; }
.button-main + .button-main, .button-muted + .button-main { margin-inline-start: 0.55rem; }
.button-main:hover { background: #173c91; }
.button-muted:hover, .lesson-link:hover, .options button:not(:disabled):hover { background: #e5efff; }
.path-progress { display: block; width: 100%; height: 15px; margin: 1rem 0; accent-color: var(--path-blue); }

.lesson-list { padding: 0; margin: 0; list-style: none; }
.lesson-link { width: 100%; display: flex; align-items: center; gap: 0.65rem; padding: 0.55rem 0.7rem; text-align: start; font-weight: 700; }
.lesson-number, .option-number { display: inline-grid; place-items: center; flex: 0 0 2rem; height: 2rem; border-radius: 50%; background: #edf4ff; color: var(--path-blue); }
.lesson-state { margin-inline-start: auto; white-space: nowrap; font-size: 0.875rem; color: var(--path-subtle); }
.back { margin-bottom: 0.85rem; }
.goal { margin-bottom: 1rem; }
.examples { margin: 1rem 0; }
.example { padding: 0.9rem; border: 1px solid #efdfac; border-radius: 16px; background: #fffae9; overflow-wrap: anywhere; }
.example-code { font-size: clamp(1.25rem, 4vw, 2rem); font-weight: 800; }
.example-word { font-weight: 700; }
.example .button-muted { margin-top: 0.55rem; }
.audio-controls { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.9rem; }
summary { display: list-item; padding-block: 0.65rem; min-height: 44px; width: fit-content; color: var(--path-blue); cursor: pointer; }
.options { margin: 1rem 0; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.options button { display: flex; align-items: center; gap: 0.5rem; padding: 0.65rem; text-align: start; font-weight: 750; overflow-wrap: anywhere; }
.options button[aria-pressed="true"] { border-color: var(--path-blue); background: #edf4ff; }
.options button[aria-pressed="true"]:disabled { border-color: #268151; background: #e5f8ee; }
.options button:disabled { cursor: default; }
.answer-feedback { min-height: 1.6em; margin-bottom: 0.6rem; }
[role="status"] { margin-bottom: 0.65rem; }

@media (max-width: 42rem) {
  .examples, .lesson-list, .options { grid-template-columns: 1fr; }
}
</style>
