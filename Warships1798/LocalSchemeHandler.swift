import Foundation
import WebKit

/// Serves `WebBundle/` over `app://localhost/...` so WebGL2, Web Audio, and `localStorage` run cleanly offline
/// without `file://` cross-origin restrictions or external servers.
final class LocalSchemeHandler: NSObject, WKURLSchemeHandler {

    private let mimeTypes: [String: String] = [
        "html": "text/html; charset=utf-8",
        "css":  "text/css; charset=utf-8",
        "js":   "application/javascript; charset=utf-8",
        "json": "application/json; charset=utf-8",
        "png":  "image/png",
        "jpg":  "image/jpeg",
        "jpeg": "image/jpeg",
        "svg":  "image/svg+xml",
        "ico":  "image/x-icon",
        "txt":  "text/plain; charset=utf-8"
    ]

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let reqURL = urlSchemeTask.request.url,
              let bundleRoot = Bundle.main.resourceURL?.appendingPathComponent("WebBundle", isDirectory: true) else {
            urlSchemeTask.didFailWithError(URLError(.fileDoesNotExist))
            return
        }

        var relPath = reqURL.path
        if relPath.isEmpty || relPath == "/" {
            relPath = "/index.html"
        }
        if relPath.hasPrefix("/") {
            relPath.removeFirst()
        }

        let targetURL = bundleRoot.appendingPathComponent(relPath).standardizedFileURL
        let rootStd = bundleRoot.standardizedFileURL.path

        // Guard against directory traversal outside WebBundle
        guard targetURL.path.hasPrefix(rootStd),
              FileManager.default.fileExists(atPath: targetURL.path),
              let data = try? Data(contentsOf: targetURL) else {
            urlSchemeTask.didFailWithError(URLError(.fileDoesNotExist))
            return
        }

        let ext = targetURL.pathExtension.lowercased()
        let mime = mimeTypes[ext] ?? "application/octet-stream"
        let headers: [String: String] = [
            "Content-Type": mime,
            "Content-Length": "\(data.count)",
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "public, max-age=3600"
        ]

        if let response = HTTPURLResponse(
            url: reqURL,
            statusCode: 200,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) {
            urlSchemeTask.didReceive(response)
            urlSchemeTask.didReceive(data)
            urlSchemeTask.didFinish()
        } else {
            urlSchemeTask.didFailWithError(URLError(.cannotParseResponse))
        }
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        // Synchronous local bundle reads complete immediately.
    }
}
