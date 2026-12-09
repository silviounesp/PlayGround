import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const LANE_X = 4.9
export const SEGMENT_DEPTH = 1.1
export const BRIDGE_WIDTH = 4.55
export const GAP_SEGMENTS = [10, 13, 16]
export const ISLAND_LENGTH = 7.4

const START_EDGE = 5
const START_PLATFORM_BACK = 28
const AVATAR_START_Z = 8.5
const BRIDGE_TOP = 0.18
const PALETTE = [
  '#ff6b6b', '#ffb703', '#06d6a0', '#4cc9f0', '#b388eb',
  '#ff8fab', '#f9c74f', '#43aa8b', '#f9844a', '#90be6d',
]

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const damp = (current, target, speed, dt) =>
  THREE.MathUtils.lerp(current, target, 1 - Math.exp(-speed * dt))

const makeLayout = () => {
  const stages = []
  let cursor = START_EDGE

  GAP_SEGMENTS.forEach((length, index) => {
    const startZ = cursor
    const endZ = startZ - length * SEGMENT_DEPTH
    stages.push({ index, length, startZ, endZ })
    cursor = endZ - ISLAND_LENGTH
  })

  return {
    stages,
    startZ: START_PLATFORM_BACK,
    startEdge: START_EDGE,
    finishStart: stages[stages.length - 1].endZ,
    finishEnd: stages[stages.length - 1].endZ - 18,
  }
}

export const LAYOUT = makeLayout()

const makeRadialTexture = (inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') => {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, inner)
  gradient.addColorStop(0.35, inner)
  gradient.addColorStop(1, outer)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const roundRectPath = (ctx, x, y, w, h, r) => {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const makeLetterTexture = (letter, color) => {
  const canvas = document.createElement('canvas')
  canvas.width = 160
  canvas.height = 160
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, 160, 160)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '800 104px "Baloo 2", "Arial Rounded MT Bold", sans-serif'
  ctx.lineWidth = 13
  ctx.strokeStyle = 'rgba(255,250,238,0.94)'
  ctx.strokeText(letter.toUpperCase(), 80, 84)
  ctx.fillStyle = color
  ctx.fillText(letter.toUpperCase(), 80, 84)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

const makeTextSprite = (text, { color = '#17324d', size = 160, weight = 800, opacity = 1 } = {}) => {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const font = `${weight} ${size}px "Baloo 2", "Arial Rounded MT Bold", sans-serif`
  canvas.width = 1024
  canvas.height = 1024
  ctx.font = font
  const measured = ctx.measureText(text).width
  canvas.width = THREE.MathUtils.ceilPowerOfTwo(Math.max(256, measured + 120))
  canvas.height = THREE.MathUtils.ceilPowerOfTwo(size * 1.6)
  const c = canvas.getContext('2d')
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.fillStyle = color
  c.font = font
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, canvas.width / 2, canvas.height / 2 + size * 0.06)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity,
    depthWrite: false,
    fog: true,
  })
  const sprite = new THREE.Sprite(material)
  sprite.userData.aspect = canvas.width / canvas.height
  return sprite
}

class NameTag {
  constructor(accent, title) {
    this.canvas = document.createElement('canvas')
    this.canvas.width = 640
    this.canvas.height = 160
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.material = new THREE.SpriteMaterial({
      map: this.texture,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    })
    this.sprite = new THREE.Sprite(this.material)
    this.sprite.scale.set(3.0, 0.75, 1)
    this.sprite.center.set(0.5, 0.15)
    this.accent = accent
    this.title = title
    this.value = ''
    this.sub = ''
    this.draw()
  }

  draw() {
    const ctx = this.canvas.getContext('2d')
    ctx.clearRect(0, 0, 640, 160)
    ctx.shadowColor = 'rgba(10, 29, 48, 0.22)'
    ctx.shadowBlur = 16
    ctx.shadowOffsetY = 5
    roundRectPath(ctx, 20, 16, 600, 122, 44)
    ctx.fillStyle = 'rgba(19, 45, 68, 0.94)'
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0

    roundRectPath(ctx, 32, 28, 138, 98, 30)
    ctx.fillStyle = this.accent
    ctx.fill()

    ctx.fillStyle = '#fff9ed'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '800 38px "Baloo 2", "Arial Rounded MT Bold", sans-serif'
    ctx.fillText(this.title, 101, 82)

    ctx.textAlign = 'left'
    ctx.font = '700 31px "Nunito", sans-serif'
    ctx.fillStyle = 'rgba(255,249,237,0.68)'
    ctx.fillText(this.sub || 'NA PONTE', 192, 56)

    ctx.font = '800 52px "Baloo 2", "Arial Rounded MT Bold", sans-serif'
    ctx.fillStyle = '#fff9ed'
    ctx.fillText(this.value, 192, 103)
    this.texture.needsUpdate = true
  }

  update(value, sub) {
    if (value === this.value && sub === this.sub) return
    this.value = value
    this.sub = sub
    this.draw()
  }
}

const createRounded = (w, h, d, radius, material, segments = 3) => {
  const mesh = new THREE.Mesh(
    new RoundedBoxGeometry(w, h, d, segments, radius),
    material,
  )
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

const material = (color, options = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0,
    ...options,
  })

class Avatar {
  constructor(kind) {
    this.kind = kind
    this.root = new THREE.Group()
    this.body = new THREE.Group()
    this.root.add(this.body)
    this.phase = Math.random() * Math.PI * 2
    this.walkAmount = 0
    this.speed = 0
    this.baseZ = AVATAR_START_Z
    this.targetZ = AVATAR_START_Z
    this.currentZ = AVATAR_START_Z
    this.groundY = 0

    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.82, 32),
      new THREE.MeshBasicMaterial({
        map: makeRadialTexture('rgba(15,36,52,0.55)', 'rgba(15,36,52,0)'),
        transparent: true,
        depthWrite: false,
      }),
    )
    this.shadow.rotation.x = -Math.PI / 2
    this.shadow.position.y = 0.012
    this.shadow.scale.set(1.1, 0.7, 1)
    this.root.add(this.shadow)

    this.limbs = {}
    if (kind === 'player') this.buildPlayer()
    else this.buildCpu()
  }

  buildPlayer() {
    const skin = material('#f2b48c', { roughness: 0.8 })
    const jacket = material('#ff6b6b', { roughness: 0.64 })
    const jacketLight = material('#ff8f80', { roughness: 0.68 })
    const pants = material('#1f4068', { roughness: 0.75 })
    const shoe = material('#f8f4e3', { roughness: 0.7 })
    const hair = material('#3e2a23', { roughness: 0.88 })
    const cap = material('#ffd166', { roughness: 0.7 })
    const bag = material('#0fa98c', { roughness: 0.66 })

    this.limbs.legL = new THREE.Group()
    this.limbs.legR = new THREE.Group()
    this.limbs.legL.position.set(-0.22, 0.72, 0)
    this.limbs.legR.position.set(0.22, 0.72, 0)
    this.body.add(this.limbs.legL, this.limbs.legR)

    const legGeo = new RoundedBoxGeometry(0.24, 0.62, 0.27, 3, 0.09)
    ;[this.limbs.legL, this.limbs.legR].forEach((leg) => {
      const mesh = new THREE.Mesh(legGeo, pants)
      mesh.position.y = -0.29
      mesh.castShadow = true
      leg.add(mesh)
      const boot = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.19, 0.42, 3, 0.08), shoe)
      boot.position.set(0, -0.6, -0.08)
      boot.castShadow = true
      leg.add(boot)
    })

    const torso = createRounded(0.78, 0.82, 0.49, 0.19, jacket)
    torso.position.y = 1.2
    this.body.add(torso)

    const zipper = new THREE.Mesh(new RoundedBoxGeometry(0.065, 0.64, 0.03, 2, 0.025), jacketLight)
    zipper.position.set(0, 1.2, 0.252)
    this.body.add(zipper)

    const backpack = createRounded(0.54, 0.62, 0.28, 0.12, bag)
    backpack.position.set(0, 1.23, 0.35)
    this.body.add(backpack)
    const pocket = createRounded(0.4, 0.22, 0.07, 0.06, material('#0b7a67'))
    pocket.position.set(0, 1.09, 0.505)
    this.body.add(pocket)

    this.limbs.armL = new THREE.Group()
    this.limbs.armR = new THREE.Group()
    this.limbs.armL.position.set(-0.46, 1.5, 0)
    this.limbs.armR.position.set(0.46, 1.5, 0)
    this.body.add(this.limbs.armL, this.limbs.armR)

    const armGeo = new RoundedBoxGeometry(0.19, 0.62, 0.21, 3, 0.08)
    ;[this.limbs.armL, this.limbs.armR].forEach((arm) => {
      const mesh = new THREE.Mesh(armGeo, jacket)
      mesh.position.y = -0.27
      mesh.castShadow = true
      arm.add(mesh)
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skin)
      hand.position.y = -0.61
      hand.castShadow = true
      arm.add(hand)
    })

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.16, 12), skin)
    neck.position.y = 1.67
    this.body.add(neck)

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), skin)
    head.position.y = 1.98
    head.scale.set(1, 1.06, 0.98)
    head.castShadow = true
    this.body.add(head)

    const hairMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hair,
    )
    hairMesh.position.y = 2.02
    hairMesh.rotation.x = -0.15
    this.body.add(hairMesh)

    const capTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
      cap,
    )
    capTop.position.y = 2.14
    capTop.castShadow = true
    this.body.add(capTop)
    const brim = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.07, 0.38, 2, 0.03), cap)
    brim.position.set(0, 2.14, -0.32)
    brim.rotation.x = -0.08
    brim.castShadow = true
    this.body.add(brim)

    const eyeMat = material('#17324d', { roughness: 0.4 })
    ;[-0.13, 0.13].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), eyeMat)
      eye.position.set(x, 2.01, -0.338)
      this.body.add(eye)
    })
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.018, 6, 16, Math.PI),
      eyeMat,
    )
    smile.position.set(0, 1.86, -0.345)
    smile.rotation.z = Math.PI
    this.body.add(smile)

    const earGeo = new THREE.SphereGeometry(0.08, 10, 8)
    ;[-0.35, 0.35].forEach((x) => {
      const ear = new THREE.Mesh(earGeo, skin)
      ear.position.set(x, 1.98, 0)
      this.body.add(ear)
    })

    this.tagY = 3.25
    this.root.scale.setScalar(1.04)
  }

  buildCpu() {
    const shell = material('#e9f4f2', { roughness: 0.38, metalness: 0.16 })
    const shellDark = material('#b8cbc8', { roughness: 0.38, metalness: 0.28 })
    const accent = material('#06b89a', { roughness: 0.46, metalness: 0.12 })
    const glow = material('#6cf7d3', {
      color: '#6cf7d3',
      emissive: '#24d9b2',
      emissiveIntensity: 2.4,
      roughness: 0.3,
    })
    const visor = material('#12283e', { roughness: 0.22, metalness: 0.35 })

    this.limbs.legL = new THREE.Group()
    this.limbs.legR = new THREE.Group()
    this.limbs.legL.position.set(-0.23, 0.7, 0)
    this.limbs.legR.position.set(0.23, 0.7, 0)
    this.body.add(this.limbs.legL, this.limbs.legR)

    const legGeo = new RoundedBoxGeometry(0.25, 0.56, 0.3, 3, 0.09)
    ;[this.limbs.legL, this.limbs.legR].forEach((leg) => {
      const mesh = new THREE.Mesh(legGeo, shellDark)
      mesh.position.y = -0.3
      mesh.castShadow = true
      leg.add(mesh)
      const foot = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.18, 0.48, 3, 0.07), accent)
      foot.position.set(0, -0.6, -0.08)
      foot.castShadow = true
      leg.add(foot)
    })

    const torso = createRounded(0.86, 0.83, 0.56, 0.18, shell, 3)
    torso.position.y = 1.21
    this.body.add(torso)
    const chest = createRounded(0.5, 0.34, 0.06, 0.06, visor)
    chest.position.set(0, 1.26, -0.296)
    this.body.add(chest)
    const heart = new THREE.Mesh(new THREE.CircleGeometry(0.075, 20), glow)
    heart.position.set(0, 1.26, -0.333)
    this.body.add(heart)

    const belt = createRounded(0.8, 0.17, 0.5, 0.06, accent)
    belt.position.y = 0.84
    this.body.add(belt)

    this.limbs.armL = new THREE.Group()
    this.limbs.armR = new THREE.Group()
    this.limbs.armL.position.set(-0.5, 1.48, 0)
    this.limbs.armR.position.set(0.5, 1.48, 0)
    this.body.add(this.limbs.armL, this.limbs.armR)
    const armGeo = new RoundedBoxGeometry(0.2, 0.55, 0.22, 3, 0.08)
    ;[this.limbs.armL, this.limbs.armR].forEach((arm, index) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), accent)
      arm.add(shoulder)
      const mesh = new THREE.Mesh(armGeo, shellDark)
      mesh.position.y = -0.3
      mesh.castShadow = true
      arm.add(mesh)
      const hand = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.19, 0.2, 2, 0.07), glow)
      hand.position.y = -0.62
      arm.add(hand)
    })

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.16, 10), shellDark)
    neck.position.y = 1.68
    this.body.add(neck)

    const head = createRounded(0.65, 0.57, 0.55, 0.16, shell)
    head.position.y = 1.99
    this.body.add(head)
    const face = createRounded(0.52, 0.3, 0.05, 0.12, visor)
    face.position.set(0, 2.01, -0.295)
    this.body.add(face)

    const eyeMat = material('#65ffe0', {
      color: '#65ffe0',
      emissive: '#3cffd5',
      emissiveIntensity: 3,
      roughness: 0.2,
    })
    ;[-0.12, 0.12].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat)
      eye.position.set(x, 2.03, -0.327)
      this.body.add(eye)
    })

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.32, 8), shellDark)
    antenna.position.set(0.15, 2.43, 0)
    this.body.add(antenna)
    const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), glow)
    antennaTip.position.set(0.15, 2.62, 0)
    this.body.add(antennaTip)

    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), accent)
    ear.rotation.z = Math.PI / 2
    ear.position.set(-0.36, 2.0, 0)
    this.body.add(ear)
    const ear2 = ear.clone()
    ear2.position.x = 0.36
    this.body.add(ear2)

    this.tagY = 3.22
    this.root.scale.setScalar(1.03)
  }

  setPosition(z) {
    this.baseZ = z
    this.currentZ = z
    this.targetZ = z
    this.root.position.z = z
  }

  setTarget(z) {
    this.targetZ = Math.min(z, this.targetZ || z)
  }

  update(dt, elapsed) {
    const distance = this.targetZ - this.currentZ
    const dir = Math.sign(distance)
    const step = 5.7 * dt
    let moved = 0
    if (Math.abs(distance) > 0.025) {
      const next = this.currentZ + dir * Math.min(step, Math.abs(distance))
      moved = Math.abs(next - this.currentZ)
      this.currentZ = next
      this.root.position.z = next
    }

    const inGap = LAYOUT.stages.some(
      (stage) => this.currentZ <= stage.startZ + 0.15 && this.currentZ >= stage.endZ - 0.12,
    )
    const desiredY = inGap ? BRIDGE_TOP : 0
    this.groundY = damp(this.groundY, desiredY, 14, dt)
    this.root.position.y = this.groundY

    const targetWalk = Math.min(1, moved / Math.max(dt, 0.001) / 4)
    this.walkAmount = damp(this.walkAmount, targetWalk, 14, dt)
    this.phase += dt * (3.2 + this.walkAmount * 8.5)
    const swing = Math.sin(this.phase) * (0.08 + this.walkAmount * 0.72)
    const bob = Math.abs(Math.sin(this.phase * 2)) * this.walkAmount * 0.055
    this.body.position.y = bob
    this.body.rotation.z = Math.sin(this.phase) * this.walkAmount * 0.045
    this.body.rotation.x = -this.walkAmount * 0.045

    if (this.limbs.legL) {
      this.limbs.legL.rotation.x = swing
      this.limbs.legR.rotation.x = -swing
      this.limbs.armL.rotation.x = -swing * 0.8
      this.limbs.armR.rotation.x = swing * 0.8
      this.limbs.armL.rotation.z = 0.07 + Math.sin(elapsed * 1.3) * 0.025
      this.limbs.armR.rotation.z = -0.07 - Math.sin(elapsed * 1.3) * 0.025
    }

    this.shadow.position.y = -this.groundY + 0.012
    const shadowScale = 1 + Math.sin(this.phase * 2) * this.walkAmount * 0.05
    this.shadow.scale.set(1.1 * shadowScale, 0.7 * shadowScale, 1)
  }
}

export class GameWorld {
  constructor(canvas, audio) {
    this.canvas = canvas
    this.audio = audio
    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.Fog(0xcce9e6, 62, 175)
    this.camera = new THREE.PerspectiveCamera(53, 1, 0.1, 320)
    this.camera.position.set(-1.5, 8.4, 26)
    this.cameraLook = new THREE.Vector3(0, 1.4, 4)

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8))
    this.renderer.setSize(window.innerWidth, window.innerHeight, false)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.08
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap

    this.elapsed = 0
    this.tweens = []
    this.clouds = []
    this.floatingLetters = []
    this.distantIslands = []
    this.sparkleSystems = []
    this.letterTextures = new Map()
    this.tileMaterials = new Map()
    this.colorCache = new Map()
    this.cameraMode = 'menu'
    this.cameraShake = 0
    this.cameraTargetLook = new THREE.Vector3().copy(this.cameraLook)
    this.flash = 0

    this.laneViews = {
      player: {
        id: 'player',
        x: -LANE_X,
        accent: '#ff6b6b',
        tiles: [],
        wordCount: 0,
        segmentCount: 0,
        stage: 0,
      },
      cpu: {
        id: 'cpu',
        x: LANE_X,
        accent: '#06d6a0',
        tiles: [],
        wordCount: 0,
        segmentCount: 0,
        stage: 0,
      },
    }

    this.player = new Avatar('player')
    this.cpu = new Avatar('cpu')
    this.player.root.position.set(-LANE_X, 0, AVATAR_START_Z)
    this.cpu.root.position.set(LANE_X, 0, AVATAR_START_Z)
    this.scene.add(this.player.root, this.cpu.root)

    this.playerTag = new NameTag('#ff6b6b', 'VOCÊ')
    this.cpuTag = new NameTag('#06d6a0', 'CPU')
    this.playerTag.sprite.position.set(-LANE_X, 3.25, AVATAR_START_Z)
    this.cpuTag.sprite.position.set(LANE_X, 3.25, AVATAR_START_Z)
    this.scene.add(this.playerTag.sprite, this.cpuTag.sprite)

    this.buildLights()
    this.buildSky()
    this.buildCourse()
    this.buildParticles()
    this.buildSparklePool()
    this.resize()
    this.playerTag.update('0 / 10', 'PONTE 1 DE 3')
    this.cpuTag.update('0 / 10', 'PONTE 1 DE 3')

    window.addEventListener('resize', () => this.resize())
  }

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xc8efff, 0xe8bf88, 0.92)
    this.scene.add(this.hemi)

    this.ambient = new THREE.AmbientLight(0xfff3df, 0.36)
    this.scene.add(this.ambient)

    this.sun = new THREE.DirectionalLight(0xfff0c6, 2.25)
    this.sun.position.set(16, 30, 18)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.camera.near = 1
    this.sun.shadow.camera.far = 85
    this.sun.shadow.camera.left = -24
    this.sun.shadow.camera.right = 24
    this.sun.shadow.camera.top = 28
    this.sun.shadow.camera.bottom = -14
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.03
    this.scene.add(this.sun)
    this.scene.add(this.sun.target)

    const fill = new THREE.DirectionalLight(0x83d8ff, 0.85)
    fill.position.set(-18, 13, -22)
    this.scene.add(fill)
  }

  buildSky() {
    const skyGeo = new THREE.SphereGeometry(260, 32, 24)
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color('#2f8ecb') },
        midColor: { value: new THREE.Color('#9fe2e8') },
        horizonColor: { value: new THREE.Color('#ffdda3') },
        sunColor: { value: new THREE.Color('#fff0b3') },
        sunDir: { value: new THREE.Vector3(-0.35, 0.24, -0.9).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPosition;
        void main() {
          vec3 dir = normalize(vWorldPosition);
          float h = clamp(dir.y, -0.15, 1.0);
          vec3 color = mix(horizonColor, midColor, smoothstep(-0.02, 0.32, h));
          color = mix(color, topColor, smoothstep(0.25, 0.9, h));
          float sun = pow(max(dot(dir, sunDir), 0.0), 34.0);
          float halo = pow(max(dot(dir, sunDir), 0.0), 7.0);
          color += sunColor * sun * 0.75;
          color += sunColor * halo * 0.18;
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    })
    this.sky = new THREE.Mesh(skyGeo, skyMat)
    this.scene.add(this.sky)

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeRadialTexture('rgba(255,245,200,0.95)', 'rgba(255,225,150,0)'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.85,
      }),
    )
    glow.position.set(-70, 41, -180)
    glow.scale.set(70, 70, 1)
    this.scene.add(glow)

    for (let i = 0; i < 34; i += 1) {
      const cluster = new THREE.Group()
      const blobCount = 3 + Math.floor(Math.random() * 4)
      const cloudMat = new THREE.MeshStandardMaterial({
        color: i % 4 === 0 ? '#fff2da' : '#fffdf6',
        roughness: 1,
        flatShading: true,
        transparent: true,
        opacity: 0.68 + Math.random() * 0.16,
        depthWrite: false,
      })
      for (let j = 0; j < blobCount; j += 1) {
        const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), cloudMat)
        blob.position.set(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 1.4,
          (Math.random() - 0.5) * 3.2,
        )
        blob.scale.set(2 + Math.random() * 2.8, 1.2 + Math.random() * 1.4, 2 + Math.random() * 2)
        cluster.add(blob)
      }
      const side = Math.random() > 0.5 ? 1 : -1
      const high = i < 22
      cluster.position.set(
        side * (16 + Math.random() * 48),
        high ? 9 + Math.random() * 16 : -8 - Math.random() * 5,
        24 - Math.random() * 120,
      )
      cluster.userData = {
        speed: 0.18 + Math.random() * 0.28,
        baseX: cluster.position.x,
        phase: Math.random() * Math.PI * 2,
      }
      this.scene.add(cluster)
      this.clouds.push(cluster)
    }

    // A deep, soft cloud ocean makes the floating course feel endless.
    for (let i = 0; i < 18; i += 1) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1, 1),
        new THREE.MeshStandardMaterial({
          color: '#f7fbf5',
          roughness: 1,
          transparent: true,
          opacity: 0.64,
          depthWrite: false,
          flatShading: true,
        }),
      )
      puff.position.set(
        (Math.random() - 0.5) * 100,
        -15 + Math.random() * 5,
        20 - Math.random() * 120,
      )
      puff.scale.set(14 + Math.random() * 20, 3 + Math.random() * 3, 12 + Math.random() * 16)
      this.scene.add(puff)
    }

    const floating = ['A', 'B', 'C', 'P', 'R', 'Z', '?', '!']
    floating.forEach((letter, i) => {
      const sprite = makeTextSprite(letter, {
        color: i % 2 ? '#fff7e5' : '#ffe0b2',
        size: 280,
        opacity: 0.26,
      })
      const side = i % 2 ? 1 : -1
      sprite.position.set(
        side * (13 + Math.random() * 12),
        9 + Math.random() * 9,
        -4 - i * 9 + Math.random() * 4,
      )
      const aspect = sprite.userData.aspect
      sprite.scale.set(aspect * 3.2, 3.2, 1)
      sprite.userData = {
        baseY: sprite.position.y,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.06,
      }
      this.scene.add(sprite)
      this.floatingLetters.push(sprite)
    })

    for (let i = 0; i < 9; i += 1) {
      const island = this.createDistantIsland(i)
      const side = i % 2 ? 1 : -1
      island.position.set(
        side * (23 + Math.random() * 25),
        2 + Math.random() * 13,
        20 - i * 15 - Math.random() * 10,
      )
      island.scale.setScalar(0.7 + Math.random() * 0.8)
      island.userData = {
        baseY: island.position.y,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.04,
      }
      this.scene.add(island)
      this.distantIslands.push(island)
    }
  }

  createDistantIsland(seed) {
    const group = new THREE.Group()
    const grassMat = material(seed % 2 ? '#6fcd94' : '#7fd9a0', { flatShading: true, roughness: 0.9 })
    const rockMat = material(seed % 3 === 0 ? '#6c7b9d' : '#566b8c', { flatShading: true, roughness: 0.95 })

    const top = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.2, 0.7, 7), grassMat)
    top.position.y = 0
    top.scale.z = 0.72
    group.add(top)

    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), rockMat)
    rock.position.y = -2.1
    rock.scale.set(1.1, 1.8, 0.8)
    group.add(rock)

    if (seed % 2 === 0) {
      const trunkMat = material('#8f5e43')
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.1, 6), trunkMat)
      trunk.position.set(0.7, 1.4, 0)
      group.add(trunk)
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.95, 0),
        material('#49b778', { flatShading: true }),
      )
      crown.position.set(0.7, 2.6, 0)
      group.add(crown)
    }
    return group
  }

  buildCourse() {
    const islandMat = material('#3caf74', { roughness: 0.9 })
    const grassMat = material('#68d294', { roughness: 0.92 })
    const rockMat = material('#4c6485', { roughness: 0.98, flatShading: true })
    const edgeMat = material('#f4a94c', { roughness: 0.7 })

    const addIsland = (laneX, centerZ, length, label, final = false) => {
      const group = new THREE.Group()
      group.position.set(laneX, 0, centerZ)

      const base = createRounded(6.45, 1.0, length, 0.45, islandMat, 3)
      base.position.y = -0.5
      group.add(base)

      const cap = createRounded(6.55, 0.15, length + 0.1, 0.3, grassMat, 3)
      cap.position.y = -0.06
      cap.receiveShadow = true
      group.add(cap)

      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), rockMat)
      rock.position.y = -3.25
      rock.scale.set(3.05, 2.7, Math.max(2.7, length * 0.48))
      rock.rotation.y = Math.random() * Math.PI
      group.add(rock)

      const rock2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), rockMat)
      rock2.position.set(0.8, -5.8, -length * 0.16)
      rock2.scale.set(1.9, 2.2, Math.max(1.8, length * 0.3))
      rock2.rotation.set(0.3, 0.7, 0.5)
      group.add(rock2)

      const rim = createRounded(6.7, 0.12, length + 0.25, 0.22, edgeMat, 2)
      rim.position.y = -0.17
      group.add(rim)

      for (let i = 0; i < Math.max(2, Math.round(length / 4)); i += 1) {
        const z = (Math.random() - 0.5) * (length - 1)
        const x = (Math.random() > 0.5 ? 1 : -1) * (2.65 + Math.random() * 0.25)
        const tuft = new THREE.Mesh(
          new THREE.ConeGeometry(0.16, 0.34 + Math.random() * 0.18, 5),
          material(i % 2 ? '#2fa76d' : '#57c683', { roughness: 0.9 }),
        )
        tuft.position.set(x, 0.13, z)
        tuft.rotation.z = (Math.random() - 0.5) * 0.4
        group.add(tuft)
        if (i % 2 === 0) {
          const flower = new THREE.Mesh(
            new THREE.SphereGeometry(0.06, 7, 6),
            material(i % 4 ? '#ffe28a' : '#ff9bb3'),
          )
          flower.position.set(x + (Math.random() - 0.5) * 0.5, 0.35, z + 0.25)
          group.add(flower)
        }
      }

      if (label) {
        const sign = this.makeSign(label, final ? '#ff6b6b' : '#17324d')
        sign.position.set(0, 1.95, length / 2 - 0.9)
        sign.scale.set(2.6, 1.3, 1)
        group.add(sign)
      }

      this.scene.add(group)
      return group
    }

    this.courseGroups = []
    for (const laneX of [-LANE_X, LANE_X]) {
      const startLen = START_PLATFORM_BACK - START_EDGE
      const startGroup = addIsland(laneX, (START_PLATFORM_BACK + START_EDGE) / 2, startLen, null)
      this.courseGroups.push(startGroup)

      LAYOUT.stages.forEach((stage, index) => {
        const islandStart = stage.endZ
        const islandEnd = stage.endZ - ISLAND_LENGTH
        const islandLength = ISLAND_LENGTH
        addIsland(laneX, (islandStart + islandEnd) / 2, islandLength, null)
        this.addStagePost(laneX, stage, index)
      })

      const finishLength = Math.abs(LAYOUT.finishEnd - LAYOUT.finishStart)
      addIsland(
        laneX,
        (LAYOUT.finishStart + LAYOUT.finishEnd) / 2,
        finishLength,
        'CHEGADA',
        true,
      )
      this.addFinishArch(laneX)
    }

    this.addStartArch()
    this.addCheckeredLine(LAYOUT.finishStart - 1.0)
    this.addCheckeredLine(START_EDGE + 0.15)
  }

  addStagePost(laneX, stage, index) {
    const sideX = laneX < 0 ? -1 : 1
    const postMat = material('#17324d', { roughness: 0.7 })
    const accentMat = material(index % 2 ? '#ffd166' : '#ff8fab', { roughness: 0.6 })
    const group = new THREE.Group()
    group.position.set(laneX + sideX * 3.9, 0, stage.endZ + 0.2)
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.3, 8), postMat)
    post.position.y = 1.15
    group.add(post)
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.48), accentMat)
    flag.position.set(sideX * 0.42, 2.15, 0)
    flag.rotation.y = Math.PI / 2
    group.add(flag)
    const label = makeTextSprite(String(index + 1), { color: '#17324d', size: 210 })
    label.position.set(sideX * 0.42, 2.16, 0)
    label.scale.set(0.52, 0.52, 1)
    group.add(label)
    this.scene.add(group)
  }

  addStartArch() {
    const group = new THREE.Group()
    const postMat = material('#17324d', { roughness: 0.8 })
    const accent = material('#ffd166', { roughness: 0.55 })
    for (const laneX of [-LANE_X, LANE_X]) {
      const laneGroup = new THREE.Group()
      laneGroup.position.x = laneX
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new RoundedBoxGeometry(0.2, 3.2, 0.2, 2, 0.05), postMat)
        post.position.set(side * 3.05, 1.6, START_EDGE + 1.2)
        post.castShadow = true
        laneGroup.add(post)
      }
      const beam = new THREE.Mesh(new RoundedBoxGeometry(6.4, 0.22, 0.22, 2, 0.05), accent)
      beam.position.set(0, 3.2, START_EDGE + 1.2)
      laneGroup.add(beam)
      const sign = this.makeSign('PARTIDA', '#ffd166')
      sign.position.set(0, 3.2, START_EDGE + 1.16)
      sign.scale.set(2.3, 1.15, 1)
      laneGroup.add(sign)
      group.add(laneGroup)
    }
    this.startArchGroup = group
    this.scene.add(group)
  }

  addFinishArch(laneX) {
    const group = new THREE.Group()
    group.position.set(laneX, 0, LAYOUT.finishStart - 1.8)
    const postMat = material('#17324d', { roughness: 0.75 })
    const accent = material('#ff6b6b', { roughness: 0.55 })
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new RoundedBoxGeometry(0.24, 4.2, 0.24, 2, 0.06), postMat)
      post.position.set(side * 3.0, 2.1, 0)
      post.castShadow = true
      group.add(post)
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 4), accent)
      flag.position.set(side * 3.0, 4.55, 0)
      flag.rotation.y = Math.PI / 4
      group.add(flag)
    }
    const beam = new THREE.Mesh(new RoundedBoxGeometry(6.3, 0.28, 0.28, 2, 0.07), accent)
    beam.position.y = 4.15
    group.add(beam)
    const sign = this.makeSign('CHEGADA', '#ff6b6b')
    sign.position.set(0, 4.15, 0.02)
    sign.scale.set(2.7, 1.35, 1)
    group.add(sign)
    this.scene.add(group)
  }

  makeSign(text, color) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 512, 256)
    roundRectPath(ctx, 10, 26, 492, 204, 44)
    ctx.fillStyle = 'rgba(255,249,237,0.96)'
    ctx.fill()
    ctx.lineWidth = 13
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.fillStyle = color
    ctx.font = '800 92px "Baloo 2", "Arial Rounded MT Bold", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 256, 133)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const mat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    return new THREE.Mesh(new THREE.PlaneGeometry(2, 1), mat)
  }

  addCheckeredLine(z) {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    for (let y = 0; y < 4; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        ctx.fillStyle = (x + y) % 2 ? '#17324d' : '#fff9ed'
        ctx.fillRect(x * 16, y * 16, 16, 16)
      }
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true })
    for (const laneX of [-LANE_X, LANE_X]) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.1), mat)
      mesh.rotation.x = -Math.PI / 2
      mesh.position.set(laneX, 0.012, z)
      this.scene.add(mesh)
    }
  }

  buildParticles() {
    const count = 420
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 74
      positions[i * 3 + 1] = 1.5 + Math.random() * 22
      positions[i * 3 + 2] = 20 - Math.random() * 125
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    this.floatPoints = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: '#fff2bd',
        size: 0.12,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    )
    this.scene.add(this.floatPoints)
  }

  buildSparklePool() {
    this.sparkleCount = 620
    this.sparklePositions = new Float32Array(this.sparkleCount * 3)
    this.sparkleColors = new Float32Array(this.sparkleCount * 3)
    this.sparkleVelocities = new Float32Array(this.sparkleCount * 3)
    this.sparkleLives = new Float32Array(this.sparkleCount)
    this.sparkleColorBase = new Float32Array(this.sparkleCount * 3)
    this.sparkleCursor = 0

    for (let i = 0; i < this.sparkleCount; i += 1) {
      this.sparklePositions[i * 3 + 1] = -99
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(this.sparklePositions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(this.sparkleColors, 3))
    this.sparklePoints = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        size: 0.18,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    )
    this.sparklePoints.frustumCulled = false
    this.scene.add(this.sparklePoints)
  }

  getLetterTexture(letter, color) {
    const key = `${letter}-${color}`
    if (!this.letterTextures.has(key)) {
      this.letterTextures.set(key, makeLetterTexture(letter, color))
    }
    return this.letterTextures.get(key)
  }

  getTileMaterial(color) {
    if (!this.tileMaterials.has(color)) {
      this.tileMaterials.set(
        color,
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.54,
          metalness: 0.02,
          emissive: new THREE.Color(color),
          emissiveIntensity: 0.12,
        }),
      )
    }
    return this.tileMaterials.get(color)
  }

  reset() {
    for (const laneId of ['player', 'cpu']) {
      const lane = this.laneViews[laneId]
      lane.tiles.forEach((tile) => this.scene.remove(tile))
      lane.tiles = []
      lane.wordCount = 0
      lane.segmentCount = 0
      lane.stage = 0
    }
    this.tweens = []
    this.player.setPosition(AVATAR_START_Z)
    this.cpu.setPosition(AVATAR_START_Z)
    this.player.root.position.set(-LANE_X, 0, AVATAR_START_Z)
    this.cpu.root.position.set(LANE_X, 0, AVATAR_START_Z)
    this.playerTag.sprite.position.set(-LANE_X, 3.25, AVATAR_START_Z)
    this.cpuTag.sprite.position.set(LANE_X, 3.25, AVATAR_START_Z)
    this.playerTag.update(`0 / ${LAYOUT.stages[0].length}`, 'PONTE 1 DE 3')
    this.cpuTag.update(`0 / ${LAYOUT.stages[0].length}`, 'PONTE 1 DE 3')
    this.cameraMode = 'menu'
    this.cameraShake = 0
  }

  setCameraMode(mode) {
    this.cameraMode = mode
    const inMenu = mode === 'menu'
    this.playerTag.sprite.visible = !inMenu
    this.cpuTag.sprite.visible = !inMenu
    if (this.startArchGroup) this.startArchGroup.visible = inMenu
  }

  setLaneTarget(laneId, z) {
    const avatar = laneId === 'player' ? this.player : this.cpu
    avatar.setTarget(z)
  }

  moveLaneTo(laneId, z, instant = false) {
    const avatar = laneId === 'player' ? this.player : this.cpu
    if (instant) avatar.setPosition(z)
    else avatar.setTarget(z)
  }

  isLaneAtTarget(laneId) {
    const avatar = laneId === 'player' ? this.player : this.cpu
    return Math.abs(avatar.targetZ - avatar.currentZ) < 0.08
  }

  getLaneZ(laneId) {
    return laneId === 'player' ? this.player.currentZ : this.cpu.currentZ
  }

  addWord(laneId, word, stageIndex, segmentOffset) {
    const lane = this.laneViews[laneId]
    const stage = LAYOUT.stages[stageIndex]
    const letters = [...word].filter((char) => /[a-zA-ZÀ-ÿ]/.test(char))
    const paletteOffset = lane.wordCount % PALETTE.length
    const colorA = new THREE.Color(PALETTE[paletteOffset])
    const colorB = new THREE.Color(PALETTE[(paletteOffset + 3) % PALETTE.length])

    const startIndex = segmentOffset
    letters.forEach((letter, i) => {
      const index = startIndex + i
      const z = stage.startZ - (index + 0.5) * SEGMENT_DEPTH
      const color = colorA.clone().lerp(colorB, i / Math.max(1, letters.length - 1))
      const colorHex = `#${color.getHexString()}`
      const tile = new THREE.Group()
      tile.position.set(lane.x, -2.8, z)

      const mesh = new THREE.Mesh(
        new RoundedBoxGeometry(BRIDGE_WIDTH, 0.36, SEGMENT_DEPTH - 0.07, 3, 0.12),
        this.getTileMaterial(colorHex),
      )
      mesh.position.y = 0
      mesh.castShadow = true
      mesh.receiveShadow = true
      tile.add(mesh)

      const inset = new THREE.Mesh(
        new RoundedBoxGeometry(BRIDGE_WIDTH - 0.22, 0.03, SEGMENT_DEPTH - 0.18, 2, 0.03),
        new THREE.MeshStandardMaterial({
          color: '#fff5dd',
          roughness: 0.7,
          transparent: true,
          opacity: 0.14,
        }),
      )
      inset.position.y = 0.184
      tile.add(inset)

      const letterMat = new THREE.MeshBasicMaterial({
        map: this.getLetterTexture(letter, '#17324d'),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
      const label = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), letterMat)
      label.rotation.x = -Math.PI / 2
      label.position.y = 0.215
      tile.add(label)

      this.scene.add(tile)
      const delay = i * 0.065
      const startY = -2.8
      this.tweens.push({
        type: 'tile',
        object: tile,
        elapsed: 0,
        delay,
        duration: 0.42,
        startY,
        targetY: 0,
        startScale: 0.6,
      })
      lane.tiles.push(tile)
    })

    lane.wordCount += 1
    lane.segmentCount = segmentOffset + letters.length
    this.spawnBurst(
      new THREE.Vector3(lane.x, 0.6, stage.startZ - (segmentOffset + letters.length - 0.5) * SEGMENT_DEPTH),
      `#${colorB.getHexString()}`,
      22,
      0.9,
    )
    return letters.length
  }

  setLaneProgress(laneId, segments, length, stageIndex) {
    const tag = laneId === 'player' ? this.playerTag : this.cpuTag
    const value = `${Math.min(segments, length)} / ${length}`
    const stageName = `PONTE ${stageIndex + 1} DE ${LAYOUT.stages.length}`
    tag.update(value, stageName)
    if (laneId === 'player') {
      this.playerTag.sprite.position.z = this.player.currentZ
      this.cpuTag.sprite.position.z = this.cpu.currentZ
    }
  }

  setLaneStage(laneId, stageIndex) {
    const tag = laneId === 'player' ? this.playerTag : this.cpuTag
    const stage = LAYOUT.stages[stageIndex]
    tag.update(`0 / ${stage.length}`, `PONTE ${stageIndex + 1} DE ${LAYOUT.stages.length}`)
  }

  shake(amount = 0.16) {
    this.cameraShake = Math.max(this.cameraShake, amount)
  }

  spawnBurst(position, color, count = 20, power = 1) {
    const base = new THREE.Color(color)
    for (let i = 0; i < count; i += 1) {
      const index = this.sparkleCursor
      this.sparkleCursor = (this.sparkleCursor + 1) % this.sparkleCount
      const a = Math.random() * Math.PI * 2
      const b = Math.random() * Math.PI - Math.PI / 2
      const speed = (1.2 + Math.random() * 3.2) * power
      this.sparklePositions[index * 3] = position.x + (Math.random() - 0.5) * 0.8
      this.sparklePositions[index * 3 + 1] = position.y + Math.random() * 0.4
      this.sparklePositions[index * 3 + 2] = position.z + (Math.random() - 0.5) * 0.8
      this.sparkleVelocities[index * 3] = Math.cos(a) * Math.cos(b) * speed
      this.sparkleVelocities[index * 3 + 1] = Math.abs(Math.sin(b)) * speed + 1.1
      this.sparkleVelocities[index * 3 + 2] = Math.sin(a) * Math.cos(b) * speed
      const tint = base.clone().lerp(new THREE.Color('#fff4bf'), Math.random() * 0.5)
      this.sparkleColorBase[index * 3] = tint.r
      this.sparkleColorBase[index * 3 + 1] = tint.g
      this.sparkleColorBase[index * 3 + 2] = tint.b
      this.sparkleColors[index * 3] = tint.r
      this.sparkleColors[index * 3 + 1] = tint.g
      this.sparkleColors[index * 3 + 2] = tint.b
      this.sparkleLives[index] = 0.8 + Math.random() * 0.8
    }
    this.sparklePoints.geometry.attributes.position.needsUpdate = true
    this.sparklePoints.geometry.attributes.color.needsUpdate = true
  }

  celebrate(laneId) {
    const avatar = laneId === 'player' ? this.player : this.cpu
    const x = laneId === 'player' ? -LANE_X : LANE_X
    this.spawnBurst(new THREE.Vector3(x, 1.6, avatar.currentZ), '#ffd166', 120, 1.7)
    this.spawnBurst(new THREE.Vector3(x, 2.3, avatar.currentZ), '#ff6b6b', 80, 1.4)
    this.cameraShake = laneId === 'player' ? 0.25 : 0.1
  }

  updateTweens(dt) {
    for (let i = this.tweens.length - 1; i >= 0; i -= 1) {
      const tween = this.tweens[i]
      if (tween.delay > 0) {
        tween.delay -= dt
        continue
      }
      tween.elapsed += dt
      const raw = clamp(tween.elapsed / tween.duration, 0, 1)
      const t = 1 - Math.pow(1 - raw, 3)
      tween.object.position.y = THREE.MathUtils.lerp(tween.startY, tween.targetY, t)
      const scale = THREE.MathUtils.lerp(tween.startScale, 1, t)
      tween.object.scale.setScalar(scale)
      if (raw >= 1) {
        tween.object.position.y = tween.targetY
        tween.object.scale.setScalar(1)
        this.tweens.splice(i, 1)
      }
    }
  }

  updateSparkles(dt) {
    let changed = false
    for (let i = 0; i < this.sparkleCount; i += 1) {
      if (this.sparkleLives[i] <= 0) continue
      changed = true
      this.sparkleLives[i] -= dt
      if (this.sparkleLives[i] <= 0) {
        this.sparklePositions[i * 3 + 1] = -99
        this.sparkleColors[i * 3] = 0
        this.sparkleColors[i * 3 + 1] = 0
        this.sparkleColors[i * 3 + 2] = 0
        continue
      }
      this.sparkleVelocities[i * 3 + 1] -= 2.4 * dt
      this.sparklePositions[i * 3] += this.sparkleVelocities[i * 3] * dt
      this.sparklePositions[i * 3 + 1] += this.sparkleVelocities[i * 3 + 1] * dt
      this.sparklePositions[i * 3 + 2] += this.sparkleVelocities[i * 3 + 2] * dt
      const alpha = clamp(this.sparkleLives[i] / 0.8, 0, 1)
      this.sparkleColors[i * 3] = this.sparkleColorBase[i * 3] * alpha
      this.sparkleColors[i * 3 + 1] = this.sparkleColorBase[i * 3 + 1] * alpha
      this.sparkleColors[i * 3 + 2] = this.sparkleColorBase[i * 3 + 2] * alpha
    }
    if (changed) {
      this.sparklePoints.geometry.attributes.position.needsUpdate = true
      this.sparklePoints.geometry.attributes.color.needsUpdate = true
    }
  }

  updateCamera(dt) {
    const focusZ = this.player.currentZ
    let desiredPos
    let desiredLook

    if (this.cameraMode === 'menu') {
      const t = this.elapsed * 0.16
      desiredPos = new THREE.Vector3(-1.9 + Math.sin(t) * 1.2, 8.7 + Math.sin(t * 0.7) * 0.28, 24.6 + Math.cos(t * 0.5) * 0.7)
      desiredLook = new THREE.Vector3(0.1, 1.4, 3.1)
    } else if (this.cameraMode === 'finish') {
      const t = this.elapsed * 0.35
      desiredPos = new THREE.Vector3(-0.4 + Math.sin(t) * 1.2, 8.6, focusZ + 12)
      desiredLook = new THREE.Vector3(0.8, 1.5, focusZ - 8)
    } else {
      const portrait = this.camera.aspect < 0.82
      desiredPos = new THREE.Vector3(
        portrait ? 0 : -2.65 + Math.sin(this.elapsed * 0.23) * 0.2,
        portrait ? 10.4 : 8.2 + Math.sin(this.elapsed * 0.4) * 0.07,
        focusZ + (portrait ? 25.5 : 12.5),
      )
      desiredLook = new THREE.Vector3(
        portrait ? 0 : -0.5,
        portrait ? 1.9 : 1.35,
        focusZ - (portrait ? 7.5 : 9.5),
      )
    }

    const posBlend = this.cameraMode === 'menu' ? 2.2 : 4.6
    this.camera.position.lerp(desiredPos, 1 - Math.exp(-posBlend * dt))
    this.cameraLook.lerp(desiredLook, 1 - Math.exp(-5.2 * dt))

    if (this.cameraShake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake
      this.cameraShake *= Math.exp(-7 * dt)
    }

    this.camera.lookAt(this.cameraLook)
  }

  updateEnvironment(dt) {
    this.clouds.forEach((cloud) => {
      cloud.position.x += Math.sin(this.elapsed * 0.08 + cloud.userData.phase) * dt * 0.09
      cloud.position.y += Math.sin(this.elapsed * 0.2 + cloud.userData.phase) * dt * 0.035
    })
    this.floatingLetters.forEach((sprite) => {
      sprite.position.y = sprite.userData.baseY + Math.sin(this.elapsed * 0.45 + sprite.userData.phase) * 0.4
      sprite.material.rotation += sprite.userData.spin * dt
    })
    this.distantIslands.forEach((island) => {
      island.position.y = island.userData.baseY + Math.sin(this.elapsed * 0.27 + island.userData.phase) * 0.32
      island.rotation.y += island.userData.spin * dt
    })
    this.floatPoints.rotation.y = this.elapsed * 0.005
  }

  update(dt) {
    this.elapsed += dt
    this.updateTweens(dt)
    this.player.update(dt, this.elapsed)
    this.cpu.update(dt, this.elapsed)
    this.playerTag.sprite.position.set(-LANE_X, this.player.groundY + 3.25, this.player.currentZ)
    this.cpuTag.sprite.position.set(LANE_X, this.cpu.groundY + 3.25, this.cpu.currentZ)
    const tagCameraLimit = this.camera.position.z - 1.4
    if (this.cameraMode !== 'menu') {
      this.playerTag.sprite.visible = this.player.currentZ < tagCameraLimit
      this.cpuTag.sprite.visible = this.cpu.currentZ < tagCameraLimit
    }
    this.updateSparkles(dt)
    this.updateEnvironment(dt)
    this.updateCamera(dt)

    this.sun.position.set(this.player.currentZ + 18, 30, this.player.currentZ + 18)
    this.sun.target.position.set(this.player.currentZ, 0, this.player.currentZ - 9)
    this.sun.target.updateMatrixWorld()

    this.renderer.render(this.scene, this.camera)
  }

  resize() {
    const width = window.innerWidth
    const height = window.innerHeight
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8))
    this.renderer.setSize(width, height, false)
  }
}
