import * as React from 'react';
import {Game} from './Game';
import {ThemeProvider} from '@mui/material/styles';
import {createOceanTheme} from '../Theme/NormalKsuduoTheme';
import {oceanSchemes, type OceanSchemeId, readOceanScheme, schemeStorageKey} from '../Theme/oceanSchemes';
import {GitHub} from '@mui/icons-material';
import {Box, Container, GlobalStyles, Link, Typography} from '@mui/material';

export const App = () => {
    const [id, setId] = React.useState(readOceanScheme);
    const scheme = oceanSchemes[id];
    const theme = React.useMemo(() => createOceanTheme(scheme), [scheme]);
    React.useLayoutEffect(() => {
        document.documentElement.dataset.ocean = id;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', scheme.water);
    }, [id, scheme]);
    const changeScheme = (next: OceanSchemeId) => {
        setId(next);
        try { localStorage.setItem(schemeStorageKey, next); } catch { /* Keep the session preference. */ }
    };
    const picker = <label className="ocean-picker">
        <span className="theme-label"><i aria-hidden="true" className="ocean-swatch"/>Theme</span>
        <select aria-label="Color scheme" value={id} onChange={event => changeScheme(event.target.value as OceanSchemeId)}>
            {Object.entries(oceanSchemes).map(([key, option]) => <option key={key} value={key}>{option.name}</option>)}
        </select>
    </label>;
    return (
        <React.StrictMode>
            <ThemeProvider theme={theme}>
                <GlobalStyles styles={{':root': {
                    '--ocean-water': scheme.water, '--ocean-panel': scheme.panel, '--ocean-shallows': scheme.shallows,
                    '--ocean-cell': scheme.cell, '--ocean-given': scheme.given, '--ocean-grid': scheme.grid,
                    '--ocean-rim': scheme.rim, '--ocean-accent': scheme.accent, '--ocean-secondary': scheme.secondary,
                    '--mint': scheme.accent, '--panel-edge': `color-mix(in srgb, ${scheme.rim} 24%, ${scheme.panel})`,
                }}}/>
                <Container sx={{position: 'relative', pb: 3}}>
                    <Game appearanceControl={picker}/>
                    <Box sx={{display: 'flex', justifyContent: 'center', mt: 3}}>
                        <Link sx={{display: 'inline-flex', alignItems: 'center', gap: 1, color: 'text.secondary', textDecoration: 'none'}}
                            href="https://github.com/strlns/ksuduo" title="Source code" className="link-inherit">
                            <GitHub fontSize="small"/>
                            <Typography variant="subtitle1">View on GitHub</Typography>
                        </Link>
                    </Box>
                </Container>
            </ThemeProvider>
        </React.StrictMode>
    );
};
