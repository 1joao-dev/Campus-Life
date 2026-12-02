import './styles.css';

const gameRoot = document.querySelector<HTMLElement>('#game-root');
const welcomeScreen = document.querySelector<HTMLElement>('#welcome-screen');
const entryForm = document.querySelector<HTMLFormElement>('#entry-form');
const enterButton = document.querySelector<HTMLButtonElement>('#enter-campus');
const welcomeStatus = document.querySelector<HTMLElement>('#welcome-status');
const studentNameInput = document.querySelector<HTMLInputElement>('#student-name');
const currentStudent = document.querySelector<HTMLElement>('#current-student');

if (!gameRoot) {
  throw new Error('Elemento #game-root não encontrado.');
}

entryForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!enterButton) return;

  const displayName = studentNameInput?.value.trim() || 'Visitante';
  enterButton.disabled = true;
  enterButton.innerHTML = 'Preparando seu campus… <span aria-hidden="true">✦</span>';

  if (welcomeStatus) welcomeStatus.textContent = 'CARREGANDO O MUNDO VIRTUAL...';

  try {
    const { createCampusGame } = await import('./game/createGame');
    createCampusGame(gameRoot, displayName);
    if (currentStudent) currentStudent.textContent = displayName;
    document.body.classList.add('in-game');
    welcomeScreen?.classList.add('is-hidden');
  } catch (error) {
    console.error('Não foi possível iniciar o Campus Life.', error);
    enterButton.disabled = false;
    enterButton.innerHTML = 'Tentar novamente <span aria-hidden="true">→</span>';
    if (welcomeStatus) welcomeStatus.textContent = 'NÃO FOI POSSÍVEL CARREGAR. TENTE NOVAMENTE.';
  }
});

const panelContent: Record<string, { title: string; html: string }> = {
  profile: {
    title: 'Seu perfil',
    html: '<div class="profile-preview"><div class="profile-preview-avatar">CL</div><div><strong>Estudante do campus</strong><small>Afya UNINOVAFAPI</small></div></div><div class="panel-stat-row"><span>Reputação</span><strong>Novato</strong></div><div class="panel-stat-row"><span>Moedas do campus</span><strong>1.250 ✦</strong></div><p class="panel-note">A personalização completa do perfil será liberada na próxima etapa.</p>'
  },
  friends: {
    title: 'Comunidade',
    html: '<div class="friend-row"><span class="friend-avatar pink">M</span><div><strong>Marina</strong><small>Explorando o pátio</small></div><i>●</i></div><div class="friend-row"><span class="friend-avatar gold">C</span><div><strong>Caio</strong><small>Na cantina</small></div><i>●</i></div><div class="friend-row"><span class="friend-avatar teal">L</span><div><strong>Lia</strong><small>No pátio principal</small></div><i>●</i></div><p class="panel-note">Lista ilustrativa de personagens da demonstração.</p>'
  },
  inventory: {
    title: 'Mochila',
    html: '<div class="inventory-grid"><div><span>🎒</span><small>Mochila</small></div><div><span>📚</span><small>Caderno</small></div><div><span>🎧</span><small>Fones</small></div><div><span>☕</span><small>Café</small></div></div><p class="panel-note">Seus itens e acessórios poderão ser colecionados e personalizados.</p>'
  },
  events: {
    title: 'Eventos do campus',
    html: '<div class="event-panel-card"><span>PRÓXIMO EVENTO</span><strong>Semana de boas-vindas</strong><small>Integração · Conheça seus colegas</small></div><div class="event-panel-card"><span>EM PLANEJAMENTO</span><strong>Encontro das atléticas</strong><small>Esporte · Comunidade · Campus</small></div>'
  },
  map: {
    title: 'Mapa do campus',
    html: '<div class="map-preview"><span>⌖</span><strong>Pátio principal</strong><small>Você está aqui</small></div><div class="map-destination"><span>▦</span> Biblioteca <em>EM BREVE</em></div><div class="map-destination"><span>☕</span> Cantina <em>EM BREVE</em></div><div class="map-destination"><span>✚</span> Bloco acadêmico <em>EM BREVE</em></div>'
  },
  settings: {
    title: 'Configurações',
    html: '<div class="panel-stat-row"><span>Qualidade visual</span><strong>Alta</strong></div><div class="panel-stat-row"><span>Controles</span><strong>WASD / Setas</strong></div><div class="panel-stat-row"><span>Áudio</span><strong>Desativado</strong></div><p class="panel-note">Opções de acessibilidade e preferências serão adicionadas nas próximas versões.</p>'
  }
};

const infoPanel = document.querySelector<HTMLElement>('#info-panel');
const infoPanelTitle = document.querySelector<HTMLElement>('#info-panel-title');
const infoPanelContent = document.querySelector<HTMLElement>('#info-panel-content');
const closeInfoPanel = document.querySelector<HTMLButtonElement>('#close-info-panel');

document.querySelectorAll<HTMLButtonElement>('[data-panel]').forEach((button) => {
  button.addEventListener('click', () => {
    const key = button.dataset.panel;
    if (!key || !panelContent[key] || !infoPanel || !infoPanelTitle || !infoPanelContent) return;

    const isAlreadyOpen = !infoPanel.hidden && infoPanelTitle.textContent === panelContent[key].title;
    document.querySelectorAll('.nav-button').forEach((item) => item.classList.remove('is-selected'));
    if (button.classList.contains('nav-button') && !isAlreadyOpen) button.classList.add('is-selected');

    if (isAlreadyOpen) {
      infoPanel.hidden = true;
      return;
    }

    infoPanelTitle.textContent = panelContent[key].title;
    infoPanelContent.innerHTML = panelContent[key].html;
    infoPanel.hidden = false;
  });
});

closeInfoPanel?.addEventListener('click', () => {
  if (infoPanel) infoPanel.hidden = true;
  document.querySelectorAll('.nav-button').forEach((item) => item.classList.remove('is-selected'));
});

const chatDock = document.querySelector<HTMLElement>('#chat-dock');
const chatMinimize = document.querySelector<HTMLButtonElement>('#chat-minimize');

chatMinimize?.addEventListener('click', () => {
  if (!chatDock) return;
  const collapsed = chatDock.classList.toggle('is-collapsed');
  chatMinimize.textContent = collapsed ? '+' : '−';
  chatMinimize.setAttribute('aria-label', collapsed ? 'Expandir chat' : 'Minimizar chat');
});

const chatForm = document.querySelector<HTMLFormElement>('#chat-form');
const chatInput = document.querySelector<HTMLInputElement>('#chat-input');
const chatMessages = document.querySelector<HTMLElement>('#chat-messages');

chatForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const message = chatInput?.value.trim();
  if (!message || !chatMessages) return;

  const row = document.createElement('div');
  row.className = 'chat-message is-mine';
  const user = document.createElement('span');
  user.className = 'chat-user chat-user-pink';
  user.textContent = (studentNameInput?.value.trim() || 'VOCÊ').toUpperCase();
  const copy = document.createElement('span');
  copy.className = 'chat-copy';
  copy.textContent = message;
  row.append(user, copy);
  chatMessages.append(row);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  if (chatInput) chatInput.value = '';
});
