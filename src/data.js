export const ROUND_COUNT = 3

export const DIFFICULTIES = {
  facil: {
    id: 'facil',
    label: 'Fácil',
    tagline: 'Para aquecer os dedos',
    icon: '🌱',
    reaction: [2.1, 3.3],
    typing: 245,
    errorChance: 0.15,
    pick: 'short',
    accent: '#4ed6a3',
  },
  medio: {
    id: 'medio',
    label: 'Médio',
    tagline: 'A CPU está afiada',
    icon: '⚡',
    reaction: [1.4, 2.5],
    typing: 165,
    errorChance: 0.1,
    pick: 'balanced',
    accent: '#ffbc42',
  },
  dificil: {
    id: 'dificil',
    label: 'Difícil',
    tagline: 'Reflexos de campeão',
    icon: '🔥',
    reaction: [0.8, 1.7],
    typing: 105,
    errorChance: 0.06,
    pick: 'long',
    accent: '#ff6b6b',
  },
}

export const TOPICS = {
  animal: {
    prompt: 'Um animal',
    icon: '🐾',
    hint: 'Qual bicho vai aparecer na sua ponte?',
    accent: '#ff8a65',
    words: [
      'gato', 'cachorro', 'leão', 'tigre', 'elefante', 'girafa', 'macaco', 'cavalo',
      'coelho', 'urso', 'lobo', 'raposa', 'panda', 'zebra', 'galinha', 'pato',
      'sapo', 'peixe', 'golfinho', 'baleia', 'tubarão', 'coruja', 'águia',
      'formiga', 'abelha', 'borboleta', 'tartaruga', 'jacaré', 'camelo', 'pinguim',
    ],
  },
  roupa: {
    prompt: 'Uma roupa',
    icon: '👕',
    hint: 'Vista a ponte com uma peça de roupa.',
    accent: '#8b7cf6',
    words: [
      'camisa', 'calça', 'vestido', 'saia', 'casaco', 'jaqueta', 'meia', 'sapato',
      'tênis', 'luva', 'chapéu', 'gravata', 'bermuda', 'blusa', 'chinelo', 'bota',
      'cachecol', 'pijama', 'cueca', 'sutiã', 'macacão', 'sandália', 'boné',
    ],
  },
  comida: {
    prompt: 'Uma comida',
    icon: '🍲',
    hint: 'Só vale comida de verdade, viu?',
    accent: '#ffb703',
    words: [
      'arroz', 'feijão', 'macarrão', 'pizza', 'hambúrguer', 'sushi', 'lasanha',
      'sopa', 'salada', 'bolo', 'pão', 'queijo', 'ovo', 'frango', 'carne',
      'batata', 'cenoura', 'tomate', 'chocolate', 'sorvete', 'biscoito',
      'panqueca', 'tapioca', 'brigadeiro', 'pipoca', 'iogurte', 'aveia',
    ],
  },
  fruta: {
    prompt: 'Uma fruta',
    icon: '🍓',
    hint: 'Doce, suculenta e cheia de letras.',
    accent: '#ff5c8a',
    words: [
      'banana', 'maçã', 'laranja', 'uva', 'morango', 'abacaxi', 'manga',
      'melancia', 'pera', 'limão', 'goiaba', 'mamão', 'kiwi', 'cereja',
      'ameixa', 'abacate', 'coco', 'maracujá', 'figo', 'pitanga',
    ],
  },
  esporte: {
    prompt: 'Um esporte',
    icon: '🏅',
    hint: 'A bola pode, mas o mouse não.',
    accent: '#00b4d8',
    words: [
      'futebol', 'vôlei', 'basquete', 'natação', 'corrida', 'ciclismo', 'judô',
      'boxe', 'tênis', 'surfe', 'skate', 'handebol', 'atletismo', 'ginástica',
      'capoeira', 'golfe', 'rúgbi', 'canoagem', 'esgrima', 'patinação',
    ],
  },
  instrumento: {
    prompt: 'Um instrumento musical',
    icon: '🎸',
    hint: 'Que tal uma trilha sonora para a vitória?',
    accent: '#9b5de5',
    words: [
      'violão', 'guitarra', 'piano', 'bateria', 'flauta', 'violino', 'saxofone',
      'trompete', 'pandeiro', 'acordeão', 'harpa', 'clarinete', 'ukulele',
      'berimbau', 'cavaquinho', 'tuba', 'oboé', 'xilofone',
    ],
  },
  profissao: {
    prompt: 'Uma profissão',
    icon: '🧑‍🚀',
    hint: 'Que tal construir o futuro com as mãos?',
    accent: '#f97316',
    words: [
      'médico', 'professor', 'engenheiro', 'advogado', 'bombeiro', 'policial',
      'cozinheiro', 'piloto', 'dentista', 'veterinário', 'arquiteto',
      'jornalista', 'ator', 'cantor', 'programador', 'astronauta', 'padeiro',
      'pescador', 'cientista', 'motorista',
    ],
  },
  escola: {
    prompt: 'Um objeto da escola',
    icon: '✏️',
    hint: 'Aquele item que sempre some da mochila.',
    accent: '#2ec4b6',
    words: [
      'lápis', 'caneta', 'borracha', 'caderno', 'mochila', 'régua', 'giz',
      'apontador', 'livro', 'quadro', 'tesoura', 'cola', 'estojo', 'calculadora',
      'marcador', 'papel', 'clips', 'agenda', 'lousa', 'compasso',
    ],
  },
  cor: {
    prompt: 'Uma cor',
    icon: '🎨',
    hint: 'Pinte a ponte com a sua cor favorita.',
    accent: '#ef476f',
    words: [
      'azul', 'vermelho', 'verde', 'amarelo', 'roxo', 'rosa', 'laranja',
      'branco', 'preto', 'cinza', 'marrom', 'bege', 'dourado', 'prateado',
      'turquesa', 'lilás', 'violeta', 'caramelo', 'cobre', 'índigo',
    ],
  },
  corpo: {
    prompt: 'Uma parte do corpo',
    icon: '🫀',
    hint: 'Da cabeça aos pés, qual vai ser?',
    accent: '#fb7185',
    words: [
      'cabeça', 'braço', 'perna', 'mão', 'pé', 'olho', 'boca', 'nariz',
      'orelha', 'dedo', 'joelho', 'cotovelo', 'ombro', 'costas', 'barriga',
      'cabelo', 'dente', 'língua', 'pescoço', 'tornozelo',
    ],
  },
  palavraR: {
    prompt: 'Uma palavra que começa com R',
    icon: '🔤',
    hint: 'A primeira letra precisa ser R. Sem pressa!',
    accent: '#ff5d5d',
    startLetter: 'r',
    words: [
      'rato', 'rua', 'remo', 'rádio', 'roupa', 'raposa', 'rio', 'roda', 'rosa',
      'rede', 'ramo', 'riso', 'relógio', 'régua', 'robô', 'raiz',
      'rubi', 'rural', 'romance', 'raquete', 'rotina', 'rumo', 'ruivo',
    ],
  },
  lugarP: {
    prompt: 'Um lugar que começa com P',
    icon: '📍',
    hint: 'Pense em um destino com a letra P.',
    accent: '#06b6d4',
    startLetter: 'p',
    words: [
      'praia', 'parque', 'praça', 'piscina', 'padaria', 'ponte', 'porto',
      'planetário', 'palácio', 'pousada', 'posto', 'pelourinho', 'penhasco',
      'pântano', 'pastelaria', 'pizzaria', 'povoado', 'pirâmide',
    ],
  },
}

const EASY_TOPICS = ['animal', 'fruta', 'roupa', 'comida']
const MEDIUM_TOPICS = ['esporte', 'escola', 'cor', 'corpo']
const HARD_TOPICS = ['profissao', 'instrumento', 'palavraR', 'lugarP']

const shuffle = (arr) => {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export const normalizeWord = (value) =>
  value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')

export const wordLength = (value) => normalizeWord(value).replace(/[^a-z]/g, '').length

export const createMatchTopics = () => {
  const picks = [
    shuffle(EASY_TOPICS)[0],
    shuffle(MEDIUM_TOPICS)[0],
    shuffle(HARD_TOPICS)[0],
  ]

  // Never repeat the same topic if the random picks collide.
  if (new Set(picks).size < picks.length) {
    const all = [...EASY_TOPICS, ...MEDIUM_TOPICS, ...HARD_TOPICS]
    for (let i = 0; i < picks.length; i += 1) {
      if (picks.indexOf(picks[i]) !== i) {
        picks[i] = all.find((id) => !picks.includes(id))
      }
    }
  }

  return picks.map((id) => {
    const topic = TOPICS[id]
    const normalized = topic.words.map(normalizeWord)
    return {
      ...topic,
      id,
      normalized,
      wordSet: new Set(normalized),
      maxWordLength: Math.max(...normalized.map((word) => word.replace(/[^a-z]/g, '').length)),
    }
  })
}

export const pickCpuWord = (topic, difficulty, usedWords) => {
  const seen = new Set()
  const available = topic.words.filter((word) => {
    const normalized = normalizeWord(word)
    if (usedWords.has(normalized) || seen.has(normalized)) return false
    seen.add(normalized)
    return true
  })

  if (!available.length) return null

  const sorted = [...available].sort((a, b) => wordLength(a) - wordLength(b))
  if (difficulty.pick === 'short') {
    const pool = sorted.slice(0, Math.max(4, Math.ceil(sorted.length * 0.45)))
    return pool[Math.floor(Math.random() * pool.length)]
  }
  if (difficulty.pick === 'long') {
    const pool = sorted.slice(Math.floor(sorted.length * 0.5))
    return pool[Math.floor(Math.random() * pool.length)]
  }

  // Balanced CPU prefers medium words but still mixes it up.
  const mid = Math.floor(sorted.length * 0.25)
  const end = Math.max(mid + 1, Math.ceil(sorted.length * 0.8))
  const pool = sorted.slice(mid, end)
  return pool[Math.floor(Math.random() * pool.length)]
}
