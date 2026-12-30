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
    func back() { app.buttons["back"].firstMatch.tap(); sleep(1) }
    func type(_ e: XCUIElement, _ s: String) { e.tap(); sleep(1); e.typeText(s) }
    func testVietnamese() { walk("vi") }
    func testEnglish() { walk("en") }

    func walk(_ l: String) {
        continueAfterFailure = true
        lang = l
        app.launchArguments = ["-lang", l, "-kind", "bd", "-paper", "NO"]
        addUIInterruptionMonitor(withDescription: "system") { a in a.buttons.element(boundBy: a.buttons.count - 1).tap(); return true }
        app.launch(); sleep(4); shot("gallery")
        let kinds = app.segmentedControls.firstMatch.buttons
        kinds.element(boundBy: 1).tap(); sleep(2); shot("baby")
        kinds.element(boundBy: 2).tap(); sleep(2); shot("wedding")
        app.segmentedControls.element(boundBy: 1).buttons.element(boundBy: 1).tap(); sleep(2); shot("wedding-paper")

        // a wedding card on paper: look, fill in, file
        let first = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'design-'")).firstMatch
        XCTAssertTrue(first.waitForExistence(timeout: 10)); first.tap(); sleep(7); shot("paper-look")
        let use = app.webViews.links.matching(NSPredicate(format: "label == %@ OR label == %@", t("Use this design", "Dùng mẫu này"), t("Use this one", "Chọn mẫu này"))).firstMatch
        XCTAssertTrue(use.waitForExistence(timeout: 20), "no page or no button in the drawing page"); if use.exists { use.tap(); sleep(3) }
        shot("paper-form")
        back(); sleep(2); shot("after-back"); if app.buttons["back"].exists { back() }

        // an online birthday card, really published
        app.segmentedControls.element(boundBy: 1).buttons.element(boundBy: 0).tap(); kinds.element(boundBy: 0).tap(); sleep(2)
        first.tap(); sleep(6); shot("online-look")
        let use2 = app.webViews.links.matching(NSPredicate(format: "label == %@ OR label == %@ OR label == %@", t("Use this design", "Dùng mẫu này"), t("Use this one", "Chọn mẫu này"), t("Use this card", "Dùng mẫu này"))).firstMatch
        XCTAssertTrue(use2.waitForExistence(timeout: 20)); if use2.exists { use2.tap(); sleep(3) }
        let f = app.webViews.textFields
        type(f.element(boundBy: 0), t("Mia", "Bé Na")); shot("online-form")
        app.swipeDown()
        // a wish needs no date and place
        app.webViews.radioButtons.element(boundBy: 1).exists ? app.webViews.radioButtons.element(boundBy: 1).tap() : app.webViews.otherElements.radioButtons.firstMatch.tap(); sleep(2)
        let go = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'link'")).firstMatch
        for _ in 0..<14 where !go.isHittable { app.webViews.firstMatch.swipeUp(velocity: .fast) }
        shot("publish"); if go.exists { go.tap() }
        let share = app.descendants(matching: .any)["share"].firstMatch
        XCTAssertTrue(share.waitForExistence(timeout: 40), "the card was not published"); sleep(4); shot("card")
        if share.exists {
            let del = app.descendants(matching: .any)["delete"].firstMatch
            for _ in 0..<6 where !del.isHittable { app.swipeUp() }
            del.tap(); sleep(1); shot("delete"); app.alerts.buttons.element(boundBy: 1).tap(); sleep(5)
            XCTAssertFalse(share.exists, "the card was not deleted")
        }
        tab(1); shot("mine-empty")
        tab(2); shot("tools"); app.descendants(matching: .any)["tool-days"].firstMatch.tap(); sleep(4); shot("tool-days"); back()
        app.descendants(matching: .any)["tool-budget"].firstMatch.tap(); sleep(4); shot("tool-budget"); back()
        tab(3); shot("settings"); app.buttons[t("Privacy", "Quyền riêng tư")].firstMatch.tap(); sleep(1); shot("privacy")
        XCTAssertEqual(app.state, .runningForeground)
    }
}
