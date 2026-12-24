// The games. Anything the shell needs to know about a game lives here, so
// adding a game means adding one entry plus its folder.

import { generate as generateQueens } from './queens/logic.js'
import Queens from './queens/Queens.jsx'
import { generate as generateZip } from './zip/logic.js'
import Zip from './zip/Zip.jsx'
import { generate as generateTango } from './tango/logic.js'
import Tango from './tango/Tango.jsx'
import { generate as generateSudoku } from './sudoku/logic.js'
import Sudoku from './sudoku/Sudoku.jsx'
import { generate as generatePinpoint } from './pinpoint/logic.js'
import Pinpoint from './pinpoint/Pinpoint.jsx'
import { generate as generateWordHunt } from './wordhunt/logic.js'
import WordHunt from './wordhunt/WordHunt.jsx'
import { generate as generateWend } from './wend/logic.js'
import Wend from './wend/Wend.jsx'

export const GAMES = [
  {
    id: 'queens',
    name: 'Queens',
    accent: '#b9820f',
    tagline: 'One crown per row, column and colour.',
    status: 'live',
    Component: Queens,
    generate: generateQueens,
  },
  {
    id: 'zip',
    name: 'Zip',
    accent: '#2b6cb0',
    tagline: 'Join 1 to the end, filling every square.',
    status: 'live',
    Component: Zip,
    generate: generateZip,
  },
  {
    id: 'tango',
    name: 'Tango',
    accent: '#cf5f2b',
    tagline: 'Balance suns and moons, obey the signs.',
    status: 'live',
    Component: Tango,
    generate: generateTango,
  },
  {
    id: 'sudoku',
    name: 'Mini Sudoku',
    accent: '#6d55b5',
    tagline: 'Six by six, no repeats anywhere.',
    status: 'live',
    Component: Sudoku,
    generate: generateSudoku,
  },
  {
    id: 'pinpoint',
    name: 'Pinpoint',
    accent: '#27805a',
    tagline: 'Guess the category in as few clues as you can.',
    status: 'live',
    Component: Pinpoint,
    generate: generatePinpoint,
  },
  {
    id: 'wordhunt',
    name: 'Word Hunt',
    accent: '#bd3f6c',
    tagline: 'Find the hidden word in six tries.',
    status: 'live',
    Component: WordHunt,
    generate: generateWordHunt,
  },
  {
    id: 'wend',
    name: 'Wend',
    accent: '#23767f',
    tagline: 'Trace the themed words in the grid.',
    status: 'live',
    Component: Wend,
    generate: generateWend,
  },
]

export const gameById = (id) => GAMES.find((g) => g.id === id)
export const liveGames = () => GAMES.filter((g) => g.status === 'live')

/** The live games that follow this one in the list, wrapping round to the top. */
export const gamesAfter = (id) => {
  const games = liveGames()
  const at = games.findIndex((g) => g.id === id)
  return [...games.slice(at + 1), ...games.slice(0, at)]
}
