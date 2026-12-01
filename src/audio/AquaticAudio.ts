import {soundscapes, type Arpeggio, type StyleId} from './soundscapes';

export const ENTRY_CUE = 'ksuduo-entry-cue';
export const playEntryCue = (wrong: boolean) => document.dispatchEvent(new CustomEvent(ENTRY_CUE, {detail: {wrong}}));
export const COMPLETION_SWEEP = 'ksuduo-completion-sweep';
export const playCompletionSweep = () => document.dispatchEvent(new Event(COMPLETION_SWEEP));
export const AQUATIC_CUE = 'ksuduo-aquatic-cue';
export type AquaticCue = 'hint' | 'arrival';
export const playAquaticCue = (cue: AquaticCue) => document.dispatchEvent(new CustomEvent(AQUATIC_CUE, {detail: cue}));

const midiFrequency = (note: number) => 440 * 2 ** ((note - 69) / 12);

function createPlaybackContext() {
    const session = (navigator as Navigator & {audioSession?: {type: string}}).audioSession;
    if (session) { try { session.type = 'playback'; } catch { /* optional API */ } }
    return new AudioContext();
}

/** Procedural, self-contained ambient audio. Created only by a user gesture. */
export class AquaticAudio {
    private context = createPlaybackContext();
    private disposed = false;
    private started = false;
    private master = this.context.createGain();
    private hidden = document.hidden;
    private recovering = false;
    private recoveryAttempt = 0;
    private recoveryTimeout?: ReturnType<typeof setTimeout>;
    private readonly stateChanged = () => {
        if (this.started && !this.disposed && !this.hidden && !this.recovering && this.context.state !== 'running') {
            this.onPlaybackLost();
        }
    };
    private timer?: ReturnType<typeof setInterval>;
    private lastFx = -Infinity;
    private chord = 0;
    private motif = 0;
    private touchVariation = 0;
    private entryVariation = 0;
    private lastMotif = -Infinity;
    private echo = this.context.createDelay(2);
    private feedback = this.context.createGain();
    private filter = this.context.createBiquadFilter();
    private fx = this.context.createBiquadFilter();
    private tape = this.context.createDelay(1);
    private tapeFeedback = this.context.createGain();
    private wow = this.context.createOscillator();

    private arpeggioEcho?: {left: DelayNode; right: DelayNode; loop: GainNode};
    private arpeggioSource?: GainNode;
    private pads = this.context.createGain();
    private voices = new Set<OscillatorNode>();

    constructor(private music: boolean, private effects = true, private onPlaybackLost: () => void = () => {}, private style: StyleId = 'lagoon') {
        const ctx = this.context;
        this.master.gain.value = .55;
        this.master.connect(ctx.destination);
        ctx.addEventListener('statechange', this.stateChanged);
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 1300;
        const dry = ctx.createGain();
        dry.gain.value = .68;
        this.filter.connect(dry).connect(this.master);
        this.pads.connect(this.filter);
        this.pads.connect(this.echo);
        this.echo.delayTime.value = soundscapes[style].echo;
        this.feedback.gain.value = soundscapes[style].feedback;
        this.echo.connect(this.feedback).connect(this.echo);
        this.echo.connect(this.filter);

        // A stereo, dark hall tail. No recordings, downloads or external assets.
        const reverb = ctx.createConvolver();
        reverb.buffer = this.impulse(5.5, 1.1, 0x51d00);
        const predelay = ctx.createDelay(.1), wet = ctx.createGain();
        const roomLow = ctx.createBiquadFilter(), roomHigh = ctx.createBiquadFilter();
        predelay.delayTime.value = .035;
        roomLow.type = 'lowpass'; roomLow.frequency.value = 2400;
        roomHigh.type = 'highpass'; roomHigh.frequency.value = 180;
        wet.gain.value = .82;
        this.filter.connect(predelay).connect(reverb).connect(roomHigh).connect(roomLow).connect(wet).connect(this.master);

        // Every effect shares the same softened top end and low, drifting tape send.
        this.fx.type = 'lowpass'; this.fx.frequency.value = 2800; this.fx.Q.value = .5;
        this.fx.connect(this.master);
        const send = ctx.createGain(), repeats = ctx.createGain();
        const tapeLow = ctx.createBiquadFilter(), tapeHigh = ctx.createBiquadFilter();
        send.gain.value = .22; repeats.gain.value = .6;
        tapeLow.type = 'lowpass'; tapeLow.frequency.value = 1550; tapeLow.Q.value = .5;
        tapeHigh.type = 'highpass'; tapeHigh.frequency.value = 260;
        this.tape.delayTime.value = .245;
        this.tapeFeedback.gain.value = .18;
        this.fx.connect(send).connect(this.tape).connect(tapeHigh).connect(tapeLow);
        tapeLow.connect(repeats).connect(this.master);
        tapeLow.connect(this.tapeFeedback).connect(this.tape);
        // A separate, long dark FX hall. The music signal and its gain stay untouched.
        const fxRoom = ctx.createConvolver(), roomSend = ctx.createGain();
        const fxPredelay = ctx.createDelay(.2), fxRoomLow = ctx.createBiquadFilter(), fxRoomHigh = ctx.createBiquadFilter();
        fxRoom.buffer = this.impulse(7, 2, 0xa91c);
        fxPredelay.delayTime.value = .06;
        fxRoomHigh.type = 'highpass'; fxRoomHigh.frequency.value = 240;
        fxRoomLow.type = 'lowpass'; fxRoomLow.frequency.value = 1900;
        roomSend.gain.value = .36;
        this.fx.connect(fxPredelay).connect(fxRoom).connect(fxRoomHigh).connect(fxRoomLow).connect(roomSend).connect(this.master);
        // Slow, shallow wow: under two milliseconds, with no sharp time jumps.
        const depth = ctx.createGain(); depth.gain.value = .0012;
        this.wow.frequency.value = .17;
        this.wow.connect(depth).connect(this.tape.delayTime);
    }
    async start() {
        await this.context.resume();
        if (this.disposed) return;
        if (this.context.state !== 'running') throw new Error('Audio playback is suspended');
        if (!this.started) {
            this.started = true;
            this.wow.start();
            if (this.music) {
                this.startScore();
            }
            this.effect();
        }
    }
    setStyle(style: StyleId) {
        if (this.disposed || style === this.style) return;
        this.style = style;
        this.chord = 0;
        const now = this.context.currentTime;
        this.echo.delayTime.setTargetAtTime(soundscapes[style].echo, now, .45);
        this.feedback.gain.setTargetAtTime(soundscapes[style].feedback, now, .3);
        if (this.started && this.music) {
            clearInterval(this.timer);
            // Fade the old voices together. The shared echo and hall keep ringing.
            const outgoing = this.pads;
            const outgoingArpeggio = this.arpeggioSource;
            outgoing.gain.setTargetAtTime(0, now, .035);
            outgoingArpeggio?.gain.setTargetAtTime(0, now, .035);
            for (const voice of this.voices) voice.stop(now + .18);
            this.voices.clear();
            setTimeout(() => {outgoing.disconnect(); outgoingArpeggio?.disconnect();}, 200);
            this.arpeggioSource = undefined;
            this.pads = this.context.createGain();
            this.pads.connect(this.filter);
            this.pads.connect(this.echo);
            this.startScore();
        }
    }
    private startScore() {
        this.playChord();
        this.timer = setInterval(() => this.playChord(), soundscapes[this.style].period * 1000);
    }
    private impulse(duration: number, decay: number, seed: number) {
        const ctx = this.context;
        const impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
        const decayPerSample = Math.exp(-1 / (ctx.sampleRate * decay));
        for (let channel = 0; channel < 2; channel++) {
            const samples = impulse.getChannelData(channel);
            let smooth = 0, amplitude = 1;
            for (let i = 0; i < samples.length; i++) {
                seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
                smooth += ((seed / 2 ** 31 - 1) - smooth) * .24;
                samples[i] = smooth * amplitude;
                amplitude *= decayPerSample;
            }
        }
        return impulse;
    }
    private driftTape(accent = false) {
        const now = this.context.currentTime;
        this.tape.delayTime.setTargetAtTime(accent ? .38 + Math.random() * .25 : .25 + Math.random() * .1, now, .6);
        this.tapeFeedback.gain.setTargetAtTime(accent ? .24 + Math.random() * .08 : .16 + Math.random() * .06, now, .5);
    }
    private tone(midi: number, duration: number, volume: number, attack: number, delay = 0, watery = false, pitchRatio = 1) {
        const ctx = this.context, start = ctx.currentTime + delay;
        const oscillator = ctx.createOscillator(), envelope = ctx.createGain();
        oscillator.type = watery ? 'triangle' : 'sine';
        const frequency = midiFrequency(midi);
        oscillator.frequency.setValueAtTime(frequency * (watery ? 1.15 : pitchRatio), start);
        oscillator.frequency.exponentialRampToValueAtTime(frequency, start + (pitchRatio > 1.5 ? .065 : .18));
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(volume, start + attack);
        envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
        oscillator.connect(envelope);
        if (watery) envelope.connect(this.fx);
        else { envelope.connect(this.pads); this.voices.add(oscillator); }
        oscillator.start(start);
        oscillator.stop(start + duration + .1);
        oscillator.onended = () => { this.voices.delete(oscillator); oscillator.disconnect(); envelope.disconnect(); };
    }
    private harmonic(midi: number) {
        const ctx = this.context, start = ctx.currentTime + 2;
        const oscillator = ctx.createOscillator(), band = ctx.createBiquadFilter(), envelope = ctx.createGain();
        oscillator.type = 'triangle';
        oscillator.frequency.value = midiFrequency(midi);
        band.type = 'bandpass'; band.Q.value = .45;
        band.frequency.setValueAtTime(380, start);
        band.frequency.exponentialRampToValueAtTime(1250, start + 5);
        band.frequency.exponentialRampToValueAtTime(420, start + 11);
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(.004, start + 4);
        envelope.gain.exponentialRampToValueAtTime(.0001, start + 12);
        this.voices.add(oscillator);
        oscillator.connect(band).connect(envelope).connect(this.pads);
        oscillator.start(start); oscillator.stop(start + 12.1);
        oscillator.onended = () => {this.voices.delete(oscillator); oscillator.disconnect(); band.disconnect(); envelope.disconnect();};
    }
    // Keep modulation local to its carrier so style changes fade scheduled beats
    // with their pad bus and move effects can finish their own short tails.
    private colorVoice(carrier: OscillatorNode, hz: number, start: number, length: number, music: boolean) {
        const score = soundscapes[this.style];
        if (!('color' in score)) return carrier;
        const color = score.color, ctx = this.context;
        if (color.kind === 'formant') {
            // Slide between two vowel resonances. Short move sounds use the same
            // resonances as the slow pads, swept over the move's own envelope.
            const mix = ctx.createGain();
            mix.gain.value = .72;
            color.vowels.forEach((frequency, index) => {
                const band = ctx.createBiquadFilter();
                band.type = 'bandpass';
                band.Q.value = index ? 1.8 : 1.1;
                band.frequency.setValueAtTime(frequency * (index ? 1.25 : .72), start);
                band.frequency.exponentialRampToValueAtTime(frequency, start + length * .65);
                carrier.connect(band).connect(mix);
            });
            return mix;
        }
        if (color.kind === 'drive') {
            const drive = ctx.createWaveShaper();
            drive.curve = Float32Array.from({length: 129}, (_, i) =>
                Math.tanh((i / 64 - 1) * color.amount) / Math.tanh(color.amount));
            carrier.connect(drive);
            return drive;
        }
        const mod = ctx.createOscillator(), depth = ctx.createGain();
        let output: AudioNode = carrier;
        if (color.kind === 'fm') {
            mod.frequency.value = hz * color.ratio;
            depth.gain.setValueAtTime(hz * color.index, start);
            depth.gain.exponentialRampToValueAtTime(hz * color.index * .12, start + length);
            depth.connect(carrier.frequency);
        } else if (color.kind === 'flange') {
            const delay = ctx.createDelay(.02), mix = ctx.createGain();
            delay.delayTime.value = .004;
            mod.frequency.value = music ? color.rate : 4;
            depth.gain.value = color.depth;
            depth.connect(delay.delayTime);
            mix.gain.value = .5;
            carrier.connect(delay).connect(mix);
            carrier.connect(mix);
            output = mix;
        } else {
            const amp = ctx.createGain();
            mod.frequency.value = music ? color.rate : 9;
            amp.gain.value = 1 - color.depth;
            depth.gain.value = color.depth;
            depth.connect(amp.gain);
            carrier.connect(amp);
            output = amp;
        }
        mod.connect(depth);
        if (music) this.voices.add(mod);
        mod.onended = () => {this.voices.delete(mod); mod.disconnect(); depth.disconnect();};
        mod.start(start);
        mod.stop(start + length);
        return output;
    }
    private swell(note: number, index: number) {
        const ctx = this.context, score = soundscapes[this.style];
        const start = ctx.currentTime + index * score.spread, length = score.period * 1.16;
        const voice = ctx.createOscillator(), veil = ctx.createBiquadFilter(), gain = ctx.createGain();
        const hz = midiFrequency(note);
        voice.type = score.pad;
        voice.frequency.setValueAtTime(hz * (index % 2 ? .996 : 1.003), start);
        voice.frequency.exponentialRampToValueAtTime(hz, start + length * .72);
        veil.type = 'lowpass';
        veil.Q.value = .58;
        veil.frequency.setValueAtTime(score.sweep[0], start);
        veil.frequency.exponentialRampToValueAtTime(score.sweep[1], start + length * .48);
        veil.frequency.exponentialRampToValueAtTime(score.sweep[2], start + length);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(index === 0 ? .068 : .035, start + length * .36);
        gain.gain.exponentialRampToValueAtTime(.0001, start + length);
        const colored = this.colorVoice(voice, hz, start, length, true);
        colored.connect(veil).connect(gain).connect(this.pads);
        this.voices.add(voice);
        voice.onended = () => {
            this.voices.delete(voice);
            voice.disconnect(); colored.disconnect(); veil.disconnect(); gain.disconnect();
        };
        voice.start(start); voice.stop(start + length);
    }
    private arpeggioDelay(delay: number, feedback: number) {
        const ctx = this.context;
        if (!this.arpeggioEcho) {
            const left = ctx.createDelay(2), right = ctx.createDelay(2), loop = ctx.createGain();
            left.delayTime.value = delay;
            right.delayTime.value = delay * 1.03;
            loop.gain.value = feedback;
            const wet = ctx.createGain(), cross = ctx.createGain();
            wet.gain.value = .62;
            cross.gain.value = .78;
            const sides = [left, right].map((line, index) => {
                const lowpass = ctx.createBiquadFilter(), pan = ctx.createStereoPanner();
                lowpass.type = 'lowpass';
                lowpass.frequency.value = index ? 1500 : 2100;
                pan.pan.value = index ? .8 : -.8;
                line.connect(lowpass).connect(pan).connect(wet);
                return lowpass;
            });
            wet.connect(this.master);
            sides[0].connect(cross).connect(right);
            sides[1].connect(loop).connect(left);
            this.arpeggioEcho = {left, right, loop};
        }
        const {left, right, loop} = this.arpeggioEcho;
        left.delayTime.setTargetAtTime(delay, ctx.currentTime, .35);
        right.delayTime.setTargetAtTime(delay * 1.03, ctx.currentTime, .35);
        loop.gain.setTargetAtTime(feedback, ctx.currentTime, .25);
        if (!this.arpeggioSource) {
            this.arpeggioSource = ctx.createGain();
            this.arpeggioSource.connect(left);
        }
        return this.arpeggioSource;
    }
    private playArpeggio(notes: number[], pattern: Arpeggio, period: number, start: number) {
        const ctx = this.context, subdivision = period / pattern.steps.length;
        const echo = this.arpeggioDelay(subdivision * pattern.echoSteps, pattern.feedback);
        const [dark, bright] = pattern.cutoff;
        pattern.steps.forEach((degree, slot) => {
            if (degree === null) return;
            const hz = midiFrequency(notes[degree % notes.length] + 12 * Math.floor(degree / notes.length));
            const onset = start + (slot + (slot % 2 ? .07 : 0)) * subdivision;
            const length = subdivision * pattern.gate;
            const voice = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
            const pan = ctx.createStereoPanner();
            const accent = .5 + .5 * Math.cos((slot / pattern.steps.length + this.chord * .19) * 2 * Math.PI);
            voice.type = pattern.wave;
            voice.frequency.value = hz;
            filter.type = 'lowpass';
            filter.Q.value = .9;
            filter.frequency.setValueAtTime(dark, onset);
            filter.frequency.exponentialRampToValueAtTime(dark + (bright - dark) * (.28 + .72 * accent), onset + .025);
            filter.frequency.exponentialRampToValueAtTime(dark, onset + length);
            gain.gain.setValueAtTime(0, onset);
            gain.gain.linearRampToValueAtTime((.017 + .012 * accent) * (pattern.level ?? 1), onset + .008);
            gain.gain.exponentialRampToValueAtTime(.0001, onset + length);
            pan.pan.value = .24 * Math.sin(slot * Math.PI / 3);
            voice.connect(filter).connect(gain).connect(pan).connect(this.pads);
            gain.connect(echo);
            this.voices.add(voice);
            voice.start(onset);
            voice.stop(onset + length + .025);
            voice.onended = () => {
                this.voices.delete(voice);
                voice.disconnect(); filter.disconnect(); gain.disconnect(); pan.disconnect();
            };
        });
    }
    private strike(kind: 'zap' | 'clonk', hz: number, volume: number, start: number, into: AudioNode, stereo = 0) {
        const ctx = this.context, zap = kind === 'zap';
        const filter = ctx.createBiquadFilter(), pan = ctx.createStereoPanner();
        filter.type = 'lowpass';
        filter.Q.value = zap ? 1.15 : .65;
        filter.frequency.setValueAtTime(zap ? 2390 : 1560, start);
        filter.frequency.exponentialRampToValueAtTime(zap ? 880 : 560, start + .16);
        pan.pan.value = stereo;
        filter.connect(pan).connect(into);
        const partials = (zap
            ? [{wave: 'triangle', ratio: 1, duration: .18, volume}, {wave: 'sine', ratio: .72, duration: .095, volume: volume * .28}]
            : [{wave: 'sine', ratio: 1, duration: .19, volume}, {wave: 'triangle', ratio: 1.53, duration: .068, volume: volume * .52}]) satisfies
            {wave: OscillatorType; ratio: number; duration: number; volume: number}[];
        partials.forEach((partial, index) => {
            const voice = ctx.createOscillator(), gain = ctx.createGain(), pitch = hz * partial.ratio;
            voice.type = partial.wave;
            voice.frequency.setValueAtTime(pitch * (zap ? 2.45 : 1.08), start);
            voice.frequency.exponentialRampToValueAtTime(pitch, start + .025);
            voice.frequency.exponentialRampToValueAtTime(pitch * (zap ? .72 : .94), start + partial.duration);
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(partial.volume, start + .004);
            gain.gain.exponentialRampToValueAtTime(.0001, start + partial.duration);
            voice.connect(gain).connect(filter);
            if (into === this.pads) this.voices.add(voice);
            voice.start(start);
            voice.stop(start + partial.duration + .02);
            voice.onended = () => {
                this.voices.delete(voice);
                voice.disconnect();
                gain.disconnect();
                if (index === 0) {filter.disconnect(); pan.disconnect();}
            };
        });
    }
    private playChord() {
        if (this.context.state !== 'running') return;
        const score = soundscapes[this.style];
        const notes = score.chords[this.chord++ % score.chords.length];
        const start = this.context.currentTime;
        if ('arpeggio' in score) this.playArpeggio(notes, score.arpeggio, score.period, start);
        if (this.style !== 'lagoon') {
            // Stagger individual swells so their partials move through the hall in waves.
            notes.forEach((note, index) => this.swell(note, index));
            if ('answer' in score) {
                for (const [slot, chordTone, octave, length] of score.answer) {
                    this.tone(notes[chordTone] + octave * 12, length, .02,
                        Math.min(.38, length * .16), slot * score.period / 16);
                }
            }
            if ('beats' in score) {
                for (const [slot, interval] of score.beats) {
                    const zap = interval < 0;
                    const hz = midiFrequency(notes[0] + Math.abs(interval) + (zap ? 12 : 7));
                    const volume = (zap ? .025 : .041) * (slot % 4 === 0 ? 1 : .79);
                    this.strike(zap ? 'zap' : 'clonk', hz, volume, start + slot * score.period / 16,
                        this.pads, (slot % 3 - 1) * .32);
                }
            }
            return;
        }
        notes.forEach((note, index) => {
            this.tone(note, 13, index === 0 ? .07 : .025, 3.5);
            if (index > 0) this.tone(note + .035, 12, .012, 4);
        });
        this.tone(notes[3] + 12, 5, .018, .5, 4.5);
        this.harmonic(notes[2] + 12);
        // Three quiet pulses leave the front of each nine-second swell open.
        // They follow the bass and share its echo, also in music-only mode.
        this.tone(notes[0], .38, .013, .018, 2.25, false, 1.65);
        this.tone(notes[0] + 19, .23, .008, .009, 5.625, false, 1.85);
        this.tone(notes[0] + (this.chord % 2 ? 12 : 7), .48, .010, .025, 7.3125);
    }
    effect(cue?: AquaticCue) {
        const now = this.context.currentTime;
        if (!this.effects || this.context.state !== 'running' || now - this.lastFx < .12) return;
        this.lastFx = now;
        this.driftTape(!!cue);
        const {pitch} = soundscapes[this.style].fx;
        if (cue === 'arrival') {
            this.strike('clonk', 235 * pitch, .043, now, this.fx, -.32);
            this.strike('clonk', 355 * pitch, .025, now + .095, this.fx, .36);
            this.zap(630, .23, .017, .17);
        } else if (cue === 'hint') {
            const base = 540 + Math.random() * 140;
            this.zap(base, .22, .034);
            this.strike('clonk', base * .72 * pitch, .019, now + .13, this.fx, .38);
        } else {
            const variant = this.touchVariation++ % 4;
            if (variant === 1) this.strike('clonk', 380 * pitch, .027, now, this.fx, -.25);
            else if (variant === 3) this.strike('zap', 480 * pitch, .022, now, this.fx, .28);
            else this.zap(500 + Math.random() * 130, .13, .023);
        }
    }
    private zap(frequency: number, duration: number, volume: number, delay = 0, low = false) {
        const ctx = this.context, start = ctx.currentTime + delay;
        const oscillator = ctx.createOscillator(), body = ctx.createOscillator();
        const bodyGain = ctx.createGain(), gain = ctx.createGain(), filter = ctx.createBiquadFilter();
        const lagoon = this.style === 'lagoon';
        const kit = soundscapes[this.style].fx;
        frequency *= kit.pitch;
        duration *= kit.length;
        oscillator.type = kit.wave;
        // The identity lives in the mids. Only a quiet, short underlay reaches the bass.
        oscillator.frequency.setValueAtTime(frequency * kit.bend, start);
        oscillator.frequency.exponentialRampToValueAtTime(frequency, start + .035);
        if (lagoon) {
            // A short sonar chirp turns back up after its initial dive.
            oscillator.frequency.exponentialRampToValueAtTime(frequency * (low ? .84 : .88), start + duration * .56);
        }
        oscillator.frequency.exponentialRampToValueAtTime(frequency * (lagoon && !low ? 1.08 : kit.tail), start + duration);
        body.type = 'sine';
        body.frequency.setValueAtTime(low ? 160 : frequency * .5, start);
        body.frequency.exponentialRampToValueAtTime(low ? 85 : frequency * .38, start + duration);
        bodyGain.gain.setValueAtTime(low ? .3 : .13, start);
        bodyGain.gain.exponentialRampToValueAtTime(.0001, start + Math.min(.09, duration));
        filter.type = 'lowpass'; filter.Q.value = lagoon ? 1.9 : 1.15;
        filter.frequency.setValueAtTime(low ? 2100 : 2400, start);
        if (lagoon) filter.frequency.exponentialRampToValueAtTime(frequency * 1.55, start + duration * .48);
        filter.frequency.exponentialRampToValueAtTime(low ? 700 : 950, start + duration);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(volume, start + kit.attack);
        gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
        const colored = this.colorVoice(oscillator, frequency, start, duration, false);
        colored.connect(filter);
        body.connect(bodyGain).connect(filter);
        filter.connect(gain).connect(this.fx);
        for (const voice of [oscillator, body]) {voice.start(start); voice.stop(start + duration + .02);}
        oscillator.onended = () => {oscillator.disconnect(); colored.disconnect(); body.disconnect(); bodyGain.disconnect(); filter.disconnect(); gain.disconnect();};
    }
    entry(wrong: boolean) {
        const now = this.context.currentTime;
        if (!this.effects || this.context.state !== 'running' || now - this.lastFx < .06) return;
        this.lastFx = now;
        this.driftTape(wrong);
        if (!wrong && ++this.entryVariation % 3 === 2) {
            const pitch = soundscapes[this.style].fx.pitch;
            this.strike('clonk', (365 + Math.random() * 85) * pitch, .038, now, this.fx, -.18);
        } else this.zap((wrong ? 430 : 570) + Math.random() * 110, wrong ? .25 : .16, wrong ? .046 : .035, 0, wrong);
        if (wrong && this.music && now - this.lastMotif > 12) {
            this.lastMotif = now;
            // Sparse, rotating open intervals follow the current pad's root.
            const {chords} = soundscapes[this.style];
            const root = chords[Math.max(0, this.chord - 1) % chords.length][0] + 24;
            const phrases = [[0, 7], [7, 12], [12, 2]];
            const phrase = phrases[this.motif++ % phrases.length];
            phrase.forEach((offset, i) => this.tone(root + offset, 2.4, .011, .16, .13 + i * .22, true));
        }
    }
    completionSweep() {
        if (!this.effects || this.context.state !== 'running') return;
        this.lastFx = this.context.currentTime;
        this.driftTape(true);
        // Restore the recognisable, legato aquatic sweep instead of a bubble cluster.
        // Tiny timing/detuning variations keep its contour without making a new jingle.
        const detune = (Math.random() - .5) * .12;
        const spacing = .082 + Math.random() * .012;
        soundscapes[this.style].finish.forEach((note, i) =>
            this.tone(note + detune, 1.5 - i * .1, .024 - i * .002, .12, i * spacing, true));
    }
    setHidden(hidden: boolean) {
        this.hidden = hidden;
        const attempt = ++this.recoveryAttempt;
        clearTimeout(this.recoveryTimeout);
        if (this.disposed) return;
        if (hidden) {
            this.recovering = false;
            void this.context.suspend().catch(() => {});
            return;
        }
        if (!this.started || this.context.state === 'running') return;
        // Some iOS interruptions leave resume pending until a new user gesture.
        // Observe the context, then turn the control off if playback cannot recover.
        this.recovering = true;
        const check = () => {
            if (attempt !== this.recoveryAttempt) return;
            clearTimeout(this.recoveryTimeout);
            this.recovering = false;
            if (!this.disposed && !this.hidden && this.context.state !== 'running') this.onPlaybackLost();
        };
        this.recoveryTimeout = setTimeout(check, 1200);
        void this.context.resume().then(check, check);
    }
    dispose() {
        if (this.disposed) return;
        this.disposed = true;
        clearTimeout(this.recoveryTimeout);
        this.context.removeEventListener('statechange', this.stateChanged);
        clearInterval(this.timer);
        if (this.started) this.wow.stop();
        this.master.gain.cancelScheduledValues(this.context.currentTime);
        this.master.gain.setTargetAtTime(0, this.context.currentTime, .04);
        setTimeout(() => {void this.context.close().catch(() => {});}, 200);
    }
}
