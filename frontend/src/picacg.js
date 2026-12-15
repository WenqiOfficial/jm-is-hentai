import { signIn, searchComics } from 'virtual:picacg';
import { PICA_ORIGIN, PICA_RELAY, PICA_SEARCH, normalizePicacg } from '../../shared/picacg.js';
import { I18nError, setI18nText } from './i18n.js';
import { allowsProxy, requestByMode } from './search.js';

const SESSION_KEY = 'picacg_session';
const session = () => localStorage.getItem(SESSION_KEY);
let relayToken = null;
let promptAccount;
let clearSession;

function client(relay = false) {
  const send = async ({ url, headers, json }) => {
    const login = url === 'auth/sign-in';
    if (url !== PICA_SEARCH && (!login || relay)) throw new I18nError('transfer.error_default');
    delete headers['user-agent'];
    const response = await fetch(relay ? PICA_RELAY : `${PICA_ORIGIN}/${url}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(login ? json : { keyword: json.keyword, sort: 'dd' }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    const body = await response.json().catch(() => null);
    if (response.status === 429 || body?.code === 429) throw new I18nError('error.rate_limit');
    if (response.status === 401 || body?.code === 401) {
      throw new I18nError(login ? 'pica.login_failed' : 'pica.expired');
    }
    if (!login && !relay && response.status >= 500) throw new Error('PicACG unavailable');
    if (!response.ok || !body || body.error) {
      throw new I18nError(login ? 'pica.login_failed' : 'transfer.error_default');
    }
    return { body };
  };
  send.mergeOptions = (options, request) => ({
    ...request, json: options.json, headers: { ...request.headers, ...options.headers },
  });
  return { fetch: send };
}

export function initPicacg(onSessionEnd) {
  const account = document.getElementById('picacg-account');
  const dialog = document.getElementById('picacg-dialog');
  const form = document.getElementById('picacg-form');
  const fields = document.getElementById('picacg-fields');
  const email = document.getElementById('picacg-email');
  const password = document.getElementById('picacg-password');
  const error = document.getElementById('picacg-error');
  const submit = document.getElementById('picacg-submit');
  const submitLabel = submit.querySelector('span');
  const submitIcon = submit.querySelector('i');
  const headingIcon = form.querySelector('.card-title i');
  let pending;

  function updateAction(busy = false) {
    submit.disabled = busy;
    submit.setAttribute('aria-busy', String(busy));
    email.disabled = password.disabled = busy || fields.hidden;
    submitIcon.className = busy ? 'fa-solid fa-circle-notch fa-spin'
      : fields.hidden ? 'fa-solid fa-check' : 'fa-solid fa-right-to-bracket';
    setI18nText(submitLabel, busy ? 'pica.signing_in' : fields.hidden ? 'pica.allow' : 'pica.submit');
  }

  function showError(key, field) {
    setI18nText(error, key);
    error.hidden = false;
    field.focus();
  }

  const updateAccount = () => setI18nText(account.querySelector('span'), session() ? 'pica.logout' : 'pica.login');
  const reset = expired => {
    relayToken = null;
    if (dialog.open) dialog.close();
    updateAccount();
    onSessionEnd(expired);
  };
  clearSession = (expired = false) => {
    localStorage.removeItem(SESSION_KEY);
    reset(expired);
  };
  window.addEventListener('storage', event => {
    if (event.key === SESSION_KEY || event.key === null) reset();
  });
  updateAccount();

  promptAccount = (relay = false) => {
    if (pending) return pending;
    fields.hidden = relay;
    updateAction();
    error.hidden = true;
    headingIcon.className = relay ? 'fa-solid fa-shuffle' : 'fa-solid fa-pepper-hot';
    setI18nText(document.getElementById('picacg-heading'), relay ? 'pica.relay' : 'pica.login');
    setI18nText(document.getElementById('picacg-note'), relay ? 'pica.relay_note' : 'pica.local');
    dialog.returnValue = '';
    dialog.showModal();
    if (!relay) email.focus();
    pending = new Promise(resolve => {
      dialog.addEventListener('close', () => {
        form.reset();
        pending = null;
        resolve(dialog.returnValue === 'ok');
      }, { once: true });
    });
    return pending;
  };

  account.addEventListener('click', () => {
    if (session()) clearSession();
    else void promptAccount();
  });
  document.getElementById('picacg-cancel').addEventListener('click', () => dialog.close());
  fields.addEventListener('input', () => { error.hidden = true; });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (fields.hidden) {
      dialog.close('ok');
      return;
    }
    if (submit.disabled) return;
    if (!email.value.trim() || !password.value) {
      showError('pica.required', email.value.trim() ? password : email);
      return;
    }
    const attempt = pending;
    updateAction(true);
    error.hidden = true;
    try {
      const response = signIn(client(), { email: email.value.trim(), password: password.value });
      password.value = '';
      const { data } = await response;
      if (!dialog.open || pending !== attempt) return;
      if (typeof data?.token !== 'string' || !data.token) throw new I18nError('pica.login_failed');
      localStorage.setItem(SESSION_KEY, data.token);
      updateAccount();
      dialog.close('ok');
    } catch (reason) {
      if (!dialog.open || pending !== attempt) return;
      updateAction();
      showError(reason.i18nKey || 'pica.connection_failed', password);
    }
  });
}

export async function searchPicacg(keyword, options) {
  const { isCurrent } = options;
  if (!isCurrent()) return [];
  if (!session() && !await promptAccount()) throw new I18nError('pica.login_required');
  const token = session();
  if (!token || !isCurrent()) return [];
  const search = relay => searchComics(client(relay), { token, keyword });
  try {
    const results = await requestByMode(options, {
      direct: async () => normalizePicacg(await search(false)),
      api: async () => {
        if (session() !== token) return [];
        if (relayToken !== token) {
          if (!await promptAccount(true)) throw new I18nError('pica.relay_declined');
          if (session() !== token || !isCurrent()) return [];
        }
        if (!allowsProxy(options.mode)) throw new I18nError('search.direct_failed');
        relayToken = token;
        const data = await search(true);
        if (!Array.isArray(data?.results)) throw new I18nError('transfer.error_default');
        return data.results;
      },
    });
    if (session() !== token || !isCurrent()) return [];
    return results;
  } catch (error) {
    if (error.i18nKey === 'pica.expired' && session() === token) clearSession(true);
    throw error instanceof I18nError ? error : new I18nError('pica.connection_failed');
  }
}
