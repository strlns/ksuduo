/*
 * @module SudokuGenerator
 *
 */

import {randomizePresentation} from './randomizePresentation';
import { Sudoku } from "../../model/Sudoku";
import { MINIMUM_CLUES } from "../../model/Board";
import {generateLogical} from "./generatorLogical";
import { isError } from "lodash-es";
import {logicalProfile, logicLevelNames} from "../solver/logical";
import {solveCheckUnique} from "../solver/solverBacktracking";
import {generateChallenge, type Challenge} from './generateChallenge';

export enum DIFFICULTY_LEVEL {
  EASY,
  MEDIUM,
  HARD,
  EASY_NEW,
  EXTRA_HARD,
  EXPERT,
  ULTRA_HARD_ESCARGOT,
}

export const difficultyNames = [
  logicLevelNames[1], logicLevelNames[2], logicLevelNames[3], logicLevelNames[0], logicLevelNames[4], logicLevelNames[5],
  'Ultra Hard (Escargot)',
] as const;

export function challengeForDifficulty(difficulty: DIFFICULTY_LEVEL): Challenge | undefined {
  if (difficulty === DIFFICULTY_LEVEL.EXPERT) return 'expert';
  if (difficulty === DIFFICULTY_LEVEL.ULTRA_HARD_ESCARGOT) return 'escargot';
}

export enum GENERATOR_CODE {
  OK,
  COULD_NOT_ACHIEVE_CLUES_GOAL,
  UNKNOWN_ERROR,
}

export type GeneratorResult =
  | [GENERATOR_CODE, Sudoku]
  | [GENERATOR_CODE, Sudoku, string]
  | [GENERATOR_CODE, undefined, string];

export default function generateRandomSudoku(
  numberOfClues: number,
  difficulty = DIFFICULTY_LEVEL.EASY,
  fewerRetries = false
): GeneratorResult {
  try {
    if (!Number.isFinite(numberOfClues)) throw new Error("Invalid clue count.");
    const challenge = challengeForDifficulty(difficulty);
    if (challenge) {
      const board = generateChallenge(challenge);
      return [GENERATOR_CODE.OK, board, challenge === 'expert'
        ? 'Rated Expert by the app’s solving techniques.'
        : 'Escargot-inspired challenge · beyond the app’s logical techniques.'];
    }
    if (![DIFFICULTY_LEVEL.EASY_NEW, DIFFICULTY_LEVEL.EASY, DIFFICULTY_LEVEL.MEDIUM, DIFFICULTY_LEVEL.HARD, DIFFICULTY_LEVEL.EXTRA_HARD].includes(difficulty)) throw new Error("Invalid difficulty.");
    const level = difficulty === DIFFICULTY_LEVEL.EASY_NEW ? 0 :
      difficulty === DIFFICULTY_LEVEL.EASY ? 1 : difficulty === DIFFICULTY_LEVEL.MEDIUM ? 2 : difficulty === DIFFICULTY_LEVEL.HARD ? 3 : 4;
    const target = Math.max(MINIMUM_CLUES, Math.min(81, Math.floor(numberOfClues)));
    let board = generateLogical(target, level, fewerRetries ? 1 : 3);
    const actual = board.getNumberOfHints();
    const code = actual !== target ? GENERATOR_CODE.COULD_NOT_ACHIEVE_CLUES_GOAL : GENERATOR_CODE.OK;
    // Check the actual returned board, independently of removal-loop shortcuts.
    // Both worker and synchronous generation pass through this boundary.
    if (!Array.isArray(solveCheckUnique(board))) {
      return [GENERATOR_CODE.UNKNOWN_ERROR, undefined,
        "Generated puzzle failed the final uniqueness check. Please try again."];
    }
    const original = logicalProfile(board, level);
    const {rating} = original;
    if (rating === undefined) {
      return [GENERATOR_CODE.UNKNOWN_ERROR, undefined, "Generated puzzle exceeds its solving-technique limit. Please try again."];
    }
    // Deduction ordering can affect both grade and when a technique is needed.
    const presented = randomizePresentation(board);
    const shuffled = logicalProfile(presented, level);
    const preservesOpening = level < 3 ||
      (shuffled.beforeNonEasy <= original.beforeNonEasy && shuffled.beforeTarget <= original.beforeTarget);
    if (shuffled.rating === rating && preservesOpening && Array.isArray(solveCheckUnique(presented))) board = presented;
    const ratingMessage = `Rated ${logicLevelNames[rating]} by the app's solving techniques.`;
    const details = actual !== target ? ` Kept ${actual} clues (requested ${target}).` : '';
    const easier = rating < level ? ` Requested ${logicLevelNames[level]}; try again for a more demanding puzzle.` : '';
    return [code, board, ratingMessage + details + easier];
  } catch (e) {
    if (isError(e)) {
      if (IS_DEVELOPMENT) {
        console.error(
          ...(e.message && e.message.length ? [e.message] : []),
          e.stack
        );
      }
      return [
        GENERATOR_CODE.UNKNOWN_ERROR,
        undefined,
        e.message && e.message.length ? e.message : "Unknown error!",
      ];
    }
    throw e;
  }
}
