import {expect, it} from 'vitest';
import {exportGame, importGame} from '../src/persistence/gameFile';
import {DIFFICULTY_LEVEL} from '../src/algorithm/generator/generator';
import {makeBoard, puzzle, solution} from './fixtures';

function savedGame() {
    const board = makeBoard();
    board.setValue(2, 0, 4).isHint = true;
    board.setValue(3, 0, 9); // Keep a player's mistake.
    return {board, currentDifficulty: DIFFICULTY_LEVEL.HARD, secondsElapsed: 97,
        achievedRating: 0 as const, timerEnabled: true, isPaused: true, solutionShown: false};
}

it('round-trips an unfinished game with notes, mistakes and undo, without an answer key', () => {
    const game = savedGame();
    const notes = {'5,0': [2, 4]};
    const json = exportGame(game, notes);
    expect(json).not.toContain(solution.join(','));
    expect(json).not.toContain(solution.join(''));
    const loaded = importGame(json);
    expect(loaded.notes).toEqual(notes);
    expect(loaded.game.board.getSolution()).toEqual(solution);
    expect(JSON.parse(exportGame(loaded.game, loaded.notes))).toEqual(JSON.parse(json));
    loaded.game.board.undo();
    expect(loaded.game.board.getCell(2, 0).isHint).toBe(true);
    loaded.game.board.undo();
    expect(loaded.game.board.getFlatValues()).toEqual(puzzle);
});

it.each([
    {version: 2}, {givens: Array(81).fill(0)}, {history: [[]]},
    {moves: Array(81).fill(0)}, {notes: {'9,1': [4]}}, {secondsElapsed: -1},
])('rejects invalid files before replacing the game', patch => {
    const data = JSON.parse(exportGame(savedGame(), {}));
    expect(() => importGame(JSON.stringify({...data, ...patch}))).toThrow();
});
