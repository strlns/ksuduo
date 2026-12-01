export type VoiceColor =
    | {kind: 'formant'; vowels: [number, number]}
    | {kind: 'fm'; ratio: number; index: number}
    | {kind: 'flange'; rate: number; depth: number}
    | {kind: 'tremolo'; rate: number; depth: number}
    | {kind: 'drive'; amount: number};

export interface Arpeggio {
    steps: (number | null)[];
    wave: OscillatorType;
    cutoff: [number, number];
    gate: number;
    echoSteps: number;
    feedback: number;
    level?: number;
}

interface Soundscape {
    color?: VoiceColor;
    name: string;
    chords: number[][];
    period: number;
    pad: OscillatorType;
    // Start, crest and resting cutoff of the slow filter sweep (Hz).
    sweep: [number, number, number];
    spread: number;
    echo: number;
    feedback: number;
    fx: {wave: OscillatorType; pitch: number; bend: number; tail: number; length: number; attack: number};
    finish: number[];
    // Sixteen subdivisions per chord. Negative offsets bend down into the note.
    answer?: [slot: number, chordTone: number, octave: number, length: number][];
    // Negative intervals are zaps, positive intervals are clonk accents.
    beats?: [slot: number, semitones: number][];
    arpeggio?: Arpeggio;
}

export const soundscapes = {
    lagoon: {
        name: 'Lagoon', chords: [[38,53,57,60,64],[34,53,57,62,65],[31,53,57,58,62],[33,55,57,60,64]],
        period: 9, pad: 'sine', sweep: [380,1250,420], spread: 0, echo: .48, feedback: .25,
        arpeggio: {
            steps: [null,null,null,null,2,3,4,null,null,null,null,null,null,null,null,null],
            wave: 'triangle', cutoff: [480,1400], gate: .48, echoSteps: 1.5, feedback: .36, level: .31,
        },
        fx: {wave: 'triangle', pitch: 1, bend: 1.65, tail: .78, length: 1, attack: .008},
        finish: [62,69,74,76,81,86],
    },
    shelf: {
        name: 'Ice Shelf', chords: [[40,47,54,61],[40,49,54,59],[38,45,52,59]],
        period: 13, pad: 'triangle', sweep: [340,1640,620], spread: 1.35, echo: .71, feedback: .39,
        fx: {wave: 'sine', pitch: 1.16, bend: 1.08, tail: 1.01, length: 1.6, attack: .014},
        finish: [64,71,78,73],
    },
    trench: {
        name: 'Trench', chords: [[35,42,48],[35,43,50],[33,40,47],[35,42,52]],
        period: 16, pad: 'sawtooth', sweep: [115,540,150], spread: .72, echo: .87, feedback: .43,
        fx: {wave: 'triangle', pitch: .72, bend: 1.9, tail: .63, length: 1.35, attack: .011},
        finish: [59,54,47,52],
    },
    kelp: {
        name: 'Kelp Forest', chords: [[41,48,55,58],[39,48,53,58],[41,46,53,60]],
        period: 11, pad: 'sawtooth', sweep: [210,880,290], spread: 1.85, echo: .37, feedback: .38,
        fx: {wave: 'triangle', pitch: .92, bend: .68, tail: 1.12, length: 1.75, attack: .032},
        finish: [60,65,62,67],
    },
    grotto: {
        name: 'Glass Grotto', chords: [[42,49,56,63],[38,49,54,61],[40,47,54,61],[42,49,57,64]],
        period: 14, pad: 'triangle', sweep: [820,320,1150], spread: .48, echo: .59, feedback: .46,
        fx: {wave: 'sine', pitch: 1.07, bend: 1.32, tail: .94, length: 2, attack: .022},
        finish: [66,73,68,61],
    },
    ballast: {
        color: {kind: 'fm', ratio: .5, index: .64},
        name: 'Ballast Shift', chords: [[33,45,52,59],[36,48,55,62],[31,43,53,57],[33,47,52,60]],
        period: 12, pad: 'triangle', sweep: [190,790,260], spread: .85, echo: .56, feedback: .42,
        beats: [[0,12],[5,-19],[10,12],[14,24]],
        fx: {wave: 'triangle', pitch: .88, bend: 1.8, tail: .77, length: .72, attack: .004},
        finish: [57,64,69,71],
    },
    relay: {
        color: {kind: 'fm', ratio: 2.01, index: 1.1},
        name: 'Relay Echo', chords: [[40,47,55,62],[36,48,55,59],[38,50,57,64]],
        period: 10, pad: 'sine', sweep: [410,1340,480], spread: .6, echo: .47, feedback: .48,
        beats: [[1,-24],[3,19],[8,12],[13,-19]],
        fx: {wave: 'sine', pitch: 1.08, bend: 1.52, tail: .86, length: .62, attack: .003},
        finish: [64,67,74,71],
    },
    silt: {
        color: {kind: 'flange', rate: .16, depth: .0024},
        name: 'Silt Drift', chords: [[34,46,53,60],[32,44,51,58],[37,49,56,63],[34,48,53,62]],
        period: 15, pad: 'sawtooth', sweep: [135,610,200], spread: 1.4, echo: .83, feedback: .46,
        beats: [[2,12],[9,19],[12,-24]],
        fx: {wave: 'triangle', pitch: .78, bend: 1.36, tail: .66, length: .8, attack: .005},
        finish: [58,65,60,53],
    },
    moonpool: {
        color: {kind: 'tremolo', rate: .32, depth: .28},
        name: 'Moon Pool', chords: [[43,50,57,62],[39,51,58,65],[41,48,55,62]],
        period: 13, pad: 'triangle', sweep: [520,1580,370], spread: 1.15, echo: .61, feedback: .44,
        beats: [[0,19],[6,24],[7,-12],[12,19]],
        fx: {wave: 'sine', pitch: 1.13, bend: .84, tail: 1.06, length: .75, attack: .004},
        finish: [67,74,69,76],
    },
    vent: {
        color: {kind: 'drive', amount: 2.8},
        name: 'Thermal Vent', chords: [[30,42,49,56],[33,45,52,59],[35,47,54,61],[30,44,49,57]],
        period: 14, pad: 'sawtooth', sweep: [160,950,230], spread: .95, echo: .69, feedback: .43,
        beats: [[0,-24],[4,12],[10,19],[11,-19],[15,12]],
        fx: {wave: 'triangle', pitch: .95, bend: 2.05, tail: .75, length: .68, attack: .003},
        finish: [54,61,66,68],
    },
    hadal: {
        name: 'Hadal Lanterns', chords: [[35,49,54,61],[31,47,54,59],[38,45,52,59],[33,47,54,61]],
        period: 17, pad: 'sine', sweep: [230,1040,310], spread: .7, echo: .77, feedback: .44,
        color: {kind: 'fm', ratio: 3.01, index: .38},
        beats: [[2,24],[7,-12],[13,19]],
        fx: {wave: 'sine', pitch: 1.12, bend: 1.7, tail: .8, length: .68, attack: .005},
        finish: [59,66,73,71,78],
    },
    choir: {
        name: 'Bathyal Choir', chords: [[38,45,52,53],[34,41,48,52],[41,48,55,57],[36,43,50,53]],
        period: 18, pad: 'sawtooth', sweep: [270,1560,440], spread: .84, echo: .91, feedback: .35,
        color: {kind: 'formant', vowels: [490,1080]},
        // A held upper voice answers the swell, then falls back inside the chord.
        answer: [[5,2,1,2.8],[10,3,1,1.9],[13,1,1,2.6]],
        fx: {wave: 'triangle', pitch: .91, bend: 1.24, tail: .76, length: 1.1, attack: .012},
        finish: [62,69,65,72,74],
    },
    cable: {
        name: 'Cable Traffic', chords: [[33,45,52,59],[36,48,55,62],[38,45,53,60],[31,43,50,57]],
        period: 8, pad: 'triangle', sweep: [170,890,245], spread: .28, echo: .375, feedback: .37,
        color: {kind: 'fm', ratio: 1.414, index: .78},
        beats: [[0,-12],[3,19],[6,12],[10,-12],[13,24]],
        answer: [[4,3,0,.32],[5,2,0,.24],[12,1,1,.48]],
        fx: {wave: 'sine', pitch: 1.02, bend: 2.12, tail: .62, length: .62, attack: .003},
        finish: [57,64,69,71,76,69],
    },
    halocline: {
        name: 'Halocline', chords: [[36,48,55,59,62],[33,48,52,55,59],[29,45,52,55,60],[31,47,50,57,62]],
        period: 9.6, pad: 'triangle', sweep: [250,970,325], spread: .64, echo: .77, feedback: .32,
        arpeggio: {
            steps: [1,2,null,4,3,null,2,6,4,null,2,3,1,null,2,4,7,null,6,3,2,null,4,null],
            wave: 'triangle', cutoff: [650,2300], gate: .78, echoSteps: 1.5, feedback: .52,
        },
        fx: {wave: 'triangle', pitch: 1.03, bend: 1.62, tail: .83, length: .84, attack: .006},
        finish: [60,67,71,74,79],
    },
    prism: {
        name: 'Prism Wake', chords: [[38,50,57,60,64],[41,48,53,57,60],[36,48,55,59,62],[33,45,52,55,59]],
        period: 7.2, pad: 'sine', sweep: [370,1220,475], spread: .31, echo: .45, feedback: .28,
        arpeggio: {
            steps: [2,3,4,null,6,4,3,2,null,4,7,6,2,null,4,3,6,7,4,null,3,2,6,null],
            wave: 'sawtooth', cutoff: [380,1990], gate: .47, echoSteps: 1.5, feedback: .49,
        },
        beats: [[0,12],[3,-19],[6,19],[9,12],[11,-24],[14,12]],
        fx: {wave: 'sine', pitch: 1.19, bend: 1.75, tail: .91, length: .63, attack: .004},
        finish: [62,69,72,76,81],
    },
    countercurrent: {
        name: 'Countercurrent', chords: [[31,43,50,53,57],[34,46,53,57,60],[29,41,48,52,55],[36,48,55,58,62]],
        period: 8.64, pad: 'triangle', sweep: [185,820,265], spread: .72, echo: .63, feedback: .35,
        arpeggio: {
            steps: [1,null,3,2,null,4,3,6,null,2,4,null,1,2,null,4,3,null,7,6,4,2,null,3],
            wave: 'square', cutoff: [280,1220], gate: .64, echoSteps: 2.5, feedback: .56,
        },
        beats: [[0,12],[4,-24],[7,19],[10,-19],[12,7],[15,19]],
        fx: {wave: 'triangle', pitch: .82, bend: 2, tail: .72, length: .72, attack: .003},
        finish: [55,62,65,69,74],
    },
} satisfies Record<string, Soundscape>;

export type StyleId = keyof typeof soundscapes;
export function isStyleId(value: unknown): value is StyleId {
    return typeof value === 'string' && Object.hasOwn(soundscapes, value);
}
