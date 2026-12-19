import type { CampusRoom } from './realtime/CampusRoom';
import type { CampusPlayer } from './game/world/campus-player';
import type { CampusChatMessage, CampusConnectionStatus } from './realtime/protocol';
import { DEFAULT_AVATAR_PALETTE, normalizeAvatarPalette, type AvatarPalette } from './game/world/avatar';
import { bindAvatarEditor, renderAvatarEditor } from './ui/avatar-editor';
import { mountWelcome } from './ui/welcome';
import { drawAvatarCanvas } from './game/art/avatar-art';
import { PLACE_LIST, PLACES, type PlaceId } from './game/world/locations';
import type { CharacterCard } from './game/world/interactions';
import { mountRoomNavigator } from './ui/room-navigator';
import type { AvatarEmote } from './game/world/controls';

import './styles.css';
import './realtime/realtime.css';
import './welcome.css';

const gameRoot = document.querySelector<HTMLElement>('#game-root');
const welcomeScreen = document.querySelector<HTMLElement>('#welcome-screen');
const entryForm = document.querySelector<HTMLFormElement>('#guest-entry-form');
const enterButton = document.querySelector<HTMLButtonElement>('#enter-campus');
const welcomeStatus = document.querySelector<HTMLElement>('#welcome-status');
const studentNameInput = document.querySelector<HTMLInputElement>('#student-name');
let activeCampusRoom: CampusRoom | null = null;
let currentPlace: PlaceId = 'patio';
let travelTo: ((id: PlaceId) => boolean) | null = null;
let clearSelected: (()=>void)|undefined;
let approachSelected: ((greet:boolean)=>boolean)|undefined;
const selectedCard=document.querySelector<HTMLElement>('#character-card');
const cardClose=document.querySelector<HTMLButtonElement>('#character-card-close');
cardClose?.addEventListener('click',()=>clearSelected?.());

function showCharacterCard(card:CharacterCard|null):void{
  if(!selectedCard)return;
  selectedCard.hidden=!card;
  if(!card)return;
  const name=selectedCard.querySelector<HTMLElement>('#character-card-name')!;
  const caption=selectedCard.querySelector<HTMLElement>('#character-card-status')!;
  const art=selectedCard.querySelector<HTMLImageElement>('#character-card-art')!;
  name.textContent=card.name;
  caption.textContent=card.kind==='self'?'Seu estudante':card.kind==='demo'?'Colega demonstrativo':'Jogador conectado';
  art.src=drawAvatarCanvas(card.palette,'south-east').toDataURL('image/png');
  const actions=selectedCard.querySelector<HTMLElement>('#character-card-actions')!;
  actions.replaceChildren();
  const action=(label:string,callback:()=>void):void=>{
    const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.addEventListener('click',callback);actions.append(btn);
  };
  if(card.kind==='self'){
    action('Mudar visual',()=>{clearSelected?.();document.querySelector<HTMLButtonElement>('[data-panel="avatar"]')?.click();});
    action('Meu perfil',()=>{clearSelected?.();document.querySelector<HTMLButtonElement>('[data-panel="profile"]')?.click();});
  }else{
    action('Ir até',()=>{if(approachSelected?.(false))clearSelected?.();});
    if(card.kind==='demo')action('Cumprimentar',()=>{if(approachSelected?.(true))clearSelected?.();});
  }
}
const visitedPlaces = new Set<PlaceId>(['patio']);
const AVATAR_STORAGE_KEY = 'campus-life-avatar-v1';
let currentAvatarPalette = loadSavedAvatarPalette();
const welcome = mountWelcome(currentAvatarPalette,(palette)=>{
  currentAvatarPalette={...palette};
  saveAvatarPalette(currentAvatarPalette);
  syncHudAvatar();
});
const hudAvatar = document.querySelector<HTMLImageElement>('#hud-avatar');
const syncHudAvatar = (): void => { if (hudAvatar) hudAvatar.src = drawAvatarCanvas(currentAvatarPalette).toDataURL('image/png'); };
syncHudAvatar();
let showLocalBubble: ((message: string) => void) | null = null;
let applyAvatarToScene: ((palette: AvatarPalette) => void) | null = null;
const currentStudent = document.querySelector<HTMLElement>('#current-student');

if (!gameRoot) {
  throw new Error('Elemento #game-root não encontrado.');
}

function loadSavedAvatarPalette(): AvatarPalette {
  try {
    const saved = localStorage.getItem(AVATAR_STORAGE_KEY);
    return saved ? normalizeAvatarPalette(JSON.parse(saved) as unknown) : DEFAULT_AVATAR_PALETTE;
  } catch {
    return DEFAULT_AVATAR_PALETTE;
  }
}

function saveAvatarPalette(palette: AvatarPalette): void {
  try {
    localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(palette));
  } catch {
    // O avatar continua aplicado na sessão mesmo se o navegador bloquear o armazenamento.
  }
}

function showAvatarEditor(message = 'As mudanças são salvas automaticamente neste navegador.'): void {
  const content = document.querySelector<HTMLElement>('#info-panel-content');
  if (!content) return;
  content.innerHTML = renderAvatarEditor(currentAvatarPalette);
  bindAvatarEditor(content, currentAvatarPalette, (palette) => {
    currentAvatarPalette = { ...palette };
    saveAvatarPalette(currentAvatarPalette);
    syncHudAvatar();
    applyAvatarToScene?.(currentAvatarPalette);
    const status = content.querySelector<HTMLElement>('#avatar-save-status');
    if (status) status.textContent = 'Aparência aplicada e salva neste navegador.';
  }, () => {
    currentAvatarPalette = { ...DEFAULT_AVATAR_PALETTE };
    saveAvatarPalette(currentAvatarPalette);
    syncHudAvatar();
    applyAvatarToScene?.(currentAvatarPalette);
    showAvatarEditor('A aparência padrão foi restaurada.');
  });
  const status = content.querySelector<HTMLElement>('#avatar-save-status');
  if (status) status.textContent = message;
}

entryForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!enterButton) return;

  const displayName = studentNameInput?.value.trim() || 'Visitante';
  enterButton.disabled = true;
  enterButton.innerHTML = 'Preparando seu campus… <span aria-hidden="true">✦</span>';

  if (welcomeStatus) welcomeStatus.textContent = 'CARREGANDO O MUNDO VIRTUAL...';

  try {
    const [{ createCampusGame }, { CampusRoom }] = await Promise.all([
      import('./game/createGame'),
      import('./realtime/CampusRoom')
    ]);
    const benchButton = document.querySelector<HTMLButtonElement>('#bench-action');
    const gameHandle = createCampusGame(
      gameRoot,
      displayName,
      (tile) => activeCampusRoom?.updatePosition(tile),
      currentAvatarPalette,
      (action) => {
        if (benchButton) {
          benchButton.hidden = action === null;
          benchButton.textContent = action === 'stand' ? 'Levantar' : 'Sentar';
        }
      },
      (id, count) => {
        currentPlace = id;
        visitedPlaces.add(id);
        const place = PLACES[id];
        const caption = document.querySelector<HTMLElement>('#current-place');
        const topLocation = document.querySelector<HTMLElement>('#top-location');
        if (caption) caption.textContent = place.name.toUpperCase();
        if (topLocation) topLocation.textContent = place.name.toUpperCase() + ' · TERESINA, PI';
        const back = document.querySelector<HTMLButtonElement>('#return-patio');
        if (back) back.hidden = id === 'patio';
        const agenda = document.querySelector<HTMLElement>('.event-card');
        if (agenda) agenda.hidden = true;
        const oldRoom = activeCampusRoom;
        activeCampusRoom = null;
        if (oldRoom) void oldRoom.disconnect().catch(() => undefined);
        updateOnlineCount(count);
        updateRoomStatus('demo');
        if (chatMessages) chatMessages.innerHTML = '';
        appendSystemChatMessage('Você chegou: ' + place.name + '.');
        if (id !== 'patio') return;
        const room = new CampusRoom(displayName, {
          onPlayersChanged: (players: CampusPlayer[]) => {
            if (activeCampusRoom !== room || currentPlace !== 'patio') return;
            gameHandle.scene.syncRemotePlayers(players);
            if (room.isConnected) updateOnlineCount(players.length + 1);
          },
          onChatMessage: (message: CampusChatMessage) => {
            if (activeCampusRoom !== room || currentPlace !== 'patio') return;
            appendChatMessage(message);
            gameHandle.scene.showChatBubble(message.message, message.userId);
          },
          onConnectionStatus: (status: CampusConnectionStatus) => {
            if (activeCampusRoom === room && currentPlace === 'patio') updateRoomStatus(status);
          }
        }, currentAvatarPalette);
        activeCampusRoom = room;
        void room.connect(PLACES.patio.start).then(() => {
          if (activeCampusRoom !== room) return room.disconnect();
        }).catch((error: unknown) => {
          console.warn('Multiplayer indisponível; mantendo o modo local.', error);
        });
      },
      showCharacterCard
    );
    clearSelected=()=>gameHandle.scene.clearSelection();
    approachSelected=(greet)=>gameHandle.scene.approachSelected(greet);
    travelTo = (id) => gameHandle.scene.travelTo(id);
    showLocalBubble = (message) => gameHandle.scene.showChatBubble(message);
    benchButton?.addEventListener('click', () => gameHandle.scene.toggleBenchSeat());
    document.querySelectorAll<HTMLButtonElement>('[data-avatar-emote]').forEach(button=>button.addEventListener('click',()=>{
      const action=button.dataset.avatarEmote as AvatarEmote;
      const played=gameHandle.scene.playEmote(action);
      const status=document.querySelector<HTMLElement>('#emote-feedback');
      if(status)status.textContent=played?({wave:'Acenando!',dance:'Dançando!',stop:'Gesto encerrado.'}[action]):'Pare de caminhar para fazer o gesto.';
      window.setTimeout(()=>{if(status)status.textContent='';},2500);
    }));
    document.querySelector('#zoom-in')?.addEventListener('click', () => gameHandle.scene.changeZoom(.35));
    document.querySelector('#zoom-out')?.addEventListener('click', () => gameHandle.scene.changeZoom(-.35));
    document.querySelector('#zoom-reset')?.addEventListener('click', () => gameHandle.scene.changeZoom(0));
    applyAvatarToScene = (palette) => {
      gameHandle.scene.setAvatarPalette(palette);
      void activeCampusRoom?.updateAvatar(palette).catch((error: unknown) => {
        console.warn('Não foi possível sincronizar a aparência no multiplayer.', error);
      });
    };
    if (currentStudent) currentStudent.textContent = displayName;
    welcome.destroy();
    document.body.classList.add('in-game');
    welcomeScreen?.classList.add('is-hidden');
    if (window.matchMedia('(max-width: 680px)').matches && !chatDock?.classList.contains('is-collapsed')) chatMinimize?.click();
  } catch (error) {
    console.error('Não foi possível iniciar o Campus Life.', error);
    enterButton.disabled = false;
    enterButton.innerHTML = 'Tentar novamente <span aria-hidden="true">→</span>';
    if (welcomeStatus) welcomeStatus.textContent = 'NÃO FOI POSSÍVEL CARREGAR. TENTE NOVAMENTE.';
  }
});

const panelContent: Record<string, { title: string; html: string }> = {
  avatar: { title: 'Personalizar avatar', html: '' },
  profile: {
    title: 'Seu perfil',
    html: '<div class="profile-preview"><div class="profile-preview-avatar">CL</div><div><strong>Estudante do campus</strong><small>Afya UNINOVAFAPI</small></div></div><div class="panel-stat-row"><span>Reputação</span><strong>Calouro</strong></div><div class="panel-stat-row"><span>Moedas do campus</span><strong>1.250 ✦ · DEMO</strong></div><div class="panel-stat-row"><span>Conquistas</span><strong>1 de 12</strong></div><p class="panel-note">A aparência do avatar é salva neste navegador. Perfil completo e progresso serão vinculados à conta quando o cadastro estiver conectado.</p>'
  },
  friends: {
    title: 'Amigos e comunidade',
    html: '<div class="friend-row"><span class="friend-avatar pink">M</span><div><strong>Marina</strong><small>Explorando o pátio</small></div><i>●</i></div><div class="friend-row"><span class="friend-avatar gold">C</span><div><strong>Caio</strong><small>Na cantina</small></div><i>●</i></div><div class="friend-row"><span class="friend-avatar teal">L</span><div><strong>Lia</strong><small>No pátio principal</small></div><i>●</i></div><div class="friend-row"><span class="friend-avatar">R</span><div><strong>Rafael</strong><small>Por perto</small></div><i>●</i></div><p class="panel-note">Personagens ilustrativos da demonstração. A lista de amigos online será ligada ao multiplayer.</p>'
  },
  chat: {
    title: 'Chat do campus',
    html: '<div class="event-panel-card"><span>CANAL GERAL · DEMONSTRAÇÃO</span><strong>O campus está conversando!</strong><small>Envie uma mensagem pelo chat no canto inferior direito da tela.</small></div><div class="panel-stat-row"><span>Mensagens compartilhadas</span><strong>Não nesta versão</strong></div><p class="panel-note">As mensagens atuais ficam somente nesta demonstração local. O chat em tempo real será conectado ao servidor multiplayer.</p>'
  },
  inventory: {
    title: 'Mochila',
    html: '<div class="inventory-grid"><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-bag"></use></svg></span><small>Mochila Campus</small></div><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-book"></use></svg></span><small>Caderno</small></div><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-headphones"></use></svg></span><small>Fones</small></div><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-coffee"></use></svg></span><small>Café</small></div></div><p class="panel-note">A mochila mostra itens demonstrativos. No jogo completo, acessórios e itens poderão ser conquistados e equipados.</p>'
  },
  store: {
    title: 'Loja do campus',
    html: '<div class="inventory-grid"><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-shirt"></use></svg></span><small>Camiseta Afya</small></div><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-bag"></use></svg></span><small>Mochila rosa</small></div><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-cap"></use></svg></span><small>Boné Campus</small></div><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-headphones"></use></svg></span><small>Headset</small></div></div><div class="panel-stat-row"><span>Saldo demonstrativo</span><strong>1.250 ✦</strong></div><p class="panel-note">A loja é uma prévia visual. Nenhuma compra ou cobrança é realizada nesta versão.</p>'
  },
  events: {
    title: 'Eventos do campus',
    html: '<div class="event-panel-card"><span>INTEGRAÇÃO</span><strong>Semana de boas-vindas</strong><small>Conheça os espaços e faça novas amizades</small></div><div class="event-panel-card"><span>COMUNIDADE</span><strong>Encontro das atléticas</strong><small>Esporte · Integração · Vida universitária</small></div><div class="event-panel-card"><span>EM BREVE</span><strong>Quiz entre cursos</strong><small>Desafios e conhecimento</small></div>'
  },
  achievements: {
    title: 'Conquistas',
    html: '<div class="event-panel-card"><span>PRIMEIROS PASSOS</span><strong>Cheguei ao campus ✦</strong><small>Entre no mundo e conheça o pátio</small></div><div class="event-panel-card"><span>EXPLORADOR</span><strong>Conheça novos espaços</strong><small>Progresso demonstrativo · 0/5</small></div><div class="event-panel-card"><span>VIDA UNIVERSITÁRIA</span><strong>Participe de um evento</strong><small>Disponível nas próximas etapas</small></div>'
  },
  courses: {
    title: 'Cursos',
    html: '<div class="map-destination"><span>✚</span> Medicina <em>AFYA</em></div><div class="map-destination"><span>✚</span> Odontologia <em>AFYA</em></div><div class="map-destination"><span>◉</span> Psicologia <em>AFYA</em></div><div class="map-destination"><span>▦</span> Engenharia e tecnologia <em>AFYA</em></div><p class="panel-note">Catálogo inicial ilustrativo. Cursos, nomes e informações acadêmicas precisam ser validados pela instituição antes da publicação.</p>'
  },
  athletics: {
    title: 'Atléticas',
    html: '<div class="event-panel-card"><span>ESPORTE UNIVERSITÁRIO</span><strong>Conheça as atléticas</strong><small>Torcida, integração e identidade dos cursos</small></div><div class="inventory-grid"><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-athletics"></use></svg></span><small>Futebol</small></div><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-athletics"></use></svg></span><small>Basquete</small></div><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-athletics"></use></svg></span><small>Vôlei</small></div><div><span><svg class="pixel-icon" viewBox="0 0 32 32"><use href="#icon-trophy"></use></svg></span><small>Competições</small></div></div><p class="panel-note">Espaço demonstrativo. As atléticas oficiais poderão ter páginas próprias mediante autorização.</p>'
  },
  map: {
    title: 'Locais do campus',
    html: ''
  },
  settings: {
    title: 'Configurações',
    html: '<div class="panel-stat-row"><span>Qualidade visual</span><strong>Alta</strong></div><div class="panel-stat-row"><span>Controles</span><strong>WASD / Setas</strong></div><div class="panel-stat-row"><span>Áudio</span><strong>Desativado</strong></div><div class="panel-stat-row"><span>Versão</span><strong>Protótipo visual</strong></div><p class="panel-note">Preferências de acessibilidade, áudio e desempenho serão adicionadas nas próximas etapas.</p>'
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

    clearSelected?.();
    const isAlreadyOpen = !infoPanel.hidden && infoPanelTitle.textContent === panelContent[key].title;
    document.querySelectorAll('.nav-button').forEach((item) => item.classList.remove('is-selected'));
    if (button.classList.contains('nav-button') && !isAlreadyOpen) button.classList.add('is-selected');

    if (isAlreadyOpen) {
      infoPanel.hidden = true;
      return;
    }

    infoPanelTitle.textContent = panelContent[key].title;
    infoPanelContent.innerHTML = panelContent[key].html;
    if (key === 'avatar') showAvatarEditor();
    if(key==='profile'){
      const preview=infoPanelContent.querySelector<HTMLElement>('.profile-preview-avatar');
      if(preview){const image=document.createElement('img');image.src=drawAvatarCanvas(currentAvatarPalette,'south-east').toDataURL('image/png');image.alt='Seu avatar';preview.replaceChildren(image);}
      const name=infoPanelContent.querySelector<HTMLElement>('.profile-preview strong');
      if(name)name.textContent=currentStudent?.textContent||'Visitante';
    }
    if (key === 'map') renderPlaceMap();
    if (key === 'achievements') { const explore = infoPanelContent.querySelector('.event-panel-card:nth-child(2) small'); if(explore) explore.textContent = 'Locais visitados · ' + visitedPlaces.size + '/' + PLACE_LIST.length; }
    infoPanel.hidden = false;
  });
});

closeInfoPanel?.addEventListener('click', () => {
  if (infoPanel) infoPanel.hidden = true;
  document.querySelectorAll('.nav-button').forEach((item) => item.classList.remove('is-selected'));
});


function renderPlaceMap(): void {
  if (!infoPanelContent) return;
  mountRoomNavigator(infoPanelContent,currentPlace,visitedPlaces,(id)=>{
    if(travelTo?.(id))closeInfoPanel?.click();
  });
}
document.querySelector('#return-patio')?.addEventListener('click', () => travelTo?.('patio'));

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

function appendChatMessage(message: CampusChatMessage, isMine = false): void {
  if (!chatMessages) return;
  const row = document.createElement('div');
  row.className = isMine ? 'chat-message is-mine' : 'chat-message';
  const user = document.createElement('span');
  user.className = isMine ? 'chat-user chat-user-pink' : 'chat-user';
  user.textContent = message.displayName.toUpperCase();
  const copy = document.createElement('span');
  copy.className = 'chat-copy';
  copy.textContent = message.message;
  row.append(user, copy);
  chatMessages.append(row);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function appendSystemChatMessage(message: string): void {
  if (!chatMessages) return;
  const row = document.createElement('div');
  row.className = 'chat-message is-system';
  const copy = document.createElement('span');
  copy.className = 'chat-copy';
  copy.textContent = message;
  row.append(copy);
  chatMessages.append(row);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function updateOnlineCount(count: number): void {
  const onlineCount = document.querySelector<HTMLElement>('#online-count');
  if (onlineCount) onlineCount.textContent = String(count).padStart(2, '0');
}

function updateRoomStatus(status: CampusConnectionStatus): void {
  const onlineDot = document.querySelector<HTMLElement>('.online-dot');
  const chatDot = document.querySelector<HTMLElement>('.chat-live-dot');
  const onlineLabel = document.querySelector<HTMLElement>('#online-label');
  const channelStatus = document.querySelector<HTMLElement>('#chat-channel-status');

  onlineDot?.classList.toggle('is-connected', status === 'connected');
  onlineDot?.classList.toggle('is-muted', status !== 'connected');
  chatDot?.classList.toggle('is-disconnected', status !== 'connected');

  if (status === 'connected') {
    if (onlineLabel) onlineLabel.textContent = 'jogadores online';
    if (channelStatus) channelStatus.textContent = 'PÁTIO PRINCIPAL · AO VIVO';
    if (chatMessages) chatMessages.innerHTML = '';
    appendSystemChatMessage('Você entrou no pátio principal. O chat agora é compartilhado ao vivo.');
  } else if (status === 'connecting') {
    if (channelStatus) channelStatus.textContent = 'CONECTANDO AO CAMPUS...';
  } else if (status === 'offline') {
    if (onlineLabel) onlineLabel.textContent = 'modo local · offline';
    if (channelStatus) channelStatus.textContent = 'MODO LOCAL · SEM CONEXÃO';
    appendSystemChatMessage('Não foi possível conectar ao multiplayer. Você continua no modo local.');
  } else {
    if (onlineLabel) onlineLabel.textContent = 'avatares demonstrativos';
    if (channelStatus) channelStatus.textContent = PLACES[currentPlace].name.toUpperCase() + ' · DEMONSTRAÇÃO';
  }
}

chatForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = chatInput?.value.trim();
  if (!message || !chatMessages) return;

  if (activeCampusRoom?.isConnected) {
    try {
      const sent = await activeCampusRoom.sendChat(message);
      if (!sent) {
        appendSystemChatMessage('Mensagem não enviada. Verifique sua conexão.');
        return;
      }
      appendChatMessage(sent, true);
    } catch (error) {
      console.warn('Falha ao enviar mensagem no chat do campus.', error);
      appendSystemChatMessage('Não foi possível enviar a mensagem agora.');
      return;
    }
  } else {
    appendChatMessage({
      id: Date.now().toString(36),
      userId: 'local-visitor',
      displayName: studentNameInput?.value.trim() || 'VOCÊ',
      message,
      sentAt: new Date().toISOString()
    }, true);
  }

  showLocalBubble?.(message);
  if (chatInput) chatInput.value = '';
});
