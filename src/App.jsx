import { useRoute } from './lib/router.js'
import { gameById } from './games/registry.js'
import Home from './components/Home.jsx'
import GameShell from './components/GameShell.jsx'

export default function App() {
  const route = useRoute()

  if (route.name === 'game') {
    const game = gameById(route.gameId)
    if (game?.status === 'live') {
      return (
        <GameShell
          key={`${game.id}:${route.mode}`}
          game={game}
          mode={route.mode}
          requestedDifficulty={route.query.d ? Number(route.query.d) : null}
        />
      )
    }
  }

  return <Home />
}
