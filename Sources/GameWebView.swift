import SwiftUI
import WebKit

struct GameWebView: UIViewRepresentable {

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = .all
        config.suppressesIncrementalRendering = false

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 7.0 / 255.0, green: 11.0 / 255.0, blue: 22.0 / 255.0, alpha: 1.0)
        web.isMultipleTouchEnabled = true
        web.allowsBackForwardNavigationGestures = false
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.bouncesZoom = false
        web.scrollView.minimumZoomScale = 1.0
        web.scrollView.maximumZoomScale = 1.0
        web.scrollView.isMultipleTouchEnabled = true
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.showsVerticalScrollIndicator = false
        web.scrollView.showsHorizontalScrollIndicator = false

        if let url = Bundle.main.url(forResource: "index", withExtension: "html") {
            web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        } else {
            let html = "<html><body style=\"background:#070b16;color:#fff;font:16px -apple-system\">index.html non trovato</body></html>"
            web.loadHTMLString(html, baseURL: nil)
        }

        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
