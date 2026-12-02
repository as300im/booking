import { useNav } from '../components/ui.jsx';
import { GameRunner } from '../games/Games.jsx';
import Competitions from '../games/Competitions.jsx';

export function Play({ id }) {
  const nav = useNav();
  return <GameRunner id={id} onExit={nav.back} />;
}
export function Compete() {
  const nav = useNav();
  return <Competitions onExit={nav.back} />;
}
