/**
 * The extension has no popup: clicking the toolbar button opens the app itself,
 * as a page of its own, so the queue can be as wide as the window.
 */
chrome.action.onClicked.addListener(() => {
  void chrome.tabs.create({ url: chrome.runtime.getURL('index.html') })
})
