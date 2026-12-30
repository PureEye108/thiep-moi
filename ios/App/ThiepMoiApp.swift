import SwiftUI

/// Thiệp Mời: cards for birthdays, babies and weddings, to send as a link or to print.
@main
struct ThiepMoiApp: App {
    @StateObject private var model = Model()
    var body: some Scene {
        WindowGroup { Tabs().environmentObject(model).tint(Color("Accent")) }
    }
}

enum Place: Hashable {
    case design(Design, paper: Bool)
    case tool(String, String)
    case card(String)
    case change(String)
    case more(String)
}

@MainActor final class Model: ObservableObject {
    @Published var tab = 0
    @Published var makePath: [Place] = []
    @Published var minePath: [Place] = []
    @Published var liked: Set<String> { didSet { UserDefaults.standard.set(Array(liked), forKey: "liked") } }
    @Published var cards: [SavedCard] { didSet { CardFile.save(cards) } }
    init() {
        liked = Set(UserDefaults.standard.stringArray(forKey: "liked") ?? [])
        cards = CardFile.load()
    }
    /// a card was published: remember it and show its page
    func made(id: String, key: String, name: String, wedding: Bool) {
        remember(id: id, key: key, name: name, wedding: wedding)
        tab = 1
        minePath = [.card(id)]
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { self.makePath = [] }
    }
    func remember(id: String, key: String, name: String, wedding: Bool) {
        if let i = cards.firstIndex(where: { $0.id == id }) { cards[i].key = key; if !name.isEmpty { cards[i].name = name } } else { cards.insert(SavedCard(id: id, key: key, name: name, wedding: wedding), at: 0) }
    }
    func update(_ id: String, _ f: (inout SavedCard) -> Void) { if let i = cards.firstIndex(where: { $0.id == id }) { f(&cards[i]) } }
}

struct Tabs: View {
    @EnvironmentObject var model: Model
    @AppStorage("lang") private var lang = Lang.code
    var body: some View {
        TabView(selection: $model.tab) {
            NavigationStack(path: $model.makePath) { GalleryView().navigationDestination(for: Place.self) { PlaceView(place: $0) } }
                .tabItem { Label(L("make"), systemImage: "envelope.open.fill") }.tag(0)
            NavigationStack(path: $model.minePath) { MyCardsView().navigationDestination(for: Place.self) { PlaceView(place: $0) } }
                .tabItem { Label(L("mine"), systemImage: "tray.full.fill") }.tag(1)
            NavigationStack { ToolsView().navigationDestination(for: Place.self) { PlaceView(place: $0) } }
                .tabItem { Label(L("tools"), systemImage: "checklist") }.tag(2)
            NavigationStack { SettingsView() }
                .tabItem { Label(L("settings"), systemImage: "gearshape.fill") }.tag(3)
        }
        .environment(\.locale, Lang.locale)
        .id(lang)
    }
}

struct PlaceView: View {
    let place: Place
    @EnvironmentObject var model: Model
    private func card(_ id: String) -> SavedCard? { model.cards.first { $0.id == id } }
    var body: some View {
        switch place {
        case .design(let d, let paper):
            let base = d.k == "wo" || d.k == "wp" ? "/wedding#/\(paper ? "print" : "digital")/\(d.id)" : "/cards#/\(d.k)/\(paper ? "paper" : "online")/\(d.id)"
            EngineScreen(title: d.name, path: base, design: d)
        case .tool(let id, let name): EngineScreen(title: name, path: "/cards#/tools/\(id)")
        case .card(let id): if let c = card(id) { CardView(card: c) }
        case .change(let id): if let c = card(id) { EngineScreen(title: L("edit"), path: c.page, change: true) }
        case .more(let id): if let c = card(id) { EngineScreen(title: c.name, path: c.page, own: true) }
        }
    }
}
