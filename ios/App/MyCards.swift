import CoreImage.CIFilterBuiltins
import UserNotifications
import SwiftUI

/// A published card. The key lets only this phone change it and read the answers.
struct SavedCard: Codable, Hashable, Identifiable {
    var id: String, key: String, name: String, wedding: Bool
    var tpl: String?, kind: String?, at: Double?, dated: Bool?, seen: Int?, count: Int?, remind: Int?
    var link: String { Server.web + (wedding ? "/i/" : "/c/") + id }
    var page: String { (wedding ? "/wedding" : "/cards") + "#/my/\(id)/\(key)" + (wedding ? "" : "/c") }
    var day: Date? { dated == true ? at.map { Date(timeIntervalSince1970: $0 / 1000) } : nil }
    var design: Design? { tpl.flatMap { t in Catalog.all.designs.first { $0.id == t && $0.k == (wedding ? "wo" : kind ?? "bd") } } }
    /// days until the party
    var left: Int? { day.flatMap { Calendar.current.dateComponents([.day], from: Calendar.current.startOfDay(for: Date()), to: Calendar.current.startOfDay(for: $0)).day } }
}

enum CardFile {
    private static let file: URL = {
        let d = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d.appendingPathComponent("cards.json")
    }()
    static func load() -> [SavedCard] { (try? JSONDecoder().decode([SavedCard].self, from: Data(contentsOf: file))) ?? [] }
    static func save(_ l: [SavedCard]) { if let d = try? JSONEncoder().encode(l) { try? d.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]) } }
}

struct MyCardsView: View {
    @EnvironmentObject var model: Model
    @State private var adding = false
    @State private var link = ""
    @State private var bad = false
    var body: some View {
        Group {
            if model.cards.isEmpty {
                VStack(spacing: 14) {
                    Image(systemName: "envelope.open").font(.system(size: 60)).foregroundStyle(Color("Accent"))
                    Text(L("nocards")).font(.title2.bold())
                    Text(L("nocardsp")).foregroundStyle(.secondary).multilineTextAlignment(.center)
                    Button(L("choose")) { model.tab = 0 }.buttonStyle(.borderedProminent).controlSize(.large)
                    Button(L("add")) { adding = true }
                }.padding(30)
            } else {
                List {
                    ForEach(model.cards) { c in NavigationLink(value: Place.card(c.id)) { row(c) } }
                }.refreshable { await refresh() }
            }
        }
        .navigationTitle(L("mine"))
        .toolbar { Button { adding = true } label: { Image(systemName: "plus") }.accessibilityLabel(L("add")) }
        .task { await refresh() }
        .alert(L("add"), isPresented: $adding) {
            TextField("https://", text: $link).textInputAutocapitalization(.never).autocorrectionDisabled()
            Button(L("cancel"), role: .cancel) { link = "" }
            Button(L("ok"), action: add)
        } message: { Text(L("addp")) }
        .alert(L("addbad"), isPresented: $bad) { Button(L("ok")) {} }
    }
    private func row(_ c: SavedCard) -> some View {
        HStack(spacing: 14) {
            Group { if let d = c.design { DesignPicture(design: d) } else { Image(systemName: "envelope.fill").foregroundStyle(Color("Accent")) } }.frame(width: 52, height: 78)
            VStack(alignment: .leading, spacing: 4) {
                Text(c.name).font(.headline)
                if let d = c.day { Text(d.formatted(.dateTime.day().month(.wide).year().locale(Lang.locale))).font(.subheadline).foregroundStyle(.secondary) }
                if let n = c.count, n > (c.seen ?? 0) { Text("\(n - (c.seen ?? 0)) \(L("new"))").font(.caption.bold()).padding(.horizontal, 8).padding(.vertical, 3).background(Color("Accent"), in: Capsule()).foregroundStyle(.white) }
            }
        }.padding(.vertical, 4)
    }
    private func add() {
        defer { link = "" }
        guard let r = link.range(of: #"#/my/[^/\s]+/[^/\s?]+(/c)?"#, options: .regularExpression) else { bad = true; return }
        let p = link[r].split(separator: "/").map { String($0).removingPercentEncoding ?? "" }
        guard p.count >= 4 else { bad = true; return }
        let c = SavedCard(id: p[2], key: p[3], name: p[2], wedding: p.count == 4)
        Task {
            do { let d = try await Server.details(c); model.remember(id: c.id, key: c.key, name: d.title, wedding: d.kind == nil); model.update(c.id) { $0.take(d) } } catch { bad = true }
        }
    }
    private func refresh() async {
        for c in model.cards {
            if c.tpl == nil, let d = try? await Server.details(c) { model.update(c.id) { $0.take(d) } }
            if let r = try? await Server.replies(c) { model.update(c.id) { $0.count = r.count } }
        }
    }
}

extension Server.Details.D { var title: String { who ?? [n1, n2].compactMap { $0 }.joined(separator: " & ") } }
extension SavedCard {
    mutating func take(_ d: Server.Details.D) { name = d.title; tpl = d.tpl; kind = d.kind; at = d.at; dated = !(d.date ?? "").isEmpty; wedding = d.kind == nil }
}

/// One published card: send it, see who is coming, reminders, calendar.
struct CardView: View {
    let card: SavedCard
    @EnvironmentObject var model: Model
    @Environment(\.dismiss) private var dismiss
    @State private var info: Server.Details.D?
    @State private var replies: [Server.Reply] = []
    @State private var problem = ""
    @State private var guest = ""
    @State private var copied = false
    @State private var asking = false
    @State private var note = ""
    @State private var showQR = false
    @State private var outside: Outside?
    @State private var picker: ContactPicker?
    private var party: Bool { info.map { $0.use != "wish" && $0.use != "news" } ?? false }
    private var personal: String { let g = guest.trimmingCharacters(in: .whitespaces); return card.link + (g.isEmpty ? "" : "?to=" + Server.esc(g)) }

    var body: some View {
        List {
            Section {
                HStack(alignment: .top, spacing: 18) {
                    if let d = card.design { DesignPicture(design: d).frame(width: 110) }
                    VStack(alignment: .leading, spacing: 8) {
                        Text(card.name).font(.title2.bold())
                        if let d = card.day { Label(d.formatted(.dateTime.weekday(.wide).day().month(.wide).year().locale(Lang.locale)), systemImage: "calendar") }
                        if let v = info?.venue, !v.isEmpty { Label(v, systemImage: "mappin.and.ellipse") }
                        if let n = card.left, n >= 0 { Text(n == 0 ? L("today") : "\(n) \(L("days"))").font(.headline).foregroundStyle(Color("Accent")) }
                    }.font(.subheadline)
                }.padding(.vertical, 6)
                if !problem.isEmpty { Label(problem, systemImage: "exclamationmark.triangle").foregroundStyle(.secondary) }
            }
            Section {
                ShareLink(item: URL(string: card.link)!, message: Text(card.name)) { Label(L("share"), systemImage: "paperplane.fill") }.accessibilityIdentifier("share")
                Button { UIPasteboard.general.string = card.link; copied = true } label: { Label(L(copied ? "copied" : "copy"), systemImage: copied ? "checkmark" : "link") }
                Button { showQR = true } label: { Label(L("qr"), systemImage: "qrcode") }
                Button { outside = Outside(url: URL(string: card.link)!) } label: { Label(L("open"), systemImage: "eye") }
                NavigationLink(value: Place.change(card.id)) { Label(L("edit"), systemImage: "pencil") }
            }
            if party {
                Section(L("named")) {
                    HStack {
                        TextField(L("guest"), text: $guest)
                        Button { picker = ContactPicker { l in if let f = l.first { guest = f }; picker = nil }; picker?.show() } label: { Image(systemName: "person.crop.circle.badge.plus") }.buttonStyle(.borderless).accessibilityLabel(L("contacts"))
                    }
                    if !guest.trimmingCharacters(in: .whitespaces).isEmpty { ShareLink(item: URL(string: personal)!, message: Text(card.name)) { Label(guest, systemImage: "paperplane") } }
                }
                Section(L("replies")) {
                    if replies.isEmpty { Text(L("noreplies")).foregroundStyle(.secondary) } else {
                        HStack(spacing: 24) {
                            number(replies.filter { $0.coming == 1 }.reduce(0) { $0 + $1.people }, L("coming"))
                            number(replies.filter { $0.coming == 0 }.count, L("notcoming"))
                        }
                    }
                    ForEach(replies) { r in
                        VStack(alignment: .leading, spacing: 4) {
                            HStack { Text(r.name).font(.headline); Spacer(); Label(L(r.coming == 1 ? "yes" : "no") + (r.people > 1 ? " · \(r.people)" : ""), systemImage: r.coming == 1 ? "checkmark.circle.fill" : "xmark.circle").font(.subheadline) }
                            if let w = r.wish, !w.isEmpty { Text(w).font(.subheadline).foregroundStyle(.secondary) }
                        }.swipeActions { Button(role: .destructive) { drop(r) } label: { Text(L("remove")) } }
                    }
                }
                if let day = card.day {
                    Section {
                        Picker(selection: Binding(get: { card.remind ?? 0 }, set: { n in remind(n, day) })) { ForEach([0, 1, 3, 7], id: \.self) { Text(L("r\($0)")).tag($0) } } label: { Label(L("remind"), systemImage: "bell") }
                        Button { CalendarAdder.show(title: card.name, start: day, place: [info?.venue, info?.addr].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", "), link: card.link) } label: { Label(L("calendar"), systemImage: "calendar.badge.plus") }
                        if !note.isEmpty { Text(note).font(.footnote).foregroundStyle(.secondary) }
                    }
                }
            }
            Section {
                if card.wedding { NavigationLink(value: Place.more(card.id)) { Label(L("more"), systemImage: "envelope.badge") } }
                Button(role: .destructive) { asking = true } label: { Label(L("delete"), systemImage: "trash") }.accessibilityIdentifier("delete")
                if problem == L("gone") { Button(L("forget"), role: .destructive) { model.cards.removeAll { $0.id == card.id }; dismiss() } }
            }
        }
        .navigationTitle(card.name).navigationBarTitleDisplayMode(.inline)
        .refreshable { await load() }
        .task { await load() }
        .sheet(isPresented: $showQR) { QRSheet(link: card.link, name: card.name) }
        .sheet(item: $outside) { Browser(url: $0.url).ignoresSafeArea() }
        .alert(L("delete"), isPresented: $asking) {
            Button(L("cancel"), role: .cancel) {}
            Button(L("remove"), role: .destructive, action: delete)
        } message: { Text(L("deleteq")) }
    }
    private func number(_ n: Int, _ t: String) -> some View { VStack(alignment: .leading) { Text("\(n)").font(.largeTitle.bold()); Text(t).font(.footnote).foregroundStyle(.secondary) } }
    private func load() async {
        do {
            let d = try await Server.details(card)
            info = d
            model.update(card.id) { $0.take(d) }
            replies = try await Server.replies(card)
            model.update(card.id) { $0.count = replies.count; $0.seen = replies.count }
            problem = ""
        } catch let e as Server.Failure where e.status == 404 || e.status == 403 { problem = L("gone") } catch is CancellationError {} catch { if (error as? URLError)?.code != .cancelled { problem = L("net") } }
    }
    private func drop(_ r: Server.Reply) { Task { do { try await Server.remove(r, of: card); replies.removeAll { $0.id == r.id }; model.update(card.id) { $0.count = replies.count; $0.seen = replies.count } } catch { problem = L("net") } } }
    private func remind(_ n: Int, _ day: Date) {
        Task {
            switch await Reminder.set(card, days: n, day: day) {
            case .set: note = ""; model.update(card.id) { $0.remind = n }
            case .denied: note = L("rdenied")
            case .late: note = L("rlate")
            }
        }
    }
    private func delete() {
        Task {
            do { try await Server.delete(card) } catch let e as Server.Failure where e.status == 404 {} catch { problem = L("net"); return }
            UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [card.id])
            dismiss()
            model.cards.removeAll { $0.id == card.id }
        }
    }
}

struct QRSheet: View {
    let link: String, name: String
    @Environment(\.dismiss) private var dismiss
    private var image: UIImage? {
        let f = CIFilter.qrCodeGenerator()
        f.message = Data(link.utf8)
        f.correctionLevel = "M"
        guard let o = f.outputImage?.transformed(by: CGAffineTransform(scaleX: 16, y: 16)), let c = CIContext().createCGImage(o, from: o.extent) else { return nil }
        return UIImage(cgImage: c)
    }
    var body: some View {
        NavigationStack {
            VStack(spacing: 20) {
                Text(name).font(.title2.bold())
                if let i = image {
                    Image(uiImage: i).interpolation(.none).resizable().scaledToFit().frame(maxWidth: 320).padding(16).background(.white, in: RoundedRectangle(cornerRadius: 20))
                    ShareLink(item: Image(uiImage: i), preview: SharePreview(name, image: Image(uiImage: i))) { Label(L("send"), systemImage: "square.and.arrow.up") }.buttonStyle(.borderedProminent).controlSize(.large)
                }
            }.padding()
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button(L("done")) { dismiss() } } }
        }.presentationDetents([.large])
    }
}
