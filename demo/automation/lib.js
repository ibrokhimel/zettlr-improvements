window.T = {
  find: (sel, re) => [...document.querySelectorAll(sel)].filter(e => re.test(e.textContent.trim())),
  rect: e => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } },
  tree: () => [...document.querySelectorAll('.tree-item')].map(e => e.className.replace(/\s+/g, ' ').trim() + ' :: ' + (e.querySelector('.display-text')?.textContent.trim() ?? '')),
  tabs: () => [...document.querySelectorAll('[role=tab], .document-tab, #tab-container > div')].map(e => (e.getAttribute('aria-label') ?? e.textContent.trim()).slice(0, 40) + ' :: ' + e.className),
  editorText: () => [...document.querySelectorAll('.cm-content')].map(c => c.innerText.slice(0, 200))
}
'lib ok'
