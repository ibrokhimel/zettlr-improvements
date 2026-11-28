// Minimal CDP client. Usage:
//   node cdp.mjs main  "<js expression>"        -> evaluate in Electron main process (port 9229)
//   node cdp.mjs page  "<js expression>"        -> evaluate in main window renderer (port 9222)
//   node cdp.mjs shot  <out.png>                -> screenshot of main window
//   node cdp.mjs key   <key> [modifiers]        -> dispatch a key (modifiers: ctrl,shift,alt)
//   node cdp.mjs type  "<text>"                 -> insert text
//   node cdp.mjs click <x> <y>                  -> mouse click
import fs from 'node:fs'

const [mode, ...rawArgs] = process.argv.slice(2)
const args = rawArgs.map(a => a.startsWith('@') ? fs.readFileSync(a.slice(1), 'utf8') : a)

async function targets (port) {
  const res = await fetch(`http://127.0.0.1:${port}/json/list`)
  return res.json()
}

function connect (url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    let id = 0
    const pending = new Map()
    ws.onmessage = ev => {
      const msg = JSON.parse(ev.data)
      if (msg.id !== undefined && pending.has(msg.id)) {
        pending.get(msg.id)(msg)
        pending.delete(msg.id)
      }
    }
    ws.onerror = reject
    ws.onopen = () => resolve({
      send: (method, params = {}) => new Promise(res => {
        const myId = ++id
        pending.set(myId, res)
        ws.send(JSON.stringify({ id: myId, method, params }))
      }),
      close: () => ws.close()
    })
  })
}

async function pageClient () {
  const list = await targets(9222)
  const want = process.env.CDP_URL_MATCH ?? 'main_window'
  const t = list.find(t => t.type === 'page' && t.url.includes(want)) ?? list.find(t => t.type === 'page')
  if (t === undefined) throw new Error('no page target: ' + JSON.stringify(list.map(t => t.url)))
  return connect(t.webSocketDebuggerUrl)
}

async function evaluate (client, expression) {
  const r = await client.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, includeCommandLineAPI: true })
  if (r.result?.exceptionDetails) {
    return 'EXCEPTION: ' + (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text)
  }
  if (r.error) return 'ERROR: ' + JSON.stringify(r.error)
  return r.result.result.value
}

const out = v => console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 2))

if (mode === 'main') {
  const list = await targets(9229)
  const c = await connect(list[0].webSocketDebuggerUrl)
  out(await evaluate(c, args[0]))
  c.close()
} else if (mode === 'page') {
  const c = await pageClient()
  out(await evaluate(c, args[0]))
  c.close()
} else if (mode === 'shot') {
  const c = await pageClient()
  const r = await c.send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(args[0], Buffer.from(r.result.data, 'base64'))
  out('saved ' + args[0])
  c.close()
} else if (mode === 'key') {
  const c = await pageClient()
  const mods = (args[1] ?? '').split(',')
  const modifiers = (mods.includes('alt') ? 1 : 0) | (mods.includes('ctrl') ? 2 : 0) | (mods.includes('shift') ? 8 : 0)
  const key = args[0]
  const code = key.length === 1 ? 'Key' + key.toUpperCase() : key
  const vk = key.length === 1 ? key.toUpperCase().charCodeAt(0) : ({ Enter: 13, Escape: 27, Backspace: 8, Tab: 9 })[key]
  for (const type of ['rawKeyDown', 'keyUp']) {
    await c.send('Input.dispatchKeyEvent', { type, key, code, modifiers, windowsVirtualKeyCode: vk })
  }
  out('ok')
  c.close()
} else if (mode === 'type') {
  const c = await pageClient()
  await c.send('Input.insertText', { text: args[0] })
  out('ok')
  c.close()
} else if (mode === 'click') {
  const c = await pageClient()
  const [x, y] = args.map(Number)
  for (const type of ['mousePressed', 'mouseReleased']) {
    await c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
  }
  out('ok')
  c.close()
}

if (mode === 'clickfind' || mode === 'dblfind' || mode === 'rclickfind' || mode === 'hoverfind') {
  const c = await pageClient()
  const [sel, re, idx] = args
  const pos = await evaluate(c, `(() => { const els = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => new RegExp(${JSON.stringify(re)}).test([e.getAttribute('aria-label') ?? '', e.getAttribute('title') ?? '', e.textContent.trim()].join('|'))); const e = els[${Number(idx ?? 0)}]; if (!e) return null; e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); return { x: r.x + r.width/2, y: r.y + r.height/2, n: els.length } })()`)
  if (pos === null || typeof pos !== 'object') { out('NOT FOUND ' + sel + ' ' + re + ' ' + pos); process.exit(1) }
  if (mode === 'hoverfind') {
    await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pos.x, y: pos.y })
  } else {
    const button = mode === 'rclickfind' ? 'right' : 'left'
    const clicks = mode === 'dblfind' ? 2 : 1
    for (let i = 1; i <= clicks; i++) {
      await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pos.x, y: pos.y })
      await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pos.x, y: pos.y, button, clickCount: i })
      await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pos.x, y: pos.y, button, clickCount: i })
    }
  }
  out(`ok (${pos.n} matches)`)
  c.close()
}
