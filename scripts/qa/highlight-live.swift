import AppKit
import Foundation
import WebKit

// System WebKit (Safari engine) runner for scripts/qa/highlight-live.mjs.
// Usage: highlight-live-wk <job.json>
// Job JSON: { url, storage, script, width, height, timeoutSec }
// Sets localStorage at document start in a non-persistent data store with
// autoplay allowed, loads the URL, evaluates the probe async JS, prints the
// JSON result to stdout, and exits.

struct Job: Decodable {
    let url: String
    let storage: [String: String]
    let script: String
    let width: Double?
    let height: Double?
    let timeoutSec: Double?
}

func emit(_ obj: [String: Any]) -> Never {
    if let data = try? JSONSerialization.data(withJSONObject: obj, options: []),
       let text = String(data: data, encoding: .utf8) {
        print(text)
    } else {
        print("{\"error\":\"json encode failed\"}")
    }
    fflush(stdout)
    exit(0)
}

func emitRawJSON(_ text: String) -> Never {
    print(text)
    fflush(stdout)
    exit(0)
}

guard CommandLine.arguments.count >= 2 else {
    emit(["error": "missing job json path"])
}

let jobPath = CommandLine.arguments[1]
guard let jobData = try? Data(contentsOf: URL(fileURLWithPath: jobPath)),
      let job = try? JSONDecoder().decode(Job.self, from: jobData),
      let targetURL = URL(string: job.url) else {
    emit(["error": "invalid job json"])
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)

let activity = ProcessInfo.processInfo.beginActivity(
    options: .userInitiated,
    reason: "Keep WebKit requestAnimationFrame active during highlight QA"
)
_ = activity

let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
config.mediaTypesRequiringUserActionForPlayback = []

if let storageData = try? JSONSerialization.data(withJSONObject: job.storage, options: []),
   let storageJSON = String(data: storageData, encoding: .utf8) {
    let initSource = """
    try {
      const s = \(storageJSON);
      for (const k of Object.keys(s)) localStorage.setItem(k, s[k]);
    } catch (_) {}
    """
    let userScript = WKUserScript(
        source: initSource,
        injectionTime: .atDocumentStart,
        forMainFrameOnly: true
    )
    config.userContentController.addUserScript(userScript)
}

let width = job.width ?? 1280
let height = job.height ?? 800
let timeoutSec = job.timeoutSec ?? 75

let webView = WKWebView(frame: NSRect(x: 0, y: 0, width: width, height: height), configuration: config)
let occlusionSel = Selector(("_setWindowOcclusionDetectionEnabled:"))
if webView.responds(to: occlusionSel), let imp = webView.method(for: occlusionSel) {
    typealias SetOcclusionFn = @convention(c) (AnyObject, Selector, Bool) -> Void
    let fn = unsafeBitCast(imp, to: SetOcclusionFn.self)
    fn(webView, occlusionSel, false)
}

let screenOrigin = NSScreen.main?.frame.origin ?? NSPoint(x: 0, y: 0)
let window = NSWindow(
    contentRect: NSRect(x: screenOrigin.x, y: screenOrigin.y, width: width, height: height),
    styleMask: [.borderless],
    backing: .buffered,
    defer: false
)
window.alphaValue = 0.01
window.ignoresMouseEvents = true
window.level = NSWindow.Level(rawValue: NSWindow.Level.normal.rawValue - 1)
window.contentView = webView
window.orderBack(nil)

var probeStarted = false

final class RunnerDelegate: NSObject, WKNavigationDelegate {
    let script: String
    init(script: String) {
        self.script = script
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if probeStarted { return }
        probeStarted = true
        webView.callAsyncJavaScript(
            script,
            arguments: [:],
            in: nil,
            in: .page
        ) { result in
            switch result {
            case .success(let value):
                if let str = value as? String {
                    emitRawJSON(str)
                } else if JSONSerialization.isValidJSONObject(value),
                          let data = try? JSONSerialization.data(withJSONObject: value, options: []),
                          let text = String(data: data, encoding: .utf8) {
                    emitRawJSON(text)
                } else {
                    emit(["error": "unexpected probe return value"])
                }
            case .failure(let err):
                emit(["error": err.localizedDescription])
            }
        }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        emit(["error": "navigation failed: \(error.localizedDescription)"])
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        emit(["error": "navigation error: \(error.localizedDescription)"])
    }
}

let delegate = RunnerDelegate(script: job.script)
webView.navigationDelegate = delegate

Timer.scheduledTimer(withTimeInterval: timeoutSec, repeats: false) { _ in
    emit(["error": "webkit runner timeout after \(Int(timeoutSec))s"])
}

webView.load(URLRequest(url: targetURL))
app.run()
