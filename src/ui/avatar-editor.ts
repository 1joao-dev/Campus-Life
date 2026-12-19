import { drawAvatarCanvas } from '../game/art/avatar-art';
import {
  ACCESSORY_OPTIONS, AVATAR_COLOR_OPTIONS, AVATAR_FACINGS, AVATAR_PRESETS, HAIR_STYLE_OPTIONS, SHIRT_STYLE_OPTIONS,
  normalizeAvatarPalette, randomAvatar, type AvatarColorKey, type AvatarPalette, type AvatarFacing
} from '../game/world/avatar';
import type { AvatarPose } from '../game/art/avatar-art';

const COLOR_LABELS: { key: AvatarColorKey; label: string }[] = [
  { key: 'skin', label: 'Tom de pele' }, { key: 'hair', label: 'Cor do cabelo' },
  { key: 'shirt', label: 'Cor da roupa' }, { key: 'pants', label: 'Calça' }, { key: 'accent', label: 'Detalhes' }
];
const preview=(palette:AvatarPalette,facing:AvatarFacing='south-east',pose:AvatarPose='idle'):string=>drawAvatarCanvas(palette,facing,pose).toDataURL('image/png');
function selectField(key: keyof AvatarPalette, label: string, options: readonly { value: string; label: string }[], current: string): string {
  return `<label class="avatar-select-field">${label}<select data-avatar-option="${key}">${options.map(option =>
    `<option value="${option.value}"${option.value === current ? ' selected' : ''}>${option.label}</option>`).join('')}</select></label>`;
}

export function renderAvatarEditor(palette: AvatarPalette): string {
  return '<div class="avatar-editor studio-editor">'
    + `<div class="studio-stage"><div class="studio-stage-top"><span>Visual do estudante</span><span class="studio-angle">1 / 8</span></div><div class="studio-portrait"><button type="button" data-rotate="-1" aria-label="Girar avatar para a esquerda">‹</button><img class="avatar-preview-art" src="${preview(palette)}" alt="Prévia do seu avatar"><button type="button" data-rotate="1" aria-label="Girar avatar para a direita">›</button></div><div class="studio-preview-actions"><button type="button" data-studio-pose="idle" aria-pressed="true">Em pé</button><button type="button" data-studio-pose="seated" aria-pressed="false">Sentado</button><button type="button" data-studio-pose="wave-a" aria-pressed="false">Acenando</button></div></div>`
    + '<section class="avatar-field"><div class="studio-field-head"><h3>Escolha um estilo</h3><button class="studio-shuffle" type="button" data-random-avatar>Surpreenda-me</button></div><div class="studio-presets">'
    + AVATAR_PRESETS.map((preset,i)=>`<button type="button" class="studio-preset" data-preset="${i}" aria-label="Usar estilo ${preset.label}"><img alt="" src="${preview(preset.palette,'east')}"><span>${preset.label}</span></button>`).join('') + '</div></section>'
    + '<section class="avatar-field"><h3>Personalize</h3><div class="avatar-selects">'
    + selectField('hairStyle', 'Penteado', HAIR_STYLE_OPTIONS, palette.hairStyle)
    + selectField('shirtStyle', 'Roupa', SHIRT_STYLE_OPTIONS, palette.shirtStyle)
    + selectField('accessory', 'Acessório', ACCESSORY_OPTIONS, palette.accessory)
    + '</div></section>'
    + COLOR_LABELS.map(({ key, label }) => `<section class="avatar-field"><h3>${label}</h3><div class="avatar-swatches">${AVATAR_COLOR_OPTIONS[key].map(option => `<button type="button" class="avatar-swatch${palette[key] === option.value ? ' is-active' : ''}" style="--swatch:#${option.value.toString(16).padStart(6, '0')}" data-avatar-color="${key}" data-color-value="${option.value}" aria-label="${label}: ${option.label}" title="${option.label}" aria-pressed="${palette[key] === option.value}"></button>`).join('')}</div></section>`).join('')
    + '<button class="avatar-reset-button" type="button" data-avatar-reset>Restaurar aparência padrão</button>'
    + '<p class="avatar-save-status" id="avatar-save-status" aria-live="polite">Sua escolha é salva automaticamente neste navegador.</p></div>';
}

export function bindAvatarEditor(root: HTMLElement, initialPalette: AvatarPalette, onChange: (palette: AvatarPalette) => void, onReset: () => void): void {
  let current = { ...initialPalette },angle=0,pose:AvatarPose='idle';
  const render=():void=>{
    const image=root.querySelector<HTMLImageElement>('.avatar-preview-art');
    if(image)image.src=preview(current,AVATAR_FACINGS[angle]!,pose);
    const tag=root.querySelector<HTMLElement>('.studio-angle');if(tag)tag.textContent=(angle+1)+' / 8';
    root.querySelectorAll<HTMLButtonElement>('[data-studio-pose]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.studioPose===pose)));
  };
  const apply = (candidate: AvatarPalette): void => {
    current = normalizeAvatarPalette(candidate);
    render();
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
  root.querySelectorAll<HTMLButtonElement>('[data-rotate]').forEach(button=>button.addEventListener('click',()=>{
    angle=(angle+Number(button.dataset.rotate)+AVATAR_FACINGS.length)%AVATAR_FACINGS.length;
    render();
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-studio-pose]').forEach(button=>button.addEventListener('click',()=>{
    pose=button.dataset.studioPose as AvatarPose;render();
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(button=>button.addEventListener('click',()=>{
    const preset=AVATAR_PRESETS[Number(button.dataset.preset)];if(preset)apply(preset.palette);
  }));
  root.querySelector<HTMLButtonElement>('[data-random-avatar]')?.addEventListener('click',()=>apply(randomAvatar()));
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
