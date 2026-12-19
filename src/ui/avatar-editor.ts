import { drawAvatarCanvas } from '../game/art/avatar-art';
import {
  ACCESSORY_OPTIONS, AVATAR_COLOR_OPTIONS, HAIR_STYLE_OPTIONS, SHIRT_STYLE_OPTIONS,
  normalizeAvatarPalette, type AvatarColorKey, type AvatarPalette
} from '../game/world/avatar';

const COLOR_LABELS: { key: AvatarColorKey; label: string }[] = [
  { key: 'skin', label: 'Tom de pele' }, { key: 'hair', label: 'Cor do cabelo' },
  { key: 'shirt', label: 'Cor da roupa' }, { key: 'pants', label: 'Calça' },
  { key: 'accent', label: 'Detalhes' }
];

function preview(palette: AvatarPalette): string {
  return drawAvatarCanvas(palette).toDataURL('image/png');
}

function selectField(key: keyof AvatarPalette, label: string, options: readonly { value: string; label: string }[], current: string): string {
  return `<label class="avatar-select-field">${label}<select data-avatar-option="${key}">${options.map(option =>
    `<option value="${option.value}"${option.value === current ? ' selected' : ''}>${option.label}</option>`).join('')}</select></label>`;
}

export function renderAvatarEditor(palette: AvatarPalette): string {
  return '<div class="avatar-editor">'
    + `<div class="avatar-editor-preview"><img class="avatar-preview-art" src="${preview(palette)}" alt="Prévia do seu avatar"><div><strong>Seu personagem</strong><small>Personalize seu estudante do Campus Life</small></div></div>`
    + '<section class="avatar-field"><h3>Estilo</h3><div class="avatar-selects">'
    + selectField('hairStyle', 'Penteado', HAIR_STYLE_OPTIONS, palette.hairStyle)
    + selectField('shirtStyle', 'Roupa', SHIRT_STYLE_OPTIONS, palette.shirtStyle)
    + selectField('accessory', 'Acessório', ACCESSORY_OPTIONS, palette.accessory)
    + '</div></section>'
    + COLOR_LABELS.map(({ key, label }) => `<section class="avatar-field"><h3>${label}</h3><div class="avatar-swatches">${AVATAR_COLOR_OPTIONS[key].map(option => `<button type="button" class="avatar-swatch${palette[key] === option.value ? ' is-active' : ''}" style="--swatch:#${option.value.toString(16).padStart(6, '0')}" data-avatar-color="${key}" data-color-value="${option.value}" aria-label="${label}: ${option.label}" title="${option.label}" aria-pressed="${palette[key] === option.value}"></button>`).join('')}</div></section>`).join('')
    + '<button class="avatar-reset-button" type="button" data-avatar-reset>Restaurar aparência padrão</button>'
    + '<p class="avatar-save-status" id="avatar-save-status" aria-live="polite">Sua escolha é salva automaticamente neste navegador.</p></div>';
}

export function bindAvatarEditor(root: HTMLElement, initialPalette: AvatarPalette, onChange: (palette: AvatarPalette) => void, onReset: () => void): void {
  let current = { ...initialPalette };
  const apply = (candidate: AvatarPalette): void => {
    current = normalizeAvatarPalette(candidate);
    const image = root.querySelector<HTMLImageElement>('.avatar-preview-art');
    if (image) image.src = preview(current);
    root.querySelectorAll<HTMLButtonElement>('[data-avatar-color]').forEach(button => {
      const key = button.dataset.avatarColor as AvatarColorKey;
      const selected = current[key] === Number(button.dataset.colorValue);
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    root.querySelectorAll<HTMLSelectElement>('[data-avatar-option]').forEach(select => {
      const key = select.dataset.avatarOption as keyof AvatarPalette;
      select.value = String(current[key]);
    });
    onChange(current);
  };
  root.querySelectorAll<HTMLButtonElement>('[data-avatar-color]').forEach(button => {
    button.addEventListener('click', () => {
      const key = button.dataset.avatarColor as AvatarColorKey;
      if (!Object.hasOwn(AVATAR_COLOR_OPTIONS, key)) return;
      apply({ ...current, [key]: Number(button.dataset.colorValue) });
    });
  });
  root.querySelectorAll<HTMLSelectElement>('[data-avatar-option]').forEach(select => {
    select.addEventListener('change', () => apply({ ...current, [select.dataset.avatarOption!]: select.value }));
  });
  root.querySelector<HTMLButtonElement>('[data-avatar-reset]')?.addEventListener('click', onReset);
}
