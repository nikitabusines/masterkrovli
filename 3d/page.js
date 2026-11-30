const story = document.querySelector('.story');
const stage = document.querySelector('#stage');
const frame = document.querySelector('.frame');
const chapter = document.querySelector('#chapter');
const description = document.querySelector('#scene-description');
const views = [...document.querySelectorAll('[data-view]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const poster = document.querySelector('.poster img');
let progress = -1;
let lastChapter = '';
let scheduled = 0;

function setProgress(value) {
  value = Math.max(0, Math.min(1, value));
  if (Math.abs(value - progress) < .0002) return;
  progress = value;
  stage.dataset.progress = value.toFixed(4);
  frame.style.setProperty('--progress', String(value));
  window.dispatchEvent(new CustomEvent('roof-view', { detail: value }));
  const layers = value >= .52;
  const name = layers ? 'layers' : 'assembled';
  if (name === lastChapter) return;
  lastChapter = name;
  chapter.textContent = layers ? 'Конструкция / разрез' : 'Конструкция / общий вид';
  description.textContent = layers
    ? 'Верхний слой — фальцевые листы. Под ними видны настил и деревянные фермы, которые держат форму скатов.'
    : 'Металл, дерево и точная геометрия скатов. Рассмотрите модель крыши снаружи и изнутри.';
  document.querySelector('#fraction').textContent = layers ? '02 / 02' : '01 / 02';
  views.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === name)));
  const newSrc = 'media/' + name + '.webp';
  if (poster.getAttribute('src') !== newSrc) poster.src = newSrc;
  if (!reduced.matches && chapter.animate) {
    [chapter, description].forEach(el => el.animate(
      [{ opacity: .25, transform: 'translateY(7px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 320, easing: 'ease-out' }
    ));
  }
}
function fromScroll() {
  scheduled = 0;
  if (reduced.matches) return;
  const distance = story.offsetHeight - frame.offsetHeight;
  if (distance > 0) setProgress(-story.getBoundingClientRect().top / distance);
}
function update() {
  if (!scheduled) scheduled = requestAnimationFrame(fromScroll);
}
function motionMode() {
  document.querySelector('#gesture').textContent = reduced.matches
    ? 'Выберите вид модели' : 'Прокрутите, чтобы разобрать модель';
  if (reduced.matches) setProgress(progress >= .52 ? 1 : 0);
  else fromScroll();
}
views.forEach(button => button.addEventListener('click', () => {
  const value = button.dataset.view === 'layers' ? 1 : 0;
  setProgress(value);
  if (!reduced.matches) {
    const start = story.getBoundingClientRect().top + scrollY;
    scrollTo(0, start + value * (story.offsetHeight - frame.offsetHeight));
  }
}));
addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
reduced.addEventListener('change', motionMode);
motionMode();

const filters = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('.project')];
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  cards.forEach(card => { card.hidden = button.dataset.filter !== 'all' && card.dataset.kind !== button.dataset.filter; });
}));
const viewer = document.querySelector('#lightbox');
cards.forEach(card => card.addEventListener('click', () => {
  const photo = card.querySelector('img');
  const expanded = viewer.querySelector('img');
  expanded.src = photo.src;
  expanded.alt = photo.alt;
  viewer.querySelector('p').textContent = photo.alt;
  viewer.showModal();
}));
viewer.querySelector('button').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  const box = viewer.getBoundingClientRect();
  if (event.target === viewer && (event.clientX < box.left || event.clientX > box.right ||
    event.clientY < box.top || event.clientY > box.bottom)) viewer.close();
});
