const browserApi = globalThis.browser ?? chrome
const form = document.querySelector('form')
const status = document.querySelector('#status')
let currentTab

function webAddress(value) {
  const address = new URL(value)
  if (address.protocol !== 'https:' && address.protocol !== 'http:') throw new Error('Choose an HTTP or HTTPS address.')
  return address
}

async function initialize() {
  const [tab] = await browserApi.tabs.query({ active: true, currentWindow: true })
  currentTab = tab
  document.querySelector('#page').textContent = tab?.title ?? 'Current tab'
  const { workspace } = await browserApi.storage.local.get('workspace')
  if (workspace) form.elements.workspace.value = workspace
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  try {
    const source = webAddress(currentTab?.url)
    const target = webAddress(form.elements.workspace.value)
    if (target.username || target.password) throw new Error('Remove credentials from the workspace address.')
    target.hash = `capture?${new URLSearchParams({ title: currentTab.title || source.hostname, url: source.href })}`
    await browserApi.storage.local.set({ workspace: form.elements.workspace.value })
    await browserApi.tabs.create({ url: target.href })
    window.close()
  } catch (error) { status.textContent = error.message }
})

initialize().catch(() => { status.textContent = 'Could not read the current tab.' })
