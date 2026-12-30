import SafariServices
import SwiftUI
import WebKit

/// Gives the drawing pages their files. Everything comes from inside the app; only photos of a published card come from the server.
final class LocalFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "thiepmoi", home = "thiepmoi://thiepmoi.pureeye.art"
    private var running = Set<ObjectIdentifier>()
    private let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "jpg": "image/jpeg", "png": "image/png", "webp": "image/webp", "svg": "image/svg+xml", "woff2": "font/woff2", "woff": "font/woff", "ttf": "font/ttf", "m4a": "audio/mp4", "mp3": "audio/mpeg", "json": "application/json"]

    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        guard let u = t.request.url else { return }
        var p = u.path
        if p.hasPrefix("/photo/") { remote(p, u, t); return }
        if p.isEmpty || p == "/" { p = "/cards" }
        if (p as NSString).pathExtension.isEmpty { p += ".html" }
        let root = Pictures.web.standardizedFileURL.path, f = Pictures.web.appendingPathComponent(p).standardizedFileURL
        guard f.path.hasPrefix(root + "/"), let d = try? Data(contentsOf: f, options: .mappedIfSafe) else { answer(t, u, 404, [:], Data()); return }
        var h = ["Content-Type": types[f.pathExtension] ?? "application/octet-stream", "Access-Control-Allow-Origin": "*", "Accept-Ranges": "bytes"]
        // music asks for pieces of the file
        if let r = t.request.value(forHTTPHeaderField: "Range"), r.hasPrefix("bytes="), !d.isEmpty {
            let q = r.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false).map { Int($0) }
            let a = max(0, q.first.flatMap { $0 } ?? 0), b = min(d.count - 1, q.count > 1 ? q[1] ?? d.count - 1 : d.count - 1)
            guard a <= b else { answer(t, u, 416, ["Content-Range": "bytes */\(d.count)"], Data()); return }
            h["Content-Range"] = "bytes \(a)-\(b)/\(d.count)"
            answer(t, u, 206, h, d.subdata(in: a..<(b + 1)))
        } else { answer(t, u, 200, h, d) }
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) { running.remove(ObjectIdentifier(t)) }
    private func remote(_ p: String, _ u: URL, _ t: WKURLSchemeTask) {
        let k = ObjectIdentifier(t)
        running.insert(k)
        Task { @MainActor in
            let d = await Server.picture(p)
            guard self.running.remove(k) != nil else { return }
            self.answer(t, u, d == nil ? 404 : 200, ["Content-Type": "image/jpeg", "Access-Control-Allow-Origin": "*"], d ?? Data())
        }
    }
    private func answer(_ t: WKURLSchemeTask, _ u: URL, _ s: Int, _ h: [String: String], _ d: Data) {
        var h = h
        h["Content-Length"] = String(d.count)
        t.didReceive(HTTPURLResponse(url: u, statusCode: s, httpVersion: "HTTP/1.1", headerFields: h)!)
        t.didReceive(d)
        t.didFinish()
    }
}

struct MadeFile: Identifiable { let id = UUID(); let url: URL }
struct Outside: Identifiable { let id = UUID(); let url: URL }

/// Talks with the drawing page: files, printing, sharing, the server, contacts.
@MainActor final class Engine: NSObject, ObservableObject, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate {
    @Published var file: MadeFile?
    @Published var outside: Outside?
    @Published var canGoBack = false
    @Published var loading = true
    var onMade: ((String, String, String, Bool) -> Void)?
    private(set) var view: WKWebView!
    private let path: String
    private var watch: NSKeyValueObservation?
    private var picker: ContactPicker?

    init(path: String, change: Bool) {
        self.path = path
        super.init()
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(LocalFiles(), forURLScheme: LocalFiles.scheme)
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "app")
        let cfg: [String: Any] = ["lang": Lang.code, "change": change, "contacts": L("contacts")]
        let j = String(data: try! JSONSerialization.data(withJSONObject: cfg), encoding: .utf8)!
        let s = try! String(contentsOf: Bundle.main.url(forResource: "bridge", withExtension: "js")!, encoding: .utf8).replacingOccurrences(of: "__CFG__", with: j)
        c.userContentController.addUserScript(WKUserScript(source: s, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        view = WKWebView(frame: .zero, configuration: c)
        view.navigationDelegate = self
        view.uiDelegate = self
        view.isOpaque = false
        view.backgroundColor = .white
        view.scrollView.keyboardDismissMode = .interactive
        watch = view.observe(\.canGoBack) { [weak self] v, _ in let b = v.canGoBack; Task { @MainActor in self?.canGoBack = b } }
        view.load(URLRequest(url: URL(string: LocalFiles.home + path)!))
    }
    func close() {
        view.stopLoading()
        view.configuration.userContentController.removeAllScriptMessageHandlers()
        view.loadHTMLString("", baseURL: nil)
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard m.frameInfo.securityOrigin.protocol == LocalFiles.scheme, let b = m.body as? [String: Any], let what = b["do"] as? String else { replyHandler(nil, "no"); return }
        let s = { (k: String) in b[k] as? String ?? "" }
        switch what {
        case "api":
            let body = b["text"] is String ? s("text").data(using: .utf8) : b["data"] is String ? Data(base64Encoded: s("data")) : nil
            Task {
                do {
                    let (n, d) = try await Server.call(s("method"), s("path"), key: s("key"), type: s("type"), body: body)
                    replyHandler(["status": n, "body": String(data: d, encoding: .utf8) ?? ""], nil)
                } catch { replyHandler(nil, "offline") }
            }
            return
        case "contacts":
            picker = ContactPicker { [weak self] l in self?.picker = nil; replyHandler(l, nil) }
            picker?.show()
            return
        case "file":
            let name = (s("name") as NSString).lastPathComponent, f = FileManager.default.temporaryDirectory.appendingPathComponent(name.isEmpty ? "card" : name)
            if let d = Data(base64Encoded: s("data")), (try? d.write(to: f)) != nil { file = MadeFile(url: f) }
        case "print": Printer.page(view)
        case "share": Sharing.show([s("text"), URL(string: s("url")) as Any].filter { !($0 is String) || !($0 as! String).isEmpty })
        case "copy": UIPasteboard.general.string = s("text")
        case "made":
            let l = b["lists"] as? [String: [[String: Any]]] ?? [:], id = s("id")
            let w = !(view.url?.path.hasPrefix("/cards") ?? false)
            let name = (l["cm-mine"] ?? []) + (l["wi-mine"] ?? [])
            onMade?(id, s("key"), name.first { $0["id"] as? String == id }?["n"] as? String ?? "", w)
        default: break
        }
        replyHandler(nil, nil)
    }

    // pages of the app stay here; maps, calendars and other websites open outside
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = a.request.url else { decisionHandler(.cancel); return }
        if u.scheme == LocalFiles.scheme, a.targetFrame != nil { decisionHandler(.allow); return }
        if ["about", "blob", "data"].contains(u.scheme ?? "") { decisionHandler(.allow); return }
        decisionHandler(.cancel)
        open(u)
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { open(u) }
        return nil
    }
    private func open(_ u: URL) {
        guard u.scheme == "https" || u.scheme == "http" else { return }
        if u.host?.hasSuffix("google.com") == true { UIApplication.shared.open(u) } else { outside = Outside(url: u) }
    }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { loading = false }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: L("ok"), style: .default) { _ in completionHandler() })
        present(a) { completionHandler() }
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: L("cancel"), style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: L("ok"), style: .default) { _ in completionHandler(true) })
        present(a) { completionHandler(false) }
    }
    private func present(_ a: UIAlertController, or no: () -> Void) { if let t = UIApplication.front { t.present(a, animated: true) } else { no() } }
}

private struct EngineView: UIViewRepresentable {
    let engine: Engine
    func makeUIView(context: Context) -> WKWebView { engine.view }
    func updateUIView(_ v: WKWebView, context: Context) {}
}

/// A drawing page with the bars of the app around it.
struct EngineScreen: View {
    let title: String
    var design: Design?
    var own = false
    var change = false
    @EnvironmentObject var model: Model
    @Environment(\.dismiss) private var dismiss
    @StateObject private var engine: Engine
    init(title: String, path: String, design: Design? = nil, change: Bool = false, own: Bool = false) {
        self.title = title
        self.design = design
        self.own = own || change
        self.change = change
        _engine = StateObject(wrappedValue: Engine(path: path, change: change))
    }
    var body: some View {
        EngineView(engine: engine)
            .overlay { if engine.loading { ProgressView() } }
            .ignoresSafeArea(.container, edges: .bottom)
            .navigationTitle(title)
            .navigationBarTitleDisplayMode(.inline)
            .navigationBarBackButtonHidden(true)
            .toolbar(.hidden, for: .tabBar)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button { if engine.canGoBack && !own { engine.view.goBack() } else { dismiss() } } label: { HStack(spacing: 4) { Image(systemName: "chevron.left").fontWeight(.semibold); Text(L("back")) } }.accessibilityIdentifier("back")
                }
                ToolbarItem(placement: .navigationBarTrailing) {
                    if let d = design {
                        Button { if model.liked.contains(d.id) { model.liked.remove(d.id) } else { model.liked.insert(d.id) } } label: { Image(systemName: model.liked.contains(d.id) ? "heart.fill" : "heart") }
                            .accessibilityLabel(L(model.liked.contains(d.id) ? "unlike" : "like"))
                    }
                }
            }
            .sheet(item: $engine.file) { FileSheet(file: $0.url) }
            .sheet(item: $engine.outside) { Browser(url: $0.url).ignoresSafeArea() }
            .onAppear {
                if change { engine.onMade = { _, _, _, _ in dismiss() } } else if !own { engine.onMade = { model.made(id: $0, key: $1, name: $2, wedding: $3) } }
            }
    }
}

struct Browser: UIViewControllerRepresentable {
    let url: URL
    func makeUIViewController(context: Context) -> SFSafariViewController { SFSafariViewController(url: url) }
    func updateUIViewController(_ c: SFSafariViewController, context: Context) {}
}
