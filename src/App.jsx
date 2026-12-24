import { useRoute } from './lib/router.js'
import { useToday } from './lib/useToday.js'
import { gameById } from './games/registry.js'
import Home from './components/Home.jsx'
import GameShell from './components/GameShell.jsx'

export default function App() {
  const route = useRoute()
  const date = useToday()

  if (route.name === 'game') {
    const game = gameById(route.gameId)
    if (game?.status === 'live') {
      return (
        <GameShell
          // The date is in the key so a new day starts from a clean board.
          key={`${game.id}:${route.mode}:${date}`}
          game={game}
          date={date}
          mode={route.mode}
          requestedDifficulty={route.query.d ? Number(route.query.d) : null}
        />
      )
    }
  }

  return <Home date={date} />
}
