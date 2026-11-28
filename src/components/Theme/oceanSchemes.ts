export const oceanSchemes = {
    midnight: {
        name: 'Midnight Current', accent: '#76dbcf', secondary: '#b9b3d6', water: '#061722',
        panel: '#102734', shallows: '#1e414a', cell: '#153441', given: '#31505b',
        grid: '#57727d', rim: '#84c6c0',
    },
    kelp: {
        name: 'Kelp Forest', accent: '#b4dda1', secondary: '#eed39a', water: '#091e1c',
        panel: '#112c28', shallows: '#294a38', cell: '#19392e', given: '#385641',
        grid: '#617e67', rim: '#abd0a1',
    },
    reef: {
        name: 'Twilight Reef', accent: '#d0b6fc', secondary: '#ffbea9', water: '#10142b',
        panel: '#201f3c', shallows: '#403451', cell: '#282940', given: '#48405c',
        grid: '#76728d', rim: '#c7b4dc',
    },
    vent: {
        name: 'Black Smoker', accent: '#f5ba88', secondary: '#8ddacc', water: '#0b171e',
        panel: '#172831', shallows: '#38424a', cell: '#20313b', given: '#424c51',
        grid: '#728187', rim: '#d3ae91',
    },
};

export type OceanSchemeId = keyof typeof oceanSchemes;
export type OceanScheme = typeof oceanSchemes[OceanSchemeId];
export const schemeStorageKey = 'ksuduo-color-scheme';

export function readOceanScheme(): OceanSchemeId {
    try {
        const id = localStorage.getItem(schemeStorageKey);
        if (id && Object.hasOwn(oceanSchemes, id)) return id as OceanSchemeId;
    } catch { /* Storage is optional. */ }
    return 'midnight';
}
