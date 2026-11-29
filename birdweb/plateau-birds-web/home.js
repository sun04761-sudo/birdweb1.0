import {getBird, thumbPath} from './data.js';
import {startOpening} from './opening.js';

const home = document.querySelector('#home');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let stopOpening;
let paused = reduceMotion.matches;
const columns = [];
const streams = [
  ['hoopoe','magpie','eagle','tibetan-serin','falcon','brown-breasted-woodpecker','crane','cuckoo','wallcreeper','brown-headed-gull','rosefinch','soaring'],
  ['wallcreeper','cuckoo','rosefinch','brown-headed-gull','magpie','hoopoe','crane','tibetan-serin','soaring','brown-breasted-woodpecker','eagle','falcon'],
  ['falcon','brown-headed-gull','eagle','cuckoo','wallcreeper','tibetan-serin','soaring','hoopoe','rosefinch','brown-breasted-woodpecker','crane','magpie']
];

function syncPlayback() {
  for (const col of columns) {
    const stop = paused || home.inert || document.hidden || col.hovered || col.element.contains(document.activeElement);
    if (col.stop === stop) continue;
    col.stop = stop;
    cancelAnimationFrame(col.ramp);
    if (paused || home.inert || document.hidden) {
      col.animation.pause();
      continue;
    }
    if (reduceMotion.matches) {
      col.animation.updatePlaybackRate(1);
      if (stop) col.animation.pause(); else col.animation.play();
      continue;
    }
    const startRate = col.animation.playState === 'paused' ? 0 : col.animation.playbackRate;
    const endRate = stop ? 0 : 1;
    const since = performance.now();
    col.animation.play();
    const easeSpeed = now => {
      const t = Math.min(1,(now-since)/180);
      col.animation.updatePlaybackRate(startRate + (endRate-startRate)*t);
      if (t < 1) col.ramp = requestAnimationFrame(easeSpeed);
      else if (stop) col.animation.pause();
    };
    col.ramp = requestAnimationFrame(easeSpeed);
  }
  const button = document.querySelector('#stream-toggle');
  button.setAttribute('aria-pressed', String(paused));
  button.firstElementChild.textContent = paused ? '▷' : 'Ⅱ';
  button.lastElementChild.textContent = paused ? '继续影流' : '暂停影流';
  document.body.classList.toggle('page-idle', document.hidden);
}

function buildStreams() {
  const root = document.querySelector('#photo-streams');
  for (const [index, ids] of streams.entries()) {
    const element = document.createElement('div');
    element.className = 'film-column';
    const group = document.createElement('div');
    group.className = 'film-group';
    for (const [position, id] of ids.entries()) {
      const bird = getBird(id);
      const button = document.createElement('button');
      button.className = 'film-photo film-' + id;
      button.dataset.openBird = id;
      button.setAttribute('aria-label', '查看' + bird.name + (bird.pending ? '，具体种待确认' : ''));
      button.tabIndex = -1;
      button.innerHTML = '<img alt="" decoding="async" loading="' + (position < 4 ? 'eager' : 'lazy') + '" src="' + thumbPath(bird) + '"><span class="film-tag">' + bird.name + ' · 查看 ↗</span>';
      group.append(button);
    }
    const track = document.createElement('div');
    track.className = 'film-track';
    track.append(group, group.cloneNode(true));
    element.append(track);
    root.append(element);
    const duration = [113000, 128000, 106000][index];
    const frames = [{transform:'translateY(0%)'}, {transform:'translateY(-50%)'}];
    const animation = track.animate(index === 1 ? frames.reverse() : frames, {duration, iterations:Infinity});
    animation.currentTime = [2200, duration - 8400, 6200][index];
    const col = {element, animation, hovered:false};
    columns.push(col);
    element.addEventListener('pointerenter', e => { col.hovered = e.pointerType === 'mouse'; syncPlayback(); });
    element.addEventListener('pointerleave', () => { col.hovered = false; syncPlayback(); });
    element.addEventListener('focusin', syncPlayback);
    element.addEventListener('focusout', () => requestAnimationFrame(syncPlayback));
    const visible = new IntersectionObserver(entries => {
      for (const item of entries) item.target.tabIndex = item.intersectionRatio >= .25 ? 0 : -1;
    }, {root:element, threshold:[0,.25]});
    track.querySelectorAll('button').forEach(button => visible.observe(button));
  }
}

export function setHomeVisible(show) {
  home.classList.toggle('away', !show);
  home.inert = !show;
  syncPlayback();
}

export function finishOpening() { stopOpening?.(); }

function playOpening(manual = false) {
  if (home.inert || stopOpening) return;
  home.scrollTop = 0;
  stopOpening = startOpening(home, {
    manual,
    reduced:reduceMotion.matches,
    onFinish:() => { stopOpening = null; }
  });
}

export function setupHome() {
  const name = window.PLATEAU_CONFIG.brandName;
  document.querySelector('#brand-name').textContent = name;
  document.title = name;
  document.querySelector('.brand').setAttribute('aria-label',name + '，返回首页');
  buildStreams();
  syncPlayback();
  document.querySelector('#stream-toggle').onclick = () => { paused = !paused; syncPlayback(); };
  document.querySelector('#replay-opening').onclick = () => playOpening(true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishOpening(); syncPlayback(); });
  reduceMotion.addEventListener('change', () => { paused = reduceMotion.matches; if (paused) finishOpening(); syncPlayback(); });
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const target = e.target.closest('button,select,summary,.input-wrap,.chat-form');
    if (!target) return;
    const rect = target.getBoundingClientRect();
    target.style.setProperty('--shine-x', (e.clientX - rect.left) + 'px');
    target.style.setProperty('--shine-y', (e.clientY - rect.top) + 'px');
  }, {passive:true});
  let seen = false;
  try { seen = !!sessionStorage.getItem('ling-home-opening'); sessionStorage.setItem('ling-home-opening','1'); } catch {}
  if (!seen && !reduceMotion.matches && !document.hidden) playOpening();
}


