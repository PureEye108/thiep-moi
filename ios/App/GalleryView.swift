import SwiftUI

/// All designs, with styles, colours, search and favourites.
struct GalleryView: View {
    @EnvironmentObject var model: Model
    @AppStorage("kind") private var kind = "bd"
    @AppStorage("paper") private var paper = false
    @State private var style = ""
    @State private var color = ""
    @State private var onlyLiked = false
    @State private var search = ""
    private var key: String { kind == "wd" ? (paper ? "wp" : "wo") : kind }
    private let colors = ["red", "pink", "orange", "yellow", "gold", "green", "blue", "purple", "white", "dark"]

    private var shown: [Design] {
        Catalog.all.designs.filter { d in
            d.k == key && (style.isEmpty || d.s.contains(style)) && (color.isEmpty || d.c == color) && (!onlyLiked || model.liked.contains(d.id))
                && (search.isEmpty || d.n.contains { $0.range(of: search, options: [.caseInsensitive, .diacriticInsensitive]) != nil })
        }
    }

    var body: some View {
        let list = shown
        ScrollView {
            VStack(spacing: 12) {
                Picker("", selection: $kind) { ForEach(["bd", "nb", "wd"], id: \.self) { Text(L($0)).tag($0) } }.pickerStyle(.segmented)
                Picker("", selection: $paper) { Text(L("online")).tag(false); Text(L("paper")).tag(true) }.pickerStyle(.segmented)
            }.padding(.horizontal)
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    chip("", L("all"))
                    ForEach(Catalog.all.styles[key] ?? []) { chip($0.id, $0.name) }
                }.padding(.horizontal).padding(.vertical, 6)
            }
            if list.isEmpty { Text(L("nothing")).foregroundStyle(.secondary).multilineTextAlignment(.center).padding(40) }
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 150, maximum: 240), spacing: 14)], spacing: 18) {
                ForEach(list) { d in
                    NavigationLink(value: Place.design(d, paper: paper)) {
                        VStack(alignment: .leading, spacing: 6) {
                            DesignPicture(design: d).shadow(color: .black.opacity(0.12), radius: 6, y: 3)
                            HStack(spacing: 4) {
                                Text(d.name).font(.subheadline.weight(.medium)).foregroundStyle(.primary).lineLimit(1)
                                if model.liked.contains(d.id) { Image(systemName: "heart.fill").font(.caption).foregroundStyle(Color("Accent")) }
                            }
                        }
                    }
                    .buttonStyle(.plain)
                    .accessibilityIdentifier("design-\(d.id)")
                    .accessibilityLabel(d.name)
                    .contextMenu { Button { toggle(d.id) } label: { Label(L(model.liked.contains(d.id) ? "unlike" : "like"), systemImage: model.liked.contains(d.id) ? "heart.slash" : "heart") } }
                }
            }.padding(.horizontal)
        }
        .navigationTitle("Thiệp Mời")
        .searchable(text: $search, prompt: L("search"))
        .toolbar {
            ToolbarItemGroup(placement: .navigationBarTrailing) {
                Button { onlyLiked.toggle() } label: { Image(systemName: onlyLiked ? "heart.fill" : "heart") }.accessibilityLabel(L("liked"))
                Menu {
                    Picker(L("color"), selection: $color) { Text(L("anycolor")).tag(""); ForEach(colors, id: \.self) { Text(L($0)).tag($0) } }
                } label: { if color.isEmpty { Image(systemName: "paintpalette") } else { Label(L(color), systemImage: "paintpalette.fill").labelStyle(.titleAndIcon) } }
                    .accessibilityLabel(L("color"))
            }
        }
        .onChange(of: key) { _ in style = "" }
    }
    private func toggle(_ id: String) { if model.liked.contains(id) { model.liked.remove(id) } else { model.liked.insert(id) } }
    private func chip(_ id: String, _ name: String) -> some View {
        Button { style = id } label: {
            Text(name).font(.subheadline.weight(style == id ? .bold : .regular)).padding(.horizontal, 14).padding(.vertical, 8)
                .background(style == id ? Color("Accent") : Color(.secondarySystemFill), in: Capsule()).foregroundStyle(style == id ? .white : .primary)
        }.accessibilityAddTraits(style == id ? .isSelected : [])
    }
}
