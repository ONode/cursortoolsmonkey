**MutationObserver Techniques Deep Dive** – Perfect for userscripts! 🚀

This is one of the **most important advanced skills** for modern Tampermonkey/Violentmonkey scripts in 2026. Single-page apps (X/Twitter, YouTube, Reddit, Shopify, React sites) load content dynamically — `setTimeout` or `window.onload` fails constantly. **MutationObserver** solves this elegantly and efficiently.

### Why Use It?
- Watches DOM changes **as they happen** (added/removed nodes, attributes, text).
- Far better than polling (`setInterval` every 500ms).
- Native, lightweight, and widely supported.
- Perfect for “element appears later” problems common in userscripts.

### 1. Basic Setup (Core Pattern)
```javascript
// ==UserScript==
// @run-at       document-start   // Often best for SPAs
// ==/UserScript==

const callback = (mutationsList, observer) => {
  for (const mutation of mutationsList) {
    if (mutation.type === 'childList') {
      console.log('Child nodes changed!');
      // Check for your target element here
    } else if (mutation.type === 'attributes') {
      console.log(`Attribute ${mutation.attributeName} changed`);
    }
  }
};

const observer = new MutationObserver(callback);
observer.observe(document.body, {
  childList: true,     // Watch for add/remove children
  subtree: true,       // Watch entire tree (most common in userscripts)
  attributes: false,   // Set true only if you need attribute changes
});
```

**Pro tip**: Start with `@run-at document-start` + `document.body` for maximum coverage.

### 2. Most Useful Pattern: `waitForElement` (Promise-based – copy-paste this!)
```javascript
function waitForElement(selector, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const el = document.querySelector(selector);
    if (el) return resolve(el);

    const observer = new MutationObserver(() => {
      const element = document.querySelector(selector);
      if (element) {
        observer.disconnect();
        resolve(element);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    // Timeout safety
    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`waitForElement timed out for ${selector}`));
    }, timeout);
  });
}

// Usage in your script (async/await works great)
async function init() {
  try {
    const button = await waitForElement('.like-button');
    button.style.background = 'red';
    console.log('Button ready!');
  } catch (e) { console.error(e); }
}

init();
```
This is the **#1 helper** used in 90% of professional userscripts.

### 3. Advanced Patterns You’ll Love

**Pattern A: onElementAdded (runs every time matching elements appear)**
```javascript
function onElementAdded(selector, callback) {
  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1) { // Element node
          if (node.matches && node.matches(selector)) callback(node);
          else {
            const matches = node.querySelectorAll?.(selector) || [];
            matches.forEach(callback);
          }
        }
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return observer; // So you can disconnect later
}

// Example: Auto-like new tweets on X (use responsibly!)
onElementAdded('article[data-testid="tweet"]', tweet => {
  console.log('New tweet appeared!', tweet);
  // Add your UI or automation here
});
```

**Pattern B: SPA Navigation / URL Change Detector** (great for React Router)
```javascript
let lastUrl = location.href;
const urlObserver = new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    console.log('SPA navigated to:', location.href);
    // Re-run your init function here
    initFeatures();
  }
});
urlObserver.observe(document, { subtree: true, childList: true });
```

**Pattern C: Watch Specific Attributes or Classes**
```javascript
observer.observe(target, {
  attributes: true,
  attributeFilter: ['class', 'data-state'], // Only these attributes
  childList: true,
  subtree: true
});
```

**Pattern D: Bulk Processing + Auto-Disconnect** (very performant)
```javascript
let processed = new Set();
const obs = new MutationObserver(() => {
  document.querySelectorAll('.target-item:not(.processed)').forEach(el => {
    if (!processed.has(el)) {
      processElement(el);
      processed.add(el);
    }
  });
  // Optional: disconnect if you only care about initial load
  // if (document.querySelectorAll('.target-item').length > 50) obs.disconnect();
});
```

### 4. Performance & Pro Tips (2026 Edition)
- **Target narrowly** when possible (`document.querySelector('#main-feed')` instead of `body`).
- Always `observer.disconnect()` when done.
- Use `mutation.addedNodes` + `node.matches()` for speed.
- Avoid heavy work inside the callback — debounce if needed.
- For very chatty sites (X/Twitter), add a small `requestIdleCallback` wrapper.
- If a site overrides `MutationObserver` (rare anti-tamper), save a reference early at `document-start` and restore it.

### 5. Common Pitfalls & Fixes
- Element exists before observer starts → Check manually first (like in `waitForElement`).
- Shadow DOM → Use `document.querySelector` inside shadow roots or switch to `::part()` CSS.
- Too many observers → Reuse one global observer + filter inside callback.
- Memory leaks → Always disconnect + remove references.

### Alternatives (When to Use)
- **Polling** → Only as last resort (e.g. `setInterval` with 300ms cap).
- **ResizeObserver / IntersectionObserver** → For size/visibility.
- **document.arrive** polyfill (tiny library via `@require`).
- **MutationObserver + Promise.race** for advanced timing.

Would you like me to:
- Give you a **full reusable helper library** (5 functions in one block)?
- Build a **complete example script** for a specific site (X, YouTube, Reddit, Amazon, etc.)?
- Show **TypeScript version** or **webpack-ready modular** setup?
- Explore **combining MutationObserver with GM_xmlhttpRequest / storage**?

Just say the word (or describe your exact use case) and I’ll generate the ready-to-paste code! 🔥

What are you planning to build?