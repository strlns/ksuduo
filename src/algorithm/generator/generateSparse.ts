import {Sudoku} from '../../model/Sudoku';
import {MINIMUM_CLUES} from '../../model/Board';
import {shuffle} from '../../utility/shuffle';
import {logicalProfile} from '../solver/logical';
import {findAlternativeSolution, solveCheckUnique} from '../solver/solverBacktracking';
import {randomizePresentation} from './randomizePresentation';
import {sparseStarts} from './sparseStarts';

export const MAXIMUM_SPARSE_CLUES = 20;

/** Explore neighbouring completions as well as neighbouring masks of sparse puzzles. */
export function generateSparse(clues: number, level: 3 | 4, quick: boolean): Sudoku | undefined {
    const deadline = performance.now() + (quick ? 300 : 1400);
    for (const start of shuffle(sparseStarts[level])) {
        const givens = Array.from(start, Number);
        const completion = solveCheckUnique(givens);
        if (!Array.isArray(completion)) continue;
        const seed = new Sudoku();
        seed.initWithNumbers(givens, false);
        seed.setSolution(completion);
        const probe = randomizePresentation(seed);
        if (clues === MINIMUM_CLUES) {
            if (logicalProfile(probe, level).rating === level) return probe;
            if (logicalProfile(seed, level).rating === level) return seed;
            continue;
        }
        const original = probe.getFlatValues();
        const solution = probe.getSolution();
        const positions = original.map((_, i) => i);

        for (let attempt = 0; attempt < 16; attempt++) {
            if (performance.now() >= deadline) return;
            const values = original.slice();
            let wanted = solution;
            // Release one given and follow a different completion. Each new clue
            // must eliminate a known competing completion while one still exists.
            if (attempt % 2 === 0) {
                const [released] = shuffle(positions.filter(i => values[i]));
                values[released] = 0;
                const sibling = findAlternativeSolution(values, solution);
                if (!sibling) continue;
                wanted = sibling;
                let witness: number[] | undefined = solution;
                for (let count = MINIMUM_CLUES - 1; count < clues && witness; count++) {
                    const competitor = witness;
                    const [index] = shuffle(positions.filter(i => i !== released && competitor[i] !== wanted[i]));
                    if (index === undefined) break;
                    values[index] = wanted[index];
                    witness = findAlternativeSolution(values, wanted);
                }
                if (witness) continue;
            }
            const remaining = clues - values.filter(Boolean).length;
            for (const index of shuffle(positions.filter(i => !values[i])).slice(0, remaining)) {
                values[index] = wanted[index];
            }
            probe.initWithNumbers(values, false);
            if (logicalProfile(probe, level).rating === level) {
                probe.setSolution(wanted.slice());
                return probe;
            }
        }
    }
}
