import { t, I18nError, setI18nText } from './i18n.js';
import { getTransferTargets } from './transfer.js';
import { coverProxyUrl, searchMode } from './search.js';
import { transitionManager } from './utils.js';
import { jellyObserver, syncJellyTracker } from './ui/jelly-tracker.js';
import { initSearchEmpty } from './ui/search-empty.js';

export function initTransferPanel() {
  const smoothStateSwitch = transitionManager.smoothStateSwitch.bind(transitionManager);

  const transferArea = document.getElementById('transfer-area');
  const transferTabs = document.getElementById('transfer-tabs');
  const transferResults = document.getElementById('transfer-results');
  const transferLoading = document.getElementById('transfer-loading');
  const transferEmpty = document.getElementById('transfer-empty');
  const emptyState = initSearchEmpty(transferEmpty);
  const transferError = document.getElementById('transfer-error');
  const transferErrorMsg = document.getElementById('transfer-error-msg');
  const transferKeywordInput = document.getElementById('transfer-keyword-input');
  const transferSearchBtn = document.getElementById('transfer-search-btn');
  const transferContent = document.getElementById('transfer-content');

  let transferTargets = [];
  let activeTransferTab = null;
  let activeTransferMode = null;
  let transferCache = {};
  let currentTransferSearchId = 0;
  let pendingExit = null;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ALL_STATES = [transferLoading, transferEmpty, transferError, transferResults];
  const blurToggle = document.getElementById('nsfw-blur-toggle');
  const updateBlur = () => transferResults.classList.toggle('blur-covers', blurToggle.checked);
  blurToggle.addEventListener('change', updateBlur);
  updateBlur();

  function hideTransferPanel() {
    transferArea.style.display = 'none';
    emptyState.clear();
    transferResults.replaceChildren();
    transferTabs.replaceChildren();
    transferKeywordInput.value = '';
  }

  function resetTransfer() {
    currentTransferSearchId++;
    activeTransferTab = null;
    transferCache = {};
    if (pendingExit) return;
    if (transferArea.style.display === 'none' || reducedMotion.matches) {
      hideTransferPanel();
      return;
    }

    transferArea.inert = true;
    const finished = document.startViewTransition
      ? document.startViewTransition(hideTransferPanel).finished
      : transferArea.animate(
          { opacity: 0, transform: 'translateY(30px) scale(0.97)' },
          { duration: 250, easing: 'ease-in' }
        ).finished.then(hideTransferPanel, hideTransferPanel);
    pendingExit = finished.finally(() => { pendingExit = null; });
  }

  function clearPicacg(expired) {
    for (const key of Object.keys(transferCache)) {
      if (key.startsWith('picacg_')) delete transferCache[key];
    }
    if (transferResults.dataset.platform === 'picacg') transferResults.replaceChildren();
    if (activeTransferTab !== 'picacg') return;
    currentTransferSearchId++;
    emptyState.clear();
    setI18nText(transferErrorMsg, expired ? 'pica.expired' : 'pica.login_required');
    smoothStateSwitch(transferContent, ALL_STATES, transferError, 'flex');
  }

  function extractSearchCandidates(title) {
    if (!title) return [];
    const stripped = title.replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】|（[^）]*）|<[^>]*>/g, '|||');
    let candidates = stripped.split('|||')
      .map(s => s.replace(/^[\]\)】）>]+|[\[\(【（<]+$/g, '').trim())
      .filter(s => s.length > 0);
    
    const finalCandidates = [];
    candidates.forEach(c => {
      if (c.includes('|')) {
        const parts = c.split('|').map(s => s.trim()).filter(s => s.length > 0);
        finalCandidates.push(...parts.reverse());
      } else {
        finalCandidates.push(c);
      }
    });

    return finalCandidates.length > 0 ? finalCandidates : [title];
  }

  async function triggerTransfer(album, sourcePlatform) {
    const transferId = ++currentTransferSearchId;
    if (pendingExit) await pendingExit;
    if (transferId !== currentTransferSearchId) return;

    transferTargets = getTransferTargets(sourcePlatform);
    transferCache = {};
    activeTransferTab = null;

    if (transferTargets.length === 0) {
      transferArea.style.display = 'none';
      return;
    }

    const fallbackTitle = album.name || album.title_jpn || album.title || '';
    const candidates = extractSearchCandidates(fallbackTitle);
    const english = extractSearchCandidates(album.title || fallbackTitle);
    const candidatesFor = id => ['eh', 'nhentai'].includes(id) ? english : candidates;
    const firstTargetCandidates = candidatesFor(transferTargets[0].id);
    transferKeywordInput.value = firstTargetCandidates[0] || fallbackTitle;

    transferTabs.innerHTML = '<div class="jelly-tracker"></div>';
    transferTargets.forEach((target, idx) => {
      const btn = document.createElement('button');
      const targetCandidates = candidatesFor(target.id);
      const labelKey = `platform.${target.id}`;
      btn.className = 'transfer-tab' + (idx === 0 ? ' active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
      btn.innerHTML = `<i class="${target.icon}"></i> <span data-i18n="${labelKey}">${t(labelKey)}</span>`;
      btn.addEventListener('click', () => switchTransferTab(target.id, targetCandidates));
      transferTabs.appendChild(btn);
    });
    
    jellyObserver.observe(transferTabs);
    requestAnimationFrame(() => requestAnimationFrame(() => syncJellyTracker(transferTabs)));

    const revealTransferPanel = () => {
      if (transferId !== currentTransferSearchId) return;
      transferArea.inert = false;
      transferArea.style.display = 'flex';
      switchTransferTab(transferTargets[0].id, firstTargetCandidates);
    };

    if (transferArea.style.display === 'none' && document.startViewTransition && !reducedMotion.matches) {
      document.startViewTransition(revealTransferPanel);
    } else {
      revealTransferPanel();
    }
  }

  function handleTransferSearch() {
    const keyword = transferKeywordInput.value.trim();
    if (activeTransferTab && keyword) void switchTransferTab(activeTransferTab, [keyword], true);
  }

  transferSearchBtn.addEventListener('click', handleTransferSearch);
  transferKeywordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleTransferSearch();
  });

  async function switchTransferTab(tabId, candidates, refresh = false) {
    const mode = searchMode;
    const sameSearch = activeTransferTab === tabId && activeTransferMode === mode;
    if (!candidates.length || (!refresh && sameSearch && transferError.style.display === 'none')) return;
    const searchId = ++currentTransferSearchId;
    const options = { mode, isCurrent: () => searchId === currentTransferSearchId };
    activeTransferTab = tabId;
    activeTransferMode = mode;
    emptyState.clear();

    let activeBtn = null;
    transferTabs.querySelectorAll('.transfer-tab').forEach((btn, idx) => {
      const isActive = transferTargets[idx].id === tabId;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      if (isActive) activeBtn = btn;
    });

    if (activeBtn) {
      syncJellyTracker(transferTabs);
    }

    const target = transferTargets.find(t => t.id === tabId);
    if (!target) return;

    for (let i = 0; i < candidates.length; i++) {
      const comicTitle = candidates[i];
      transferKeywordInput.value = comicTitle;
      
      const cacheKey = `${tabId}_${mode}_${comicTitle}`;

      if (refresh) delete transferCache[cacheKey];
      let results = transferCache[cacheKey];
      if (!results) {
        await smoothStateSwitch(transferContent, ALL_STATES, transferLoading, 'flex');
        if (searchId !== currentTransferSearchId) return;
        try {
          results = await target.searchFn(comicTitle, options);
        } catch (error) {
          if (searchId !== currentTransferSearchId) return;
          if (emptyState.showForError(error, tabId, comicTitle)) {
            return smoothStateSwitch(transferContent, ALL_STATES, transferEmpty, 'flex');
          }
          const key = error instanceof I18nError ? error.i18nKey : 'transfer.error_default';
          setI18nText(transferErrorMsg, key, error.i18nParams);
          return smoothStateSwitch(transferContent, ALL_STATES, transferError, 'flex');
        }
        if (searchId !== currentTransferSearchId) return;
        transferCache[cacheKey] = results;
      }

      if (results.length) return renderTransferResults(results, searchId, mode);
      const retry = i < candidates.length - 1 && transferKeywordInput.value === comicTitle;
      if (retry) emptyState.set('alert.auto_empty');
      else emptyState.set('transfer.empty', tabId, comicTitle);
      await smoothStateSwitch(transferContent, ALL_STATES, transferEmpty, 'flex');
      if (!retry || searchId !== currentTransferSearchId) return;
      await new Promise(resolve => setTimeout(resolve, 1200));
      if (searchId !== currentTransferSearchId) return;
      if (transferKeywordInput.value !== comicTitle) {
        emptyState.set('transfer.empty', tabId, comicTitle);
        return;
      }
    }
  }

  async function renderTransferResults(results, searchId, mode) {
    if (transferResults.style.display !== 'none' && transferResults.classList.contains('fade-in')) {
      transferContent.style.height = transferContent.offsetHeight + 'px';
      transferContent.style.overflow = 'hidden';

      transferResults.classList.remove('fade-in');
      await new Promise(r => setTimeout(r, 200));
      if (searchId !== currentTransferSearchId) return;
    }

    transferResults.innerHTML = '';
    transferResults.dataset.platform = activeTransferTab;

    results.forEach((item, index) => {
      const a = document.createElement('a');
      a.className = 'transfer-result-item';
      a.href = item.url || '#';
      a.target = '_blank';
      a.rel = 'noopener';
      a.style.animationDelay = `${index * 0.06}s`;

      if (item.thumbnail) {
        const thumb = document.createElement('img');
        thumb.className = 'transfer-result-thumb';
        thumb.src = item.thumbnail;
        const platform = activeTransferTab;
        thumb.onerror = () => {
          thumb.onerror = null;
          const proxy = coverProxyUrl(platform, item.thumbnail, mode);
          if (proxy) thumb.src = proxy;
        };
        thumb.alt = '';
        thumb.loading = 'lazy';
        a.appendChild(thumb);
      }

      const info = document.createElement('div');
      info.className = 'transfer-result-info';
      const title = document.createElement('div');
      title.className = 'transfer-result-title';
      if (item.title || item.name) {
        title.textContent = item.title || item.name;
      } else {
        setI18nText(title, 'comic.untitled');
      }
      info.appendChild(title);
      a.appendChild(info);

      const arrow = document.createElement('i');
      arrow.className = 'fa-solid fa-chevron-right transfer-result-arrow';
      a.appendChild(arrow);

      transferResults.appendChild(a);
    });

    smoothStateSwitch(transferContent, ALL_STATES, transferResults, 'flex');
  }

  // Allow clearing cache on language change
  window.addEventListener('languageChanged', () => {
    transferCache = {};
  });

  return { triggerTransfer, resetTransfer, clearPicacg };
}
