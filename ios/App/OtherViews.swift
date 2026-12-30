import SwiftUI

struct ToolsView: View {
    private let list: [(String, String, String, String, String, String)] = [
        ("days", "calendar", "Lucky days and lunar calendar", "Xem ngày cưới, đổi âm dương", "Lunar dates, good days and hours.", "Đổi ngày âm dương, ngày giờ hoàng đạo, Kim Lâu, Tam Tai."),
        ("guests", "person.2.fill", "Guest list and gifts", "Danh sách khách, sổ tiền mừng", "Who comes, who gave what.", "Theo dõi khách mời và tiền mừng."),
        ("tables", "circle.grid.3x3.fill", "Seating plan", "Sơ đồ xếp bàn tiệc", "Put the guests at the tables.", "Xếp khách vào bàn, báo thiếu thừa."),
        ("budget", "chart.pie.fill", "Wedding budget", "Dự trù chi phí cưới", "Twelve costs, and the gifts you may get.", "12 hạng mục, kèm ước tính tiền mừng."),
        ("todo", "checklist", "Checklist", "Checklist chuẩn bị cưới", "From six months before to the day after.", "Từ 6 tháng trước tới sau cưới."),
        ("plan", "clock.fill", "Plan of the day", "Kịch bản theo giờ", "Hour by hour, ready to print.", "Từng giờ, có người phụ trách, in được."),
        ("messages", "text.bubble.fill", "Invitation messages", "Soạn tin nhắn mời", "The right words for every guest, many at once.", "Đúng vai vế từng khách, soạn hàng loạt."),
        ("wishes", "heart.text.square.fill", "Wishes and thanks", "Lời chúc và lời cảm ơn", "Copy them or save them as a picture.", "Chọn sẵn, sao chép hoặc lưu thành ảnh."),
        ("news", "photo.fill", "Announcement picture", "Tạo ảnh báo hỷ", "For posts, stories and covers.", "Đủ khổ bài đăng, story, ảnh bìa."),
        ("qr", "qrcode", "QR for bank or link", "Mã QR chuyển khoản, QR link", "To print on a card.", "Để in lên thiệp."),
        ("map", "map.fill", "Directions with QR", "Link và QR chỉ đường", "Guests scan it and find the way.", "Khách quét là được dẫn đường."),
        ("money", "gift.fill", "How much to give?", "Tính tiền mừng cưới", "A fair gift for each friend and place.", "Gợi ý theo quan hệ, nơi tổ chức và số người."),
        ("countdown", "timer", "Countdown", "Đồng hồ đếm ngược", "A page to share.", "Trang đếm ngược để chia sẻ.")
    ]
    var body: some View {
        List {
            Section {
                ForEach(list, id: \.0) { t in
                    NavigationLink(value: Place.tool(t.0, Lang.vi ? t.3 : t.2)) {
                        Label { VStack(alignment: .leading, spacing: 2) { Text(Lang.vi ? t.3 : t.2).font(.headline); Text(Lang.vi ? t.5 : t.4).font(.subheadline).foregroundStyle(.secondary) } } icon: { Image(systemName: t.1).foregroundStyle(Color("Accent")) }.padding(.vertical, 4)
                    }.accessibilityIdentifier("tool-\(t.0)")
                }
            } footer: { Text(L("toolsp")) }
        }.navigationTitle(L("tools"))
    }
}

struct SettingsView: View {
    @AppStorage("lang") private var lang = Lang.code
    private var version: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "" }
    var body: some View {
        List {
            Picker(L("language"), selection: $lang) { ForEach(0..<Lang.codes.count, id: \.self) { Text(Lang.names[$0]).tag(Lang.codes[$0]) } }.pickerStyle(.navigationLink)
            Section {
                NavigationLink(L("privacy")) { TextPage(name: "Privacy", title: L("privacy")) }
                NavigationLink(L("rules")) { TextPage(name: "Rules", title: L("rules")) }
                if let u = Contact.link { Link(L("help"), destination: u) }
            }
            Section(L("about")) {
                Text(L("aboutp"))
                Text(L("credits")).font(.footnote).foregroundStyle(.secondary)
                LabeledContent(L("version"), value: version)
            }
        }.navigationTitle(L("settings"))
    }
}

/// Info.plist > SupportEmail. The publisher writes his own address there.
enum Contact {
    static var mail: String { Bundle.main.object(forInfoDictionaryKey: "SupportEmail") as? String ?? "" }
    static var link: URL? { mail.contains("@") ? URL(string: "mailto:" + mail) : nil }
}

/// A text of the app: "# " title, "## " heading, "- " list.
struct TextPage: View {
    let name: String, title: String
    private var lines: [String] {
        guard let u = Bundle.main.url(forResource: name + (Lang.vi ? "-vi" : "-en"), withExtension: "txt"), let s = try? String(contentsOf: u, encoding: .utf8) else { return [] }
        return s.replacingOccurrences(of: "SUPPORT_EMAIL", with: Contact.mail).split(separator: "\n").map(String.init)
    }
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                ForEach(Array(lines.enumerated()), id: \.offset) { _, l in
                    if l.hasPrefix("## ") { Text(l.dropFirst(3)).font(.headline).padding(.top, 8) } else if l.hasPrefix("# ") { Text(l.dropFirst(2)).font(.title2.bold()) } else if l.hasPrefix("- ") { HStack(alignment: .firstTextBaseline) { Text("•"); Text(l.dropFirst(2)) } } else { Text(l) }
                }
            }.frame(maxWidth: .infinity, alignment: .leading).padding()
        }.navigationTitle(title).navigationBarTitleDisplayMode(.inline)
    }
}
