/* The hub's own behaviour: search, re-inking the book in another palette, the
   motion plate, and marking where the reader is in the on-this-page rail.

   Nothing here runs at rest. Every effect answers a press, a key or the reader
   scrolling to a heading, and the page reads fully with this script absent:
   the search button then does nothing, the palette stays the default and the
   rail is a plain list of links. */
(function () {
  'use strict';
  var KEY = 'prismata-design-system-v1';
  var root = document.body ? document.body.getAttribute('data-root') || './' : './';

  /* Re-inking. The saved preference is the Playground's own, so a palette
     chosen here is the palette the Playground opens in, and the other way. */
  function readState() {
    var state = window.Prismata ? Prismata.normalize() : {};
    try {
      var saved = localStorage.getItem(KEY);
      if (saved && window.Prismata) state = Prismata.normalize(JSON.parse(saved));
    } catch (error) { /* storage blocked: the default palette stands */ }
    return state;
  }
  function applyState(state) {
    if (!window.Prismata) return;
    var dark = matchMedia('(prefers-color-scheme: dark)').matches;
    var mode = state.mode === 'system' ? (dark ? 'dark' : 'light') : state.mode;
    var vars = Prismata.resolve(state, mode);
    for (var name in vars) document.documentElement.style.setProperty(name, vars[name]);
  }
  function markPalette(id) {
    document.querySelectorAll('[data-palette]').forEach(function (button) {
      var on = button.getAttribute('data-palette') === id;
      if (button.getAttribute('role') === 'radio') {
        button.setAttribute('aria-checked', String(on));
        button.tabIndex = on ? 0 : -1;
      } else {
        button.setAttribute('aria-pressed', String(on));
      }
    });
  }
  function usePalette(id) {
    var state = readState();
    state.palette = id;
    if (window.Prismata) state = Prismata.normalize(state);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (error) { /* this page only */ }
    applyState(state);
    markPalette(id);
  }
  function initPalettes() {
    var buttons = document.querySelectorAll('[data-palette]');
    if (!buttons.length) return;
    markPalette(readState().palette);
    buttons.forEach(function (button) {
      button.addEventListener('click', function () { usePalette(button.getAttribute('data-palette')); });
    });
    /* The rail is a radio group: arrows move the choice, as a radio group's do. */
    var rail = document.querySelector('.palette-rail');
    if (rail) rail.addEventListener('keydown', function (event) {
      var radios = Array.prototype.slice.call(rail.querySelectorAll('[role=radio]'));
      var i = radios.indexOf(document.activeElement);
      if (i < 0) return;
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!step) return;
      if (getComputedStyle(rail).direction === 'rtl' && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) step = -step;
      event.preventDefault();
      var next = radios[(i + step + radios.length) % radios.length];
      next.focus();
      usePalette(next.getAttribute('data-palette'));
    });
  }

  /* The motion plate plays the material's own recipe on the specimen. */
  function initMotion() {
    var specimen = document.getElementById('motion-specimen');
    if (!specimen) return;
    document.querySelectorAll('[data-play]').forEach(function (button) {
      button.addEventListener('click', function () {
        if (!window.PrismataMotion) return;
        var recipe = button.getAttribute('data-play');
        specimen.className = specimen.className.replace(/\bpr-(plastic|frost|resin|haze)\b/g, '').trim() + ' pr-' + recipe;
        PrismataMotion.play(specimen, recipe);
      });
    });
  }

  /* On this page: the heading the reader has reached is marked current. */
  function initRail() {
    var links = document.querySelectorAll('.hub-rail-list a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var byId = {};
    links.forEach(function (link) { byId[decodeURIComponent(link.hash.slice(1))] = link; });
    var headings = Object.keys(byId).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var current = null;
    var observer = new IntersectionObserver(function (records) {
      records.forEach(function (record) {
        if (record.isIntersecting) current = record.target.id;
      });
      var top = headings.filter(function (h) { return h.getBoundingClientRect().top < 140; });
      var id = top.length ? top[top.length - 1].id : (current || headings[0].id);
      links.forEach(function (link) {
        if (byId[id] === link) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '0px 0px -60% 0px' });
    headings.forEach(function (h) { observer.observe(h); });
  }

  /* Search: a dialog over every page and every section heading the build
     found. Results are a listbox the arrow keys move through. */
  function initSearch() {
    var dialog = document.querySelector('[data-search]');
    var index = window.PRISMATA_SEARCH || [];
    if (!dialog || !index.length) return;
    var input = dialog.querySelector('#hub-search-input');
    var list = dialog.querySelector('#hub-search-results');
    var empty = dialog.querySelector('.hub-search-empty');
    var active = -1;
    var opener = null;

    function score(entry, words) {
      var title = entry.t.toLowerCase();
      var where = entry.s.toLowerCase();
      var total = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (title.indexOf(w) === 0) total += 6;
        else if (title.indexOf(' ' + w) >= 0) total += 4;
        else if (title.indexOf(w) >= 0) total += 2;
        else if (where.indexOf(w) >= 0) total += 1;
        else return 0;
      }
      return total + (entry.k === 'page' ? 2 : 0);
    }
    function render() {
      var words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      var found = words.length
        ? index.map(function (e) { return [score(e, words), e]; }).filter(function (p) { return p[0] > 0; })
            .sort(function (a, b) { return b[0] - a[0]; }).slice(0, 12).map(function (p) { return p[1]; })
        : index.filter(function (e) { return e.k === 'page'; });
      list.textContent = '';
      found.forEach(function (entry, i) {
        var item = document.createElement('li');
        item.setAttribute('role', 'option');
        item.id = 'hub-search-option-' + i;
        var link = document.createElement('a');
        link.href = root + entry.p;
        link.tabIndex = -1;
        var title = document.createElement('span');
        title.className = 'hub-result-title';
        title.textContent = entry.t;
        var where = document.createElement('span');
        where.className = 'hub-result-where';
        where.textContent = entry.k === 'page' ? entry.s : 'In ' + entry.s;
        link.appendChild(title);
        link.appendChild(where);
        item.appendChild(link);
        list.appendChild(item);
      });
      empty.hidden = found.length > 0;
      move(found.length ? 0 : -1);
    }
    function move(i) {
      var options = list.querySelectorAll('[role=option]');
      options.forEach(function (o) { o.setAttribute('aria-selected', 'false'); });
      active = i;
      if (i >= 0 && options[i]) {
        options[i].setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', options[i].id);
        options[i].scrollIntoView({ block: 'nearest' });
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    }
    function open(from) {
      opener = from || document.activeElement;
      if (!dialog.open) dialog.showModal();
      input.value = '';
      render();
      input.focus();
    }
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (event) {
      var count = list.querySelectorAll('[role=option]').length;
      if (event.key === 'ArrowDown' && count) { event.preventDefault(); move((active + 1) % count); }
      else if (event.key === 'ArrowUp' && count) { event.preventDefault(); move((active - 1 + count) % count); }
      else if (event.key === 'Enter') {
        event.preventDefault();
        var chosen = list.querySelectorAll('[role=option] a')[active];
        if (chosen) location.href = chosen.href;
      }
    });
    list.addEventListener('click', function (event) {
      if (event.target.closest('a')) dialog.close();
    });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (opener && opener.focus) opener.focus();
    });
    document.querySelectorAll('[data-search-open]').forEach(function (button) {
      button.addEventListener('click', function () { open(button); });
    });
    document.addEventListener('keydown', function (event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.open) dialog.close(); else open();
      } else if (event.key === '/' && !dialog.open && !/input|textarea|select/i.test(document.activeElement.tagName)
                 && !document.activeElement.isContentEditable) {
        event.preventDefault();
        open();
      }
    });
    /* Ctrl rather than ⌘ on systems without a Command key. */
    if (!/Mac|iPhone|iPad/.test(navigator.platform || '')) {
      document.querySelectorAll('.hub-kbd').forEach(function (k) { k.textContent = 'Ctrl K'; });
    }
  }

  /* The section menu lists the whole site, so the current page can sit below
     its fold: bring it into the menu's own view, at once, without moving the
     page. */
  function initMenu() {
    var menu = document.getElementById('site-menu');
    var current = menu && menu.querySelector('[aria-current=page]');
    if (!current || menu.scrollHeight <= menu.clientHeight) return;
    var offset = current.getBoundingClientRect().top - menu.getBoundingClientRect().top;
    if (offset > menu.clientHeight - 80) menu.scrollTop = offset - menu.clientHeight / 3;
  }

  function init() {
    initMenu();
    initPalettes();
    initMotion();
    initRail();
    initSearch();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
