// Shows a message instead of a blank page when the app bundle can't load, e.g. when a filter blocks
// one of its files. React isn't running at that point, so this stays outside the bundle; it is a
// separate file because the CSP (vercel.json) doesn't allow inline scripts.
;(function () {
  function showMessage() {
    var root = document.getElementById('root')
    if (!root || root.childElementCount > 0) return

    var dark = false
    try {
      dark = localStorage.getItem('skale:theme') === 'dark'
    } catch (e) {
      // storage is unavailable: keep the light theme
    }

    var box = document.createElement('div')
    box.setAttribute('role', 'alert')
    box.style.cssText =
      'min-height:100vh;box-sizing:border-box;padding:24px;display:flex;flex-direction:column;' +
      'align-items:center;justify-content:center;gap:16px;text-align:center;' +
      'font-family:system-ui,sans-serif;line-height:1.5;' +
      (dark ? 'background:#000;color:#fff' : 'background:#efefef;color:#000')

    var title = document.createElement('h1')
    title.textContent = 'SKALE Portal failed to load'
    title.style.cssText = 'margin:0;font-size:20px;font-weight:600'

    var text = document.createElement('p')
    text.textContent =
      'Some of its files could not be downloaded. Reload the page. If that does not help, a browser ' +
      'extension, antivirus, VPN or network filter may be blocking them: try another browser or network.'
    text.style.cssText = 'margin:0;max-width:480px;font-size:14px'

    var button = document.createElement('button')
    button.type = 'button'
    button.textContent = 'Reload page'
    button.style.cssText =
      'padding:12px 24px;border:0;border-radius:999px;font:inherit;font-size:14px;font-weight:600;' +
      'cursor:pointer;' +
      (dark ? 'background:#fff;color:#000' : 'background:#000;color:#fff')
    button.addEventListener('click', function () {
      window.location.reload()
    })

    box.append(title, text, button)
    root.append(box)
  }

  // Load errors don't bubble, hence the capture phase. The entry script also fails when any file it
  // statically imports does.
  window.addEventListener(
    'error',
    function (event) {
      var target = event.target
      if (target instanceof HTMLScriptElement && target.type === 'module') showMessage()
    },
    true
  )
})()
