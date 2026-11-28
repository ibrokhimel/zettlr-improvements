(() => {
  const { dialog, Notification } = process.mainModule.require('electron')
  globalThis.__dlg = []
  globalThis.__answers = []   // queue of { response } or { filePath }
  const next = (dflt) => globalThis.__answers.length ? globalThis.__answers.shift() : dflt
  const strip = o => { try { return JSON.parse(JSON.stringify(o)) } catch { return String(o) } }
  if (!globalThis.__orig) globalThis.__orig = { mb: dialog.showMessageBox, mbs: dialog.showMessageBoxSync, eb: dialog.showErrorBox, sd: dialog.showSaveDialog, show: Notification.prototype.show }
  const pick = a => a.find(x => x && typeof x === 'object' && !('webContents' in x)) ?? {}
  dialog.showMessageBox = async (...a) => { const o = pick(a); const ans = next({ response: o.cancelId ?? 0 }); __dlg.push({ type: 'messageBox', title: o.title, message: o.message, detail: o.detail, buttons: o.buttons, answered: ans.response }); return { response: ans.response, checkboxChecked: false } }
  dialog.showMessageBoxSync = (...a) => { const o = pick(a); const ans = next({ response: o.cancelId ?? 0 }); __dlg.push({ type: 'messageBoxSync', message: o.message, buttons: o.buttons, answered: ans.response }); return ans.response }
  dialog.showErrorBox = (title, content) => { __dlg.push({ type: 'errorBox', title, content }) }
  dialog.showSaveDialog = async (...a) => { const o = pick(a); const ans = next({ filePath: undefined }); __dlg.push({ type: 'saveDialog', defaultPath: o.defaultPath, answered: ans.filePath }); return { canceled: !ans.filePath, filePath: ans.filePath } }
  Notification.prototype.show = function () { __dlg.push({ type: 'notification', title: this.title, body: this.body }) }
  return 'hooked'
})()
