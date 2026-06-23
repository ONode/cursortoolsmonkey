**Here’s a detailed, leveled breakdown of the skills you need to develop high-quality userscripts** (Tampermonkey, Violentmonkey, Greasemonkey, ScriptCat, etc.).

Userscripts are plain JavaScript files that run on specific websites to modify behavior, add features, remove annoyances, automate tasks, etc. No full browser extension required—just the manager + your script.

### Level 1: Beginner (You can start building simple scripts immediately)
- **JavaScript fundamentals** (strong intermediate level required):
  - Variables, functions, arrays/objects, loops, conditionals.
  - ES6+ (arrow functions, `const`/`let`, template literals, `async`/`await`, `Promise`, `fetch`).
  - DOM API: `document.querySelector`, `querySelectorAll`, `createElement`, `append`, `innerHTML` (use carefully), `addEventListener`, `classList`.
- **HTML + CSS basics**:
  - Understand page structure.
  - CSS selectors (ID, class, attribute, `:nth-child`).
  - Injecting styles (`GM_addStyle` or `<style>` tag).
- **Browser DevTools mastery**:
  - Elements/Inspector tab → find stable selectors.
  - Console → test code snippets live on the target site.
  - Sources/Network tabs → debug & inspect APIs.
- **Userscript manager setup**:
  - Install Tampermonkey / Violentmonkey.
  - Create new script via the monkey icon.

**Key new concept**: The **metadata block** at the top of every script:
```javascript
// ==UserScript==
// @name         My Cool Script
// @namespace    https://example.com
// @version      1.0
// @description  Does awesome things on example.com
// @author       You
// @match        https://example.com/*     // ← crucial
// @grant        none                      // or GM_* you use
// @run-at       document-idle             // default
// ==/UserScript==
```

### Level 2: Intermediate (Most useful scripts live here)
- **Full metadata mastery**:
  - `@match` / `@include` / `@exclude` (use `@match` for security).
  - `@grant` (list every GM API you use, or `none`).
  - `@run-at` (`document-start`, `document-end`, `document-idle`).
  - `@require` (external JS libraries), `@resource` (CSS/images), `@connect` (for external domains).
  - `@updateURL` / `@downloadURL` for auto-updates.
- **Tampermonkey / Violentmonkey GM_* APIs** (most important ones):
  - `GM_addStyle(css)`
  - `GM_getValue` / `GM_setValue` / `GM_deleteValue` (persistent storage)
  - `GM_xmlhttpRequest` (cross-origin requests — better than `fetch`)
  - `GM_registerMenuCommand` (add menu items)
  - `GM_notification`, `GM_openInTab`, `GM_setClipboard`
  - `GM_info`, `GM_log`
  - Newer ones: `GM_addElement`, `GM_download`, cookie/audio APIs, `window.onurlchange`
- **Dynamic content handling** (critical for 2026 web — React/SPA sites):
  - `MutationObserver`
  - Custom `waitForKeyElements` or `waitForSelector` functions
  - `document.arrive` polyfill or polling fallback
- **Safe code patterns**:
  - IIFE wrapper + `'use strict';`
  - Avoid polluting `unsafeWindow` unless needed
  - Event delegation

**Typical skeleton**:
```javascript
// ==UserScript== ... metadata ...
(function() {
    'use strict';
    const observer = new MutationObserver(() => { /* your logic */ });
    observer.observe(document.body, { childList: true, subtree: true });
})();
```

### Level 3: Advanced / Pro (Production-quality, shareable scripts)
- Professional development workflow:
  - VS Code + userscript template (webpack/esbuild + live reload via local `@require` or file watcher).
  - TypeScript support (optional but clean).
  - Git + version control.
- Reverse-engineering skills:
  - Find hidden APIs via Network tab.
  - Stable selectors (data attributes, not fragile classes).
  - Bypass some CSPs / anti-tamper (carefully & ethically).
- Complex features:
  - Full config UI (`GM_config` or custom modal + storage).
  - Background scripts (ScriptCat only) or `@background`.
  - Keyboard shortcuts, floating panels, drag-and-drop.
  - Multi-site support + compatibility layers.
- Publishing & maintenance:
  - GreasyFork / OpenUserJS upload.
  - Proper `@antifeature`, `@supportURL`, update system.
  - Security (avoid `eval`, sanitize inputs).
- Performance & robustness:
  - Throttling/debouncing, memory leak prevention.
  - Work in frames vs `@noframes`.
  - Sandbox mode (`@sandbox true`).

### Tools & Best Practices You Should Adopt
- Editor: VS Code + extensions (JavaScript (ES6) code snippets, Prettier).
- Testing: Always test snippets in console first.
- Debugging: Tampermonkey’s built-in editor + console filters.
- Modern tip (2026): Many devs prompt AI (“Write a Tampermonkey script that…”) then debug/fix.

### Recommended Learning Path (2–4 weeks to intermediate)
1. Install Tampermonkey + create your first “Hello World” (hide an ad or add a button).
2. Read full **Tampermonkey Documentation** (metadata + all GM APIs) — it’s the bible.
3. Follow these excellent tutorials:
   - Hibbard.eu Tampermonkey tutorial (classic button example).
   - Violentmonkey “Creating a userscript” guide.
   - freeCodeCamp articles on userscripts.
4. Study real scripts on GreasyFork.org (sort by “Top rated”).
5. Build 3 small scripts on sites you use daily.
6. Level up with MutationObserver + storage examples.

**✅ Tampermonkey Pro Script Setup Guide (2026 Edition)**  
Based directly on the official Tampermonkey FAQ (especially the Firefox v5.5.0 section you linked) + Documentation + years of best practices.

This is the exact workflow I recommend for clean, maintainable, secure, and performant scripts.

### 1. Installation & First-Time Setup (FAQ Q100–Q102)
1. Install **Tampermonkey for Firefox** from addons.mozilla.org (or your linked version 5.5.0).
2. After install → click the monkey icon → **Dashboard** (or `Ctrl/Cmd + Shift + Y`).
3. Go to **Settings** tab and apply these recommended defaults:
   - **General** → Config Mode: **Advanced**
   - **Security** → CSP handling: **Auto** (or “Yes” if you inject styles often)
   - **Security** → Subresource Integrity: **Validate if possible**
   - **Editor** → Indent: 2 or 4 spaces, Line numbers + Folding: On
   - **Experimental** → Enable `window.onurlchange` (very useful for SPAs)

**Firefox tip (v5.5.0)**: Grant the extension “Access your data on all websites” when prompted — this is normal and required.

### 2. Create a New Script the Right Way
1. Monkey icon → **Create a new script** (or Dashboard → + button).
2. Immediately replace the default template with the **Professional Skeleton** below.

### 3. Recommended Full Metadata Header (Best Practice)
```javascript
// ==UserScript==
// @name              My Awesome Userscript
// @namespace         https://github.com/yourname
// @version           1.0.0
// @description       Detailed description. What it does and why it's useful.
// @author            Your Name
// @match             https://example.com/*          // ← Be as specific as possible!
// @match             https://*.example.com/*
// @exclude           https://example.com/login
// @icon              https://www.example.com/favicon.ico
// @grant             GM_addStyle
// @grant             GM_getValue
// @grant             GM_setValue
// @grant             GM_registerMenuCommand
// @grant             GM_notification
// @grant             GM_xmlhttpRequest
// @grant             window.onurlchange             // modern SPA support
// @connect           api.example.com                // required for external requests
// @require           https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js
// @resource          myCSS   https://.../style.css
// @run-at            document-start                 // or document-idle / document-end
// @sandbox           javascript                     // default is safe
// @noframes
// @antifeature       tracking                      // be honest if any
// @updateURL         https://.../script.user.js    // auto-update
// @downloadURL       https://.../script.user.js
// @supportURL        https://github.com/.../issues
// ==/UserScript==
```

**Key FAQ-backed explanations**:
- `@match` > `@include` (more secure + faster).
- List **every** GM API you actually use under `@grant` (never use `GM_*` without declaring).
- `@connect` is mandatory for `GM_xmlhttpRequest` to external domains.
- `@run-at document-start` + observers = best for dynamic sites.

### 4. Professional Code Skeleton (Copy-Paste This)
```javascript
// ==UserScript== ... (header above) ...

(function () {
    'use strict';

    // === Config & Storage ===
    const config = {
        enabled: GM_getValue('enabled', true),
        // ... your settings
    };

    // === Reusable Helpers (from our previous chats) ===
    function waitForElement(selector, timeout = 15000) { /* paste our waitForElement */ }
    function onResize(selector, cb) { /* paste our ResizeObserver helper */ }

    // === Main Logic ===
    function init() {
        console.log('🚀 My Awesome Userscript started');

        // Example: Mutation + Resize combo
        onResize('#main-container', (entry) => {
            console.log('Container resized to', entry.contentBoxSize[0].inlineSize);
        });

        // Your code here
        GM_registerMenuCommand('Toggle Script', () => {
            config.enabled = !config.enabled;
            GM_setValue('enabled', config.enabled);
            GM_notification('Script ' + (config.enabled ? 'enabled' : 'disabled'));
        });
    }

    // === Smart Start (handles SPA + late loading) ===
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // SPA navigation support
    window.onurlchange = () => init();

})();   // ← Always wrap in IIFE
```

### 5. Development Workflow (FAQ Q402 – External Editor)
- **Recommended**: VS Code + Tampermonkey’s “Allow access to file URLs” + local file workflow (or use the built-in editor + “Export/Import”).
- Advanced users: webpack-userscript-template + `@require` a local dev server.
- Always test in **Console** first → then paste into script.

### 6. Security & Common FAQ Fixes (Q300–Q304, Q404)
- Never use `@grant none` unless your script only uses vanilla JS.
- Always declare `@connect` and `@antifeature`.
- For Firefox CSP issues: Settings → Security → “Add Tampermonkey to the site’s CSP” = Yes.
- Blacklisted script? Check Dashboard → Blacklist settings.
- Scripts not running? 
  - Wrong `@match`
  - `@run-at` too early/late
  - Developer Mode off (rare on Firefox)
  - Page uses frames → remove `@noframes` or target correctly

### 7. Final Checklist Before Publishing
- [ ] All used GM_ functions declared in `@grant`
- [ ] `@match` as narrow as possible
- [ ] `@updateURL` + version bumping
- [ ] Tested on target site (including SPA navigation)
- [ ] IIFE + `'use strict'`
- [ ] Observers disconnected properly (optional but pro)
- [ ] Exported backup in Dashboard

**All Possible `@grant` Values for Tampermonkey Userscripts** (Complete 2026 List)

The `@grant` directive tells Tampermonkey **which special APIs** your script wants to use.  
You **must** declare every GM function you call, otherwise it will be blocked or undefined.

### How to Use It (Best Practice)
```javascript
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_xmlhttpRequest
// @grant        none          // ← Only use this if you need ZERO GM APIs
```

**Pro tip from Tampermonkey FAQ & Docs**: Only grant what you actually use. This keeps your script more secure and avoids unnecessary permission prompts.

### Complete List of Valid `@grant` Values

| `@grant` Value                  | What it enables                              | Common Use Case in Userscripts                          | Required? |
|-------------------------------|----------------------------------------------|---------------------------------------------------------|-----------|
| `none`                        | Vanilla JavaScript only (no GM APIs)        | Pure DOM tweaks, no storage or network                 | Yes if no APIs |
| `GM_addStyle`                 | Inject CSS                                   | Styling your UI, hiding elements                       | Very common |
| `GM_addElement`               | Create & append any element safely           | Adding buttons, modals                                 | Common |
| `GM_getValue` / `GM_setValue` | Persistent storage (key-value)               | Saving user settings, toggles                          | Extremely common |
| `GM_deleteValue` / `GM_listValues` | Storage management                        | Reset settings, list configs                           | Sometimes |
| `GM_xmlhttpRequest`           | Cross-origin AJAX (bypasses CORS)            | Fetching data from other sites/APIs                    | Very common |
| `GM_registerMenuCommand`      | Add items to Tampermonkey menu               | Toggle script, open settings                           | Highly recommended |
| `GM_notification`             | Desktop/browser notifications                | Alerts, success messages                               | Common |
| `GM_openInTab`                | Open links in new tabs (background option)   | "Open all links" buttons                               | Common |
| `GM_setClipboard`             | Copy text to clipboard                       | Copy buttons                                           | Common |
| `GM_download`                 | Trigger file downloads                       | Export data                                            | Sometimes |
| `GM_getResourceText` / `GM_getResourceURL` | Use `@resource` files                     | Load CSS/images without external calls                 | Useful |
| `GM_info`                     | Get script metadata (name, version, etc.)    | Logging, version checks                                | Often |
| `GM_log`                      | Log to Tampermonkey console                  | Debugging                                              | Useful |
| `GM_webRequest`               | Intercept/modify network requests            | Advanced blocking                                      | Rare |
| `GM_cookie.*`                 | Read/write cookies                           | Cookie manipulation                                    | Rare |
| `GM_audio.*`                  | Control audio/mute                           | Video enhancer scripts                                 | Niche |
| `unsafeWindow`                | Access page’s global variables               | Interact with page scripts (use with caution)          | Sometimes |
| `window.onurlchange`          | Detect SPA navigation                        | Modern sites (React, Vue, X/Twitter)                   | Recommended |

### Special/Advanced Grants
- `@grant GM_setValues` / `GM_getValues` (v5.3+ batch operations)
- `@grant GM_addValueChangeListener` (watch storage changes across tabs)

### Quick Templates You Can Copy

**Minimal script (no APIs)**  
`// @grant none`

**Typical everyday script**  
```javascript
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_notification
```

**Full-featured script (my recommended pro template)**  
```javascript
// @grant        GM_addStyle
// @grant        GM_addElement
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @grant        GM_notification
// @grant        GM_openInTab
// @grant        GM_setClipboard
// @grant        window.onurlchange
// @connect      api.example.com
```

### Important Rules (from Tampermonkey FAQ)
- If you forget a grant → the function will be `undefined` or throw an error.
- Using `unsafeWindow` without declaring it properly can cause CSP issues (especially on Firefox).
- Always add the matching `@connect` when using `GM_xmlhttpRequest`.
- For maximum compatibility across Tampermonkey/Violentmonkey → declare everything you use.
