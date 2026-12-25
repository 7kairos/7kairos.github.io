let audio

function getAudio() {
  if (!audio) {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (AudioContext) audio = new AudioContext()
  }
  if (audio?.state === 'suspended') audio.resume()
  return audio
}

function tone(frequency, duration, volume, type = 'sine', endFrequency = frequency) {
  const context = getAudio()
  if (!context) return
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const now = context.currentTime
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, now)
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration)
  gain.gain.setValueAtTime(volume, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start(now)
  oscillator.stop(now + duration)
}

let clickVoice
let clickSoundsInstalled = false

function clickSound() {
  const context = getAudio()
  if (!context) return
  const now = context.currentTime
  if (clickVoice) {
    try { clickVoice.stop(now) } catch {}
  }
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const duration = 0.04
  oscillator.type = 'triangle'
  oscillator.frequency.setValueAtTime(520, now)
  oscillator.frequency.exponentialRampToValueAtTime(300, now + duration)
  gain.gain.setValueAtTime(0.025, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  oscillator.connect(gain).connect(context.destination)
  clickVoice = oscillator
  oscillator.onended = () => {
    oscillator.disconnect()
    gain.disconnect()
    if (clickVoice === oscillator) clickVoice = undefined
  }
  oscillator.start(now)
  oscillator.stop(now + duration)
}

export function installClickSounds() {
  if (clickSoundsInstalled) return
  clickSoundsInstalled = true
  document.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) clickSound()
  }, { capture: true, passive: true })
  document.addEventListener('click', event => {
    if (event.detail === 0) clickSound()
  }, true)
}

export function playPrintSound() {
  const context = getAudio()
  if (!context) return

  const duration = 3.55
  const now = context.currentTime
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1

  const noise = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const noiseGain = context.createGain()
  noise.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.value = 1700
  filter.Q.value = 0.9
  noiseGain.gain.setValueAtTime(0.0001, now)
  noiseGain.gain.linearRampToValueAtTime(0.017, now + 0.12)
  noiseGain.gain.setValueAtTime(0.017, now + duration - 0.18)
  noiseGain.gain.linearRampToValueAtTime(0.0001, now + duration)
  noise.connect(filter).connect(noiseGain).connect(context.destination)
  noise.start(now)
  noise.stop(now + duration)

  const motor = context.createOscillator()
  const motorGain = context.createGain()
  const tremolo = context.createOscillator()
  const tremoloGain = context.createGain()
  motor.type = 'triangle'
  motor.frequency.setValueAtTime(120, now)
  motor.frequency.linearRampToValueAtTime(160, now + duration)
  motorGain.gain.value = 0.0055
  tremolo.frequency.value = 13
  tremoloGain.gain.value = 0.0025
  tremolo.connect(tremoloGain).connect(motorGain.gain)
  motor.connect(motorGain).connect(context.destination)
  tremolo.start(now)
  motor.start(now)
  tremolo.stop(now + duration)
  motor.stop(now + duration)
}
