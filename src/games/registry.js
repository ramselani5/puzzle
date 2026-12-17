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
    emoji: '👑',
    accent: '#eab308',
    tagline: 'One crown per row, column and colour.',
    status: 'live',
    Component: Queens,
    generate: generateQueens,
  },
  {
    id: 'zip',
    name: 'Zip',
    emoji: '🔗',
    accent: '#38bdf8',
    tagline: 'Join 1 to the end, filling every square.',
    status: 'live',
    Component: Zip,
    generate: generateZip,
  },
  {
    id: 'tango',
    name: 'Tango',
    emoji: '🌗',
    accent: '#fb923c',
    tagline: 'Balance suns and moons, obey the signs.',
    status: 'live',
    Component: Tango,
    generate: generateTango,
  },
  {
    id: 'sudoku',
    name: 'Mini Sudoku',
    emoji: '🔢',
    accent: '#a78bfa',
    tagline: 'Six by six, no repeats anywhere.',
    status: 'live',
    Component: Sudoku,
    generate: generateSudoku,
  },
  {
    id: 'pinpoint',
    name: 'Pinpoint',
    emoji: '🎯',
    accent: '#34d399',
    tagline: 'Guess the category in as few clues as you can.',
    status: 'live',
    Component: Pinpoint,
    generate: generatePinpoint,
  },
  {
    id: 'wordhunt',
    name: 'Word Hunt',
    emoji: '🔤',
    accent: '#f472b6',
    tagline: 'Find the hidden word in six tries.',
    status: 'live',
    Component: WordHunt,
    generate: generateWordHunt,
  },
  {
    id: 'wend',
    name: 'Wend',
    emoji: '🧩',
    accent: '#14b8a6',
    tagline: 'Trace the themed words that wind through the grid.',
    status: 'live',
    Component: Wend,
    generate: generateWend,
  },
]

export const gameById = (id) => GAMES.find((g) => g.id === id)
export const liveGames = () => GAMES.filter((g) => g.status === 'live')
