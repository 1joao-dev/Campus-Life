import './styles.css';

const gameRoot = document.querySelector<HTMLElement>('#game-root');

if (!gameRoot) {
  throw new Error('Elemento #game-root não encontrado.');
}

const welcomeScreen = document.querySelector<HTMLElement>('#welcome-screen');
const enterButton = document.querySelector<HTMLButtonElement>('#enter-campus');
const welcomeStatus = document.querySelector<HTMLElement>('#welcome-status');

enterButton?.addEventListener('click', async () => {
  if (!enterButton) return;

  enterButton.disabled = true;
  enterButton.textContent = 'Carregando campus…';

  if (welcomeStatus) {
    welcomeStatus.textContent = 'Preparando o mundo virtual...';
  }

  try {
    const { createCampusGame } = await import('./game/createGame');
    createCampusGame(gameRoot);
    welcomeScreen?.classList.add('is-hidden');
  } catch (error) {
    console.error('Não foi possível iniciar o Campus Life.', error);
    enterButton.disabled = false;
    enterButton.textContent = 'Tentar novamente';

    if (welcomeStatus) {
      welcomeStatus.textContent = 'Falha ao carregar. Verifique sua conexão e tente novamente.';
    }
  }
});