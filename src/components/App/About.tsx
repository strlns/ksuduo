import * as React from "react"
import {Box, IconButton, Modal} from "@mui/material";
import {Button} from "../Controls/Button";
import {CheckCircleRounded, CloseRounded, GitHub, HelpOutlineRounded} from "@mui/icons-material";
import {modalBaseSx} from "../Message/ModalBaseStyles";

import {useAppUpdate} from './useAppUpdate';

export default ({saveBeforeUpdate, busy}: {saveBeforeUpdate: () => boolean; busy: boolean}) => {
    const update = useAppUpdate(saveBeforeUpdate);
    const [isExplanationModalOpen, setExplanationModalOpen] = React.useState(false);
    return <Box sx={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <Button fullWidth={true} variant="text" size="small"
                endIcon={<HelpOutlineRounded/>}
                onClick={() => setExplanationModalOpen(true)}>
            {update.available ? 'About · Update available' : 'About'}
        </Button>

        <Modal open={isExplanationModalOpen} onClose={() => setExplanationModalOpen(false)}>
            <Box sx={modalBaseSx} role="dialog" aria-modal="true" aria-labelledby="about-title" tabIndex={-1}>
                <Box sx={{display: "flex", justifyContent: 'space-between', alignItems: 'center'}}>
                    <h1 id="about-title">Ksuduo</h1>
                    <IconButton edge='end' title="Close" onClick={() => setExplanationModalOpen(false)}>
                        <CloseRounded/>
                    </IconButton>
                </Box>
                <a style={{display: 'flex', alignItems: 'center'}}
                href="https://github.com/strlns/ksuduo" target="_blank">
                    <GitHub style={{color: 'inherit', marginRight: '.75em'}}/>
                    View code
                </a>
                <p>
                    I started Ksuduo in 2021 as my first project to learn React and TypeScript.
                    In 2026, I picked it up again, using AI-assisted coding to improve it.
                </p>
                {update.enabled && <section aria-label="App updates">
                    <h3>App updates</h3>
                    <Button variant="outlined" disabled={update.available ? busy : update.status === 'checking'}
                        onClick={update.available ? update.apply : update.check}>
                        {update.available ? 'Update now' : 'Check for updates'}
                    </Button>
                    <p role="status">{{
                        idle: '', checking: 'Checking for updates…', current: 'You have the latest version.',
                        available: 'A new version is available. Update now saves your game and reopens Ksuduo.',
                        unreachable: 'Could not check for updates. Try again when connected.',
                        unsaved: 'Your game could not be saved. The update can wait.',
                    }[update.status]}</p>
                </section>}
                <h3>Install Ksuduo</h3>
                <p>
                    In Safari on iPhone or iPad, open Share and choose Add to Home Screen.
                    If offered, enable Open as Web App. On Mac (macOS Sonoma or later), use
                    File → Add to Dock, or Share → Add to Dock.
                    Safari uses these menu actions to install the app.
                    On Android, use your browser’s Install app or Add to Home screen action.
                    A network connection is needed to load the app; your saved game stays on this device.
                </p>
                <h3>How to play?</h3>
                <p>
                    See <a href="https://en.wikipedia.org/wiki/Sudoku" target="_blank">Wikipedia on Sudoku</a>
                </p>
                <h3>How does the generator work? Why is it so slow?</h3>
                <p>
                    For 17–20 clues on Hard and Extra Hard, Ksuduo uses starting puzzles selected from
                    Gordon Royle’s <a href="https://github.com/grkuntzmd/sudoku/blob/master/test_puzzles/sudoku17.sdk">collection of 17-clue Sudokus</a>.
                    It rearranges the grid, exchanges or adds clues, and grades each result with the techniques used for hints.
                </p>
                <p>
                    The collection is © Gordon Royle and The University of Western Australia, licensed under
                    {' '}<a href="https://creativecommons.org/licenses/by/2.5/">Creative Commons Attribution 2.5 Generic</a>.
                    See the <a href="https://github.com/grkuntzmd/sudoku#go-sudoku">source and attribution record</a>.
                </p>
                <p>
                    Expert draws from original 26-clue puzzles that the step solver can finish. Ultra Hard (Escargot)
                    draws from original 23-clue puzzles and can reveal a saved-solution digit when logical hints run out.
                    {' '}<a href="https://www.sudokuwiki.org/Escargot">Read about the AI Escargot inspiration</a>.
                </p>
                <p>
                    The general search starts with a random complete solution and removes clues.
                    A removal is kept only if the puzzle can still be solved using the techniques allowed at your chosen level.
                    An independent solver checks that the final puzzle has exactly one solution.
                </p>
                <p>
                    Easiest uses naked singles. Easy also allows hidden singles.
                    Medium adds locked candidates, and Hard adds naked pairs.
                    These are upper limits: a puzzle can be easier than the selected level.
                    More clues may be kept than requested to stay within that limit.
                </p>
                <p>
                    Add Hint walks through placements and candidate eliminations, with highlighted cells and an explanation.
                    Older saved puzzles may need a value revealed from the solution if these techniques cannot make progress.
                    Turn on Notes to enter pencil marks, or use Annotate selected cell to list values allowed by the current board.
                    Your notes are separate from the hint solver. Marks conflicting with current entries are hidden and return if those entries are undone or cleared.
                </p>
                <Box>
                    <IconButton style={{margin: 'auto', display: 'block'}} title="Close" onClick={() => setExplanationModalOpen(false)}>
                        <CheckCircleRounded color={'primary'}/>
                    </IconButton>
                </Box>
            </Box>
        </Modal>
    </Box>
}
