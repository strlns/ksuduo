import * as React from 'react';
import {Button} from '../Controls/Button';
import {importGame, type ImportedGame} from '../../persistence/gameFile';

export function GameFiles({busy, serialize, onImport}: {
    busy: boolean;
    serialize: () => string;
    onImport: (file: ImportedGame) => void;
}) {
    const input = React.useRef<HTMLInputElement>(null);
    const [error, setError] = React.useState('');
    const [reading, setReading] = React.useState(false);
    const download = () => {
        const url = URL.createObjectURL(new Blob([serialize()], {type: 'application/json'}));
        const link = document.createElement('a');
        link.href = url;
        link.download = `ksuduo-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const load = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        setReading(true);
        setError('');
        try {
            onImport(importGame(await file.text()));
        } catch {
            setError('Could not import this game. Choose a Ksuduo JSON export with a uniquely solvable puzzle.');
        } finally {
            setReading(false);
        }
    };
    return <fieldset className="game-files">
        <legend>Game file</legend>
        <Button size="small" disabled={busy || reading} onClick={download}>Export JSON</Button>
        <Button size="small" disabled={busy || reading} onClick={() => input.current?.click()}>Import JSON</Button>
        <input ref={input} hidden type="file" accept=".json,application/json" onChange={load}/>
        {error && <small role="alert">{error}</small>}
    </fieldset>;
}
