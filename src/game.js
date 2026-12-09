import {
  DIFFICULTIES,
  ROUND_COUNT,
  createMatchTopics,
  normalizeWord,
  pickCpuWord,
  wordLength,
} from './data.js'
import { LAYOUT, SEGMENT_DEPTH } from './world.js'

const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]

const pad = (value) => String(value).padStart(2, '0')
const formatTime = (seconds) => {
  const total = Math.max(0, Math.floor(seconds))
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}
const randomBetween = (min, max) => min + Math.random() * (max - min)

const STORAGE = {
  difficulty: 'ponte-palavras-dificuldade',
  record: 'ponte-palavras-recorde',
  muted: 'ponte-palavras-mudo',
}

const makeLane = () => ({
  stage: 0,
  segments: 0,
  words: [],
  stageState: 'racing',
  stateTimer: 0,
  stageStart: 0,
  finished: false,
})

export class PonteGame {
  constructor(world, audio) {
    this.world = world
    this.audio = audio

    this.dom = {
      app: $('#app'),
      hud: $('#hud'),
      canvas: $('#gameCanvas'),
      startScreen: $('#startScreen'),
      pauseScreen: $('#pauseScreen'),
      resultScreen: $('#resultScreen'),
      loadingScreen: $('#loadingScreen'),
      countdown: $('#countdown'),
      countdownNumber: $('#countdownNumber'),
      countdownLabel: $('#countdownLabel'),
      challengeCard: $('.challenge-card'),
      challengeStep: $('#challengeStep'),
      challengeText: $('#challengeText'),
      challengeIcon: $('#challengeIcon'),
      challengeHint: $('#challengeHint'),
      challengeHits: $('#challengeHits'),
      matchClock: $('#matchClock'),
      scoreValue: $('#scoreValue'),
      playerSegments: $('#playerSegments'),
      cpuSegments: $('#cpuSegments'),
      playerBar: $('#playerBar'),
      cpuBar: $('#cpuBar'),
      playerDots: $('#playerDots'),
      cpuDots: $('#cpuDots'),
      answerForm: $('#answerForm'),
      answerInput: $('#answerInput'),
      inputShell: $('#inputShell'),
      sendButton: $('#sendButton'),
      feedback: $('#feedback'),
      letterPreview: $('#letterPreview'),
      recentWords: $('#recentWords'),
      comboBadge: $('#comboBadge'),
      cpuTerminal: $('#cpuTerminal'),
      cpuStatus: $('#cpuStatus'),
      cpuTyped: $('#cpuTyped'),
      cpuCaret: $('#cpuCaret'),
      cpuTopic: $('#cpuTopic'),
      cpuStage: $('#cpuStage'),
      cpuWords: $('#cpuWords'),
      cpuDifficulty: $('#cpuDifficulty'),
      toastStack: $('#toastStack'),
      confetti: $('#confetti'),
      difficultyPicker: $('#difficultyPicker'),
      playButton: $('#playButton'),
      playLabel: $('.play-label'),
      soundButton: $('#soundButton'),
      pauseButton: $('#pauseButton'),
      resumeButton: $('#resumeButton'),
      pauseMenuButton: $('#pauseMenuButton'),
      replayButton: $('#replayButton'),
      resultMenuButton: $('#resultMenuButton'),
      resultCard: $('#resultCard'),
      resultEyebrow: $('#resultEyebrow'),
      resultIcon: $('#resultIcon'),
      resultTitle: $('#resultTitle'),
      resultSubtitle: $('#resultSubtitle'),
      resultScore: $('#resultScore'),
      resultWords: $('#resultWords'),
      resultAccuracy: $('#resultAccuracy'),
      resultTime: $('#resultTime'),
      recordBanner: $('#recordBanner'),
      recordLabel: $('#recordLabel'),
    }

    this.phase = 'menu'
    this.difficulty = DIFFICULTIES.medio
    this.topics = []
    this.usedWords = new Set()
    this.lanes = {
      player: makeLane(),
      cpu: {
        ...makeLane(),
        machine: 'idle',
        machineTimer: 0,
        charTimer: 0,
        chosenWord: null,
        typed: '',
        errorPlan: false,
        didError: false,
        deleteRemaining: 0,
      },
    }
    this.elapsed = 0
    this.score = 0
    this.combo = 0
    this.maxCombo = 0
    this.validWords = 0
    this.attempts = 0
    this.winner = null
    this.record = 0
    this.scheduled = new Set()
    this.countdownToken = 0
    this.lastInputLock = true
    this.resultShown = false
    this.lastCpuTyped = null

    this.loadPreferences()
    this.buildStageDots()
    this.bindEvents()
    this.updateDifficultyUI()
    this.showMenu(true)
    this.loop = this.loop.bind(this)
    this.lastFrame = performance.now()
    requestAnimationFrame(this.loop)
  }

  loadPreferences() {
    try {
      const savedDifficulty = localStorage.getItem(STORAGE.difficulty)
      if (savedDifficulty && DIFFICULTIES[savedDifficulty]) {
        this.difficulty = DIFFICULTIES[savedDifficulty]
      }
      const savedRecord = Number(localStorage.getItem(STORAGE.record) || 0)
      this.record = Number.isFinite(savedRecord) ? savedRecord : 0
      this.audio.muted = localStorage.getItem(STORAGE.muted) === '1'
    } catch {
      // Storage can be unavailable in private or embedded contexts.
    }
    this.audio.setMuted(this.audio.muted)
    this.dom.soundButton.classList.toggle('muted', this.audio.muted)
    this.dom.soundButton.setAttribute('aria-label', this.audio.muted ? 'Ativar som' : 'Desativar som')
    this.updateRecordLabel()
  }

  savePreference(key, value) {
    try {
      localStorage.setItem(key, String(value))
    } catch {
      // Non-essential preference.
    }
  }

  updateRecordLabel() {
    this.dom.recordLabel.textContent = `MELHOR PONTUAÇÃO: ${this.record.toLocaleString('pt-BR')}`
  }

  buildStageDots() {
    for (const container of [this.dom.playerDots, this.dom.cpuDots]) {
      container.innerHTML = ''
      for (let i = 0; i < ROUND_COUNT; i += 1) {
        container.appendChild(document.createElement('i'))
      }
    }
  }

  bindEvents() {
    $$('.difficulty-option').forEach((button) => {
      button.addEventListener('click', () => {
        const difficulty = DIFFICULTIES[button.dataset.difficulty]
        if (!difficulty) return
        this.difficulty = difficulty
        this.audio.click()
        this.updateDifficultyUI()
        this.savePreference(STORAGE.difficulty, difficulty.id)
      })
    })

    this.dom.playButton.addEventListener('click', () => this.startMatch())
    this.dom.answerForm.addEventListener('submit', (event) => {
      event.preventDefault()
      this.submitPlayerAnswer()
    })
    this.dom.answerInput.addEventListener('input', () => {
      this.updateLetterPreview()
      if (this.dom.feedback.classList.contains('error')) this.setFeedback('', '')
      if (this.dom.inputShell.classList.contains('error')) {
        this.dom.inputShell.classList.remove('error')
      }
    })

    this.dom.soundButton.addEventListener('click', () => this.toggleSound())
    this.dom.pauseButton.addEventListener('click', () => this.togglePause())
    this.dom.resumeButton.addEventListener('click', () => this.resumeGame())
    this.dom.pauseMenuButton.addEventListener('click', () => this.openMenu())
    this.dom.replayButton.addEventListener('click', () => this.startMatch())
    this.dom.resultMenuButton.addEventListener('click', () => this.openMenu())

    this.dom.canvas.addEventListener('pointerdown', () => {
      if (this.phase === 'playing') this.focusInput()
    })

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (this.phase === 'playing' || this.phase === 'paused') {
          event.preventDefault()
          this.togglePause()
        }
        return
      }

      if (
        this.phase === 'playing' &&
        this.lanes.player.stageState === 'racing' &&
        document.activeElement !== this.dom.answerInput &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.key.length === 1 &&
        /[a-zA-ZÀ-ÿ]/.test(event.key)
      ) {
        event.preventDefault()
        this.dom.answerInput.focus()
        this.dom.answerInput.value += event.key
        this.updateLetterPreview()
      }
    })

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.phase === 'playing') this.pauseGame()
    })
  }

  updateDifficultyUI() {
    $$('.difficulty-option').forEach((button) => {
      const selected = button.dataset.difficulty === this.difficulty.id
      button.classList.toggle('selected', selected)
      button.setAttribute('aria-checked', String(selected))
    })
    this.dom.playLabel.textContent = `JOGAR CONTRA A CPU ${this.difficulty.label.toUpperCase()}`
    this.dom.cpuDifficulty.textContent = this.difficulty.label.toUpperCase()
    this.dom.cpuDifficulty.style.color = this.difficulty.accent
    this.dom.cpuDifficulty.style.borderColor = `${this.difficulty.accent}55`
  }

  schedule(callback, delay) {
    const id = window.setTimeout(() => {
      this.scheduled.delete(id)
      callback()
    }, delay)
    this.scheduled.add(id)
    return id
  }

  clearScheduled() {
    for (const id of this.scheduled) window.clearTimeout(id)
    this.scheduled.clear()
  }

  openMenu() {
    if (this.phase === 'menu') return
    this.showMenu()
  }

  showMenu(initial = false) {
    this.clearScheduled()
    this.countdownToken += 1
    this.phase = 'menu'
    this.winner = null
    this.resultShown = false
    this.resetMatch()
    this.world.reset()
    this.world.setCameraMode('menu')
    this.dom.startScreen.hidden = false
    this.dom.pauseScreen.hidden = true
    this.dom.resultScreen.hidden = true
    this.dom.countdown.hidden = true
    this.dom.app.classList.remove('is-playing', 'is-countdown', 'is-paused', 'is-over')
    this.dom.app.classList.add('is-menu')
    this.setInputEnabled(false)
    this.dom.feedback.textContent = 'A ponte está esperando sua primeira palavra.'
    this.dom.feedback.className = 'feedback'
    this.dom.inputShell.classList.remove('error', 'success')
    this.updateScoreUI(false)
    this.updateRaceUI()
    this.updateRecordLabel()
    this.clearConfetti()
    if (!initial) this.audio.click()
  }

  resetMatch() {
    this.topics = []
    this.usedWords = new Set()
    this.lanes = {
      player: makeLane(),
      cpu: {
        ...makeLane(),
        machine: 'idle',
        machineTimer: 0,
        charTimer: 0,
        chosenWord: null,
        typed: '',
        errorPlan: false,
        didError: false,
        deleteRemaining: 0,
      },
    }
    this.elapsed = 0
    this.score = 0
    this.combo = 0
    this.maxCombo = 0
    this.validWords = 0
    this.attempts = 0
    this.winner = null
    this.lastCpuTyped = null
    this.dom.cpuTerminal.classList.remove('flash')
    this.dom.cpuTyped.textContent = ''
    this.dom.cpuStatus.textContent = 'aguardando...'
    this.dom.cpuStage.textContent = 'PONTE 1 DE 3'
    this.dom.cpuWords.textContent = '0 palavras'
    this.dom.cpuCaret.classList.add('thinking')
    this.dom.recentWords.innerHTML = ''
    this.dom.comboBadge.classList.remove('visible')
    this.dom.letterPreview.textContent = '0 letras'
    this.dom.letterPreview.classList.remove('ready')
    this.dom.matchClock.textContent = '00:00'
    this.dom.challengeHits.textContent = '0 palavras'
    this.dom.scoreValue.textContent = '0'
    this.dom.toastStack.innerHTML = ''
    this.updateRaceUI()
  }

  startMatch() {
    this.audio.ensure()
    this.audio.startAmbient()
    this.audio.click()
    this.clearScheduled()
    this.countdownToken += 1
    this.resetMatch()
    this.topics = createMatchTopics()
    this.world.reset()
    this.world.setCameraMode('game')
    this.phase = 'countdown'
    this.resultShown = false
    this.dom.startScreen.hidden = true
    this.dom.pauseScreen.hidden = true
    this.dom.resultScreen.hidden = true
    this.dom.countdown.hidden = false
    this.dom.app.classList.remove('is-menu', 'is-playing', 'is-paused', 'is-over')
    this.dom.app.classList.add('is-countdown')
    this.dom.countdown.classList.remove('go')
    this.setInputEnabled(false)
    this.updateChallenge(0)
    this.setCpuTopic(0)
    this.updateRaceUI()
    this.updateScoreUI(false)
    this.updateClock()
    this.updateCpuUI()
    this.setFeedback('Leia o desafio. A corrida começa em instantes.', '')
    this.runCountdown()
  }

  runCountdown() {
    const token = ++this.countdownToken
    const steps = [
      { text: '3', label: 'PREPAREM-SE', go: false },
      { text: '2', label: 'A PONTE É SUA', go: false },
      { text: '1', label: 'ESCOLHA AS PALAVRAS', go: false },
      { text: 'JÁ!', label: 'VALENDO', go: true },
    ]
    let index = 0

    const tick = () => {
      if (token !== this.countdownToken || this.phase !== 'countdown') return
      const step = steps[index]
      this.dom.countdown.classList.toggle('go', step.go)
      this.dom.countdownNumber.textContent = step.text
      this.dom.countdownLabel.textContent = step.label
      this.dom.countdownNumber.style.animation = 'none'
      void this.dom.countdownNumber.offsetWidth
      this.dom.countdownNumber.style.animation = ''
      this.audio.countdown(step.go)

      if (step.go) {
        this.schedule(() => {
          if (token !== this.countdownToken || this.phase !== 'countdown') return
          this.dom.countdown.hidden = true
          this.beginRace()
        }, 850)
        return
      }

      index += 1
      this.schedule(tick, 760)
    }

    tick()
  }

  beginRace() {
    this.phase = 'playing'
    this.elapsed = 0
    this.lanes.player.stageStart = 0
    this.lanes.cpu.stageStart = 0
    this.dom.app.classList.remove('is-countdown')
    this.dom.app.classList.add('is-playing')
    this.setInputEnabled(true)
    this.prepareCpu()
    this.setFeedback('Digite uma palavra válida e pressione Enter.', '')
    this.toast('🏁', 'Valendo! Cada letra vira um bloco.', 'success')
  }

  updateChallenge(stageIndex) {
    const topic = this.topics[stageIndex]
    if (!topic) return
    this.dom.challengeStep.textContent = `DESAFIO ${stageIndex + 1} DE ${ROUND_COUNT}`
    this.dom.challengeIcon.textContent = topic.icon
    this.dom.challengeText.textContent = topic.prompt
    this.dom.challengeText.classList.toggle('long', topic.prompt.length > 24)
    this.dom.challengeHint.textContent = topic.hint
    const fresh = topic.words.filter((word) => !this.usedWords.has(normalizeWord(word)))
    const samples = (fresh.length ? fresh : topic.words).slice(0, 2).join(', ')
    this.dom.answerInput.placeholder = `Ex.: ${samples}...`
    this.dom.challengeCard.classList.remove('prompt-pop')
    void this.dom.challengeCard.offsetWidth
    this.dom.challengeCard.classList.add('prompt-pop')
  }

  setCpuTopic(stageIndex) {
    const topic = this.topics[stageIndex]
    if (!topic) return
    this.dom.cpuTopic.textContent = `${topic.icon} ${topic.prompt}`
    this.dom.cpuStage.textContent = `PONTE ${stageIndex + 1} DE ${ROUND_COUNT}`
  }

  updateRaceUI() {
    for (const laneId of ['player', 'cpu']) {
      const lane = this.lanes[laneId]
      const stage = LAYOUT.stages[Math.min(lane.stage, ROUND_COUNT - 1)]
      const length = stage.length
      const segments = Math.min(lane.segments, length)
      const segmentsEl = laneId === 'player' ? this.dom.playerSegments : this.dom.cpuSegments
      const barEl = laneId === 'player' ? this.dom.playerBar : this.dom.cpuBar
      const dotsEl = laneId === 'player' ? this.dom.playerDots : this.dom.cpuDots
      segmentsEl.textContent = `${segments}/${length}`
      barEl.style.width = `${(segments / length) * 100}%`
      ;[...dotsEl.children].forEach((dot, index) => {
        dot.classList.toggle('complete', index < lane.stage)
        dot.classList.toggle('active', index === lane.stage && lane.stage < ROUND_COUNT)
      })
      if (this.topics.length) {
        this.world.setLaneProgress(laneId, segments, length, lane.stage)
      }
    }
  }

  updateScoreUI(animate = true) {
    this.dom.scoreValue.textContent = this.score.toLocaleString('pt-BR')
    if (animate && this.dom.scoreValue.animate) {
      this.dom.scoreValue.animate(
        [
          { transform: 'scale(1)', color: '#ffd166' },
          { transform: 'scale(1.28)', color: '#fff9ed' },
          { transform: 'scale(1)', color: '#ffd166' },
        ],
        { duration: 330, easing: 'ease-out' },
      )
    }
  }

  updateClock() {
    this.dom.matchClock.textContent = formatTime(this.elapsed)
  }

  updateChallengeHits() {
    this.dom.challengeHits.textContent = `${this.validWords} ${this.validWords === 1 ? 'palavra' : 'palavras'}`
  }

  updateLetterPreview() {
    const length = wordLength(this.dom.answerInput.value)
    if (!length) {
      this.dom.letterPreview.textContent = '0 letras'
      this.dom.letterPreview.classList.remove('ready')
      return
    }
    this.dom.letterPreview.textContent = `${length} ${length === 1 ? 'letra' : 'letras'} = ${length} ${length === 1 ? 'bloco' : 'blocos'}`
    this.dom.letterPreview.classList.add('ready')
  }

  setFeedback(message, tone = '') {
    this.dom.feedback.textContent = message
    this.dom.feedback.className = `feedback${tone ? ` ${tone}` : ''}`
  }

  showInputFeedback(message, tone) {
    this.setFeedback(message, tone)
    this.dom.inputShell.classList.remove('error', 'success')
    void this.dom.inputShell.offsetWidth
    this.dom.inputShell.classList.add(tone === 'error' ? 'error' : 'success')
    this.schedule(() => {
      this.dom.inputShell.classList.remove('error', 'success')
    }, 650)
  }

  setInputEnabled(enabled) {
    const canType =
      enabled &&
      this.phase === 'playing' &&
      this.lanes.player.stageState === 'racing' &&
      !this.lanes.player.finished
    this.lastInputLock = !canType
    this.dom.answerInput.disabled = !canType
    this.dom.sendButton.disabled = !canType
    this.dom.answerInput.setAttribute('aria-disabled', String(!canType))
    if (!canType) {
      this.dom.answerInput.blur()
      return
    }
    this.focusInput()
  }

  focusInput() {
    if (this.phase !== 'playing' || this.lastInputLock) return
    this.schedule(() => {
      if (this.phase === 'playing' && !this.lastInputLock) {
        this.dom.answerInput.focus({ preventScroll: true })
      }
    }, 20)
  }

  submitPlayerAnswer() {
    if (this.phase !== 'playing' || this.lanes.player.stageState !== 'racing') return
    const raw = this.dom.answerInput.value
    const normalized = normalizeWord(raw)

    if (!normalized) {
      this.rejectAnswer('Digite uma palavra antes de enviar.', '✍️')
      return
    }
    if (!/^[a-z]+$/.test(normalized)) {
      this.rejectAnswer('Use só letras, sem espaços ou símbolos.', '🔤')
      return
    }
    if (this.usedWords.has(normalized)) {
      this.rejectAnswer('Essa palavra já foi usada nesta partida. Tente outra!', '🔁')
      return
    }

    const lane = this.lanes.player
    const topic = this.topics[lane.stage]
    if (!topic || !topic.wordSet.has(normalized)) {
      this.rejectAnswer('Hmm! Essa palavra não combina com o desafio.', '🤔')
      return
    }

    this.attempts += 1
    this.validWords += 1
    this.combo += 1
    this.maxCombo = Math.max(this.maxCombo, this.combo)
    this.usedWords.add(normalized)
    const length = Math.max(1, wordLength(normalized))
    const displayWord = raw.trim().toLowerCase().replace(/\s+/g, ' ')
    lane.words.push(displayWord)
    const stage = LAYOUT.stages[lane.stage]
    const segmentOffset = lane.segments

    this.world.addWord('player', displayWord, lane.stage, segmentOffset)
    lane.segments += length
    this.world.setLaneProgress('player', Math.min(lane.segments, stage.length), stage.length, lane.stage)

    const points = length * 15 + Math.min(Math.max(0, this.combo - 1), 6) * 10
    this.score += points
    this.updateScoreUI()
    this.updateChallengeHits()
    this.updateRaceUI()
    this.updateRecentWords()
    this.updateComboBadge()
    this.audio.valid(length)

    this.dom.answerInput.value = ''
    this.updateLetterPreview()
    this.showInputFeedback(`Boa! “${displayWord}” virou ${length} ${length === 1 ? 'bloco' : 'blocos'} • +${points} pts`, 'success')

    if (!lane.finished) {
      if (lane.segments >= stage.length) {
        this.completeLaneStage('player')
      } else {
        const target = stage.startZ - (lane.segments - 0.5) * SEGMENT_DEPTH
        this.world.setLaneTarget('player', target)
        this.focusInput()
      }
    }

    if (this.combo === 3 || this.combo === 5 || this.combo === 8) {
      this.toast('🔥', `Sequência de ${this.combo} palavras! Bônus de combate ativo.`, 'success')
    }
  }

  rejectAnswer(message, icon = '✕') {
    if (/^[a-z]+$/i.test(normalizeWord(this.dom.answerInput.value))) this.attempts += 1
    this.combo = 0
    this.updateComboBadge()
    this.audio.error()
    this.world.shake(0.12)
    this.showInputFeedback(message, 'error')
    if (icon) this.toast(icon, message, 'error')
    this.focusInput()
  }

  updateComboBadge() {
    if (this.combo > 1) {
      this.dom.comboBadge.textContent = `SEQUÊNCIA ×${this.combo}`
      this.dom.comboBadge.classList.add('visible')
    } else {
      this.dom.comboBadge.classList.remove('visible')
    }
  }

  updateRecentWords() {
    const words = this.lanes.player.words.slice(-4)
    this.dom.recentWords.innerHTML = ''
    words.forEach((word, index) => {
      const chip = document.createElement('span')
      chip.className = 'word-chip'
      chip.style.animationDelay = `${index * 35}ms`
      const label = document.createElement('span')
      label.textContent = word
      const bonus = document.createElement('b')
      bonus.textContent = `+${wordLength(word)}`
      chip.append(label, bonus)
      this.dom.recentWords.appendChild(chip)
    })
  }

  completeLaneStage(laneId) {
    const lane = this.lanes[laneId]
    if (lane.stageState !== 'racing') return
    const stage = LAYOUT.stages[lane.stage]
    lane.stageState = 'crossing'
    lane.stateTimer = 0
    this.world.setLaneTarget(laneId, stage.endZ - 1.6)
    this.world.setLaneProgress(laneId, stage.length, stage.length, lane.stage)

    if (laneId === 'player') {
      this.setInputEnabled(false)
      const stageTime = this.elapsed - lane.stageStart
      const bonus = 300 + Math.max(0, Math.round(220 - stageTime * 6))
      this.score += bonus
      this.updateScoreUI()
      this.audio.stage()
      this.world.celebrate('player')
      this.world.shake(0.18)
      this.setFeedback(`Ponte ${lane.stage + 1} concluída! +${bonus} pontos de bônus.`, 'success')
      this.toast('🌉', `Ponte ${lane.stage + 1} concluída! +${bonus} pontos`, 'success')
    } else {
      lane.machine = 'idle'
      this.flashCpuTerminal()
      this.setCpuStatus('atravessando...')
      this.world.celebrate('cpu')
      this.audio.tone({ freq: 680, duration: 0.28, type: 'triangle', volume: 0.04, slide: 140 })
    }

    this.updateRaceUI()
  }

  advanceLane(laneId) {
    const lane = this.lanes[laneId]
    lane.stage += 1
    lane.segments = 0
    lane.stageState = 'racing'
    lane.stageStart = this.elapsed
    const stage = LAYOUT.stages[lane.stage]
    this.world.setLaneStage(laneId, lane.stage)
    this.world.moveLaneTo(laneId, stage.startZ + 0.95)

    if (laneId === 'player') {
      this.updateChallenge(lane.stage)
      this.updateRecentWords()
      this.updateRaceUI()
      this.setFeedback('Nova ponte à vista! Continue construindo.', '')
      this.setInputEnabled(true)
      this.toast('🏝️', `Etapa ${lane.stage + 1} de ${ROUND_COUNT}: ${this.topics[lane.stage].prompt}`, 'success')
    } else {
      this.setCpuTopic(lane.stage)
      this.lanes.cpu.machine = 'idle'
      this.setCpuStatus('preparando...')
      this.prepareCpu(0.35)
      this.updateRaceUI()
    }
  }

  updateLaneTransitions(dt) {
    for (const laneId of ['player', 'cpu']) {
      const lane = this.lanes[laneId]
      if (lane.stageState === 'crossing') {
        if (this.world.isLaneAtTarget(laneId)) {
          lane.stageState = 'waiting'
          lane.stateTimer = 0.72
        }
      } else if (lane.stageState === 'waiting') {
        lane.stateTimer -= dt
        if (lane.stateTimer <= 0) {
          if (lane.stage >= ROUND_COUNT - 1) {
            this.endMatch(laneId)
          } else {
            this.advanceLane(laneId)
          }
        }
      }
    }
  }

  prepareCpu(delay = null) {
    const lane = this.lanes.cpu
    if (this.phase !== 'playing' || lane.stageState !== 'racing') return
    lane.machine = 'thinking'
    lane.machineTimer =
      delay ?? randomBetween(this.difficulty.reaction[0], this.difficulty.reaction[1])
    lane.chosenWord = null
    lane.typed = ''
    lane.errorPlan = false
    lane.didError = false
    lane.deleteRemaining = 0
    this.updateCpuUI()
  }

  updateCpu(dt) {
    const lane = this.lanes.cpu
    if (this.phase !== 'playing' || lane.stageState !== 'racing') return

    if (lane.machine === 'thinking') {
      lane.machineTimer -= dt
      if (lane.machineTimer <= 0) {
        const topic = this.topics[lane.stage]
        const word = pickCpuWord(topic, this.difficulty, this.usedWords)
        if (!word) {
          lane.machine = 'waiting'
          lane.machineTimer = 0.8
          this.setCpuStatus('sem palavras...')
          return
        }
        lane.chosenWord = word
        lane.typed = ''
        lane.errorPlan = Math.random() < this.difficulty.errorChance
        lane.didError = false
        lane.deleteRemaining = 0
        lane.machine = 'typing'
        lane.charTimer = 0.22
        this.setCpuStatus('digitando...')
      }
    } else if (lane.machine === 'typing') {
      lane.charTimer -= dt
      if (lane.charTimer <= 0) {
        if (lane.typed.length < lane.chosenWord.length) {
          lane.typed += lane.chosenWord[lane.typed.length]
          lane.charTimer = (this.difficulty.typing / 1000) * randomBetween(0.78, 1.22)
          this.audio.type()
          this.updateCpuUI()
        } else if (lane.errorPlan && !lane.didError) {
          lane.didError = true
          lane.deleteRemaining = Math.min(2, Math.max(1, lane.chosenWord.length - 3))
          lane.machine = 'deleting'
          lane.machineTimer = 0.42
          lane.charTimer = 0.1
          this.setCpuStatus('apagando...')
          this.updateCpuUI()
        } else {
          lane.machine = 'submitting'
          lane.machineTimer = 0.36
          this.setCpuStatus('confirmando...')
          this.updateCpuUI()
        }
      }
    } else if (lane.machine === 'deleting') {
      lane.machineTimer -= dt
      if (lane.machineTimer <= 0) {
        if (lane.deleteRemaining > 0 && lane.typed.length > 2) {
          lane.typed = lane.typed.slice(0, -1)
          lane.deleteRemaining -= 1
          lane.machineTimer = 0.095
          this.audio.delete()
          this.updateCpuUI()
        } else {
          lane.machine = 'typing'
          lane.charTimer = 0.22
          this.setCpuStatus('digitando...')
          this.updateCpuUI()
        }
      }
    } else if (lane.machine === 'submitting') {
      lane.machineTimer -= dt
      if (lane.machineTimer <= 0) this.commitCpuWord()
    } else if (lane.machine === 'cooldown') {
      lane.machineTimer -= dt
      if (lane.machineTimer <= 0) {
        lane.machine = 'idle'
        this.prepareCpu()
      }
    }
  }

  commitCpuWord() {
    const lane = this.lanes.cpu
    if (this.phase !== 'playing' || lane.stageState !== 'racing') return
    const topic = this.topics[lane.stage]
    const word = lane.chosenWord
    const normalized = normalizeWord(word || '')

    if (!word || !topic.wordSet.has(normalized) || this.usedWords.has(normalized)) {
      lane.machine = 'thinking'
      lane.machineTimer = 0.35
      lane.typed = ''
      this.setCpuStatus('recalculando...')
      this.updateCpuUI()
      return
    }

    const stage = LAYOUT.stages[lane.stage]
    const length = wordLength(word)
    this.usedWords.add(normalized)
    lane.words.push(word)
    this.world.addWord('cpu', word, lane.stage, lane.segments)
    lane.segments += length
    this.world.setLaneProgress('cpu', Math.min(lane.segments, stage.length), stage.length, lane.stage)
    this.flashCpuTerminal()
    this.audio.tone({ freq: 520, duration: 0.16, type: 'sine', volume: 0.035, slide: 80 })
    this.updateRaceUI()

    if (lane.segments >= stage.length) {
      lane.chosenWord = word
      this.completeLaneStage('cpu')
      return
    }

    const target = stage.startZ - (lane.segments - 0.5) * SEGMENT_DEPTH
    this.world.setLaneTarget('cpu', target)
    lane.machine = 'cooldown'
    lane.machineTimer = 0.6
    this.setCpuStatus(`enviou “${word}”`)
  }

  setCpuStatus(text) {
    this.dom.cpuStatus.textContent = text
  }

  updateCpuUI() {
    const lane = this.lanes.cpu
    if (this.lastCpuTyped !== lane.typed) {
      this.dom.cpuTyped.textContent = lane.typed
      this.lastCpuTyped = lane.typed
    }
    this.dom.cpuCaret.classList.toggle(
      'thinking',
      lane.machine === 'thinking' || lane.machine === 'idle' || lane.machine === 'waiting',
    )
    this.dom.cpuCaret.style.display =
      lane.machine === 'typing' || lane.machine === 'deleting' || lane.machine === 'submitting'
        ? 'inline-block'
        : 'none'
    this.dom.cpuWords.textContent = `${lane.words.length} ${lane.words.length === 1 ? 'palavra' : 'palavras'}`

    const labels = {
      thinking: 'pensando...',
      typing: 'digitando...',
      deleting: 'apagando...',
      submitting: 'confirmando...',
      cooldown: 'próxima palavra...',
      waiting: 'sem palavras...',
      idle: 'aguardando...',
    }
    if (lane.machine in labels && lane.machine !== 'cooldown') {
      this.setCpuStatus(labels[lane.machine])
    }
  }

  flashCpuTerminal() {
    this.dom.cpuTerminal.classList.remove('flash')
    void this.dom.cpuTerminal.offsetWidth
    this.dom.cpuTerminal.classList.add('flash')
    this.schedule(() => this.dom.cpuTerminal.classList.remove('flash'), 380)
  }

  updatePlaying(dt) {
    this.elapsed += dt
    this.updateClock()
    this.updateCpu(dt)
    this.updateLaneTransitions(dt)
  }

  endMatch(winner) {
    if (this.phase === 'over' || this.resultShown) return
    this.phase = 'over'
    this.winner = winner
    this.setInputEnabled(false)
    this.lanes.cpu.machine = 'idle'
    this.dom.app.classList.remove('is-playing', 'is-countdown', 'is-paused')
    this.dom.app.classList.add('is-over')
    this.world.setCameraMode('finish')

    if (winner === 'player') {
      this.score += 500
      this.updateScoreUI()
      this.audio.win()
      this.world.celebrate('player')
      this.world.spawnBurst(
        { x: -4.9, y: 2.4, z: this.world.getLaneZ('player') },
        '#ffd166',
        160,
        2,
      )
      this.launchConfetti()
      this.toast('🏆', 'Você cruzou todas as pontes primeiro!', 'success')
    } else {
      this.audio.lose()
      this.world.shake(0.2)
      this.toast('🤖', 'A CPU cruzou a última ponte primeiro.', 'error')
    }

    this.schedule(() => this.showResult(), 1150)
  }

  showResult() {
    if (this.resultShown) return
    this.resultShown = true
    const victory = this.winner === 'player'
    const accuracy = this.attempts > 0 ? `${Math.round((this.validWords / this.attempts) * 100)}%` : '—'
    const previousRecord = this.record
    const isRecord = this.score > previousRecord && this.score > 0

    if (this.score > this.record) {
      this.record = this.score
      this.savePreference(STORAGE.record, this.record)
      this.updateRecordLabel()
    }

    this.dom.resultCard.classList.toggle('loss', !victory)
    this.dom.resultEyebrow.textContent = victory ? 'CORRIDA CONCLUÍDA' : 'A PONTE FICOU PARA A CPU'
    this.dom.resultIcon.textContent = victory ? '🏆' : '🤖'
    this.dom.resultTitle.textContent = victory ? 'Você venceu!' : 'A CPU venceu!'
    this.dom.resultSubtitle.textContent = victory
      ? 'Três abismos, três pontes e uma vitória construída letra por letra.'
      : 'Não foi desta vez. A CPU foi mais rápida nas palavras — tente outra revanche.'
    this.dom.resultScore.textContent = this.score.toLocaleString('pt-BR')
    this.dom.resultWords.textContent = this.validWords.toLocaleString('pt-BR')
    this.dom.resultAccuracy.textContent = accuracy
    this.dom.resultTime.textContent = formatTime(this.elapsed)
    this.dom.recordBanner.hidden = !isRecord
    this.dom.resultScreen.hidden = false
    this.audio.click()
    if (victory) this.launchConfetti()
  }

  togglePause() {
    if (this.phase === 'playing') this.pauseGame()
    else if (this.phase === 'paused') this.resumeGame()
  }

  pauseGame() {
    if (this.phase !== 'playing') return
    this.phase = 'paused'
    this.dom.app.classList.remove('is-playing')
    this.dom.app.classList.add('is-paused')
    this.dom.pauseScreen.hidden = false
    this.setInputEnabled(false)
    this.audio.click()
  }

  resumeGame() {
    if (this.phase !== 'paused') return
    this.phase = 'playing'
    this.dom.app.classList.remove('is-paused')
    this.dom.app.classList.add('is-playing')
    this.dom.pauseScreen.hidden = true
    this.setInputEnabled(this.lanes.player.stageState === 'racing')
    this.audio.click()
  }

  toggleSound() {
    this.audio.ensure()
    this.audio.setMuted(!this.audio.muted)
    this.dom.soundButton.classList.toggle('muted', this.audio.muted)
    this.dom.soundButton.setAttribute('aria-label', this.audio.muted ? 'Ativar som' : 'Desativar som')
    this.savePreference(STORAGE.muted, this.audio.muted ? '1' : '0')
    this.audio.click()
  }

  toast(icon, message, tone = '') {
    const toast = document.createElement('div')
    toast.className = `toast${tone ? ` ${tone}` : ''}`
    const iconEl = document.createElement('span')
    iconEl.className = 'toast-icon'
    iconEl.textContent = icon
    const text = document.createElement('span')
    text.textContent = message
    toast.append(iconEl, text)
    this.dom.toastStack.appendChild(toast)
    while (this.dom.toastStack.children.length > 3) {
      this.dom.toastStack.firstElementChild.remove()
    }
    window.setTimeout(() => {
      toast.classList.add('out')
      window.setTimeout(() => toast.remove(), 280)
    }, 2500)
  }

  launchConfetti() {
    this.clearConfetti()
    const colors = ['#ff6b6b', '#ffd166', '#06cfa4', '#4cc9f0', '#b388eb', '#fffaf0']
    for (let i = 0; i < 80; i += 1) {
      const piece = document.createElement('span')
      piece.className = 'confetti-piece'
      piece.style.left = `${Math.random() * 100}%`
      piece.style.background = colors[i % colors.length]
      piece.style.width = `${5 + Math.random() * 7}px`
      piece.style.height = `${9 + Math.random() * 10}px`
      piece.style.animationDuration = `${2.7 + Math.random() * 2.4}s`
      piece.style.animationDelay = `${Math.random() * 0.7}s`
      piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 240}px`)
      piece.style.setProperty('--spin', `${360 + Math.random() * 980}deg`)
      this.dom.confetti.appendChild(piece)
    }
    window.setTimeout(() => this.clearConfetti(), 6500)
  }

  clearConfetti() {
    this.dom.confetti.innerHTML = ''
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000))
    this.lastFrame = now

    if (this.phase === 'playing') this.updatePlaying(dt)
    this.world.update(dt)
    requestAnimationFrame(this.loop)
  }
}
