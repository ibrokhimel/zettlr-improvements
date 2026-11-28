(() => {
  const inputs = [...document.querySelectorAll('input[type=checkbox], input[type=radio]')]
  const disp = {}; inputs.forEach(i => { const d = getComputedStyle(i).display; disp[d] = (disp[d] ?? 0) + 1 })
  // Tab through the page and count focus stops on checkbox/radio inputs
  let hits = 0; const seen = new Set()
  const focusables = [...document.querySelectorAll('input, button, select, textarea, a[href], [tabindex]')].filter(e => e.tabIndex >= 0 && !e.disabled)
  for (const el of focusables) { el.focus(); if (document.activeElement === el && /checkbox|radio/.test(el.type)) { hits++ } }
  return { inputs: inputs.length, display: disp, focusableCheckOrRadio: hits }
})()
