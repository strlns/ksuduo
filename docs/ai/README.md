# AI explainers

- [Sudoku: the shape of uniqueness](sudoku-proof-and-generator-lab/index.html):
  an interactive essay on symmetries, trades, unavoidable sets, the 17-clue proof,
  and the current generator. The [generator chapter](sudoku-proof-and-generator-lab/index.html#ksuduo)
  documents the 17-clue setting, sparse seed search and checks on generated puzzles.

Open the [overview](index.html) or `sudoku-proof-and-generator-lab/index.html` directly in a browser, or serve
this directory with any static HTTP server. No build, package installation or
external runtime dependencies are needed. Keep the HTML, CSS and three JavaScript
files together. The app build copies this directory to `dist/docs/ai/`, so both GitHub Pages and
the own-server deployment serve the essay at
`docs/ai/sudoku-proof-and-generator-lab/` below the app URL. The source remains
standalone and can also be served independently.

The original essay reviewed repository revision
`f9682f9315f5af4bd56af9b939b59d13d1b13f4a`. The generator chapter also covers
subsequent implementation changes. Repository links resolve to files in the
local checkout. The primary-paper links remain external reading references.
Personal names and account-identifying URLs have been removed from this copy;
Site configuration and hosting metadata are not included.

The original standalone verifier is included. With Node.js installed, run:

```sh
node docs/ai/sudoku-proof-and-generator-lab/verify.cjs
```

It independently checks all 65,536 clue masks against the 288 complete 4×4 grids,
the minimal-puzzle census and unavoidable sets, plus the 9×9 trade and supported
transformations. Verification is optional and does not generate assets.
