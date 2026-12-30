import Foundation

/// The server of thiepmoi.pureeye.art keeps the online cards and the answers of the guests.
enum Server {
    static let web = "https://thiepmoi.pureeye.art"
    struct Failure: Error { let status: Int }
    private static let session: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 40
        return URLSession(configuration: c)
    }()
    static func call(_ method: String, _ path: String, key: String = "", type: String = "", body: Data? = nil) async throws -> (Int, Data) {
        guard path.hasPrefix("/api/"), let u = URL(string: web + path) else { throw Failure(status: 0) }
        var r = URLRequest(url: u)
        r.httpMethod = method
        r.httpBody = body
        if !key.isEmpty { r.setValue(key, forHTTPHeaderField: "x-key") }
        if !type.isEmpty { r.setValue(type, forHTTPHeaderField: "content-type") }
        let (d, a) = try await session.data(for: r)
        return ((a as? HTTPURLResponse)?.statusCode ?? 0, d)
    }
    static func picture(_ path: String) async -> Data? {
        guard path.hasPrefix("/photo/"), let u = URL(string: web + path), let (d, a) = try? await session.data(from: u), (a as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return d
    }

    struct Details: Decodable {
        struct D: Decodable { var kind: String?; var use: String?; var tpl: String; var who: String?; var n1: String?; var n2: String?; var date: String?; var time: String?; var venue: String?; var addr: String?; var at: Double? }
        let d: D
    }
    struct Reply: Decodable, Identifiable { let id: Int, name: String, coming: Int, people: Int, wish: String? }
    private struct Replies: Decodable { let list: [Reply] }
    static func esc(_ s: String) -> String { s.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? "" }
    private static func good(_ x: (Int, Data)) throws -> Data { guard x.0 == 200 else { throw Failure(status: x.0) }; return x.1 }
    static func details(_ c: SavedCard) async throws -> Details.D { try JSONDecoder().decode(Details.self, from: good(await call("GET", "/api/invites?id=" + esc(c.id), key: c.key))).d }
    static func replies(_ c: SavedCard) async throws -> [Reply] { try JSONDecoder().decode(Replies.self, from: good(await call("GET", "/api/replies?id=" + esc(c.id), key: c.key))).list }
    static func remove(_ r: Reply, of c: SavedCard) async throws { _ = try good(await call("DELETE", "/api/replies?id=\(esc(c.id))&n=\(r.id)", key: c.key)) }
    static func delete(_ c: SavedCard) async throws { _ = try good(await call("DELETE", "/api/invites?id=" + esc(c.id), key: c.key)) }
}
