import {solveCheckUnique} from '../algorithm/solver/solverBacktracking';
import {MAX_LOGIC_LEVEL, rateLogical} from '../algorithm/solver/logical';
import {challengeForDifficulty, difficultyNames} from '../algorithm/generator/generator';
import {challengeRules} from '../algorithm/generator/generateChallenge';
import {BOARD_SIZE} from '../model/Board';
import {Sudoku} from '../model/Sudoku';
import type {CellData} from '../model/CellData';
import type {GameStateSerializable} from './localStorage';

type Notes = Record<string, number[]>;
export type ImportedGame = {game: GameStateSerializable; notes: Notes};

// Store each set of givens once. A negative digit marks a move made by a hint.
const moves = (cells: CellData[]) => cells.map(c => c.isHint ? -c.value : c.value);
export function exportGame({board, ...settings}: GameStateSerializable, notes: Notes): string {
    return JSON.stringify({
        format: 'ksuduo', version: 1,
        givens: board.getFlatCells().map(c => c.isInitial ? c.value : 0),
        moves: moves(board.getFlatCells()), history: board.history.map(moves), notes, ...settings,
    });
}

function requireValid(condition: unknown): asserts condition {
    if (!condition) throw new Error('This file is not a valid Ksuduo game.');
}
const integer = (value: unknown, min: number, max: number): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

export function importGame(json: string): ImportedGame {
    const data = JSON.parse(json);
    requireValid(data?.format === 'ksuduo' && data.version === 1);
    requireValid(Array.isArray(data.givens) && data.givens.length === BOARD_SIZE &&
        data.givens.every((n: unknown) => integer(n, 0, 9)));
    const result = solveCheckUnique(data.givens, 1000000);
    if (!Array.isArray(result)) throw new Error('Could not verify a unique solution for these clues.');
    const solution = result;
    requireValid(integer(data.secondsElapsed, 0, Number.MAX_SAFE_INTEGER) &&
        integer(data.currentDifficulty, 0, difficultyNames.length - 1) &&
        (data.achievedRating === undefined || integer(data.achievedRating, 0, MAX_LOGIC_LEVEL)) &&
        [data.isPaused, data.timerEnabled, data.solutionShown].every(flag => typeof flag === 'boolean'));
    requireValid(data.notes && typeof data.notes === 'object' && !Array.isArray(data.notes));
    for (const [key, digits] of Object.entries(data.notes)) {
        requireValid(/^[0-8],[0-8]$/.test(key) && Array.isArray(digits) && digits.length <= 9 &&
            digits.every(n => integer(n, 1, 9)) && new Set(digits).size === digits.length);
    }
    const board = new Sudoku();
    board.initWithNumbers(data.givens, false);
    board.setSolution(solution);
    const challenge = challengeForDifficulty(data.currentDifficulty);
    const achievedRating = challenge || data.achievedRating === undefined ? rateLogical(board) : data.achievedRating;
    if (challenge) {
        const {clues, rating} = challengeRules[challenge];
        requireValid(board.getNumberOfHints() === clues && achievedRating === rating);
    }
    const clues = board.getFlatCells();
    function decode(values: unknown): CellData[] {
        requireValid(Array.isArray(values) && values.length === BOARD_SIZE);
        return values.map((n, i) => {
            requireValid(integer(n, -9, 9) && (!clues[i].isInitial || n === clues[i].value) &&
                (n >= 0 || -n === solution[i]));
            return {...clues[i], value: Math.abs(n), ...(n < 0 && {isHint: true})};
        });
    }
    requireValid(Array.isArray(data.history));
    board.history = data.history.map(decode);
    board.initWithFlatCellData(decode(data.moves));
    requireValid(!data.solutionShown || board.isSolved());
    return {notes: data.notes, game: {board, achievedRating, secondsElapsed: data.secondsElapsed,
        currentDifficulty: data.currentDifficulty, timerEnabled: data.timerEnabled,
        solutionShown: data.solutionShown, isPaused: data.isPaused}};
}
