import UIKit
import WebKit

final class GameViewController: UIViewController, WKNavigationDelegate {

    private var webView: WKWebView!
    private let schemeHandler = LocalSchemeHandler()
    private let hapticsBridge = HapticsBridge()

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.bottom, .top] }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { [.landscapeLeft, .landscapeRight] }

    override func viewDidLoad() {
        super.viewDidLoad()

        let abyssColor = UIColor(red: 5.0 / 255.0, green: 12.0 / 255.0, blue: 21.0 / 255.0, alpha: 1.0)
        view.backgroundColor = abyssColor

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.setURLSchemeHandler(schemeHandler, forURLScheme: "app")

        let contentController = WKUserContentController()
        contentController.add(hapticsBridge, name: "haptics")

        // Disable iOS long-press text callout & pinch-zoom override outside game canvas
        let lockScript = WKUserScript(
            source: "document.documentElement.style.webkitTouchCallout='none';document.documentElement.style.webkitUserSelect='none';",
            injectionTime: .atDocumentEnd,
            forMainFrameOnly: true
        )
        contentController.addUserScript(lockScript)
        config.userContentController = contentController

        let wv = WKWebView(frame: view.bounds, configuration: config)
        wv.translatesAutoresizingMaskIntoConstraints = false
        wv.navigationDelegate = self
        wv.isOpaque = false
        wv.backgroundColor = abyssColor
        wv.scrollView.backgroundColor = abyssColor
        wv.scrollView.isScrollEnabled = false
        wv.scrollView.bounces = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.allowsLinkPreview = false

        view.addSubview(wv)
        NSLayoutConstraint.activate([
            wv.topAnchor.constraint(equalTo: view.topAnchor),
            wv.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            wv.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            wv.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])

        self.webView = wv

        if let startURL = URL(string: "app://localhost/index.html") {
            wv.load(URLRequest(url: startURL))
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // Automatic recovery if iOS reclaims WebContent memory while suspended in background
        webView.reload()
    }
}
