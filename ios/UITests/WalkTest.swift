import XCTest

/// Walks through the app with real touches, in English and Vietnamese. Makes one real online card, reads its page, deletes it again.
final class WalkTest: XCTestCase {
    let app = XCUIApplication()
    var lang = "vi", n = 0
    func shot(_ name: String) {
        n += 1
        let d = URL(fileURLWithPath: "/tmp/walk"); try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: d.appendingPathComponent(String(format: "%@-%@-%02d-%@.png", UIDevice.current.userInterfaceIdiom == .pad ? "iPad" : "iPhone", lang, n, name)))
    }
    func t(_ en: String, _ vi: String) -> String { lang == "vi" ? vi : en }
    func tab(_ i: Int) { app.tabBars.buttons.element(boundBy: i).exists ? app.tabBars.buttons.element(boundBy: i).tap() : app.buttons[[t("Make a card", "Làm thiệp"), t("My cards", "Thiệp của tôi"), t("Party tools", "Tiện ích"), t("Settings", "Cài đặt")][i]].firstMatch.tap(); sleep(1) }
    func back() { let b = app.buttons["back"].firstMatch; if b.waitForExistence(timeout: 4) { b.tap(); sleep(1) } }
    func type(_ e: XCUIElement, _ s: String) { e.tap(); sleep(1); e.typeText(s) }
    func testVietnamese() { walk("vi") }
    func testEnglish() { walk("en") }

    var web: XCUIElement { app.webViews.firstMatch }
    func link(_ s: String) -> XCUIElement { app.webViews.links.matching(NSPredicate(format: "label == %@", s)).firstMatch }
    func button(_ s: String) -> XCUIElement { app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", s)).firstMatch }
    func press(_ e: XCUIElement, _ what: String) { let ok = e.waitForExistence(timeout: 40); XCTAssertTrue(ok, "missing: " + what); if ok { e.tap(); sleep(2) } }
    func any(_ s: String) -> XCUIElement { app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", s)).firstMatch }
    func reach(_ e: XCUIElement) { for _ in 0..<16 where !(e.exists && e.isHittable) { web.swipeUp(velocity: .fast) } }
    func hideKeyboard() {
        for n in ["Done", "Xong", "selected", "checkmark"] where app.keyboards.count > 0 && app.toolbars.buttons[n].exists { app.toolbars.buttons[n].tap(); sleep(1) }
        if app.keyboards.count > 0 { web.swipeDown(); sleep(1) }
    }
    /// a wish needs only a name
    func fillWish() {
        press(app.webViews.staticTexts[t("Wish someone a happy birthday", "Chúc mừng sinh nhật ai đó")].firstMatch, "wish")
        let f = app.webViews.textFields.firstMatch, name = t("Mia", "Bé Na")
        if (f.value as? String) != name { type(f, name) }
        hideKeyboard()
    }

    func walk(_ l: String) {
        continueAfterFailure = true
        lang = l
        app.launchArguments = ["-lang", l]
        app.launch(); sleep(5); shot("gallery")
        let kinds = app.segmentedControls.element(boundBy: 0).buttons, ways = app.segmentedControls.element(boundBy: 1).buttons
        let first = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'design-'")).firstMatch
        kinds.element(boundBy: 1).tap(); sleep(3); shot("baby")
        kinds.element(boundBy: 2).tap(); sleep(3); shot("wedding")
        ways.element(boundBy: 1).tap(); sleep(3); shot("wedding-paper")
        press(first, "design"); _ = link(t("Use this design", "Dùng mẫu này")).waitForExistence(timeout: 60); sleep(5); shot("wedding-paper-look")
        press(link(t("Use this design", "Dùng mẫu này")), "use"); sleep(2); shot("wedding-paper-form")
        back(); sleep(1); back()

        // a birthday card on paper: the finished file opens in the app
        kinds.element(boundBy: 0).tap(); sleep(2); press(first, "design"); sleep(5)
        press(link(t("Use this design", "Dùng mẫu này")), "use"); sleep(1); fillWish()
        let see = any(t("See the card", "Xem thiệp")); if see.exists && see.isHittable { see.tap(); sleep(4); shot("paper-preview"); any(t("Your words", "Điền thông tin")).tap(); sleep(1) }
        let home = button(t("PDF to print at home", "PDF in ở nhà")); reach(home); shot("paper-files"); press(home, "pdf")
        let ready = app.staticTexts[t("Your file is ready", "Tệp đã sẵn sàng")].firstMatch
        XCTAssertTrue(ready.waitForExistence(timeout: 60), "no file"); sleep(3); shot("paper-file")
        app.buttons[t("Done", "Xong")].firstMatch.tap(); sleep(2); back(); sleep(1); back()

        // an online birthday card, really published
        ways.element(boundBy: 0).tap(); sleep(2); press(first, "design"); sleep(6); shot("online-look")
        press(link(t("Use this design", "Dùng mẫu này")), "use"); sleep(1); shot("online-form"); fillWish()
        let go = button(t("Make my link", "Tạo link thiệp")); reach(go); shot("publish"); press(go, "publish")
        let share = app.descendants(matching: .any)["share"].firstMatch
        XCTAssertTrue(share.waitForExistence(timeout: 40), "the card was not published"); sleep(5); shot("card")
        if share.exists {
            app.buttons[t("QR code", "Mã QR")].firstMatch.tap(); sleep(2); shot("qr"); app.buttons[t("Done", "Xong")].firstMatch.tap(); sleep(1)
            press(app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", t("Change the card", "Sửa thiệp"))).firstMatch, "change"); sleep(5); shot("change"); back(); sleep(3)
            let del = app.descendants(matching: .any)["delete"].firstMatch
            for _ in 0..<6 where !del.isHittable { app.swipeUp() }
            del.tap(); sleep(1); shot("delete"); app.alerts.buttons[t("Remove", "Xoá")].firstMatch.tap(); sleep(6)
            XCTAssertFalse(share.exists, "the card was not deleted")
        }
        tab(1); shot("mine-empty")
        tab(2); shot("tools"); app.descendants(matching: .any)["tool-days"].firstMatch.tap(); sleep(4); shot("tool-days"); back()
        app.descendants(matching: .any)["tool-budget"].firstMatch.tap(); sleep(4); shot("tool-budget"); back()
        tab(3); shot("settings"); app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", t("Privacy", "Quyền riêng tư"))).firstMatch.tap(); sleep(1); shot("privacy")
        XCTAssertEqual(app.state, .runningForeground)
    }
}
