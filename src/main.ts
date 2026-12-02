import { createCampusGame } from './game/createGame';
import './styles.css';

const gameRoot = document.querySelector<HTMLElement>('#game-root');

if (!gameRoot) {
  throw new Error('Elemento #game-root não encontrado.');
}

createCampusGame(gameRoot);

const welcomeScreen = document.querySelector<HTMLElement>('#welcome-screen');
const enterButton = document.querySelector<HTMLButtonElement>('#enter-campus');

enterButton?.addEventListener('click', () => {
  welcomeScreen?.classList.add('is-hidden');
  document.body.classList.add('has-entered');
});