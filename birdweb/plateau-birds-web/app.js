import { setupHome, finishOpening, setHomeVisible } from './home.js';
import { birds, imagePath, thumbPath, getBird, questions, exampleAnswer } from './data.js';
import { getRecognitionStatus, recognize, ask, ServiceUnavailable } from './services.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const scene = $('#scene');
const workspace = $('#workspace');
const state = { index: 0, view: 'home', returnView: 'home', hotspot: 0, search: '', filter: '', compare: ['eagle', 'falcon'], chatBird: null };
let cleanupView = () => {};
const trail = [];
const viewLabels = { home: '首页', explore: '探索空间', detail: '物种观察', compare: '鸟类对比', search: '物种搜索', upload: '上传识鸟', chat: '鸟类问答', tech: '技术解读' };
let toastTimer;
let chatMessages = [];
let chatHistoryContext = null;
let uploadFile = null;
let uploadURL = null;
let uploadSample = null;
let uploadResult = null;
let uploadError = '';
let uploadStage = 0;
let uploadBusy = false;
let uploadProgressMessage = '';
let recognitionStatus = null;
let selectedDetection = 0;
let uploadGeneration = 0;
let uploadController;
let zoom = 1;
let pan = { x: 0, y: 0 };

const currentBird = () => birds[state.index];
const pendingBadge = bird => bird.pending ? '<span class="pending-tag">物种待确认</span>' : '';
const toolbar = title => `<div class="workspace-toolbar"><button class="back-button" data-action="back">← 返回${viewLabels[trail.at(-1)?.view || 'home']}</button><span class="workspace-label">${title}</span></div>`;

function announce(text) { $('#status').textContent = text; }
function toast(message) {
  clearTimeout(toastTimer);
  const element = $('#toast');
  element.textContent = message;
  element.hidden = false;
  toastTimer = setTimeout(() => { element.hidden = true; }, 3500);
}

function dismissIntro() { $('#gesture-hint').classList.add('hint-dismissed'); }

function buildScene() {
  scene.innerHTML = birds.map(bird => `<button class="photo-object ${bird.height > bird.width ? 'portrait' : ''}" data-bird="${bird.id}" aria-label="${bird.name}"><img src="${thumbPath(bird)}" alt="${bird.name}的用户提供照片" draggable="false" decoding="async"><span class="object-label">${bird.name}<span aria-hidden="true">↗</span></span></button>`).join('');
  $('#scene-dots').innerHTML = birds.map((bird, index) => `<button data-index="${index}" aria-label="浏览${bird.name}" aria-current="false"></button>`).join('');
  $('#position-total').textContent = String(birds.length).padStart(2, '0');
  renderScene();
}

function renderScene(dragOffset = 0) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const mobile = width <= 760;
  const positions = mobile
    ? { '-2': [-.44, -.12, -720, -14, .55, .12], '-1': [-.53, .11, -330, 24, .72, .4], 0: [0, 0, 0, -2, 1, 1], 1: [.53, -.13, -380, -24, .7, .4], 2: [.35, .18, -800, 15, .52, .12] }
    : { '-2': [-.25, -.21, -1000, 18, .45, .12], '-1': [-.49, .24, -350, 22, .55, .42], 0: [0, 0, 0, -3, 1, 1], 1: [.39, -.12, -410, -25, .75, .5], 2: [.32, .21, -1050, -12, .6, .17] };
  $$('.photo-object').forEach((element, index) => {
    let delta = (index - state.index + birds.length) % birds.length;
    if (delta > birds.length / 2) delta -= birds.length;
    element.hidden = Math.abs(delta) > 2;
    if (element.hidden) { element.tabIndex = -1; return; }
    const [x, y, z, rotate, scale, opacity] = positions[delta];
    element.style.transform = `translate(-50%,-50%) translate3d(${x * width + dragOffset * .35}px,${y * height}px,${z}px) rotateY(${rotate + dragOffset * .014}deg) scale(${scale})`;
    element.style.opacity = opacity;
    element.style.filter = delta ? `blur(${Math.abs(delta) === 2 ? 2 : .35}px) saturate(.65)` : 'none';
    element.style.zIndex = String(10 - Math.abs(delta));
    element.classList.toggle('current', delta === 0);
    element.tabIndex = delta === 0 ? 0 : -1;
    element.setAttribute('aria-label', `${birds[index].name}，${delta === 0 ? '点击走近观察' : '点击移到前景'}`);
    const source = Math.abs(delta) <= 1 ? imagePath(birds[index]) : thumbPath(birds[index]);
    if ($('img', element).getAttribute('src') !== source) $('img', element).src = source;
  });
  const bird = currentBird();
  $('#bird-name').textContent = bird.name;
  $('#bird-latin').textContent = bird.latin && !bird.latin.includes('待确认') ? bird.latin : '';
  $('#habitat-label').textContent = bird.habitat;
  $('#position-number').textContent = String(state.index + 1).padStart(2, '0');
  $$('#scene-dots button').forEach((element, index) => element.setAttribute('aria-current', String(index === state.index)));
}

function selectBird(index) {
  dismissIntro();
  const focusInScene = scene.contains(document.activeElement);
  state.index = (index + birds.length) % birds.length;
  renderScene();
  if (focusInScene) $('.photo-object.current', scene).focus({ preventScroll: true });
  announce(`当前物种，${currentBird().name}`);
}

function navigate(view, options = {}) {
  finishOpening();
  if (view === state.view && view === 'home') return;
  if (view === 'home') trail.length = 0;
  else if (!options.back && state.view !== view) trail.push({ view: state.view, index: options.previousIndex ?? state.index, bird: state.chatBird, focus: document.activeElement });
  cleanupView();
  cleanupView = () => {};
  uploadGeneration++;
  uploadController?.abort();
  uploadBusy = false;
  setHomeVisible(view === 'home');
  state.view = view;
  $('#explore').hidden = view !== 'explore';
  workspace.hidden = view === 'explore' || view === 'home';
  $('.skip-link').href = view === 'home' ? '#home-title' : view === 'explore' ? '#scene' : '#workspace';
  $$('.app-header nav button').forEach(button => {
    if (button.dataset.action === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (view === 'home') {
    workspace.replaceChildren();
    (options.focus?.isConnected && options.focus.offsetWidth ? options.focus : $('#home-title')).focus({preventScroll:true});
    return;
  }
  if (view === 'explore') {
    if (!scene.children.length) buildScene(); else renderScene();
    workspace.innerHTML = '';
    (options.focus?.isConnected && options.focus.offsetWidth ? options.focus : scene).focus({ preventScroll: true });
    return;
  }
  workspace.dataset.view = view;
  if (view === 'detail') renderDetail();
  if (view === 'search') renderSearch();
  if (view === 'compare') renderCompare();
  if (view === 'upload') renderUpload();
  if (view === 'chat') renderChat(options.bird ?? null);
  if (view === 'tech') renderTech();
  requestAnimationFrame(() => {
    const target = $(view === 'search' ? '#species-search' : '.back-button', workspace);
    target?.focus({ preventScroll: true });
  });
}

function goBack() {
  const prior = trail.pop();
  if (prior) state.index = prior.index;
  navigate(prior?.view || 'home', {back: true, focus: prior?.focus, bird: prior?.bird});
}

function renderDetail() {
  const bird = currentBird();
  state.hotspot = 0;
  workspace.innerHTML = `${toolbar('物种观察')}<div class="work-grid"><div class="detail-visual"><div class="annotated-image"><img src="${imagePath(bird)}" alt="${bird.name}原始构图照片"><div class="hotspots">${bird.hotspots.map((point, i) => `<button class="hotspot" style="--x:${point.x};--y:${point.y}" data-hotspot="${i}" aria-label="观察${point.title}" aria-pressed="${i === 0}">${i + 1}</button>`).join('')}</div></div><p class="visual-footnote">${bird.hotspots.length ? '点击标记，观察真实羽毛与形态细节' : '暂无人工标注热点'}</p></div><article class="reading-panel"><p class="eyebrow">${bird.habitat}</p><h1 class="species-heading ${bird.name.length > 4 ? 'long' : ''}">${bird.name}</h1><p class="latin" ${bird.pending && (!bird.latin || bird.latin.includes('待确认')) ? 'hidden' : ''}>${bird.latin}</p><p class="species-intro">${bird.intro}</p>${bird.hotspots.length ? `<div class="feature-tabs" role="group" aria-label="特征观察">${bird.hotspots.map((point, i) => `<button data-hotspot="${i}" class="${i === 0 ? 'active' : ''}" aria-pressed="${i === 0}">${point.title}</button>`).join('')}</div><div class="magnify" role="img" aria-label="局部放大图"><img src="${imagePath(bird)}" alt=""></div><p id="feature-explanation" class="feature-explanation" aria-live="polite"></p>` : ''}<section class="info-block"><h3>主要辨识特征</h3><ul>${bird.features.map(item => `<li>${item}</li>`).join('')}</ul></section><section class="info-block"><h3>栖息环境</h3><p>${bird.environment}</p></section><section class="info-block"><h3>相似物种</h3><p>${bird.similar}</p></section><p class="panel-note">照片由你提供，拍摄地点与时间未提供。物种说明为整理内容，识别结果需结合原始记录与专业核实。</p><div class="action-row detail-actions"><button class="secondary-button" data-action="compare">对比鸟类 <span aria-hidden="true">⇄</span></button><button class="primary-button" data-action="ask-bird">问问这只鸟 <span aria-hidden="true">↗</span></button></div></article></div>`;
  const visual = $('.detail-visual', workspace);
  const frame = $('.annotated-image', workspace);
  const fit = () => {
    const available = { width: visual.clientWidth, height: Math.max(0, visual.clientHeight - (window.innerWidth <= 760 ? 40 : 80)) };
    const scale = Math.min(available.width / bird.width, available.height / bird.height);
    frame.style.width = `${bird.width * scale}px`;
    frame.style.height = `${bird.height * scale}px`;
    if (bird.hotspots.length) showHotspot(state.hotspot);
  };
  const observer = new ResizeObserver(fit);
  observer.observe(visual);
  if (bird.hotspots.length) observer.observe($('.magnify', workspace));
  cleanupView = () => observer.disconnect();
  fit();
}

function showHotspot(index) {
  const bird = currentBird();
  const point = bird.hotspots[index];
  if (!point || state.view !== 'detail') return;
  state.hotspot = index;
  $$('[data-hotspot]', workspace).forEach(element => {
    const selected = Number(element.dataset.hotspot) === index;
    element.setAttribute('aria-pressed', String(selected));
    element.classList.toggle('active', selected);
  });
  $('#feature-explanation').textContent = point.text;
  const crop = $('.magnify');
  crop.setAttribute('aria-label', `${bird.name}，${point.title}局部放大`);
  const image = $('img', crop);
  const cropWidth = bird.width * .25;
  const cropHeight = cropWidth * crop.clientHeight / Math.max(1, crop.clientWidth);
  const sourceX = clamp(point.x * bird.width - cropWidth / 2, 0, bird.width - cropWidth);
  const sourceY = clamp(point.y * bird.height - cropHeight / 2, 0, Math.max(0, bird.height - cropHeight));
  const scale = crop.clientWidth / cropWidth;
  image.style.width = `${bird.width * scale}px`;
  image.style.height = `${bird.height * scale}px`;
  image.style.left = `${-sourceX * scale}px`;
  image.style.top = `${-sourceY * scale}px`;
}

function renderSearch() {
  workspace.innerHTML = `${toolbar('物种图鉴')}<div class="search-heading"><div><p class="eyebrow">从名字，找到相遇</p><h1 class="heading-3" style="margin-top:12px">寻找一只鸟</h1></div><div class="search-tools"><label class="input-wrap"><span aria-hidden="true">⌕</span><input id="species-search" type="search" placeholder="中文名称或学名" aria-label="搜索物种名称" value="${escapeHTML(state.search)}"></label><select id="habitat-filter" aria-label="按鸟类类型筛选"><option value="">全部类型</option>${[...new Set(birds.map(bird => bird.group))].map(group => `<option ${state.filter === group ? 'selected' : ''}>${group}</option>`).join('')}</select></div></div><p id="search-summary" class="search-summary" role="status"></p><div class="search-results" id="search-results"></div>`;
  updateSearch();
  $('#species-search').addEventListener('input', event => { state.search = event.target.value; updateSearch(); });
  $('#habitat-filter').addEventListener('change', event => { state.filter = event.target.value; updateSearch(); });
}

function updateSearch() {
  const term = state.search.trim().toLocaleLowerCase();
  const results = birds.filter(bird => (!state.filter || bird.group === state.filter) && `${bird.name} ${bird.latin} ${bird.id === 'falcon' ? '猎隼' : ''} ${bird.id === 'rosefinch' ? '大朱雀' : ''}`.toLocaleLowerCase().includes(term));
  $('#search-summary').textContent = `${results.length} 份照片记录`;
  $('#search-results').innerHTML = results.length ? results.map(bird => `<button class="species-result" data-open-bird="${bird.id}"><div class="result-image"><img loading="lazy" decoding="async" src="${thumbPath(bird)}" alt="${bird.name}照片"></div><h3>${bird.name}</h3><div class="result-meta">${bird.latin && !bird.latin.includes('待确认') ? `<span>${bird.latin}</span>` : ''}${bird.pending ? '' : `<span>${bird.habitat} ↗</span>`}</div></button>`).join('') : '<div class="empty-message"><h3>还没有找到这只鸟</h3><p>试试“金雕”“黑颈鹤”，或清除类型筛选。</p><button class="text-action" data-action="reset-search">清除搜索与筛选 ↗</button></div>';
}

function renderCompare() {
  workspace.innerHTML = `${toolbar('形态对照', state.returnView)}<div class="compare-grid">${state.compare.map((id, column) => {
    const bird = getBird(id);
    const options = birds.filter(candidate => candidate.id !== state.compare[1 - column]);
    return `<article class="compare-column"><label class="sr-only" for="compare-${column}">选择${column === 0 ? '左侧' : '右侧'}鸟类</label><select id="compare-${column}" data-compare-column="${column}">${options.map(candidate => `<option value="${candidate.id}" ${id === candidate.id ? 'selected' : ''}>${candidate.name}</option>`).join('')}</select><div class="compare-image"><img src="${imagePath(bird)}" alt="${bird.name}，形态对照"></div><p class="latin" ${bird.pending && (!bird.latin || bird.latin.includes('待确认')) ? 'hidden' : ''}>${bird.latin && !bird.latin.includes('待确认') ? bird.latin : ''}</p>${[['beak', '喙形'], ['plumage', '羽色'], ['body', '体态'], ['habitat', '环境']].map(([key, name]) => `<div class="trait-row"><span>${name}</span><span>${bird.traits[key]}</span></div>`).join('')}<button class="text-action" data-open-bird="${bird.id}">单独观察 <span aria-hidden="true">↗</span></button></article>`;
  }).join('')}</div><p class="compare-note">照片分别保留原构图，显示比例不代表真实体型比例。比较以照片中可见形态为准。</p>`;
  $$('[data-compare-column]').forEach(select => select.addEventListener('change', event => {
    const column = Number(event.target.dataset.compareColumn);
    state.compare[column] = event.target.value;
    renderCompare();
    $(`#compare-${column}`).focus();
  }));
}

function renderUpload() {
  cleanupView();
  cleanupView = () => {};
  workspace.innerHTML = `${toolbar('影像识鸟')}<div class="work-grid upload-grid"><div class="upload-left"><div class="image-workarea ${uploadURL ? 'has-image' : ''}" id="drop-zone" aria-label="拖放鸟类照片，或点击选择图片"><div class="upload-empty" ${uploadURL ? 'hidden' : ''}><span class="upload-symbol" aria-hidden="true">↥</span><h2>让一张照片，开启观察</h2><p>拖入鸟类照片，或从设备中选择<br>支持 JPEG、PNG、WebP · 最大 20 MB</p><button class="primary-button" data-action="pick-file">选择照片 ↗</button></div><div class="upload-image-wrap" id="upload-image-wrap" ${uploadURL ? '' : 'hidden'}><div class="upload-image-surface" id="upload-image-surface"><img id="upload-preview" class="upload-preview" src="${uploadURL ? escapeHTML(uploadURL) : ''}" alt="已选择的鸟类照片"><div id="detection-layer" class="detection-layer"></div></div></div><span class="sample-image-label" ${uploadSample ? '' : 'hidden'}>示例照片 · ${uploadSample ? getBird(uploadSample).name : ''}</span></div><div class="upload-controls"><div class="zoom-controls"><button class="small-button" data-action="zoom-out" aria-label="缩小图片" ${uploadURL ? '' : 'disabled'}>−</button><span id="zoom-value" class="zoom-value">${Math.round(zoom * 100)}%</span><button class="small-button" data-action="zoom-in" aria-label="放大图片" ${uploadURL ? '' : 'disabled'}>+</button><button class="small-button" data-action="reset-image" ${uploadURL ? '' : 'disabled'}>恢复</button></div><div class="upload-file-actions"><button class="text-action" data-action="pick-file">${uploadURL ? '重新上传' : '上传照片'} ↥</button>${uploadURL ? '<button class="text-action" data-action="clear-upload">清空照片</button>' : ''}</div></div><div class="sample-strip"><span>体验示例识别</span>${birds.slice(0, 3).map(bird => `<button class="sample-button" data-sample="${bird.id}" aria-pressed="${uploadSample === bird.id}"><img src="${thumbPath(bird)}" alt="">${bird.name}</button>`).join('')}</div><input id="image-input" type="file" accept="image/jpeg,image/png,image/webp" hidden></div><article class="reading-panel"><p class="eyebrow">从影像，读懂特征</p><h1 class="heading-5" style="margin-top:12px">观察与识别</h1><div id="upload-output"></div></article></div>`;
  renderUploadOutput();
  fitUploadSurface();
  const imageObserver = new ResizeObserver(fitUploadSurface);
  imageObserver.observe($('#upload-image-wrap'));
  cleanupView = () => imageObserver.disconnect();
  refreshRecognitionStatus();
  applyImageTransform();
  const input = $('#image-input');
  $('#upload-preview')?.addEventListener('load', fitUploadSurface, { once: true });
  input.addEventListener('change', event => { if (event.target.files[0]) handleFile(event.target.files[0]); });
  const zone = $('#drop-zone');
  for (const type of ['dragenter', 'dragover']) zone.addEventListener(type, event => { event.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', event => { if (!zone.contains(event.relatedTarget)) zone.classList.remove('dragover'); });
  zone.addEventListener('drop', event => {
    event.preventDefault(); zone.classList.remove('dragover');
    const file = event.dataTransfer.files[0];
    if (file) handleFile(file);
    else toast('请拖入本机的 JPEG、PNG 或 WebP 图片文件。');
  });
  bindImagePan(zone);
}

function renderUploadOutput() {
  const root = $('#upload-output');
  if (!root) return;
  const configured = !!window.PLATEAU_CONFIG?.recognitionEndpoint;
  const stages = uploadSample
    ? ['示例图片读取', '示例分类流程', '示例特征说明', '示例结果展示']
    : ['图片读取', '鸟体定位与部位分析', '物种分类', '结果展示'];
  const statusMessage = uploadSample
    ? '此处播放的是预设示例，不会调用模型。'
    : !uploadURL
      ? '上传照片后可调用本机视觉服务进行识别。'
      : !recognitionStatus
        ? '正在检查本机视觉服务状态。'
        : !recognitionStatus.dependenciesReady
          ? '视觉运行依赖未就绪，照片仍可在此预览。'
          : !recognitionStatus.speciesModel?.ready && recognitionStatus.partModel?.downloadOnFirstUse
            ? '物种分类权重尚未配置。部位模型将在首次识别时下载。'
            : !recognitionStatus.speciesModel?.ready
              ? '物种分类权重尚未配置。可用的部位分析仍会单独运行。'
              : '照片已读取，可以开始识别。';
  const canRecognize = uploadFile && !uploadSample && recognitionStatus?.dependenciesReady;
  root.innerHTML = `<div class="upload-status-row"><span class="mode-tag">${uploadSample ? '示例识别 · 预设结果' : recognitionStatus?.dependenciesReady ? recognitionStatus.speciesModel?.ready ? '本机视觉服务就绪' : '视觉服务部分可用' : configured ? '正在检查视觉服务' : '视觉服务未接入'}</span>${recognitionStatus?.partModel?.downloadOnFirstUse && recognitionStatus.dependenciesReady ? '<span class="model-note">OWL‑ViT 首次识别需下载模型</span>' : ''}</div><ol class="stage-list">${stages.map((title, index) => `<li class="${index < uploadStage ? 'done' : index === uploadStage - 1 && uploadBusy ? 'active' : ''}"><span>${index < uploadStage ? '✓' : index + 1}</span><span>${title}</span></li>`).join('')}</ol>${uploadBusy && uploadProgressMessage ? `<p class="recognition-progress" role="status">${escapeHTML(uploadProgressMessage)}</p>` : ''}${uploadError ? `<p class="error-text" role="alert">${escapeHTML(uploadError)}</p>` : ''}${uploadResult ? renderRecognition(uploadResult) : uploadBusy ? '<div class="loading-line"></div><div class="loading-line short"></div>' : `<div class="service-notice">${statusMessage}</div>`}${uploadSample && !uploadBusy && !uploadResult ? '<div class="action-row"><button class="primary-button" data-action="sample-again">重播示例 ↗</button></div>' : ''}${canRecognize ? `<div class="action-row"><button class="primary-button" data-action="recognize-upload" ${uploadBusy ? 'disabled' : ''}>${uploadBusy ? '识别中…' : uploadResult || uploadError ? '重新识别 ↗' : '开始识别 ↗'}</button></div>` : ''}${uploadURL && uploadBusy ? '<div class="action-row"><button class="secondary-button" data-action="cancel-recognition">取消本次识别</button></div>' : ''}<p class="panel-note">${uploadSample ? '示例结果由人工整理，未调用识别模型。' : '分类分数仅表示模型对候选类别的输出。部位分析分数来自部位检测模型，两者含义不同。'}</p>`;
  renderDetectionOverlay();
}

function renderRecognition(result) {
  if (result.sampleId) {
    const bird = getBird(result.sampleId);
    return `<div class="recognition-output"><p class="eyebrow">示例观察结果</p><h3>${escapeHTML(bird.name)}</h3><ul>${bird.features.map(feature => `<li>${escapeHTML(feature)}</li>`).join('')}</ul><p class="panel-note">示例内容未调用模型。</p><button class="secondary-button" data-action="sample-again">重播示例</button></div>`;
  }
  const species = result.species || {};
  const parts = result.partAnalysis || {};
  const candidates = Array.isArray(species.candidates) ? species.candidates : [];
  const detections = Array.isArray(parts.detections) ? parts.detections : [];
  const best = candidates[0];
  const speciesName = best?.name || best?.label;
  const atlasBird = speciesName && birds.find(candidate => candidate.name === speciesName);
  const speciesContent = species.status === 'succeeded'
    ? `<ol class="candidate-list">${candidates.map((candidate, index) => `<li><span><b>${String(index + 1).padStart(2, '0')}</b>${escapeHTML(candidate.name || candidate.label)}</span><span class="candidate-score">${Math.round(candidate.score * 100)}%</span></li>`).join('')}</ol>`
    : `<p class="result-note">${escapeHTML(species.error || '当前图片没有可显示的物种候选结果。')}</p>`;
  const selected = detections[selectedDetection];
  return `<div class="recognition-output"><section class="result-section"><div class="result-heading"><p class="eyebrow">物种候选</p><span class="model-name">${escapeHTML(species.model || '鸟类分类模型')}</span></div>${speciesContent}${atlasBird ? `<button class="text-action" data-open-bird="${atlasBird.id}">在图鉴中观察 ${escapeHTML(atlasBird.name)} ↗</button>` : ''}${species.status === 'succeeded' ? `<p class="panel-note">模型覆盖 ${Number(species.classCount) || 525} 个训练类别。候选分数是模型输出，未经过高原照片校准；类别以外的鸟也可能被排为近似候选。</p>${species.modelId ? `<p class="panel-note">模型来源 <a href="https://huggingface.co/${encodeURIComponent(species.modelId)}" target="_blank" rel="noreferrer">${escapeHTML(species.modelId)}</a> · ${escapeHTML(species.license || '许可证信息见模型说明')}</p>` : ''}` : ''}</section><section class="result-section"><div class="result-heading"><p class="eyebrow">部位检测与图像特征</p><span class="model-name">${escapeHTML(parts.model || 'owlvit')}</span></div>${detections.length ? `<div class="detection-list">${detections.map((detection, index) => `<button class="detection-row" data-detection="${index}" aria-pressed="${index === selectedDetection}"><span>${escapeHTML(detection.name)}</span>${typeof detection.score === 'number' ? `<span class="candidate-score">${Math.round(detection.score * 100)}%</span>` : ''}</button>`).join('')}</div><p class="feature-analysis">${escapeHTML(selected?.description || '选择一个检测区域查看图像特征统计。')}</p><p class="panel-note">检测框坐标对应原图像素，图像特征来自检测区域的颜色、形状与纹理统计。</p>` : `<p class="result-note">${escapeHTML(parts.message || parts.error || '部位检测没有返回框。')}</p>`}</section>${parts.status === 'failed' && species.status === 'succeeded' ? '<p class="partial-note">部位分析失败，物种分类结果已保留。</p>' : ''}</div>`;
}

function resetUploadTask() {
  uploadGeneration++;
  uploadController?.abort();
  uploadResult = null;
  uploadError = '';
  uploadStage = 0;
  uploadBusy = false;
  uploadProgressMessage = '';
  selectedDetection = 0;
  zoom = 1;
  pan = { x: 0, y: 0 };
}

function replaceUploadURL(url) {
  if (uploadURL?.startsWith('blob:')) URL.revokeObjectURL(uploadURL);
  uploadURL = url;
}

async function handleFile(file) {
  const supported = ['image/jpeg', 'image/png', 'image/webp'];
  if (!supported.includes(file.type)) { toast('图片格式不支持，请选择 JPEG、PNG 或 WebP 文件。'); return; }
  if (file.size > 20 * 1024 * 1024) { toast('照片超过 20 MB，请压缩后重新上传。'); return; }
  resetUploadTask();
  const generation = uploadGeneration;
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    if (generation !== uploadGeneration || state.view !== 'upload') { URL.revokeObjectURL(url); return; }
    if (!image.naturalWidth || image.naturalWidth * image.naturalHeight > 60000000) throw new Error('图片尺寸过大，请缩小至 6000 万像素以内。');
    replaceUploadURL(url);
    uploadFile = file;
    uploadSample = null;
    uploadStage = 1;
    renderUpload();
    fitUploadSurface();
    announce('图片已读取，可以缩放和拖动。');
  } catch (error) {
    URL.revokeObjectURL(url);
    if (generation === uploadGeneration && state.view === 'upload') {
      uploadError = error.message.startsWith('图片尺寸') ? error.message : '无法读取这张图片，请选择有效图片重新上传。';
      renderUploadOutput();
    }
  }
}

async function runSample(id) {
  resetUploadTask();
  const generation = uploadGeneration;
  const bird = getBird(id);
  uploadFile = null;
  uploadSample = id;
  uploadBusy = true;
  replaceUploadURL(imagePath(bird));
  renderUpload();
  // These timed stages are explicitly labeled as a prerecorded demonstration.
  for (let stage = 1; stage <= 4; stage++) {
    await new Promise(resolve => setTimeout(resolve, stage === 1 ? 180 : 450));
    if (generation !== uploadGeneration || state.view !== 'upload') return;
    uploadStage = stage;
    if (stage === 4) {
      uploadResult = { sampleId: bird.id, name: bird.name, scientificName: bird.latin, features: bird.features, similarSpecies: [bird.similar] };
      uploadBusy = false;
    }
    renderUploadOutput();
  }
  announce(`${bird.name}示例识别流程已完成，结果为预设内容。`);
}

async function runRecognition() {
  if (!uploadFile) return;
  const generation = ++uploadGeneration;
  uploadController?.abort();
  uploadController = new AbortController();
  uploadStage = 2;
  uploadBusy = true;
  uploadError = '';
  uploadProgressMessage = '正在上传照片并启动识别任务';
  renderUploadOutput();
  const button = $('[data-action="recognize-upload"]');
  if (button) { button.disabled = true; button.textContent = '识别中…'; }
  try {
    const result = await recognize(uploadFile, uploadController.signal, progress => {
      if (generation !== uploadGeneration || state.view !== 'upload') return;
      uploadProgressMessage = progress.stage || '正在分析照片';
      uploadStage = progress.step || (uploadProgressMessage.includes('部位') || uploadProgressMessage.includes('特征') ? 3 : 2);
      renderUploadOutput();
    });
    if (generation !== uploadGeneration || state.view !== 'upload') return;
    uploadResult = result;
    uploadStage = 4;
  } catch (error) {
    if (error.name === 'AbortError' || generation !== uploadGeneration) return;
    uploadStage = 2;
    uploadError = error.message;
  }
  if (generation === uploadGeneration && state.view === 'upload') {
    uploadBusy = false;
    uploadProgressMessage = '';
    renderUploadOutput();
  }
}

async function refreshRecognitionStatus() {
  try {
    recognitionStatus = await getRecognitionStatus();
  } catch (error) {
    recognitionStatus = { status: 'unavailable', dependenciesReady: false, message: error.message };
  }
  if (state.view === 'upload') renderUploadOutput();
}

function fitUploadSurface() {
  const wrap = $('#upload-image-wrap');
  const surface = $('#upload-image-surface');
  const image = $('#upload-preview');
  if (!wrap || !surface || !image?.naturalWidth || !wrap.clientWidth || !wrap.clientHeight) return;
  const scale = Math.min(wrap.clientWidth / image.naturalWidth, wrap.clientHeight / image.naturalHeight);
  surface.style.width = `${image.naturalWidth * scale}px`;
  surface.style.height = `${image.naturalHeight * scale}px`;
  renderDetectionOverlay();
}

function renderDetectionOverlay() {
  const layer = $('#detection-layer');
  const imageSize = uploadResult?.image;
  const detections = uploadResult?.partAnalysis?.detections;
  if (!layer || !imageSize?.width || !imageSize?.height || !Array.isArray(detections)) return;
  layer.innerHTML = detections.map((detection, index) => {
    const [x1, y1, x2, y2] = detection.box.map(Number);
    const left = clamp(x1 / imageSize.width, 0, 1) * 100;
    const top = clamp(y1 / imageSize.height, 0, 1) * 100;
    const width = clamp((x2 - x1) / imageSize.width, 0, 1) * 100;
    const height = clamp((y2 - y1) / imageSize.height, 0, 1) * 100;
    return `<button class="detected-part ${index === selectedDetection ? 'selected' : ''}" style="left:${left}%;top:${top}%;width:${width}%;height:${height}%" data-detection="${index}" aria-label="查看${escapeHTML(detection.name)}检测框" aria-pressed="${index === selectedDetection}"><span>${escapeHTML(detection.name)}</span></button>`;
  }).join('');
}

function applyImageTransform() {
  const surface = $('#upload-image-surface');
  if (surface) surface.style.transform = `translate(${pan.x}px,${pan.y}px) scale(${zoom})`;
  if ($('#zoom-value')) $('#zoom-value').textContent = `${Math.round(zoom * 100)}%`;
}

function changeZoom(amount) {
  if (!uploadURL) return;
  zoom = clamp(Math.round((zoom + amount) * 100) / 100, 1, 4);
  if (zoom === 1) pan = { x: 0, y: 0 };
  applyImageTransform();
}

function bindImagePan(zone) {
  const pointers = new Map();
  let drag = null;
  let pinch = null;
  zone.addEventListener('pointerdown', event => {
    if (!uploadURL || event.target.closest('button') || event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    zone.setPointerCapture(event.pointerId);
    zone.classList.add('panning');
    drag = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  });
  zone.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()];
      zoom = clamp(pinch.zoom * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, pinch.distance), 1, 4);
    } else if (drag) {
      const limitX = zone.clientWidth * zoom * .45;
      const limitY = zone.clientHeight * zoom * .45;
      pan = { x: clamp(drag.panX + event.clientX - drag.x, -limitX, limitX), y: clamp(drag.panY + event.clientY - drag.y, -limitY, limitY) };
    }
    applyImageTransform();
  });
  const end = event => {
    pointers.delete(event.pointerId);
    pinch = null;
    drag = null;
    zone.classList.remove('panning');
    if (pointers.size === 1) {
      const pointer = [...pointers.values()][0];
      drag = { x: pointer.x, y: pointer.y, panX: pan.x, panY: pan.y };
    }
    if (zoom === 1 && !pointers.size) {
      pan = { x: 0, y: 0 };
      applyImageTransform();
    }
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
}

function renderTech() {
  const bird = birds[0];
  const parts = ['喙','眼','头顶','颈','翼','胸','背','腹','腿','尾'];
  const workflows = {
    train: ['数据收集与核验','统一部位标注','人工审核','基础模型与迁移学习','评估与版本记录'],
    use: ['上传图片','图像识别','部位证据展示','相关资料检索','带来源的回答'],
    docs: ['资料整理','文本切分','元数据记录','检索索引']
  };
  workspace.innerHTML = `${toolbar('技术解读')}<div class="tech-page"><header class="tech-hero"><div><p class="eyebrow">研究路线 · 原理演示</p><h1>从一张照片，到一个有据可查的答案</h1><p>把数据、识别、证据和问答放进同一条可理解的链路。页面中的交互演示用于说明方法，当前项目没有接入训练模型或实时检索服务的部分会明确标注。</p></div></header><div class="tech-tabs" role="tablist" aria-label="技术章节"><button class="active" role="tab" aria-selected="true" data-tech-tab="overview">系统全貌</button><button role="tab" aria-selected="false" data-tech-tab="data">数据与标注</button><button role="tab" aria-selected="false" data-tech-tab="attention">识别与校准</button><button role="tab" aria-selected="false" data-tech-tab="evidence">证据与问答</button><button role="tab" aria-selected="false" data-tech-tab="validation">实验验证</button></div><section class="tech-panel" data-tech-panel="overview"><div class="tech-flow-grid"><article><div class="section-kicker">训练阶段</div><div class="flow-list" data-flow="train">${workflows.train.map((x,i)=>`<button data-flow-node="train-${i}" class="${i===0?'active':''}"><span>${String(i+1).padStart(2,'0')}</span>${x}</button>`).join('')}</div></article><article><div class="section-kicker">用户使用阶段</div><div class="flow-list" data-flow="use">${workflows.use.map((x,i)=>`<button data-flow-node="use-${i}" class="${i===0?'active':''}"><span>${String(i+1).padStart(2,'0')}</span>${x}</button>`).join('')}</div></article><article><div class="section-kicker">资料库准备</div><div class="flow-list compact" data-flow="docs">${workflows.docs.map((x,i)=>`<button data-flow-node="docs-${i}" class="${i===0?'active':''}"><span>${String(i+1).padStart(2,'0')}</span>${x}</button>`).join('')}</div></article></div><div class="tech-node-detail" id="flow-detail"><p class="eyebrow">流程步骤</p><h2>数据收集与核验</h2><dl class="flow-fields"><div><dt>输入</dt><dd>公开数据、本地高原影像、观测记录</dd></div><div><dt>处理方法</dt><dd>核对物种信息、来源及影像使用权限</dd></div><div><dt>输出</dt><dd>可追溯的候选影像与记录</dd></div><div><dt>当前状态</dt><dd>已整理前期数据，当前网站未接入该数据系统</dd></div></dl></div><details class="tech-details"><summary>展开系统边界</summary><p>训练阶段产生模型与版本记录，用户阶段调用已部署能力。资料库独立维护文本片段及其元数据。三条流程可互相提供证据，但人工审核不会在每次用户识鸟时重新执行。</p></details></section><section class="tech-panel" data-tech-panel="data" hidden><div class="tech-two-col"><div><div class="annotator-demo"><img src="${imagePath(bird)}" alt="${bird.name}标注流程示例"><div class="annotation-box candidate" data-box="candidate" role="button" tabindex="0" aria-label="拖动候选标注框，可用方向键微调"></div><div class="annotation-box reviewed" data-box="reviewed"></div></div><div class="annotation-controls"><div class="segmented"><button class="active" data-layer="candidate" aria-pressed="true">候选标注</button><button data-layer="reviewed" aria-pressed="false">审核后标注</button></div><p class="annotation-visible">当前示例可见区域：喙部轮廓 · 可拖动框进行人工修正</p><button class="text-action" data-action="reset-annotation">重置示例 ↺</button></div><p class="demo-caption">标注流程示例 · 框可拖动 · 不代表模型实时检测</p></div><article class="tech-copy"><p class="eyebrow">数据如何成为训练材料</p><h2>统一标签，保留可追溯的人工修正</h2><p>CUB-200 与 NABirds 可作为细粒度鸟类图像研究的数据来源参考，eBird 观测资料可用于了解观测记录与分布背景。当前页面未加载这些数据集。数据入库时应记录具体版本、来源和许可信息，便于核验与追溯。观测记录不是带标签训练照片，部位关键点不等于部位框，跨数据集需映射标签并人工复核。</p><ul><li>10 类部位：${parts.join('、')}</li><li>建议按拍摄序列去重，再划分训练、验证和测试集，减少数据泄漏</li><li>访问权限不自动等同于图片使用授权</li></ul><details class="tech-details"><summary>查看数据结构示意</summary><pre>{ image_id, species_label, part, bbox_norm, visibility, review_status, source }</pre></details></article></div></section><section class="tech-panel" data-tech-panel="attention" hidden><div class="attention-demo"><div class="attention-image"><img src="${imagePath(bird)}" alt="原理示意图片"><div class="attention-overlay"></div><div class="annotation-box reviewed"></div></div><div class="segmented"><button class="active" data-attention-layer="original" aria-pressed="true">原图</button><button data-attention-layer="box" aria-pressed="false">人工部位框</button><button data-attention-layer="heat" aria-pressed="false">模型关注区域</button></div><p class="demo-caption">原理示意 · 没有真实模型输出，关注区域不代表实际预测</p></div><article class="tech-copy"><p class="eyebrow">识别与校准</p><h2>让模型少依赖背景，多看可核验部位</h2><p>外形相近的鸟，区别可能藏在喙形、头部花纹或翅膀细节里。先利用已有视觉表征，再用经过核验的高原样本调整，并用独立测试集验证。</p><div class="formula">L = L<sub>cls</sub> + λL<sub>part</sub></div><p class="muted">这是可选研究形式。L<sub>cls</sub>表示分类损失，L<sub>part</sub>约束部位预测或关注区域，λ控制权重。当前项目代码尚未实现对应的模型训练，因此这里将公式作为可选研究方案说明。</p><details class="tech-details"><summary>热力图如何解释</summary><p>热力图反映某种可视化或预测响应，不等于证明模型推理正确。训练时的部位监督和训练后生成的可视化也不是同一件事。</p></details></article></section><section class="tech-panel" data-tech-panel="evidence" hidden><div class="rag-demo"><div class="rag-column"><label>示例问题</label><div class="question-list"><button class="active" data-question-tech="喙部特征如何帮助区分相似鸟类？" aria-pressed="true">喙部特征如何帮助区分相似鸟类？</button><button data-question-tech="高原环境会影响识别吗？" aria-pressed="false">高原环境会影响识别吗？</button></div><label>可用资料片段</label><article id="rag-source" class="source-snippet"><strong>示例资料片段</strong><p>喙形、头部花纹和翼部纹理常用于细粒度鸟类辨识，需要结合照片清晰度与拍摄角度。</p><small>教学示例片段 · 页面内人工编写 · 非外部文献</small></article></div><div class="rag-answer"><p class="eyebrow">回答 · 预设演示</p><h2 id="rag-answer-title">从喙部开始观察</h2><p id="rag-answer-text">先看喙的长度、弯曲程度和基部颜色，再和头部花纹、体态一起比较。单一部位无法保证物种结论，遮挡或模糊时应补充照片。</p><button class="text-action" data-action="focus-rag-source" aria-controls="rag-source" aria-expanded="true">查看示例依据 ↗</button><p class="panel-note">RAG 有助于提供可追溯证据，但检索相似度不等于答案正确率，也不等于识别置信度。</p></div></div></section><section class="tech-panel" data-tech-panel="validation" hidden><div class="validation-grid"><article class="metric-card"><span class="section-kicker">指标教学</span><h2>IoU 框重合度</h2><p>拖动蓝色框，观察它与审核框的几何重合。</p><div class="iou-stage"><div class="iou-box truth"></div><div class="iou-box pred" id="iou-pred"></div></div><output id="iou-value">IoU 0.39</output><input id="iou-slider" type="range" min="0" max="100" value="32" aria-label="拖动预测框计算 IoU"></article><article class="tech-copy"><p class="eyebrow">实验验证</p><h2>比较方法，才知道改进来自哪里</h2><p>建议在相同数据划分和评估条件下比较基础分类、迁移适配、加入部位监督三个版本。当前没有实验文件，因此只展示待验证指标和设计。</p><div class="metric-list"><div><b>Top 1</b><span>首选类别预测正确的比例</span></div><div><b>Macro F1</b><span>关注不同类别的整体表现</span></div><div><b>混淆矩阵</b><span>观察哪些物种容易互相误认</span></div><div><b>部位框 IoU</b><span>仅用于确有部位框输出的任务</span></div><div><b>引用支持情况</b><span>回答内容是否被资料支持</span></div></div><span class="mode-tag">待验证指标 · 未填入随机或规划数据</span></article></div></section></div>`;
  const panels = $$('[data-tech-panel]', workspace);
  $$('[data-tech-tab]', workspace).forEach(tab => tab.addEventListener('click', () => { $$('[data-tech-tab]', workspace).forEach(t => { const on = t === tab; t.classList.toggle('active', on); t.setAttribute('aria-selected', String(on)); }); panels.forEach(panel => { panel.hidden = panel.dataset.techPanel !== tab.dataset.techTab; }); }));
  const flowInfo = {
    'train-0': { name:'数据收集与核验', input:'公开数据、本地高原影像、观测记录', process:'核对物种信息、来源及影像使用权限', output:'可追溯的候选影像与记录', status:'已整理前期数据，当前网站未接入该数据系统' },
    'train-1': { name:'统一部位标注', input:'已核验的鸟类照片与标签规范', process:'按部位定义标注目标，并区分框与关键点', output:'包含类别和坐标的候选标注', status:'前期已搭建标注流程，当前网站以教学示例呈现' },
    'train-2': { name:'人工审核', input:'自动预标注结果及原始照片', process:'由标注人员检查物种、框位置和可见性', output:'审核状态明确的标注记录', status:'前期已跑通该流程，当前网站未连接标注工作台' },
    'train-3': { name:'基础模型与迁移学习', input:'经审核的数据及已有视觉表征', process:'用核验的高原样本调整模型，再以独立数据验证', output:'候选模型版本及训练记录', status:'研究路线，当前项目代码未包含模型训练' },
    'train-4': { name:'评估与版本记录', input:'冻结的模型版本和独立测试集', process:'固定数据划分，按类别和场景计算指标', output:'评估记录、适用范围与版本信息', status:'待验证设计，未提供实验结果' },
    'use-0': { name:'上传图片', input:'用户选择的 JPEG、PNG 或 WebP 图片', process:'在浏览器读取、预览和缩放图片', output:'可查看的本地图片', status:'网站已实现本地预览，默认不上传服务器' },
    'use-1': { name:'图像识别', input:'用户上传的图片', process:'预留识别服务接口，由服务返回候选和依据', output:'物种候选与模型返回的特征', status:'识别模型服务未接入' },
    'use-2': { name:'部位证据展示', input:'真实模型输出或经人工标注的部位信息', process:'将部位坐标映射到图像并展示说明', output:'可核对的图像区域与特征说明', status:'网站详情页已有人工示例热点，技术页框为教学示例' },
    'use-3': { name:'相关资料检索', input:'问题、物种名和已整理资料', process:'按相关问题查找含来源元数据的资料片段', output:'匹配的资料内容与元数据', status:'实时检索服务未接入' },
    'use-4': { name:'带来源的回答', input:'检索片段及用户问题', process:'组织回答并在证据不足时说明限制', output:'回答及其对应的可核查资料', status:'网站问答为预设示例，未连接 RAG 服务' },
    'docs-0': { name:'资料整理', input:'文献、指南或经授权的资料文件', process:'检查版本、来源和可使用范围', output:'有来源信息的资料集合', status:'待接入资料库' },
    'docs-1': { name:'文本切分', input:'已整理资料的文本与章节结构', process:'按章节或语义段落拆分并保留上下文', output:'可检索的文本片段', status:'检索原理说明，项目未实现切分流程' },
    'docs-2': { name:'元数据记录', input:'文本片段及其原始位置', process:'记录标题、来源、章节或页码、版本', output:'附带溯源信息的片段', status:'数据结构示意，尚无实际资料记录' },
    'docs-3': { name:'检索索引', input:'文本片段与元数据', process:'为资料建立可查询的索引', output:'可供问题检索的资料库', status:'检索服务未接入' }
  };
  $$('[data-flow-node]', workspace).forEach(node => node.addEventListener('click', () => {
    $$('[data-flow-node]', workspace).forEach(item => item.classList.toggle('active', item === node));
    const info = flowInfo[node.dataset.flowNode];
    $('#flow-detail').innerHTML = `<p class="eyebrow">流程步骤</p><h2>${info.name}</h2><dl class="flow-fields"><div><dt>输入</dt><dd>${info.input}</dd></div><div><dt>处理方法</dt><dd>${info.process}</dd></div><div><dt>输出</dt><dd>${info.output}</dd></div><div><dt>当前状态</dt><dd>${info.status}</dd></div></dl>`;
  }));
  $$('[data-layer]', workspace).forEach(btn => btn.addEventListener('click', () => { $$('[data-layer]', workspace).forEach(b => { const active = b === btn; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); }); $('.annotator-demo', workspace).dataset.layer = btn.dataset.layer; }));
  $('[data-action="reset-annotation"]', workspace).addEventListener('click', () => { const demo = $('.annotator-demo', workspace); demo.dataset.layer = 'candidate'; const box = $('.annotation-box.candidate', demo); box.style.left = ''; box.style.top = ''; $$('[data-layer]', workspace).forEach((b,i) => { b.classList.toggle('active', i===0); b.setAttribute('aria-pressed', String(i===0)); }); });
  const annotationDemo = $('.annotator-demo', workspace);
  const movableBox = $('.annotation-box.candidate', annotationDemo);
  let boxDrag = null;
  movableBox.addEventListener('pointerdown', event => { event.preventDefault(); movableBox.setPointerCapture(event.pointerId); boxDrag = { x: event.clientX, y: event.clientY, left: movableBox.offsetLeft, top: movableBox.offsetTop }; });
  movableBox.addEventListener('keydown', event => { if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) return; event.preventDefault(); const rect = annotationDemo.getBoundingClientRect(); const step = event.shiftKey ? 2 : 0.5; const left = movableBox.offsetLeft + (event.key === 'ArrowLeft' ? -rect.width * step / 100 : event.key === 'ArrowRight' ? rect.width * step / 100 : 0); const top = movableBox.offsetTop + (event.key === 'ArrowUp' ? -rect.height * step / 100 : event.key === 'ArrowDown' ? rect.height * step / 100 : 0); movableBox.style.left = `${Math.max(0, Math.min(rect.width - movableBox.offsetWidth, left)) / rect.width * 100}%`; movableBox.style.top = `${Math.max(0, Math.min(rect.height - movableBox.offsetHeight, top)) / rect.height * 100}%`; });
  movableBox.addEventListener('pointermove', event => { if (!boxDrag) return; const rect = annotationDemo.getBoundingClientRect(); const left = Math.max(0, Math.min(rect.width - movableBox.offsetWidth, boxDrag.left + event.clientX - boxDrag.x)); const top = Math.max(0, Math.min(rect.height - movableBox.offsetHeight, boxDrag.top + event.clientY - boxDrag.y)); movableBox.style.left = `${left / rect.width * 100}%`; movableBox.style.top = `${top / rect.height * 100}%`; });
  movableBox.addEventListener('pointerup', () => { boxDrag = null; });
  movableBox.addEventListener('pointercancel', () => { boxDrag = null; });
  $$('[data-attention-layer]', workspace).forEach(btn => btn.addEventListener('click', () => { $$('[data-attention-layer]', workspace).forEach(b => { const active = b === btn; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); }); $('.attention-image', workspace).dataset.layer = btn.dataset.attentionLayer; }));
  const ragExamples = { '喙部特征如何帮助区分相似鸟类？': { title:'从喙部开始观察', answer:'先看喙的长度、弯曲程度和基部颜色，再和头部花纹、体态一起比较。单一部位无法保证物种结论，遮挡或模糊时应补充照片。', source:'喙形、头部花纹和翼部纹理常用于细粒度鸟类辨识，需要结合照片清晰度与拍摄角度。' }, '高原环境会影响识别吗？': { title:'换环境后仍需验证', answer:'光照、背景、拍摄距离和遮挡都会改变可见特征。需要独立的高原测试集，不能用通用数据的结果替代本地验证。', source:'高原场景中的物种、背景、光照和拍摄距离存在差异，本地样本需要单独核验。' } };
  $$('[data-question-tech]', workspace).forEach(btn => btn.addEventListener('click', () => { $$('[data-question-tech]', workspace).forEach(b=>{ const active=b===btn; b.classList.toggle('active',active); b.setAttribute('aria-pressed',String(active)); }); const item = ragExamples[btn.dataset.questionTech]; $('#rag-answer-title').textContent = item.title; $('#rag-answer-text').textContent = item.answer; $('#rag-source').innerHTML = `<strong>示例依据 · ${btn.dataset.questionTech}</strong><p>${item.source}</p><small>教学演示数据 · 页面内人工整理 · 未连接实时检索</small>`; const sourceButton = $('[data-action="focus-rag-source"]', workspace); sourceButton.textContent = sourceButton.getAttribute('aria-expanded') === 'true' ? '收起示例依据 ↑' : '查看示例依据 ↗'; $('#rag-source').hidden = sourceButton.getAttribute('aria-expanded') !== 'true'; }));
  $('[data-action="focus-rag-source"]', workspace).addEventListener('click', event => { const source = $('#rag-source'); const button = event.currentTarget; const open = source.hidden; source.hidden = !open; button.setAttribute('aria-expanded', String(open)); button.textContent = open ? '收起示例依据 ↑' : '查看示例依据 ↗'; if (open) { source.classList.add('source-highlight'); source.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => source.classList.remove('source-highlight'), 1200); } });
  const iou = () => { const v = Number($('#iou-slider').value); const x = 18 + v * .55; const intersection = Math.max(0, 84 - Math.abs(x - 38)); const union = 84 + 84 - intersection; $('#iou-pred').style.left = `${x}px`; $('#iou-value').textContent = `IoU ${(intersection / union).toFixed(2)}`; }; $('#iou-slider').addEventListener('input', iou); iou();
}

function renderChat(bird) {
  state.chatBird = bird;
  const contextId = bird?.id || 'general';
  if (contextId !== chatHistoryContext) { chatMessages = []; chatHistoryContext = contextId; }
  const promptList = bird ? questions : ['黑颈鹤生活在哪里？', '红翅旋壁雀怎样觅食？', '金雕与草原雕怎样区分？'];
  const connected = !!window.PLATEAU_CONFIG?.chatEndpoint;
  workspace.innerHTML = `${toolbar('知识对话', state.returnView)}<div class="chat-layout"><div class="chat-context ${bird ? '' : 'no-bird'}">${bird ? `<div class="context-image"><img src="${imagePath(bird)}" alt="当前对话物种，${bird.name}"></div><div><p class="eyebrow">关于这只鸟</p><h2>${bird.name}</h2><span class="latin">${bird.latin}</span>${pendingBadge(bird)}</div><p class="context-description">${bird.intro}</p><div class="action-row"><button class="text-action" data-open-bird="${bird.id}">回到观察 ↗</button></div>` : '<p class="eyebrow">从好奇，走近自然</p><h2>那只鸟，<br>叫什么？</h2><p>认识形态与栖息环境，从一个问题开始。</p>'}</div><section class="chat-main" aria-label="鸟类知识问答"><div class="chat-mode"><span class="mode-tag">${connected ? '已配置问答接口' : '示例问答 · 预设内容'}</span><span class="muted caption-5">${bird ? `当前语境 · ${bird.name}` : '一般鸟类问题'}</span></div><div class="chat-record" id="chat-record" role="log" aria-live="polite"><div class="chat-greeting">${bird ? '' : '<p class="chat-mobile-intro eyebrow">从好奇，走近自然</p>'}<h3>${bird ? `一起认识${bird.name}` : '从这些问题开始'}</h3><p>${connected ? '结合当前物种提出问题，回答由已配置的服务提供。' : '选择下面的问题体验示例回答。自由提问需要接入知识问答服务。'}</p><div class="question-chips">${promptList.map(question => `<button data-question="${question}">${question} ↗</button>`).join('')}</div></div><div id="messages"></div></div><form id="chat-form" class="chat-form"><label class="sr-only" for="chat-input">输入鸟类问题</label><textarea id="chat-input" maxlength="2000" placeholder="写下你观察到的，或想问的……" rows="2"></textarea><button type="submit" aria-label="发送问题">↑</button></form><p class="chat-footnote">${connected ? '回答与来源由所配置的服务返回，请核对重要信息。' : '尚未接入实时问答与资料检索，示例内容不含检索引用。'}</p></section></div>`;
  renderMessages();
  let controller = null;
  let disposed = false;
  let pending = false;
  const submit = async question => {
    question = question.trim();
    if (!question || pending) return;
    pending = true;
    $('#chat-input').value = '';
    chatMessages.push({ role: 'user', content: question });
    renderMessages(true);
    $('#chat-form button').disabled = true;
    const preset = exampleAnswer(question, bird);
    try {
      if (!connected && preset) {
        await new Promise(resolve => setTimeout(resolve, 280));
        if (disposed) return;
        chatMessages.push({ role: 'assistant', content: preset, example: true });
      } else {
        controller = new AbortController();
        const result = await ask(chatMessages.map(({ role, content }) => ({ role, content })), bird, controller.signal);
        if (disposed) return;
        chatMessages.push({ role: 'assistant', content: result.answer, sources: result.sources });
      }
    } catch (error) {
      if (disposed || error.name === 'AbortError') return;
      chatMessages.push({ role: 'assistant', content: error instanceof ServiceUnavailable ? error.message : `暂时无法回答。${error.message}`, unavailable: true });
    } finally {
      pending = false;
      if (!disposed) { renderMessages(); $('#chat-form button').disabled = false; }
    }
  };
  $('#chat-form').addEventListener('submit', event => { event.preventDefault(); submit($('#chat-input').value); });
  $('#chat-input').addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); submit(event.target.value); }
  });
  $$('.question-chips button').forEach(button => button.addEventListener('click', () => submit(button.dataset.question)));
  cleanupView = () => { disposed = true; controller?.abort(); };
}

function renderMessages(loading = false) {
  const root = $('#messages');
  if (!root) return;
  root.innerHTML = chatMessages.map((message, index) => `<article class="message ${message.role}"><div class="message-label">${message.role === 'user' ? '你' : escapeHTML(window.PLATEAU_CONFIG.brandName)}${message.example ? '<span class="mode-tag">预设示例</span>' : message.unavailable ? '<span>服务状态</span>' : ''}</div><div class="message-content">${escapeHTML(message.content)}</div>${message.role === 'assistant' ? renderSources(message, index) : ''}</article>`).join('') + (loading ? '<div class="loading-line" role="status" aria-label="正在准备回答"></div>' : '');
  const record = $('#chat-record');
  record.scrollTop = record.scrollHeight;
}

function renderSources(message, index) {
  const sources = Array.isArray(message.sources) ? message.sources.filter(source => source && typeof source.title === 'string' && typeof source.excerpt === 'string' && /^https?:\/\//i.test(source.url)) : [];
  return `<details class="source-panel"><summary>${sources.length ? `资料来源 · ${sources.length} 条` : '资料与来源说明'}</summary><div class="source-body">${sources.length ? sources.map((source, sourceIndex) => `<article id="source-${index}-${sourceIndex}"><h4><a href="${escapeHTML(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(source.title)} ↗</a></h4>${source.page ? `<p>服务返回页码 ${escapeHTML(source.page)}</p>` : ''}<blockquote>${escapeHTML(source.excerpt)}</blockquote></article>`).join('') : message.example ? '本回答为人工整理的预设示例，参考当前照片的可见形态与基础物种知识。当前未接入资料检索，没有可展示的检索来源、原文或页码。' : '本次未获得资料检索结果。来源面板会在真实检索服务返回资料后展示原文与链接。'}</div></details>`;
}

document.addEventListener('click', event => {
  const hotspot = event.target.closest('[data-hotspot]');
  if (hotspot) { showHotspot(Number(hotspot.dataset.hotspot)); return; }
  const detection = event.target.closest('[data-detection]');
  if (detection) {
    selectedDetection = Number(detection.dataset.detection);
    renderUploadOutput();
    announce(`${uploadResult.partAnalysis.detections[selectedDetection].name}检测区域已选中`);
    return;
  }
  const open = event.target.closest('[data-open-bird]');
  if (open) {
    const previousIndex = state.index;
    state.index = birds.findIndex(bird => bird.id === open.dataset.openBird);
    navigate('detail', {previousIndex});
    return;
  }
  const sample = event.target.closest('[data-sample]');
  if (sample) { runSample(sample.dataset.sample); return; }
  const dot = event.target.closest('[data-index]');
  if (dot) { selectBird(Number(dot.dataset.index)); return; }
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === 'back') { goBack(); return; }
  if (action === 'home' || action === 'explore') { navigate(action); return; }
  if (action === 'prev') { selectBird(state.index - 1); return; }
  if (action === 'next') { selectBird(state.index + 1); return; }
  if (action === 'detail') { navigate('detail'); return; }
  if (action === 'search' || action === 'upload') { state.returnView = 'explore'; navigate(action); return; }
  if (action === 'chat') { state.returnView = 'explore'; navigate('chat'); return; }
  if (action === 'tech') { state.returnView = 'home'; navigate('tech'); return; }
  if (action === 'ask-bird') { state.returnView = 'detail'; navigate('chat', { bird: currentBird() }); return; }
  if (action === 'compare') { state.returnView = 'detail'; state.compare = [currentBird().id, currentBird().compare]; navigate('compare'); return; }
  if (action === 'reset-search') { state.search = ''; state.filter = ''; renderSearch(); $('#species-search').focus(); return; }
  if (action === 'pick-file') { $('#image-input')?.click(); return; }
  if (action === 'clear-upload') {
    resetUploadTask();
    uploadFile = null;
    uploadSample = null;
    replaceUploadURL(null);
    if ($('#image-input')) $('#image-input').value = '';
    renderUpload();
    return;
  }
  if (action === 'cancel-recognition') {
    uploadGeneration++;
    uploadController?.abort();
    uploadBusy = false;
    uploadProgressMessage = '';
    uploadError = '本次识别已取消。';
    renderUploadOutput();
    return;
  }
  if (action === 'zoom-in') { changeZoom(.25); return; }
  if (action === 'zoom-out') { changeZoom(-.25); return; }
  if (action === 'reset-image') { zoom = 1; pan = { x: 0, y: 0 }; applyImageTransform(); return; }
  if (action === 'recognize-upload') { runRecognition(); return; }
  if (action === 'sample-again' && uploadSample) runSample(uploadSample);
});

let gesture = null;
scene.addEventListener('pointerdown', event => {
  if (event.button !== 0 || gesture) return;
  dismissIntro();
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, target: event.target.closest('[data-bird]')?.dataset.bird };
});
scene.addEventListener('pointermove', event => {
  if (!gesture || gesture.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  if (!gesture.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
    gesture.moved = true;
    scene.setPointerCapture(event.pointerId);
    scene.classList.add('dragging');
  }
  if (gesture.moved) renderScene(clamp(dx, -250, 250));
});
scene.addEventListener('pointerup', event => {
  if (!gesture || gesture.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  const ended = gesture;
  gesture = null;
  scene.classList.remove('dragging');
  if (ended.moved) {
    if (Math.abs(dx) > 48) selectBird(state.index + (dx < 0 ? 1 : -1));
    else renderScene();
  } else if (Math.hypot(dx, dy) < 8 && ended.target) {
    const index = birds.findIndex(bird => bird.id === ended.target);
    if (index === state.index) navigate('detail');
    else selectBird(index);
  }
});
scene.addEventListener('pointercancel', () => { gesture = null; scene.classList.remove('dragging'); renderScene(); });
scene.addEventListener('click', event => {
  // Native keyboard activation has detail 0. Pointer activation is handled above.
  if (event.detail !== 0) return;
  const object = event.target.closest('[data-bird]');
  if (!object) return;
  const index = birds.findIndex(bird => bird.id === object.dataset.bird);
  if (index === state.index) navigate('detail');
  else selectBird(index);
});
window.addEventListener('pointerup', () => {
  // A press released outside the scene must never affect the next gesture.
  if (gesture) { gesture = null; scene.classList.remove('dragging'); renderScene(); }
});
document.addEventListener('keydown', event => {
  if (event.isComposing || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (event.defaultPrevented) return;
  if (event.key === 'Escape' && state.view !== 'home') { goBack(); return; }
  if (state.view !== 'explore' || event.target.closest('.app-header')) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); selectBird(state.index + (event.key === 'ArrowRight' ? 1 : -1)); }
  if (event.key === 'Enter' && event.target === scene) { event.preventDefault(); navigate('detail'); }
});
window.addEventListener('resize', () => { if (state.view === 'explore') renderScene(); });

document.addEventListener('dragover', event => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); });
document.addEventListener('drop', event => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); });

if ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4)) document.body.classList.add('low-performance');
setupHome();
window.addEventListener('beforeunload', () => { if (uploadURL?.startsWith('blob:')) URL.revokeObjectURL(uploadURL); });
