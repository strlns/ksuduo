import * as React from "react"
import {useEffect} from "react"
import {Box, FormControl, FormHelperText, InputLabel, NativeSelect, ThemeProvider} from "@mui/material";
import Typography from "@mui/material/Typography";
import {DIFFICULTY_LEVEL, challengeForDifficulty, difficultyNames} from "../../algorithm/generator/generator";
import {challengeRules} from "../../algorithm/generator/generateChallenge";
import {MAXIMUM_SPARSE_CLUES} from "../../algorithm/generator/generateSparse";
import {BOARD_SIZE, MINIMUM_CLUES} from "../../model/Board";
import intRange from "../../utility/numberRange";
import {ksuduoThemeSecond} from "../Theme/SecondKsuduoTheme";
import {DiscreteRangeSlider} from "../Controls/DiscreteRangeSlider";
import {ksuduoThemeNormal} from "../Theme/NormalKsuduoTheme";

interface GeneratorConfigurationProps {
    numberOfClues: number,
    setNumberOfClues: (value: number) => void,
    difficulty: DIFFICULTY_LEVEL,
    setDifficulty: React.ChangeEventHandler<HTMLSelectElement>,
    numberOfFilledCellsInCurrentPuzzle: number,
    difficultyOfCurrentPuzzle: DIFFICULTY_LEVEL
}


const MAXIMUM_CLUES_EASY = Math.min(BOARD_SIZE, Math.floor(BOARD_SIZE / 2 - 3));
const MAXIMUM_CLUES_MEDIUM = Math.min(BOARD_SIZE, Math.floor(BOARD_SIZE / 3 + 2));
const MAXIMUM_CLUES_HARD = 28;

export default (props: GeneratorConfigurationProps) => {
    const challenge = challengeForDifficulty(props.difficulty);
    const advanced = props.difficulty === DIFFICULTY_LEVEL.HARD || props.difficulty === DIFFICULTY_LEVEL.EXTRA_HARD;
    const minClues = advanced ? MINIMUM_CLUES : MINIMUM_CLUES + 4;
    const sparseTarget = advanced && props.numberOfClues >= MINIMUM_CLUES && props.numberOfClues <= MAXIMUM_SPARSE_CLUES;
    let MAX_CLUES = MAXIMUM_CLUES_MEDIUM;
    switch (props.difficulty) {
        case DIFFICULTY_LEVEL.EASY:
            MAX_CLUES = MAXIMUM_CLUES_EASY
            break;
        case DIFFICULTY_LEVEL.MEDIUM:
            MAX_CLUES = MAXIMUM_CLUES_MEDIUM
            break;
        case DIFFICULTY_LEVEL.EXTRA_HARD:
        case DIFFICULTY_LEVEL.HARD:
            MAX_CLUES = MAXIMUM_CLUES_HARD
            break;
    }

    const marks = intRange(minClues, MAX_CLUES, Math.ceil((MAX_CLUES - minClues) / 4), true).map(
        value => ({
            value,
            label: value
        })
    );
    const isRangeSliderVisible = !challenge && props.difficulty !== DIFFICULTY_LEVEL.EASY_NEW;
    useEffect(() => {
        if (challenge) return;
        const clamped = Math.max(minClues, Math.min(MAX_CLUES, props.numberOfClues));
        if (clamped !== props.numberOfClues) props.setNumberOfClues(clamped);
    }, [props.difficulty]);

    const showMinClueInfo = () => {
        return props.numberOfClues <= minClues + 3 &&
            //hide warning if the specified number of hints was achieved.
            (
                props.numberOfFilledCellsInCurrentPuzzle > props.numberOfClues ||
                props.difficulty !== props.difficultyOfCurrentPuzzle
            )
    }

    return <Box sx={{p: 1}}>
        <FormControl fullWidth={true} variant="standard">
            <InputLabel htmlFor="generator-difficulty">Difficulty</InputLabel>
            <NativeSelect
                value={props.difficulty}
                onChange={props.setDifficulty}
                inputProps={{
                    name: 'difficulty',
                    id: 'generator-difficulty',
                }}
            >
                <option value={DIFFICULTY_LEVEL.EASY_NEW}>Easiest</option>
                <option value={DIFFICULTY_LEVEL.EASY}>Easy</option>
                <option value={DIFFICULTY_LEVEL.MEDIUM}>Medium</option>
                <option value={DIFFICULTY_LEVEL.HARD}>Hard</option>
                <option value={DIFFICULTY_LEVEL.EXTRA_HARD}>Extra Hard</option>
                <option value={DIFFICULTY_LEVEL.EXPERT}>{difficultyNames[DIFFICULTY_LEVEL.EXPERT]}</option>
                <option value={DIFFICULTY_LEVEL.ULTRA_HARD_ESCARGOT}>{difficultyNames[DIFFICULTY_LEVEL.ULTRA_HARD_ESCARGOT]}</option>
            </NativeSelect>
            <FormHelperText style={{lineHeight: 1, marginBottom: ksuduoThemeNormal.spacing(2)}}>
                {challenge === 'expert'
                    ? `${challengeRules.expert.clues} clues. Every puzzle can be finished step by step using Extra Hard techniques plus hidden pairs, naked triples and XYZ-Wing.`
                    : challenge === 'escargot'
                        ? `${challengeRules.escargot.clues} clues. Inspired by AI Escargot, these puzzles go beyond the Expert solver. When it runs out of deductions, a hint can fill a digit from the saved solution.`
                        : <>
                            {props.difficulty === DIFFICULTY_LEVEL.EASY_NEW ? 'Solvable with naked singles alone. Hints prefer row, column or block explanations (hidden singles) for the same forced digits.' : props.difficulty === DIFFICULTY_LEVEL.EASY ? 'Naked and hidden singles only.' : props.difficulty === DIFFICULTY_LEVEL.MEDIUM ? 'Singles and locked candidates (pointing / claiming).' : props.difficulty === DIFFICULTY_LEVEL.HARD ? 'Singles, locked candidates and naked pairs.' : 'All Hard techniques, plus X-Wing, XY-Wing and Swordfish.'}
                            {' These are technique limits; a puzzle may be easier.'}
                            {!sparseTarget && ' The actual clue count can differ from the target.'}
                        </>}
            </FormHelperText>
        </FormControl>
        {isRangeSliderVisible ?
            <fieldset aria-label={"Number of hints (filled cells)"}>
                <InputLabel id="clue-count-label" style={{fontSize: '.75rem'}}>
                    Number of hints (filled cells)
                </InputLabel>
                <DiscreteRangeSlider aria-labelledby="clue-count-label"
                                     marks={marks}
                                     value={props.numberOfClues}
                                     step={1}
                                     valueLabelDisplay={"auto"}
                                     min={minClues}
                                     max={MAX_CLUES}
                                     onChange={(event, value) => props.setNumberOfClues(value as number)}
                /></fieldset> : null}
        {!challenge && <ThemeProvider theme={ksuduoThemeSecond}>
            <Box sx={{overflow: "hidden", transition: "max-height .75s ease-out", maxHeight: sparseTarget || showMinClueInfo() ? "15rem" : "0"}}>
                <Typography component='small' variant={'subtitle1'}
                            style={{lineHeight: '.75'}}>
                    {sparseTarget
                        ? `For ${MINIMUM_CLUES}–${MAXIMUM_SPARSE_CLUES} clues, the generator uses verified ${MINIMUM_CLUES}-clue puzzles to reach the selected count quickly.`
                        : 'Searching for a puzzle with few clues can take longer. The game reports the actual count and difficulty if the search misses the target.'}
                </Typography>
            </Box>
        </ThemeProvider>}
    </Box>
}
