(function () {
  'use strict';

  var root = document.documentElement;
  var picker = document.querySelector('[data-theme-picker]');

  if (!picker) {
    return;
  }

  var storageKey = 'homepage-theme';
  var systemQuery = window.matchMedia('(prefers-color-scheme: dark)');
  var trigger = picker.querySelector('[data-theme-trigger]');
  var menu = picker.querySelector('[data-theme-menu]');
  var options = Array.prototype.slice.call(picker.querySelectorAll('[data-theme-option]'));
  var themeColor = document.querySelector('[data-home-theme-color]');
  var giscusContainer = document.querySelector('.giscus-comments');
  var giscusObserver = null;
  var giscusSyncTimers = [];
  var preference = readPreference();

  function readPreference() {
    try {
      var saved = window.localStorage.getItem(storageKey);
      return saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch (error) {
      return 'system';
    }
  }

  function resolvedTheme() {
    if (preference === 'light' || preference === 'dark') {
      return preference;
    }

    return systemQuery.matches ? 'dark' : 'light';
  }

  function sendGiscusTheme(frame, theme) {
    if (!frame || !frame.contentWindow) {
      return;
    }

    frame.contentWindow.postMessage({
      giscus: {
        setConfig: {
          theme: theme
        }
      }
    }, 'https://giscus.app');
    frame.setAttribute('data-journal-theme', theme);
  }

  function syncGiscusTheme(theme) {
    var script = document.querySelector('.giscus-comments script[src="https://giscus.app/client.js"]');
    var frame = document.querySelector('iframe.giscus-frame');

    if (script) {
      script.setAttribute('data-theme', theme);
    }

    if (!frame) {
      return false;
    }

    if (frame.getAttribute('data-journal-theme-bound') !== 'true') {
      frame.setAttribute('data-journal-theme-bound', 'true');
      frame.addEventListener('load', function () {
        sendGiscusTheme(frame, resolvedTheme());
      });
    }

    sendGiscusTheme(frame, theme);
    return true;
  }

  function scheduleGiscusThemeSync(theme) {
    giscusSyncTimers.forEach(function (timer) {
      window.clearTimeout(timer);
    });
    giscusSyncTimers = [];

    syncGiscusTheme(theme);

    [120, 500, 1400].forEach(function (delay) {
      giscusSyncTimers.push(window.setTimeout(function () {
        if (resolvedTheme() === theme) {
          syncGiscusTheme(theme);
        }
      }, delay));
    });
  }

  function observeGiscus() {
    if (!giscusContainer || !window.MutationObserver) {
      return;
    }

    giscusObserver = new MutationObserver(function () {
      syncGiscusTheme(resolvedTheme());
    });
    giscusObserver.observe(giscusContainer, {
      childList: true,
      subtree: true
    });

    scheduleGiscusThemeSync(resolvedTheme());
  }

  function persistPreference() {
    try {
      if (preference === 'system') {
        window.localStorage.removeItem(storageKey);
      } else {
        window.localStorage.setItem(storageKey, preference);
      }
    } catch (error) {}
  }

  function updateInterface() {
    var resolved = resolvedTheme();

    options.forEach(function (option) {
      var isSelected = option.getAttribute('data-theme-option') === preference;
      option.setAttribute('aria-checked', String(isSelected));
      option.setAttribute('tabindex', isSelected ? '0' : '-1');
    });

    trigger.setAttribute(
      'aria-label',
      'Appearance: ' + (preference === 'system' ? 'System' : preference.charAt(0).toUpperCase() + preference.slice(1)) +
      ', currently ' + resolved
    );
    trigger.setAttribute('data-resolved-theme', resolved);

    if (themeColor) {
      themeColor.setAttribute('content', resolved === 'dark' ? '#11110f' : '#f7f5f1');
    }

    scheduleGiscusThemeSync(resolved);
  }

  function applyPreference(nextPreference, shouldPersist) {
    preference = nextPreference === 'light' || nextPreference === 'dark' ? nextPreference : 'system';

    if (preference === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', preference);
    }

    if (shouldPersist) {
      persistPreference();
    }

    updateInterface();
  }

  function openMenu() {
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');

    var selected = picker.querySelector('[aria-checked="true"]');
    if (selected) {
      selected.focus();
    }
  }

  function closeMenu(restoreFocus) {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');

    if (restoreFocus) {
      trigger.focus();
    }
  }

  trigger.addEventListener('click', function () {
    if (menu.hidden) {
      openMenu();
    } else {
      closeMenu(false);
    }
  });

  options.forEach(function (option) {
    option.addEventListener('click', function () {
      applyPreference(option.getAttribute('data-theme-option'), true);
      closeMenu(true);
    });

    option.addEventListener('keydown', function (event) {
      var currentIndex = options.indexOf(option);
      var nextIndex = currentIndex;

      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        nextIndex = (currentIndex + 1) % options.length;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        nextIndex = (currentIndex - 1 + options.length) % options.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = options.length - 1;
      } else if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
        return;
      } else {
        return;
      }

      event.preventDefault();
      applyPreference(options[nextIndex].getAttribute('data-theme-option'), true);
      options[nextIndex].focus();
    });
  });

  document.addEventListener('click', function (event) {
    if (!menu.hidden && !picker.contains(event.target)) {
      closeMenu(false);
    }
  });

  window.addEventListener('storage', function (event) {
    if (event.key === storageKey) {
      applyPreference(readPreference(), false);
    }
  });

  var handleSystemChange = function () {
    if (preference === 'system') {
      updateInterface();
    }
  };

  if (systemQuery.addEventListener) {
    systemQuery.addEventListener('change', handleSystemChange);
  } else if (systemQuery.addListener) {
    systemQuery.addListener(handleSystemChange);
  }

  applyPreference(preference, false);
  observeGiscus();

  window.requestAnimationFrame(function () {
    root.classList.add('theme-ready');
  });
}());
