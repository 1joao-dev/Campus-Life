import { normalizeAvatarPalette, type AvatarPalette } from '../game/world/avatar';

const AVATAR_PRESETS: {
  value: AvatarPalette['hairStyle'];
  label: string;
  description: string;
  artClass: string;
}[] = [
  { value: 'curly', label: 'Cacheado', description: 'Jaqueta clara e mochila', artClass: 'avatar-art-curly' },
  { value: 'bun', label: 'Coque', description: 'Visual Afya e óculos', artClass: 'avatar-art-bun' },
  { value: 'short', label: 'Fones', description: 'Moletom e headphones', artClass: 'avatar-art-headphones' },
  { value: 'cap', label: 'Boné', description: 'Boné magenta e mochila', artClass: 'avatar-art-cap' }
];

export function renderAvatarEditor(palette: AvatarPalette): string {
  const presets = AVATAR_PRESETS.map((preset) => {
    const selected = palette.hairStyle === preset.value;
    return '<button class="avatar-preset-button' + (selected ? ' is-active' : '') + '" type="button"'
      + ' data-avatar-preset="' + preset.value + '" aria-pressed="' + selected + '">'
      + '<span class="avatar-preset-art ' + preset.artClass + '" aria-hidden="true"></span>'
      + '<span class="avatar-preset-copy"><strong>' + preset.label + '</strong><small>' + preset.description + '</small></span>'
      + '</button>';
  }).join('');

  const selectedPreset = AVATAR_PRESETS.find((preset) => preset.value === palette.hairStyle)
    ?? AVATAR_PRESETS[2]!;

  return '<div class="avatar-editor">'
    + '<div class="avatar-editor-preview">'
    + '<span class="avatar-preview-art ' + selectedPreset.artClass + '" aria-hidden="true"></span>'
    + '<div><strong>Seu personagem</strong><small>Personagens oficiais da identidade Campus Life</small></div>'
    + '</div>'
    + '<section class="avatar-field"><h3>Escolha seu personagem</h3>'
    + '<div class="avatar-preset-grid">' + presets + '</div></section>'
    + '<button class="avatar-reset-button" type="button" data-avatar-reset>Restaurar aparência padrão</button>'
    + '<p class="avatar-save-status" id="avatar-save-status" aria-live="polite">Sua escolha é salva automaticamente neste navegador.</p>'
    + '</div>';
}

export function bindAvatarEditor(
  root: HTMLElement,
  initialPalette: AvatarPalette,
  onChange: (palette: AvatarPalette) => void,
  onReset: () => void
): void {
  let current = { ...initialPalette };

  root.querySelectorAll<HTMLButtonElement>('[data-avatar-preset]').forEach((button) => {
    button.addEventListener('click', () => {
      const value = button.dataset.avatarPreset as AvatarPalette['hairStyle'] | undefined;
      if (!value || !AVATAR_PRESETS.some((preset) => preset.value === value)) return;
      current = normalizeAvatarPalette({ ...current, hairStyle: value });
      root.querySelectorAll<HTMLButtonElement>('[data-avatar-preset]').forEach((presetButton) => {
        const selected = presetButton.dataset.avatarPreset === value;
        presetButton.classList.toggle('is-active', selected);
        presetButton.setAttribute('aria-pressed', String(selected));
      });
      const selectedPreset = AVATAR_PRESETS.find((preset) => preset.value === value);
      const preview = root.querySelector<HTMLElement>('.avatar-preview-art');
      if (preview && selectedPreset) {
        preview.className = 'avatar-preview-art ' + selectedPreset.artClass;
      }
      onChange(current);
    });
  });

  root.querySelector<HTMLButtonElement>('[data-avatar-reset]')?.addEventListener('click', onReset);
}
