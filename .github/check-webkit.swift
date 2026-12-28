// Run with the macOS WebKit framework so H.264 playback uses the system codecs.
import Cocoa
import WebKit

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let frame = NSRect(x: 0, y: 0, width: 390, height: 844)
let web = WKWebView(frame: frame, configuration: config)
let window = NSWindow(contentRect: frame, styleMask: [.borderless], backing: .buffered, defer: false)
window.contentView = web
window.ignoresMouseEvents = true
window.alphaValue = 0.001
window.orderBack(nil)

// A static cover is valid when the daily leader has no clip. Use a known
// published chart for the media regression, independent of today's ingestion.
let chart = "https://vibreo.es/charts/global/songs/2026-12-26"
web.load(URLRequest(url: URL(string: chart)!))

let check = """
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const assert = (value, message) => { if (!value) throw new Error(message); };
const logo = document.querySelector('body > header a[href="/"]');
assert(logo?.innerText.trim() === 'VIBREO', 'Missing brand link');
const video = document.querySelector('video');
assert(video && video.muted && video.playsInline, 'Missing inline, muted video');
const start = video.currentTime;
const animate = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)').matches;
const positions = new Set();
for (const y of [0, 240, 540, 0]) {
  window.scrollTo({top: y, behavior: 'instant'});
  await wait(600);
  const r = logo.getBoundingClientRect(), s = getComputedStyle(logo);
  assert(r.width > 0 && r.top >= 0 && r.top < 64 &&
    logo.contains(document.elementFromPoint(r.left + 5, r.top + 5)) &&
    s.opacity === '1' && s.animationName === 'none' &&
    !['transparent','rgba(0, 0, 0, 0)'].includes(s.webkitTextFillColor),
    'The base lettering must stay visible while scrolling');
  const shine = getComputedStyle(logo, '::after');
  if (animate) {
    assert(shine.animationName === 'metallic-shine' && shine.maskImage !== 'none' &&
      shine.pointerEvents === 'none', 'Missing metallic highlight');
    positions.add(shine.maskPosition);
  } else {
    assert(shine.animationName === 'none', 'Motion preferences ignored');
  }
  assert(document.documentElement.scrollWidth <= innerWidth + 1, 'Horizontal overflow');
}
assert(!animate || positions.size > 1, 'Metallic highlight did not move');
assert(!video.paused && !video.error && video.videoWidth && video.currentTime !== start &&
  getComputedStyle(video).opacity === '1', 'WebKit playback did not advance visibly');
video.dispatchEvent(new Event('error'));
await wait(900);
assert(!document.querySelector('video,iframe[src*="youtube"]') &&
  !document.body.innerText.includes('Watch on YouTube') && document.querySelector('h1'),
  'Video failure should leave only the static header and chart');
return true;
"""

let ready = "document.querySelector('video')?.currentTime > 0"
func poll() {
  web.evaluateJavaScript(ready) { result, _ in
    guard result as? Bool == true else {
      DispatchQueue.main.asyncAfter(deadline: .now() + 1) { poll() }
      return
    }
    web.callAsyncJavaScript(check, arguments: [:], in: nil, in: .page) { result in
      switch result {
      case .success:
        print("WebKit passed: opaque brand and metallic highlight, narrow layout, MP4 playback and static fallback")
        exit(0)
      case .failure(let error):
        print("WebKit check failed", error)
        exit(1)
      }
    }
  }
}
DispatchQueue.main.asyncAfter(deadline: .now() + 1) { poll() }
DispatchQueue.main.asyncAfter(deadline: .now() + 75) {
  print("Timed out waiting for WebKit to play the published reference clip")
  exit(1)
}
app.run()
