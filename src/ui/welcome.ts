import { drawAvatarCanvas } from '../game/art/avatar-art';
import type { AvatarPalette } from '../game/world/avatar';
import type { CampusIntroHandle } from '../game/scenes/CampusIntro';

const PHRASES = [
  'Cada encontro pode mudar o seu futuro.',
  'Não espere pelo futuro. Comece a construí-lo.',
  'O conhecimento conecta você a novas possibilidades.',
  'Pequenos passos constroem grandes histórias.'
] as const;

export interface WelcomeHandle { destroy: () => void }

export function mountWelcome(palette: AvatarPalette): WelcomeHandle {
  const screen = document.querySelector<HTMLElement>('#welcome-screen');
  const world = document.querySelector<HTMLElement>('#welcome-world');
  const phrase = document.querySelector<HTMLElement>('#welcome-phrase');
  const avatar = document.querySelector<HTMLImageElement>('#welcome-avatar');
  const toggle = document.querySelector<HTMLButtonElement>('#intro-motion-toggle');
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = preference.matches;
  let intro: CampusIntroHandle | undefined;
  let stopped = false;
  let phraseIndex = 0;
  let phraseTimer: number | undefined;
  let transitionTimer: number | undefined;
  const interval = 5500;

  if (avatar) avatar.src = drawAvatarCanvas(palette).toDataURL('image/png');

  function clearTimers(): void {
    window.clearInterval(phraseTimer);
    window.clearTimeout(transitionTimer);
    phrase?.classList.remove('is-changing');
  }

  function startQuotes(): void {
    clearTimers();
    if (paused || stopped) return;
    phraseTimer = window.setInterval(() => {
      if (!phrase) return;
      phrase.classList.add('is-changing');
      transitionTimer = window.setTimeout(() => {
        phraseIndex = (phraseIndex + 1) % PHRASES.length;
        phrase.textContent = PHRASES[phraseIndex]!;
        phrase.classList.remove('is-changing');
      }, 220);
    }, interval);
  }

  function syncMotion(): void {
    const shouldPause = paused || document.hidden;
    screen?.classList.toggle('motion-paused', shouldPause);
    toggle?.setAttribute('aria-pressed', String(paused));
    toggle?.setAttribute('aria-label', paused ? 'Retomar animações' : 'Pausar animações');
    if (toggle) toggle.title = paused ? 'Retomar animações' : 'Pausar animações';
    intro?.setPaused(shouldPause);
    if (shouldPause) clearTimers(); else startQuotes();
  }

  const onToggle = (): void => { paused = !paused; syncMotion(); };
  const onVisibility = (): void => syncMotion();
  const onMotionPreference = (event: MediaQueryListEvent): void => { paused = event.matches; syncMotion(); };
  toggle?.addEventListener('click', onToggle);
  document.addEventListener('visibilitychange', onVisibility);
  preference.addEventListener('change', onMotionPreference);
  syncMotion();

  // Load the illustrated tour separately from the entry controls so the form is immediate.
  const introLoader = window.setTimeout(() => {
    if (!world || stopped) return;
    void import('../game/scenes/CampusIntro').then(({ createCampusIntro }) => {
      if (stopped) return;
      intro = createCampusIntro(world, () => world.classList.add('is-ready'));
      intro.setPaused(paused || document.hidden);
    }).catch((error: unknown) => console.warn('Prévia animada indisponível; mantendo a ilustração.', error));
  }, 180);

  return { destroy() {
    if (stopped) return;
    stopped = true;
    window.clearTimeout(introLoader);
    clearTimers();
    intro?.destroy();
    toggle?.removeEventListener('click', onToggle);
    document.removeEventListener('visibilitychange', onVisibility);
    preference.removeEventListener('change', onMotionPreference);
  } };
}
