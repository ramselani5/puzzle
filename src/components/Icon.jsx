// Every symbol in the app, drawn here rather than borrowed from emoji. Emoji
// come from the device's font: they look different on every phone, and their
// odd line heights were stretching the board rows they sat in.

const LINE = {
  undo: <path d="M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3" />,
  hint: <path d="M9 17.5h6M10 21h4M8.6 14.5a6.5 6.5 0 1 1 6.8 0c-.6.5-.9 1.1-.9 3h-5c0-1.9-.3-2.5-.9-3Z" />,
  clear: <path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.400M19.5 3.500v4h-4" />,
  cross: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.500L19 7.5" />,
  pencil: <path d="m4 20 1-4.500L16 4.500l3.5 3.500L8.5 19 4 20ZM13.5 7l3.5 3.5" />,
  erase: <path d="M8.5 5.500H20v13H8.500L3 12l5.5-6.500ZM11.5 9.500l5 5M16.5 9.500l-5 5" />,
  back: <path d="M14.5 5 7.5 12l7 7" />,
  enter: <path d="M19 5v8H5.500M10 8.5 5.5 13l4.5 4.5" />,
  skip: <path d="m6 6 6 6-6 6M13 6l6 6-6 6" />,
  board: <path d="M4 20v-7h5v7M9 20V5h6v15M15 20v-10h5v10M3 20h18" />,
  person: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.500c.8-3.8 3.7-5.5 7.5-5.500s6.7 1.7 7.5 5.5" />,
  settings: <path d="M4 7h9M18 7h2M4 17h2M11 17h9M15.5 9.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8.5 19.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
}

/** A line icon that takes the colour and size of the text around it. */
export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {LINE[name]}
    </svg>
  )
}

const CROWN = (
  <>
    <path d="M4.2 8.8 8.4 12 12 6.200l3.6 5.8 4.2-3.2-1.5 8.400H5.700L4.2 8.800Z" />
    <path d="M5.7 18.600h12.600v1.800H5.700z" />
    <circle cx="4" cy="7.4" r="1.5" />
    <circle cx="12" cy="4.6" r="1.6" />
    <circle cx="20" cy="7.4" r="1.5" />
  </>
)

export function Crown() {
  return (
    <svg className="piece crown" viewBox="0 0 24 24" aria-hidden="true">
      {CROWN}
    </svg>
  )
}

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

export function Sun() {
  return (
    <svg className="piece sun" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="5.6" />
      {RAYS.map((a) => (
        <path key={a} d="M12 1.700v2.6" transform={`rotate(${a} 12 12)`} />
      ))}
    </svg>
  )
}

export function Moon() {
  return (
    <svg className="piece moon" viewBox="2 2.6 19.6 19.6" aria-hidden="true">
      <path d="M20.3 14.600A9.2 9.2 0 1 1 9.4 3.700a7.4 7.4 0 0 0 10.9 10.900Z" />
    </svg>
  )
}

// A miniature of each board, used on the home screen and the leaderboard.
const MINI = {
  queens: (
    <g transform="translate(8 7.5)" fill="#fff">
      {CROWN}
    </g>
  ),
  zip: (
    <>
      <path d="M11 11h18v9H11v9h18" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="11" cy="11" r="4.5" fill="#fff" />
      <circle cx="29" cy="29" r="4.5" fill="#fff" />
    </>
  ),
  tango: (
    <>
      <circle cx="13" cy="20" r="6" fill="#fff" />
      <path d="M33 23.500A7 7 0 1 1 26 13.400a5.6 5.6 0 0 0 7 10.100Z" fill="#fff" />
    </>
  ),
  sudoku: (
    <path d="M9 9h22v22H9zM9 20h22M16.3 9v22M23.7 9v22" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
  ),
  pinpoint: (
    <>
      <circle cx="20" cy="20" r="11" fill="none" stroke="#fff" strokeWidth="3" />
      <circle cx="20" cy="20" r="4.5" fill="#fff" />
    </>
  ),
  wordhunt: (
    <>
      <rect x="7" y="15" width="7.5" height="10" rx="1.5" fill="#fff" />
      <rect x="16.8" y="16" width="6" height="8" rx="1" fill="none" stroke="#fff" strokeWidth="2" />
      <rect x="25.5" y="15" width="7.5" height="10" rx="1.5" fill="#fff" />
    </>
  ),
  wend: (
    <path d="M11 29V12h9v16h9V11" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round" />
  ),
}

export function GameIcon({ game }) {
  return (
    <svg className="game-icon" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="7" fill={game.accent} />
      {MINI[game.id]}
    </svg>
  )
}
