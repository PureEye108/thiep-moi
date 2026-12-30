import ContactsUI
import EventKitUI
import PDFKit
import Photos
import SwiftUI
import UserNotifications

extension UIApplication {
    /// the page in front, to show something over it
    static var front: UIViewController? {
        let w = shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows).first { $0.isKeyWindow }
        var t = w?.rootViewController
        while let p = t?.presentedViewController, !p.isBeingDismissed { t = p }
        return t
    }
}

@MainActor enum Sharing {
    static func show(_ items: [Any]) {
        guard let t = UIApplication.front else { return }
        let a = UIActivityViewController(activityItems: items, applicationActivities: nil)
        a.popoverPresentationController?.sourceView = t.view
        a.popoverPresentationController?.sourceRect = CGRect(x: t.view.bounds.midX, y: t.view.bounds.maxY - 80, width: 1, height: 1)
        t.present(a, animated: true)
    }
}

@MainActor enum Printer {
    static func file(_ u: URL) {
        let c = UIPrintInteractionController.shared, i = UIPrintInfo(dictionary: nil)
        i.jobName = u.deletingPathExtension().lastPathComponent
        i.outputType = u.pathExtension == "pdf" ? .general : .photo
        c.printInfo = i
        c.printPageRenderer = nil
        c.printFormatter = nil
        c.printingItem = u
        c.present(animated: true)
    }
    static func page(_ v: UIView) {
        let c = UIPrintInteractionController.shared, i = UIPrintInfo(dictionary: nil)
        i.jobName = "Thiệp Mời"
        c.printInfo = i
        c.printingItem = nil
        c.printFormatter = v.viewPrintFormatter()
        c.present(animated: true)
    }
}

/// Names from the address book. The app sees only the people that are tapped.
final class ContactPicker: NSObject, CNContactPickerDelegate {
    private let done: ([String]) -> Void
    init(_ f: @escaping ([String]) -> Void) { done = f }
    @MainActor func show() {
        guard let t = UIApplication.front else { done([]); return }
        let p = CNContactPickerViewController()
        p.delegate = self
        t.present(p, animated: true)
    }
    func contactPickerDidCancel(_ p: CNContactPickerViewController) { done([]) }
    func contactPicker(_ p: CNContactPickerViewController, didSelect l: [CNContact]) {
        done(l.map { CNContactFormatter.string(from: $0, style: .fullName) ?? $0.organizationName }.filter { !$0.isEmpty })
    }
}

/// The window of the calendar, already filled in.
final class CalendarAdder: NSObject, EKEventEditViewDelegate {
    private static var kept: CalendarAdder?
    private let store = EKEventStore()
    @MainActor static func show(title: String, start: Date, place: String, link: String) {
        let me = CalendarAdder()
        kept = me
        Task { @MainActor in
            if #unavailable(iOS 17) { guard (try? await me.store.requestAccess(to: .event)) == true else { return } }
            let e = EKEvent(eventStore: me.store)
            e.title = title
            e.startDate = start
            e.endDate = start.addingTimeInterval(3 * 3600)
            e.location = place
            e.url = URL(string: link)
            let c = EKEventEditViewController()
            c.eventStore = me.store
            c.event = e
            c.editViewDelegate = me
            UIApplication.front?.present(c, animated: true)
        }
    }
    func eventEditViewController(_ c: EKEventEditViewController, didCompleteWith a: EKEventEditViewAction) { c.dismiss(animated: true); Self.kept = nil }
}

enum Reminder {
    enum Result { case set, denied, late }
    static func set(_ c: SavedCard, days: Int, day: Date) async -> Result {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [c.id])
        guard days > 0 else { return .set }
        let cal = Calendar.current
        guard let d = cal.date(byAdding: .day, value: -days, to: day), let at = cal.date(bySettingHour: 9, minute: 0, second: 0, of: d), at > Date() else { return .late }
        guard (try? await center.requestAuthorization(options: [.alert, .sound])) == true else { return .denied }
        let n = UNMutableNotificationContent()
        n.title = c.name
        n.body = "\(days) " + L("days")
        n.sound = .default
        try? await center.add(UNNotificationRequest(identifier: c.id, content: n, trigger: UNCalendarNotificationTrigger(dateMatching: cal.dateComponents([.year, .month, .day, .hour, .minute], from: at), repeats: false)))
        return .set
    }
}

/// A finished card file: look at it, print it, save it, send it.
struct FileSheet: View {
    let file: URL
    @Environment(\.dismiss) private var dismiss
    @State private var note = ""
    private var pdf: Bool { file.pathExtension == "pdf" }
    private var picture: UIImage? { ["jpg", "png"].contains(file.pathExtension) ? UIImage(contentsOfFile: file.path) : nil }
    var body: some View {
        NavigationStack {
            VStack(spacing: 14) {
                if pdf { PDFPage(file: file) } else if let p = picture { Image(uiImage: p).resizable().scaledToFit().clipShape(RoundedRectangle(cornerRadius: 12)).padding(.horizontal) } else { Spacer(); Image(systemName: "doc.text").font(.system(size: 70)).foregroundStyle(.secondary); Text(file.lastPathComponent); Spacer() }
                if pdf { Text(L("printhint")).font(.footnote).foregroundStyle(.secondary) }
                if !note.isEmpty { Text(note).font(.subheadline.weight(.medium)).multilineTextAlignment(.center) }
                VStack(spacing: 10) {
                    if pdf || picture != nil { Button { Printer.file(file) } label: { Label(L("print"), systemImage: "printer.fill").frame(maxWidth: .infinity) }.buttonStyle(.borderedProminent) }
                    if picture != nil { Button(action: save) { Label(L("photos"), systemImage: "photo.badge.arrow.down").frame(maxWidth: .infinity) }.buttonStyle(.bordered) }
                    ShareLink(item: file) { Label(L("send"), systemImage: "square.and.arrow.up").frame(maxWidth: .infinity) }.buttonStyle(.bordered)
                }.controlSize(.large).padding([.horizontal, .bottom])
            }
            .navigationTitle(L("ready")).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button(L("done")) { dismiss() } } }
        }
    }
    private func save() {
        let f = file
        Task {
            guard await PHPhotoLibrary.requestAuthorization(for: .addOnly) == .authorized else { note = L("nosave"); return }
            do { try await PHPhotoLibrary.shared().performChanges { PHAssetChangeRequest.creationRequestForAssetFromImage(atFileURL: f) }; note = L("saved") } catch { note = error.localizedDescription }
        }
    }
}

private struct PDFPage: UIViewRepresentable {
    let file: URL
    func makeUIView(context: Context) -> PDFView { let v = PDFView(); v.autoScales = true; v.document = PDFDocument(url: file); v.backgroundColor = .secondarySystemBackground; return v }
    func updateUIView(_ v: PDFView, context: Context) {}
}
