(function () {
  "use strict";

  var newTabSelector = '.author__urls a[href], .archive__item.journal-entry--linked a[rel~="external"][href]';

  function configureLink(link) {
    var href = link.getAttribute("href");

    if (!href || href.charAt(0) === "#" || /^\s*javascript:/i.test(href)) {
      return;
    }

    link.setAttribute("target", "_blank");

    var rel = (link.getAttribute("rel") || "").split(/\s+/).filter(Boolean);
    if (rel.indexOf("noopener") === -1) rel.push("noopener");
    if (rel.indexOf("noreferrer") === -1) rel.push("noreferrer");
    link.setAttribute("rel", rel.join(" "));
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll(newTabSelector), configureLink);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
