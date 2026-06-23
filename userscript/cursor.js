// ==UserScript==
// @name         Cursor My Manager
// @namespace    https://cursor.com
// @version      2026-06-23.9
// @description  try to take over the world!
// @author       ESKjjhesk
// @match        https://cursor.com/dashboard
// @match        https://cursor.com/dashboard?*
// @match        https://cursor.com/dashboard/*
// @match        https://www.cursor.com/dashboard
// @match        https://www.cursor.com/dashboard?*
// @match        https://www.cursor.com/dashboard/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=cursor.com
// @grant        GM.cookie
// @grant        GM_cookie
// @grant        window.onurlchange
// @run-at       document-start
// ==/UserScript==

(function() {
    'use strict';

    const SETTINGS_PATH = '/dashboard/settings';
    const INJECTION_SELECTOR = '#student-verification .dashboard-subSection-list, #student-verification .dashboard-section-list';
    const COOKIE_FIELDS = [
        { id: 'auth-token', label: 'Auth Token', cookieName: 'WorkosCursorSessionToken' },
        { id: 'workos-id', label: 'Work OS ID', cookieName: 'workos_id' },
    ];

    function isSettingsPage() {
        return location.pathname === SETTINGS_PATH
            || location.pathname.startsWith(`${SETTINGS_PATH}/`);
    }

    function waitForElement(selector, timeout = 15000) {
        return new Promise((resolve, reject) => {
            const existing = document.querySelector(selector);
            if (existing) return resolve(existing);

            const observer = new MutationObserver(() => {
                const element = document.querySelector(selector);
                if (element) {
                    observer.disconnect();
                    resolve(element);
                }
            });

            observer.observe(document.body, { childList: true, subtree: true });

            setTimeout(() => {
                observer.disconnect();
                reject(new Error(`waitForElement timed out for ${selector}`));
            }, timeout);
        });
    }

    async function listCookies(details) {
        if (typeof GM !== 'undefined' && GM.cookie?.list) {
            return GM.cookie.list(details);
        }
        if (typeof GM_cookie !== 'undefined' && GM_cookie.list) {
            return new Promise((resolve, reject) => {
                GM_cookie.list(details, (cookies, error) => {
                    if (error) reject(error);
                    else resolve(cookies);
                });
            });
        }
        throw new Error('Cookie API unavailable. Enable @grant GM.cookie or GM_cookie.');
    }

    function decodeCookieValue(value) {
        try {
            return decodeURIComponent(value);
        } catch {
            return value;
        }
    }

    function toMilliseconds(timestamp) {
        if (!timestamp) return null;
        return timestamp > 1e12 ? timestamp : timestamp * 1000;
    }

    function formatTimestamp(timestamp) {
        const ms = toMilliseconds(timestamp);
        if (!ms) return '—';
        return new Date(ms).toLocaleString();
    }

    function formatHoursUntil(expirationTimestamp) {
        const ms = toMilliseconds(expirationTimestamp);
        if (!ms) return '';

        const remaining = ms - Date.now();
        if (remaining <= 0) return '(expired)';

        const hours = remaining / (1000 * 60 * 60);
        if (hours < 1) {
            const minutes = Math.max(1, Math.ceil(remaining / (1000 * 60)));
            return `(in ${minutes} minutes)`;
        }

        const rounded = hours >= 100 ? Math.round(hours) : Math.round(hours * 10) / 10;
        return `(in ${rounded} hours)`;
    }

    function parseSessionTokenClaims(value) {
        const decoded = decodeCookieValue(value);
        const separator = decoded.includes('::') ? '::' : decoded.includes('%3A%3A') ? '%3A%3A' : null;
        const jwt = separator ? decoded.split(separator).slice(1).join(separator) : decoded;

        try {
            const payload = jwt.split('.')[1];
            if (!payload) return null;

            const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
            return JSON.parse(atob(normalized));
        } catch {
            return null;
        }
    }

    function readDocumentCookie(cookieName) {
        const prefix = `${cookieName}=`;
        const match = document.cookie.split('; ').find((row) => row.startsWith(prefix));
        if (!match) return null;

        return {
            name: cookieName,
            value: decodeCookieValue(match.slice(prefix.length)),
            source: 'document.cookie',
        };
    }

    function normalizeCookie(cookie, source) {
        return {
            ...cookie,
            value: decodeCookieValue(cookie.value),
            source,
        };
    }

    async function listCookiesSafe(details) {
        try {
            return await listCookies(details);
        } catch (error) {
            console.debug('[Cursor My Manager] cookie lookup failed:', details, error);
            return [];
        }
    }

    async function getCookie(cookieName) {
        const pageUrls = [...new Set([
            location.href.split('#')[0],
            `${location.origin}${location.pathname}`,
            `${location.origin}/`,
            'https://cursor.com/',
            'https://www.cursor.com/',
        ])];

        const lookups = [];

        for (const url of pageUrls) {
            lookups.push({ url, name: cookieName });
            lookups.push({ url, name: cookieName, partitionKey: {} });
        }

        lookups.push(
            { domain: 'cursor.com', name: cookieName },
            { domain: '.cursor.com', name: cookieName },
        );

        for (const details of lookups) {
            const cookies = await listCookiesSafe(details);
            if (cookies.length > 0) {
                return normalizeCookie(cookies[0], 'GM.cookie');
            }
        }

        for (const url of pageUrls) {
            for (const details of [{ url }, { url, partitionKey: {} }]) {
                const cookies = await listCookiesSafe(details);
                const match = cookies.find((cookie) => cookie.name === cookieName);
                if (match) {
                    return normalizeCookie(match, 'GM.cookie');
                }
            }
        }

        return readDocumentCookie(cookieName);
    }

    function formatLastAccessed(cookie, jwtClaims) {
        if (cookie?.lastAccessed) {
            return `Last accessed: ${formatTimestamp(cookie.lastAccessed)}`;
        }

        if (jwtClaims?.iat) {
            return `Last accessed: ${formatTimestamp(jwtClaims.iat)}`;
        }

        return 'Last accessed: —';
    }

    function formatExpiration(cookie, jwtClaims) {
        if (cookie?.session) {
            return 'Expiration: session cookie';
        }

        const expirationTimestamp = cookie?.expirationDate ?? jwtClaims?.exp;
        if (!expirationTimestamp) {
            return 'Expiration: —';
        }

        return `Expiration: ${formatTimestamp(expirationTimestamp)} ${formatHoursUntil(expirationTimestamp)}`;
    }

    function formatCookieTimings(cookie, field) {
        if (!cookie) {
            const hint = field.cookieName === 'WorkosCursorSessionToken'
                ? 'Cookie not found. In Tampermonkey: Settings → Advanced → Security → Allow scripts to access cookies → All.'
                : 'Cookie not found.';
            return hint;
        }

        const jwtClaims = field.cookieName === 'WorkosCursorSessionToken'
            ? parseSessionTokenClaims(cookie.value)
            : null;

        const timings = `${formatLastAccessed(cookie, jwtClaims)} · ${formatExpiration(cookie, jwtClaims)}`;
        if (cookie.source === 'document.cookie') {
            return `${timings} · read via document.cookie`;
        }

        return timings;
    }

    function findCellTemplate() {
        const labels = document.querySelectorAll('.dashboard-cell-label');

        for (const label of labels) {
            if (label.textContent.trim().toLowerCase() === 'first name') {
                return label.closest('.dashboard-cell');
            }
        }

        for (const label of labels) {
            if (label.textContent.trim().toLowerCase() === 'email') {
                return label.closest('.dashboard-cell');
            }
        }

        return document.querySelector('.dashboard-cell');
    }

    function findInputClassName(templateCell) {
        const localInput = templateCell?.querySelector('input');
        if (localInput) return localInput.className;

        const firstNameInput = [...document.querySelectorAll('.dashboard-cell-label')]
            .find((label) => label.textContent.trim().toLowerCase() === 'first name')
            ?.closest('.dashboard-cell')
            ?.querySelector('input');

        return firstNameInput?.className || '';
    }

    function ensureDescription(cell) {
        const content = cell.querySelector('.dashboard-cell-content');
        if (!content) return null;

        let description = content.querySelector('.dashboard-cell-description');
        if (!description) {
            description = document.createElement('div');
            description.className = 'dashboard-cell-description';
            content.appendChild(description);
        }

        return description;
    }

    function buildCookieField(container, { id, label }) {
        const existing = document.getElementById(id);
        if (existing) return existing;

        const templateCell = findCellTemplate();
        if (!templateCell) {
            throw new Error('No dashboard cell template found');
        }

        const cell = templateCell.cloneNode(true);
        cell.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
        cell.querySelectorAll('button, a[role="button"]').forEach((el) => el.remove());
        cell.querySelector('.dashboard-cell-description')?.remove();

        const labelEl = cell.querySelector('.dashboard-cell-label');
        if (labelEl) {
            labelEl.textContent = label;
        }

        const trailing = cell.querySelector('.dashboard-cell-trailing-items');
        if (!trailing) {
            throw new Error('No trailing items in template cell');
        }

        trailing.replaceChildren();

        const input = document.createElement('input');
        input.id = id;
        input.type = 'text';
        input.disabled = true;
        input.className = findInputClassName(templateCell);

        trailing.appendChild(input);
        container.appendChild(cell);
        return input;
    }

    function updateCookieField(input, cookie, field) {
        input.value = cookie?.value ?? '';

        const cell = input.closest('.dashboard-cell');
        const description = ensureDescription(cell);
        if (description) {
            description.textContent = formatCookieTimings(cookie, field);
        }
    }

    async function injectCookieFields() {
        const container = document.querySelector(INJECTION_SELECTOR);
        if (!container) return;

        for (const field of COOKIE_FIELDS) {
            const input = buildCookieField(container, field);

            try {
                const cookie = await getCookie(field.cookieName);
                updateCookieField(input, cookie, field);
            } catch (error) {
                console.error(`[Cursor My Manager] Failed to read ${field.cookieName}:`, error);
                updateCookieField(input, null, field);
            }
        }
    }

    let reRenderObserver = null;
    let initPromise = null;

    function needsReInjection() {
        return COOKIE_FIELDS.some((field) => !document.getElementById(field.id));
    }

    function watchForReRender() {
        const root = document.getElementById('student-verification');
        if (!root) return;

        if (reRenderObserver) {
            reRenderObserver.disconnect();
        }

        reRenderObserver = new MutationObserver(() => {
            if (isSettingsPage() && needsReInjection()) {
                injectCookieFields().catch((error) => {
                    console.error('[Cursor My Manager]', error);
                });
            }
        });

        reRenderObserver.observe(root, { childList: true, subtree: true });
    }

    async function init() {
        if (!isSettingsPage()) return;

        if (initPromise) return initPromise;

        initPromise = (async () => {
            try {
                await waitForElement(INJECTION_SELECTOR);
                await injectCookieFields();
                watchForReRender();
            } catch (error) {
                console.error('[Cursor My Manager]', error);
            } finally {
                initPromise = null;
            }
        })();

        return initPromise;
    }

    function onRouteChange() {
        if (isSettingsPage()) {
            init();
        }
    }

    function hookHistoryMethod(method) {
        const original = history[method].bind(history);
        history[method] = (...args) => {
            const result = original(...args);
            onRouteChange();
            return result;
        };
    }

    function watchSpaNavigation() {
        if (typeof window.onurlchange !== 'undefined') {
            window.onurlchange = onRouteChange;
        }

        window.addEventListener('popstate', onRouteChange);

        hookHistoryMethod('pushState');
        hookHistoryMethod('replaceState');

        let lastHref = location.href;
        new MutationObserver(() => {
            if (location.href !== lastHref) {
                lastHref = location.href;
                onRouteChange();
            }
        }).observe(document, { subtree: true, childList: true });
    }

    watchSpaNavigation();
    init();
})();
