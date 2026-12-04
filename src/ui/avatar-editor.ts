import {
  ACCESSORY_OPTIONS,
  AVATAR_COLOR_OPTIONS,
  HAIR_STYLE_OPTIONS,
  SHIRT_STYLE_OPTIONS,
  normalizeAvatarPalette,
  type AvatarColorKey,
  type AvatarPalette
} from '../game/world/avatar';

const colorGroups: { key: AvatarColorKey; label: string }[] = [
  { key: 'skin', label: 'Tom de pele' },
  { key: 'hair', label: 'Cor do cabelo' },
  { key: 'shirt', label: 'Cor da roupa' },
  { key: 'pants', label: 'Cor da calça' },
  { key: 'accent', label: 'Detalhes e acessórios' }
];

function colorHex(value: number): string {
  return '#' + value.toString(16).padStart(6, '0');
}

export function renderAvatarEditor(palette: AvatarPalette): string {
  const colorSections = colorGroups.map((group) => {
    const swatches = AVATAR_COLOR_OPTIONS[group.key].map((option) => {
      const selected = palette[group.key] === option.value;
      return '<button class="avatar-swatch' + (selected ? ' is-active' : '') + '" type="button"'
        + ' data-avatar-color="' + group.key + '" data-color="' + option.value + '"'
        + ' style="--swatch-color:' + colorHex(option.value) + '"'
        + ' aria-label="' + option.label + '" aria-pressed="' + selected + '" title="' + option.label + '"></button>';
    }).join('');
    return '<section class="avatar-field"><h3>' + group.label + '</h3><div class="avatar-swatches">' + swatches + '</div></section>';
  }).join('');

  const selectMarkup = (
    label: string,
    field: 'hairStyle' | 'shirtStyle' | 'accessory',
    options: { label: string; value: string }[],
    selected: string
  ): string => '<label class="avatar-select-field"><span>' + label + '</span><select data-avatar-select="' + field + '">'
    + options.map((option) => '<option value="' + option.value + '"' + (option.value === selected ? ' selected' : '') + '>'
      + option.label + '</option>').join('')
    + '</select></label>';

  return '<div class="avatar-editor">'
    + '<div class="avatar-editor-preview"><div class="avatar-editor-emblem">✦</div><div><strong>Seu personagem</strong>'
    + '<small>Prévia aplicada diretamente no pátio</small></div></div>'
    + colorSections
    + '<section class="avatar-field avatar-selects"><h3>Estilo</h3>'
    + selectMarkup('Penteado', 'hairStyle', HAIR_STYLE_OPTIONS, palette.hairStyle)
    + selectMarkup('Roupa', 'shirtStyle', SHIRT_STYLE_OPTIONS, palette.shirtStyle)
    + selectMarkup('Acessório', 'accessory', ACCESSORY_OPTIONS, palette.accessory)
    + '</section><button class="avatar-reset-button" type="button" data-avatar-reset>Restaurar aparência padrão</button>'
    + '<p class="avatar-save-status" id="avatar-save-status" aria-live="polite">As mudanças são salvas automaticamente neste navegador.</p>'
    + '</div>';
}

export function bindAvatarEditor(
  root: HTMLElement,
  initialPalette: AvatarPalette,
  onChange: (palette: AvatarPalette) => void,
  onReset: () => void
): void {
  let current = { ...initialPalette };

  root.querySelectorAll<HTMLButtonElement>('[data-avatar-color]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.avatarColor as AvatarColorKey | undefined;
      const value = Number(button.dataset.color);
      if (!key || !Number.isFinite(value)) return;
      current = normalizeAvatarPalette({ ...current, [key]: value });
      root.querySelectorAll<HTMLButtonElement>('[data-avatar-color="' + key + '"]').forEach((swatch) => {
        const selected = Number(swatch.dataset.color) === value;
        swatch.classList.toggle('is-active', selected);
        swatch.setAttribute('aria-pressed', String(selected));
      });
      onChange(current);
    });
  });

  root.querySelectorAll<HTMLSelectElement>('[data-avatar-select]').forEach((select) => {
    select.addEventListener('change', () => {
      const field = select.dataset.avatarSelect;
      if (field !== 'hairStyle' && field !== 'shirtStyle' && field !== 'accessory') return;
      current = normalizeAvatarPalette({ ...current, [field]: select.value });
      onChange(current);
    });
  });

  root.querySelector<HTMLButtonElement>('[data-avatar-reset]')?.addEventListener('click', onReset);
}
