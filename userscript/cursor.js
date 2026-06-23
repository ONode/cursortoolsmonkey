// ==UserScript==
// @name         Cursor My Manager
// @namespace    http://tampermonkey.net/
// @version      2026-06-23.1
// @description  try to take over the world!
// @author       You
// @match        https://cursor.com/dashboard/settings
// @icon         https://www.google.com/s2/favicons?sz=64&domain=cursor.com
// @grant        GM.cookie.list
// @grant        GM_cookie.list
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    const COOKIE_NAME = 'WorkosCursorSessionToken';
    const INJECTION_SELECTOR = '#student-verification .dashboard-subSection-list, #student-verification .dashboard-section-list';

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
        throw new Error('Cookie API unavailable. Enable GM.cookie.list grant.');
    }

    function decodeCookieValue(value) {
        try {
            return decodeURIComponent(value);
        } catch {
            return value;
        }
    }

    async function getWorkosSessionToken() {
        const lookups = [
            { url: 'https://cursor.com' },
            { domain: 'cursor.com' },
            { domain: '.cursor.com' },
        ];

        for (const details of lookups) {
            const cookies = await listCookies({ ...details, name: COOKIE_NAME });
            if (cookies.length > 0) {
                return decodeCookieValue(cookies[0].value);
            }
        }

        return '';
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

    function buildAuthTokenField(container) {
        const existing = document.getElementById('auth-token');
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
            labelEl.textContent = 'Auth Token';
        }

        const trailing = cell.querySelector('.dashboard-cell-trailing-items');
        if (!trailing) {
            throw new Error('No trailing items in template cell');
        }

        trailing.replaceChildren();

        const input = document.createElement('input');
        input.id = 'auth-token';
        input.type = 'text';
        input.disabled = true;
        input.className = findInputClassName(templateCell);

        trailing.appendChild(input);
        container.appendChild(cell);
        return input;
    }

    async function injectAuthToken() {
        const container = document.querySelector(INJECTION_SELECTOR);
        if (!container) return null;

        const input = buildAuthTokenField(container);
        input.value = await getWorkosSessionToken();
        return input;
    }

    function watchForReRender() {
        const root = document.getElementById('student-verification');
        if (!root || root.dataset.authTokenObserver) return;

        root.dataset.authTokenObserver = '1';
        const observer = new MutationObserver(() => {
            if (!document.getElementById('auth-token')) {
                injectAuthToken().catch((error) => {
                    console.error('[Cursor My Manager]', error);
                });
            }
        });

        observer.observe(root, { childList: true, subtree: true });
    }

    async function init() {
        try {
            await waitForElement(INJECTION_SELECTOR);
            await injectAuthToken();
            watchForReRender();
        } catch (error) {
            console.error('[Cursor My Manager]', error);
        }
    }

    init();
})();
