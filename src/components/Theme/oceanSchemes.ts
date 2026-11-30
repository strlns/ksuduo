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
    glacier: {
        name: 'Glacial Sound', accent: '#b7edff', secondary: '#d4ccef', water: '#0a1a2a',
        panel: '#112d41', shallows: '#254758', cell: '#163844', given: '#385365',
        grid: '#688594', rim: '#a4d8e6',
    },
    coral: {
        name: 'Ember Coral', accent: '#ffac9d', secondary: '#f4ce82', water: '#230f1b',
        panel: '#371e2c', shallows: '#57303b', cell: '#402331', given: '#623948',
        grid: '#926577', rim: '#e8a79a',
    },
    sargasso: {
        name: 'Sargasso Gold', accent: '#eedb84', secondary: '#afddae', water: '#1a1b10',
        panel: '#2d2e1b', shallows: '#42472c', cell: '#353820', given: '#545735',
        grid: '#838462', rim: '#d6d18b',
    },
    jelly: {
        name: 'Moon Jelly', accent: '#f2afdf', secondary: '#a1d9fa', water: '#1b1229',
        panel: '#31203f', shallows: '#4d3258', cell: '#382544', given: '#56395e',
        grid: '#86698c', rim: '#e6b6d7',
    },
    estuary: {
        name: 'Tidal Estuary', accent: '#9ae9bd', secondary: '#e7bc96', water: '#0c1c21',
        panel: '#172e33', shallows: '#2c4948', cell: '#203b3d', given: '#3b5550',
        grid: '#6b847b', rim: '#add6b9',
    },
    cobalt: {
        name: 'Cobalt Shelf', accent: '#9fbdff', secondary: '#b8eee3', water: '#09142d',
        panel: '#132747', shallows: '#233e67', cell: '#192f51', given: '#354e71',
        grid: '#677e9e', rim: '#9bb8e2',
    },
    nautilus: {
        name: 'Chambered Nautilus', accent: '#f6d4ad', secondary: '#e7acb3', water: '#201815',
        panel: '#342821', shallows: '#4e3e32', cell: '#3b3028', given: '#59483c',
        grid: '#897665', rim: '#dec0a4',
    },
    squid: {
        name: 'Giant Squid Ink', accent: '#ccbcff', secondary: '#f49a99', water: '#150f20',
        panel: '#291c31', shallows: '#413046', cell: '#302237', given: '#4c364e',
        grid: '#7b637e', rim: '#c5a9d8',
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
