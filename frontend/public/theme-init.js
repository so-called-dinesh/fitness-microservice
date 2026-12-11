;(function () {
  try {
    var stored = localStorage.getItem('pulsegrid.theme')
    var theme = stored === 'light' ? 'light' : 'dark'
    var root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
    var meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f1115' : '#f7f5ef')
  } catch {
    document.documentElement.classList.add('dark')
  }
})()
