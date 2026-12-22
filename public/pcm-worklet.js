// Turns microphone audio into 16 kHz 16-bit mono, in 50 ms pieces, off the main thread.
const RATE = 16000;
const SIZE = 800;

class Pcm16k extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / RATE;
    this.position = 0;
    this.previous = 0;
    this.out = new Int16Array(SIZE);
    this.filled = 0;
    this.energy = 0;
    // A gentle low-pass, so high frequencies don't fold back into the speech.
    this.smooth = 1 - Math.exp((-2 * Math.PI * 7000) / sampleRate);
    this.state = [0, 0];
  }

  process([[input]]) {
    if (!input) return true;
    for (let i = 0; i < input.length; i++) {
      this.state[0] += this.smooth * (input[i] - this.state[0]);
      this.state[1] += this.smooth * (this.state[0] - this.state[1]);
      const sample = this.state[1];
      while (this.position <= i) {
        const fraction = this.position - (i - 1);
        this.push(this.previous + (sample - this.previous) * fraction);
        this.position += this.step;
      }
      this.previous = sample;
    }
    this.position -= input.length;
    return true;
  }

  push(value) {
    const sample = Math.max(-1, Math.min(1, value));
    this.energy += sample * sample;
    this.out[this.filled++] = sample * 32767;
    if (this.filled < SIZE) return;
    const level = Math.min(1, Math.sqrt(this.energy / SIZE) * 6);
    const pcm = this.out.buffer;
    this.port.postMessage({ pcm, level }, [pcm]);
    this.out = new Int16Array(SIZE);
    this.filled = 0;
    this.energy = 0;
  }
}
registerProcessor("pcm-16k", Pcm16k);
