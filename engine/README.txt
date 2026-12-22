Stockfish 19 (lite, single-threaded WASM) — vendored from the npm package
`stockfish@19.0.2` (nmrugg/stockfish.js), files bin/stockfish-19-lite-single.{js,wasm}
renamed to stockfish.{js,wasm}. NNUE net (nn-61e7af4bb97d) is embedded; no separate
net file and no COOP/COEP headers required. Licensed GPLv3 (source: https://github.com/nmrugg/stockfish.js).

package.json marks this folder as CommonJS so the backend can also run stockfish.js
directly with `node` (it speaks UCI over stdin/stdout) for chess.com game analysis.
