// System WebKit runner (Safari's engine) for scripts/qa/seek-accuracy/run.mjs.
// Loads a URL with autoplay allowed and exits when document.title == "DONE" or timeout elapses.
// Compiled automatically into .qa-cache/seek/wk by run.mjs when missing.
// Manual compile: swiftc -O scripts/qa/seek-accuracy/wk.swift -o .qa-cache/seek/wk

import WebKit
import AppKit

guard CommandLine.arguments.count >= 2,
      let url = URL(string: CommandLine.arguments[1]) else {
    fputs("Usage: wk <url> [timeoutSeconds]\n", stderr)
    exit(1)
}

let timeout = CommandLine.arguments.count >= 3 ? (Double(CommandLine.arguments[2]) ?? 3600.0) : 3600.0

let app = NSApplication.shared
app.setActivationPolicy(.accessory)

let config = WKWebViewConfiguration()
config.mediaTypesRequiringUserActionForPlayback = []

let view = WKWebView(frame: NSRect(x: 0, y: 0, width: 1200, height: 800), configuration: config)
let window = NSWindow(
    contentRect: NSRect(x: -3000, y: -3000, width: 1200, height: 800),
    styleMask: [.borderless],
    backing: .buffered,
    defer: false
)
window.contentView = view
window.orderBack(nil)
view.load(URLRequest(url: url))

let end = Date().addingTimeInterval(timeout)
Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { _ in
    if view.title == "DONE" || Date() > end {
        print(view.title ?? "nil")
        exit(0)
    }
}

app.run()
