/* Contagem regressiva até a virada, no fuso de quem visita. */
import { el } from '../comum/util.js';

const ALVO = new Date(2027, 0, 1).getTime();

export function iniciaContagem() {
  const s = Math.floor((ALVO - Date.now()) / 1000);
  if (s <= 0) {
    el('ct').textContent = '2027 chegou! Agora é com você!';
    el('rel').hidden = true;
    return;
  }
  el('cd').textContent = Math.floor(s / 86400);
  el('ch').textContent = Math.floor(s / 3600) % 24;
  el('cm').textContent = Math.floor(s / 60) % 60;
  el('cs').textContent = s % 60;
  setTimeout(iniciaContagem, 1000);
}
