// @vitest-environment jsdom
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {AudioControl} from '../src/components/App/AudioControl';
import {AquaticAudio} from '../src/audio/AquaticAudio';
import {soundscapes} from '../src/audio/soundscapes';

class Parameter {
    value = 0;
    events: number[] = [];
    setValueAtTime(value: number) {this.value = value; this.events.push(value);}
    linearRampToValueAtTime() {}
    exponentialRampToValueAtTime(value: number) {this.events.push(value);}
    setTargetAtTime(value: number) {this.value = value;}
    cancelScheduledValues() {}
}
class AudioNode {
    type = '';
    gain = new Parameter(); frequency = new Parameter(); Q = new Parameter(); delayTime = new Parameter(); pan = new Parameter();
    connect(target: unknown) {return target as AudioNode;}
    disconnect() {}
    start() {}
    stop() {}
}
const contexts: Context[] = [];
class Context extends EventTarget {
    state = 'suspended'; currentTime = 0; sampleRate = 100; destination = new AudioNode();
    recovery: 'works' | 'rejects' | 'pending' | 'stays-suspended' = 'works';
    constructor() {super(); contexts.push(this);}
    createGain = () => new AudioNode();
    createDelay = () => new AudioNode();
    createBiquadFilter = () => new AudioNode();
    panners: AudioNode[] = [];
    createStereoPanner = () => {const node = new AudioNode(); this.panners.push(node); return node;};
    oscillators: AudioNode[] = [];
    createOscillator = () => {const node = new AudioNode(); this.oscillators.push(node); return node;};
    createWaveShaper = () => new AudioNode();
    createConvolver = () => new AudioNode();
    createBuffer = (_channels: number, length: number) => ({getChannelData: () => new Float32Array(length)});
    change(state: string) {this.state = state; this.dispatchEvent(new Event('statechange'));}
    resume() {
        if (this.recovery === 'rejects') return Promise.reject(new Error('Gesture needed'));
        if (this.recovery === 'pending') return new Promise<void>(() => {});
        if (this.recovery === 'works') this.change('running');
        return Promise.resolve();
    }
    suspend() {this.change('suspended'); return Promise.resolve();}
    close() {this.change('closed'); return Promise.resolve();}
}
let hidden = false;
beforeEach(() => {
    contexts.length = 0; hidden = false; vi.useFakeTimers();
    vi.stubGlobal('AudioContext', Context);
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
});
afterEach(() => {cleanup(); vi.clearAllTimers(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals();});
const enable = async () => {
    render(<AudioControl/>);
    await act(async () => {fireEvent.click(screen.getByRole('button', {name: 'Sound: Off'}));});
    expect(screen.getByRole('button', {name: 'Sound: Music + FX'})).toBeTruthy();
    return contexts[0];
};
const visibility = async (value: boolean) => {
    hidden = value;
    await act(async () => {document.dispatchEvent(new Event('visibilitychange'));});
};

it('retains the selected mode if the actual context recovers after a tab switch', async () => {
    const ctx = await enable();
    await visibility(true);
    expect(ctx.state).toBe('suspended');
    await visibility(false);
    expect(ctx.state).toBe('running');
    expect(screen.getByRole('button', {name: 'Sound: Music + FX'})).toBeTruthy();
});

it.each(['rejects', 'pending', 'stays-suspended'] as const)('returns to Off when foreground recovery %s', async recovery => {
    const ctx = await enable();
    await visibility(true);
    ctx.recovery = recovery;
    await visibility(false);
    await act(async () => {vi.advanceTimersByTime(1200);});
    expect(screen.getByRole('button', {name: 'Sound: Off'})).toBeTruthy();
    // The next tap starts music immediately instead of advancing through stale modes.
    await act(async () => {fireEvent.click(screen.getByRole('button', {name: 'Sound: Off'}));});
    expect(screen.getByRole('button', {name: 'Sound: Music + FX'})).toBeTruthy();
});

it('observes native foreground interruption and ignores events from a disposed old context', async () => {
    const old = await enable();
    await act(async () => {fireEvent.click(screen.getByRole('button', {name: 'Sound: Music + FX'}));});
    const current = contexts.at(-1)!;
    act(() => {old.change('closed');});
    expect(screen.getByRole('button', {name: 'Sound: FX only'})).toBeTruthy();
    act(() => {current.change('interrupted');});
    expect(screen.getByRole('button', {name: 'Sound: Off'})).toBeTruthy();
});

it('does not equate pagehide or an already running context with lost playback', async () => {
    await enable();
    await act(async () => {window.dispatchEvent(new Event('pagehide')); window.dispatchEvent(new Event('pageshow'));});
    expect(screen.getByRole('button', {name: 'Sound: Music + FX'})).toBeTruthy();
});

it('reports startup failure and permits a retry', async () => {
    render(<AudioControl/>);
    // A constructor that starts suspended and cannot resume without a gesture.
    vi.stubGlobal('AudioContext', class extends Context {recovery = 'rejects' as const;});
    await act(async () => {fireEvent.click(screen.getByRole('button', {name: 'Sound: Off'}));});
    expect(screen.getByRole('button', {name: 'Sound: Off'}).textContent).toContain('Retry sound');
});

it('cancels pending foreground recovery when the engine is disposed', async () => {
    const lost = vi.fn();
    const audio = new AquaticAudio(true, true, lost);
    await audio.start();
    audio.setHidden(true); contexts[0].recovery = 'pending'; audio.setHidden(false);
    audio.dispose();
    await vi.advanceTimersByTimeAsync(2000);
    expect(lost).not.toHaveBeenCalled();
});


it('keeps a wrong-entry zap in the mids with a separate short bass underlay', async () => {
    const audio=new AquaticAudio(false,true); await audio.start();
    const ctx=contexts[0], before=ctx.oscillators.length;
    ctx.currentTime=1;audio.entry(true);
    const [main,body]=ctx.oscillators.slice(before);
    expect(main.type).toBe('triangle');
    expect(main.frequency.events.every(f=>f>=300&&f<=1000)).toBe(true);
    expect(body.frequency.events.every(f=>f<200)).toBe(true);
    audio.dispose();
});

it('uses the sustained six-voice aquatic contour for completion instead of bubble pairs', async () => {
    const audio=new AquaticAudio(false,true); await audio.start();
    const ctx=contexts[0], before=ctx.oscillators.length;
    ctx.currentTime=1;audio.completionSweep();
    const sweep=ctx.oscillators.slice(before);
    expect(sweep).toHaveLength(6);
    expect(sweep.every(voice=>voice.type==='triangle')).toBe(true);
    const arrivals=sweep.map(voice=>voice.frequency.events.at(-1)!);
    expect(arrivals.every((frequency,i)=>i===0||frequency>arrivals[i-1])).toBe(true);
    audio.dispose();
});

it('spaces rare melodic additions and only plays them with music enabled', async () => {
    const audio=new AquaticAudio(true,true);await audio.start();
    const ctx=contexts[0];
    const voicesAt=(time:number)=>{ctx.currentTime=time;const before=ctx.oscillators.length;audio.entry(true);return ctx.oscillators.length-before;};
    expect(voicesAt(1)).toBe(4);
    expect(voicesAt(2)).toBe(2);
    expect(voicesAt(14)).toBe(4);
    audio.dispose();
    const fxOnly=new AquaticAudio(false,true);await fxOnly.start();
    const fx=contexts.at(-1)!,before=fx.oscillators.length;
    fx.currentTime=20;fxOnly.entry(true);
    expect(fx.oscillators.length-before).toBe(2);
    fxOnly.dispose();
});

it('changes all scores in one context and restores the choice with sound off', async () => {
    localStorage.removeItem('ksuduo-soundscape');
    const ctx = await enable();
    const picker = screen.getByRole('combobox', {name: 'Soundscape'}) as HTMLSelectElement;
    const styles = ['lagoon', 'shelf', 'trench', 'kelp', 'grotto', 'ballast', 'relay', 'silt', 'moonpool', 'vent', 'hadal', 'choir', 'cable', 'halocline', 'prism', 'countercurrent'];
    expect(Array.from(picker.options, option => option.value)).toEqual(styles);
    for (const id of [...styles.slice(1), 'lagoon', 'trench']) {
        const before = ctx.oscillators.length;
        fireEvent.change(picker, {target: {value: id}});
        expect(ctx.oscillators.length).toBeGreaterThan(before);
        expect(contexts).toHaveLength(1);
    }
    await act(async () => {fireEvent.click(screen.getByRole('button', {name: 'Sound: Music + FX'}));});
    const fx = contexts.at(-1)!;
    const before = fx.oscillators.length;
    fireEvent.change(picker, {target: {value: 'kelp'}});
    expect(fx.oscillators.length).toBe(before);
    fx.currentTime = 1;
    document.dispatchEvent(new CustomEvent('ksuduo-entry-cue', {detail: {wrong: false}}));
    const [from, middle, tail] = fx.oscillators[before].frequency.events;
    expect(from).toBeLessThan(middle);
    expect(tail).toBeGreaterThan(middle);
    cleanup();
    render(<AudioControl/>);
    const restored = screen.getByRole('combobox', {name: 'Soundscape'}) as HTMLSelectElement;
    expect(restored.disabled).toBe(true);
    expect(restored.value).toBe('kelp');
    localStorage.removeItem('ksuduo-soundscape');
});

it.each(['lagoon', 'halocline', 'prism', 'countercurrent'] as const)('schedules the %s arpeggio and panned repeats in Music only', async style => {
    const audio = new AquaticAudio(true, false, undefined, style);
    await audio.start();
    const ctx = contexts[0];
    const notes = soundscapes[style].arpeggio.steps.filter(step => step !== null);
    const pans = ctx.panners.map(node => node.pan.value);
    expect(pans).toContain(-.8);
    expect(pans).toContain(.8);
    expect(pans.filter(pan => Math.abs(pan) <= .24).length).toBeGreaterThanOrEqual(notes.length);
    const before = ctx.oscillators.length;
    ctx.currentTime = 1;
    audio.effect('hint');
    audio.entry(false);
    expect(ctx.oscillators).toHaveLength(before);
    audio.dispose();
});

it('gives puzzle arrival, hint and repeated correct entries different voices in FX only', async () => {
    const audio = new AquaticAudio(false, true);
    await audio.start();
    const ctx = contexts[0];
    const voicesAt = (time: number, play: () => void) => {
        ctx.currentTime = time;
        const before = ctx.oscillators.length;
        play();
        return ctx.oscillators.slice(before).map(voice => voice.type);
    };
    expect(voicesAt(1, () => audio.effect('arrival'))).toEqual(['sine', 'triangle', 'sine', 'triangle', 'triangle', 'sine']);
    expect(voicesAt(2, () => audio.effect('hint'))).toEqual(['triangle', 'sine', 'sine', 'triangle']);
    expect(voicesAt(3, () => audio.entry(false))).toEqual(['triangle', 'sine']);
    expect(voicesAt(4, () => audio.entry(false))).toEqual(['sine', 'triangle']);
    audio.dispose();
});
