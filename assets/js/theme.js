(function () {
  'use strict';

  var root = document.documentElement;
  var toggle = document.querySelector('[data-theme-toggle]');

  if (!toggle) {
    return;
  }

  var storageKey = 'homepage-theme';
  var themeColor = document.querySelector('[data-home-theme-color]');
  var giscusContainer = document.querySelector('.giscus-comments');
  var giscusObserver = null;
  var giscusSyncTimers = [];
  var pulseTimer = null;
  var theme = readTheme();

  function readTheme() {
    try {
      return window.localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'light';
    } catch (error) {
      return 'light';
    }
  }

  function giscusTheme(pageTheme) {
    return pageTheme === 'dark' ? 'transparent_dark' : 'light';
  }

  function sendGiscusTheme(frame, nextTheme) {
    if (!frame || !frame.contentWindow) {
      return;
    }

    frame.contentWindow.postMessage({
      giscus: {
        setConfig: {
          theme: giscusTheme(nextTheme)
        }
      }
    }, 'https://giscus.app');
    frame.setAttribute('data-journal-theme', nextTheme);
  }

  function syncGiscusTheme(nextTheme) {
    var script = document.querySelector('.giscus-comments script[src="https://giscus.app/client.js"]');
    var frame = document.querySelector('iframe.giscus-frame');

    if (script) {
      script.setAttribute('data-theme', giscusTheme(nextTheme));
    }

    if (!frame) {
      return false;
    }

    if (frame.getAttribute('data-journal-theme-bound') !== 'true') {
      frame.setAttribute('data-journal-theme-bound', 'true');
      frame.addEventListener('load', function () {
        sendGiscusTheme(frame, theme);
      });
    }

    sendGiscusTheme(frame, nextTheme);
    return true;
  }

  function scheduleGiscusThemeSync(nextTheme) {
    giscusSyncTimers.forEach(function (timer) {
      window.clearTimeout(timer);
    });
    giscusSyncTimers = [];

    syncGiscusTheme(nextTheme);

    [120, 500, 1400].forEach(function (delay) {
      giscusSyncTimers.push(window.setTimeout(function () {
        if (theme === nextTheme) {
          syncGiscusTheme(nextTheme);
        }
      }, delay));
    });
  }

  function observeGiscus() {
    if (!giscusContainer || !window.MutationObserver) {
      return;
    }

    giscusObserver = new MutationObserver(function () {
      syncGiscusTheme(theme);
    });
    giscusObserver.observe(giscusContainer, {
      childList: true,
      subtree: true
    });

    scheduleGiscusThemeSync(theme);
  }

  function persistTheme() {
    try {
      window.localStorage.setItem(storageKey, theme);
    } catch (error) {}
  }

  function updateInterface() {
    var isDark = theme === 'dark';

    root.setAttribute('data-theme', theme);
    toggle.setAttribute('aria-pressed', String(isDark));
    toggle.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');

    if (themeColor) {
      themeColor.setAttribute('content', isDark ? '#121418' : '#f3f9fd');
    }

    scheduleGiscusThemeSync(theme);
  }

  function applyTheme(nextTheme, shouldPersist) {
    theme = nextTheme === 'dark' ? 'dark' : 'light';

    if (shouldPersist) {
      persistTheme();
    }

    updateInterface();
  }

  toggle.addEventListener('click', function () {
    applyTheme(theme === 'dark' ? 'light' : 'dark', true);

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    window.clearTimeout(pulseTimer);
    toggle.classList.remove('theme-toggle--pulse');
    void toggle.offsetWidth;
    toggle.classList.add('theme-toggle--pulse');
    pulseTimer = window.setTimeout(function () {
      toggle.classList.remove('theme-toggle--pulse');
      pulseTimer = null;
    }, 650);
  });

  window.addEventListener('storage', function (event) {
    if (event.key === storageKey) {
      applyTheme(readTheme(), false);
    }
  });

  applyTheme(theme, false);
  observeGiscus();

  window.requestAnimationFrame(function () {
    root.classList.add('theme-ready');
  });
}());
