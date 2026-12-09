import './fonts.css'
import './style.css'
import { AudioEngine } from './audio.js'
import { GameWorld } from './world.js'
import { PonteGame } from './game.js'

const boot = async () => {
  const loading = document.querySelector('#loadingScreen')
  try {
    await document.fonts.ready
    const canvas = document.querySelector('#gameCanvas')
    const audio = new AudioEngine()
    const world = new GameWorld(canvas, audio)
    const game = new PonteGame(world, audio)
    window.__ponte = game
    window.__ponteWorld = world
    window.setTimeout(() => loading.classList.add('loaded'), 260)
  } catch (error) {
    console.error(error)
    loading.innerHTML = `
      <div style="max-width:420px;text-align:center;padding:24px">
        <div style="font-size:44px;margin-bottom:12px">🌉</div>
        <h1 style="font-family:'Baloo 2',sans-serif;font-size:30px;margin:0 0 8px">Não foi possível abrir a ponte</h1>
        <p style="font-family:'Nunito',sans-serif;font-size:13px;line-height:1.5;opacity:.65;margin:0">
          Seu navegador precisa de WebGL para renderizar o cenário 3D.
          Tente atualizar a página ou usar outro navegador.
        </p>
      </div>
    `
  }
}

boot()
