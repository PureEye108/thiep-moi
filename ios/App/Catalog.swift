import SwiftUI

/// One design. kind: bd birthday, nb baby, wo wedding online, wp wedding on paper.
struct Design: Codable, Hashable, Identifiable {
    let k: String, id: String, n: [String], s: [String], c: String
    var name: String { n[Lang.vi ? 1 : 0] }
}

struct Style: Codable, Hashable, Identifiable { let id: String, n: [String]; var name: String { n[Lang.index] } }

struct Catalog: Codable {
    let designs: [Design], styles: [String: [Style]]
    static let all: Catalog = {
        let u = Bundle.main.url(forResource: "catalog", withExtension: "json")!
        return try! JSONDecoder().decode(Catalog.self, from: Data(contentsOf: u))
    }()
}

enum Pictures {
    private static let kept = NSCache<NSString, UIImage>()
    static let web = Bundle.main.resourceURL!.appendingPathComponent("web")
    /// the small picture of a design, with sample words in Vietnamese or English
    static func file(_ d: Design) -> URL {
        let l = Lang.vi ? "vi" : "en"
        switch d.k {
        case "wo": return web.appendingPathComponent("img/web-\(d.id)-\(l).jpg")
        case "wp": return web.appendingPathComponent("img/set-\(d.id)-\(l).jpg")
        default: return Bundle.main.resourceURL!.appendingPathComponent("Gallery/\(d.id)-\(l).webp")
        }
    }
    static func ready(_ d: Design) -> UIImage? { kept.object(forKey: file(d).path as NSString) }
    static func load(_ d: Design) async -> UIImage? {
        let f = file(d)
        if let i = kept.object(forKey: f.path as NSString) { return i }
        let i = await Task.detached(priority: .userInitiated) { () -> UIImage? in guard let i = UIImage(contentsOfFile: f.path) else { return nil }; return i.preparingForDisplay() ?? i }.value
        if let i { kept.setObject(i, forKey: f.path as NSString) }
        return i
    }
}

struct DesignPicture: View {
    let design: Design
    @State private var image: UIImage?
    var ratio: CGFloat { design.k == "wo" ? 390 / 780 : design.k == "wp" ? 500 / 785 : 334 / 482 }
    var body: some View {
        ZStack {
            Color(.secondarySystemFill)
            if let i = image ?? Pictures.ready(design) { Image(uiImage: i).resizable().scaledToFill() }
        }
        .aspectRatio(ratio, contentMode: .fit)
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
        .task(id: Pictures.file(design)) { if let i = await Pictures.load(design) { image = i } }
    }
}
