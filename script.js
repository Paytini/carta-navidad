const CONFIG = {
  // La carta va entre los dos acentos graves (`). Los saltos de línea se respetan.
  message: `Hermosa:

Nos conocimos en internet, hasta que los dos dijimos que queríamos vernos en persona. Así terminamos en aquel café, y yo llegué con un ramo de snapdragons. Una flor rara para una primera cita, lo sé. Pero tú tampoco te pareces a nadie.

A veces pienso en lo fácil que hubiera sido no coincidir. Con tanta gente del otro lado de una pantalla, me tocaste tú. Gracias por haberle dicho que sí a ese café.

¿Sabías que los snapdragons no florecen de golpe? Se abren poco a poco, de abajo hacia arriba. Creo que así te he ido queriendo: cada día se abre algo nuevo.

Esta vez te traigo nochebuenas, un poco de nieve y todo el rosa que pude juntar, porque es tu color. Y si miras bien la esquina de esta carta, verás que los snapdragons también volvieron.

Me encanta tu sonrisa. Me encanta la gentileza con la que tratas a las personas y ese corazón tan hermoso que tienes. Y me encanta lo sensible que eres, porque sientes las cosas de verdad. No cambies eso nunca: es de lo más bonito que hay en ti.

Y cuando sentir tanto te pese, no tienes que poder con todo. Búscame. Quiero estar contigo en los días bonitos y también en los otros.

Todavía nos quedan muchos cafés, muchas pláticas y muchas flores raras por descubrir. Quiero que todo eso sea contigo.

Si pudiera volver a ese café, llevaría las mismas flores raras y las mismas ganas de conocerte. Y te elegiría otra vez.

Feliz Navidad, Hermosa.
Con todo mi amor.`,
  typingSpeed: 32,
  snowflakes: 60,
};
const app = document.querySelector('#app');
const stage = document.querySelector('.stage');
const snow = document.querySelector('#snow');
const envelopeButton = document.querySelector('#envelopeButton');
const letterDialog = document.querySelector('#letterDialog');
const closeLetter = document.querySelector('#closeLetter');
const messageArea = document.querySelector('#messageArea');
const typedMessage = document.querySelector('#typedMessage');
const typedText = document.querySelector('#typedText');
const moreButton = document.querySelector('#moreButton');
const invite = document.querySelector('#invite');
const inviteTitle = document.querySelector('#inviteTitle');
const acceptButton = document.querySelector('#acceptButton');
const accepted = document.querySelector('#accepted');
const backButton = document.querySelector('#backButton');
const musicToggle = document.querySelector('#musicToggle');
const cursor = document.querySelector('#cursor');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const art = envelopeButton.querySelector('svg');
const front = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
front.setAttribute('viewBox', '0 0 520 380');
front.setAttribute('class', 'envelope-front-layer');
front.setAttribute('aria-hidden', 'true');
front.setAttribute('focusable', 'false');
const flapLayer = front.cloneNode(false);
flapLayer.setAttribute('class', 'envelope-flap-layer');
const flap = art.querySelector('.env-closed-flap');
flapLayer.append(flap);
const seal = art.querySelector('.seal');
flapLayer.append(seal);
front.append(art.querySelector('.env-front'));
stage.append(front, flapLayer);
const envelopeWrap = document.querySelector('#envelopeWrap');
letterDialog.inert = true;
let state = 'closed';
let typingTimer;
const TIMING = { total: 2050, seal: [0, 380], flap: [100, 760], extract: [550, 1420], expand: [1190, 2050] };
let position = 0;
const clamp = v => Math.min(1, Math.max(0, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const phase = (ms, [start, end]) => ease(clamp((ms - start) / (end - start)));

// All moving elements share one reversible timeline. The flap is a single
// piece of paper rotating around its fixed horizontal fold at SVG y=103.
function render(progress) {
  position = progress;
  const ms = progress * TIMING.total;
  const released = phase(ms, TIMING.seal);
  const angle = Math.PI * phase(ms, TIMING.flap);
  const projection = Math.cos(angle);
  const extracted = phase(ms, TIMING.extract);
  const expanded = phase(ms, TIMING.expand);
  flap.setAttribute('transform', `translate(0 103) scale(1 ${projection}) translate(0 -103)`);
  flapLayer.classList.toggle('is-back', projection < 0);
  flapLayer.style.zIndex = projection < 0 ? '1' : '5';
  flap.style.filter = `brightness(${0.86 + 0.14 * Math.abs(projection)}) drop-shadow(0 2px 3px #8a245033)`;
  seal.style.opacity = 1 - released;
  seal.style.visibility = released === 1 ? 'hidden' : 'visible';
  seal.setAttribute('transform', `translate(260 ${238 + 26 * released}) rotate(${70 * released}) scale(${1 + .3 * released}) translate(-260 -238)`);
  const w = envelopeWrap.offsetWidth;
  const h = stage.clientHeight;
  const viewportWidth = stage.clientWidth;
  const pocketY = h / 2 - .076 * w + .10 * w * extracted;
  const envelopeY = mix(pocketY, h * .92 + .17 * w, expanded);
  for (const layer of [envelopeWrap, front, flapLayer]) layer.style.top = `${envelopeY}px`;
  const hingeY = pocketY - 87 / 520 * w;
  const paperY = hingeY + mix(.235, -.235, extracted) * w;
  const portrait = viewportWidth <= 600 && h > viewportWidth;
  letterDialog.style.top = `${mix(paperY, h * (portrait ? .46 : .45), expanded)}px`;
  // The folded note nearly fills the pocket; its reading size grows only modestly.
  const paperWidth = mix(w * .76, Math.min(650, viewportWidth * .90, w * .98), expanded);
  const paperHeight = mix(w * .42, Math.min(650, h * .74, w * (portrait ? 1.3 : .86)), expanded);
  letterDialog.style.width = `${paperWidth}px`;
  letterDialog.style.height = `${paperHeight}px`;
  letterDialog.style.setProperty('--paper-radius', `${mix(5, 10, expanded)}px`);
  letterDialog.style.setProperty('--paper-inner-radius', `${mix(2, 5, expanded)}px`);
  letterDialog.style.setProperty('--paper-inset', `${paperWidth * .03}px`);
  letterDialog.style.setProperty('--paper-shadow-y', `${mix(2, 12, expanded)}px`);
  letterDialog.style.setProperty('--paper-shadow-blur', `${mix(5, 30, expanded)}px`);
}
function play(target) {
  if (motion.matches) { render(target); return Promise.resolve(); }
  const from = position;
  const duration = Math.abs(target - from) * TIMING.total * (target === 0 ? .82 : 1);
  return new Promise(resolve => {
    let start;
    function tick(now) {
      start ??= now;
      const t = clamp((now - start) / duration);
      render(mix(from, target, t));
      if (t < 1) requestAnimationFrame(tick); else resolve();
    }
    requestAnimationFrame(tick);
  });
}
window.addEventListener('resize', () => render(position));
render(0);
function createSnow() {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < CONFIG.snowflakes; i++) {
    const item = document.createElement('span');
    const isFlake = i % 5 === 0;
    item.className = `snow-item${isFlake ? '' : ' snow-dot'}`;
    if (isFlake) item.innerHTML = '<svg><use href="#flake" /></svg>';
    const size = isFlake ? 12 + Math.random() * 12 : 3 + Math.random() * 6;
    const values = { x: `${Math.random()*100}%`, size: `${size}px`, duration: `${12+Math.random()*14}s`, delay: `${-Math.random()*26}s`, drift: `${-60+Math.random()*120}px`, alpha: .5+Math.random()*.45 };
    for (const [key, value] of Object.entries(values)) item.style.setProperty(`--${key}`, value);
    fragment.append(item);
  }
  snow.append(fragment);
}
// Los snapdragons se abren de abajo hacia arriba conforme avanza la carta.
const BLOOMS_PER_STEM = 10;
const blooms = [];
for (const stem of document.querySelectorAll('.paper-snapdragons use')) {
  const plant = document.querySelector('#snapdragon').cloneNode(true);
  plant.removeAttribute('id');
  for (const name of ['transform', 'color']) plant.setAttribute(name, stem.getAttribute(name));
  stem.replaceWith(plant);
  plant.querySelectorAll('use').forEach((node, order) => blooms.push({ node, order, base: node.getAttribute('transform'), open: -1 }));
}
function setBloom(progress) {
  for (const bloom of blooms) {
    const t = clamp((progress * (BLOOMS_PER_STEM + 1.5) - bloom.order) / 2.5);
    const open = 1 - (1 - t) ** 3;
    if (open === bloom.open) continue;
    bloom.open = open;
    bloom.node.setAttribute('transform', `${bloom.base} scale(${open.toFixed(3)})`);
  }
}
setBloom(0);
function stopTyping() { clearTimeout(typingTimer); cursor.classList.remove('is-visible'); }
function isFollowing() { return messageArea.scrollHeight - messageArea.scrollTop - messageArea.clientHeight < 60; }
function finishTyping() {
  const following = isFollowing() && !motion.matches;
  stopTyping();
  setBloom(1);
  moreButton.hidden = false;
  if (following) messageArea.scrollTop = messageArea.scrollHeight;
}
function showInvite(visible) {
  typedMessage.hidden = visible;
  moreButton.hidden = visible;
  invite.hidden = !visible;
  messageArea.classList.toggle('is-invite', visible);
  messageArea.scrollTop = visible ? 0 : messageArea.scrollHeight;
  (visible ? inviteTitle : moreButton).focus({preventScroll:true});
}
function resetLetter() {
  typedText.textContent = '';
  typedMessage.hidden = false;
  moreButton.hidden = true;
  invite.hidden = true;
  messageArea.classList.remove('is-invite');
  acceptButton.hidden = false;
  accepted.textContent = '';
}
function acceptInvite() {
  acceptButton.hidden = true;
  accepted.textContent = 'Entonces es una cita. Dime qué día y ahí estaré.';
  backButton.focus({preventScroll:true});
}
let muted = false;
function toggleMusic() {
  muted = !muted;
  musicToggle.classList.toggle('is-muted', muted);
  musicToggle.setAttribute('aria-label', muted ? 'Activar la música' : 'Silenciar la música');
  if (muted) musicBox.pause(); else musicBox.play();
}
function typeMessage() {
  stopTyping();
  typedText.textContent = '';
  typedMessage.classList.toggle('is-long', CONFIG.message.length > 110);
  setBloom(CONFIG.message ? 0 : 1);
  if (!CONFIG.message) return;
  if (motion.matches) { typedText.textContent = CONFIG.message; finishTyping(); return; }
  cursor.classList.add('is-visible');
  let index = 0;
  function write() {
    // Sigue el texto mientras se escribe, salvo que ella haya subido a releer.
    const following = isFollowing();
    typedText.textContent = CONFIG.message.slice(0, ++index);
    setBloom(index / CONFIG.message.length);
    if (following) messageArea.scrollTop = messageArea.scrollHeight;
    if (index < CONFIG.message.length) typingTimer = setTimeout(write, CONFIG.message[index-1] === ' ' ? CONFIG.typingSpeed*.55 : CONFIG.typingSpeed);
    else typingTimer = setTimeout(finishTyping, 850);
  }
  write();
}
async function openEnvelope() {
  if (state !== 'closed') return;
  state = 'opening'; app.classList.add('is-open'); envelopeButton.disabled = true;
  musicToggle.hidden = false;
  if (!muted) musicBox.play();
  await play(1);
  app.classList.add('is-reading'); letterDialog.inert = false; state = 'reading';
  typeMessage(); closeLetter.focus({preventScroll:true});
}
async function closeFullLetter() {
  if (state !== 'reading') return;
  state = 'closing'; stopTyping(); letterDialog.inert = true;
  app.classList.remove('is-reading'); resetLetter(); musicToggle.hidden = true; musicBox.pause();
  await play(0);
  setBloom(0);
  state = 'closed'; app.classList.remove('is-open'); envelopeButton.disabled = false; envelopeButton.focus({preventScroll:true});
}
envelopeButton.addEventListener('click', openEnvelope);
closeLetter.addEventListener('click', closeFullLetter);
moreButton.addEventListener('click', () => showInvite(true));
backButton.addEventListener('click', () => showInvite(false));
acceptButton.addEventListener('click', acceptInvite);
musicToggle.addEventListener('click', toggleMusic);
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeFullLetter(); });
createSnow();
