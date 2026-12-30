import SwiftUI

/// The words of the app in five languages: English, Vietnamese, French, Spanish, German.
enum Lang {
    static let codes = ["en", "vi", "fr", "es", "de"]
    static let names = ["English", "Tiếng Việt", "Français", "Español", "Deutsch"]
    static var code: String {
        if let s = UserDefaults.standard.string(forKey: "lang"), codes.contains(s) { return s }
        return Locale.preferredLanguages.lazy.map { String($0.prefix(2)) }.first { codes.contains($0) } ?? "en"
    }
    static var index: Int { codes.firstIndex(of: code) ?? 0 }
    static var vi: Bool { code == "vi" }
    static var locale: Locale { Locale(identifier: ["en_GB", "vi_VN", "fr_FR", "es_ES", "de_DE"][index]) }
}

func L(_ k: String) -> String { words[k].map { $0[Lang.index] } ?? k }

private let words: [String: [String]] = [
    "make": ["Make a card", "Làm thiệp", "Créer", "Crear", "Gestalten"],
    "mine": ["My cards", "Thiệp của tôi", "Mes cartes", "Mis tarjetas", "Meine Karten"],
    "tools": ["Party tools", "Tiện ích", "Outils", "Utilidades", "Helfer"],
    "settings": ["Settings", "Cài đặt", "Réglages", "Ajustes", "Einstellungen"],
    "bd": ["Birthday", "Sinh nhật", "Anniversaire", "Cumpleaños", "Geburtstag"],
    "nb": ["Baby", "Em bé", "Bébé", "Bebé", "Baby"],
    "wd": ["Wedding", "Đám cưới", "Mariage", "Boda", "Hochzeit"],
    "online": ["Send online", "Gửi online", "En ligne", "Online", "Online"],
    "paper": ["Print on paper", "In ra giấy", "Sur papier", "En papel", "Auf Papier"],
    "all": ["All", "Tất cả", "Tout", "Todo", "Alle"],
    "color": ["Colour", "Màu", "Couleur", "Color", "Farbe"],
    "anycolor": ["Every colour", "Mọi màu", "Toutes", "Todos", "Alle Farben"],
    "red": ["Red", "Đỏ", "Rouge", "Rojo", "Rot"], "pink": ["Pink", "Hồng", "Rose", "Rosa", "Rosa"],
    "orange": ["Orange", "Cam", "Orange", "Naranja", "Orange"], "yellow": ["Yellow", "Vàng", "Jaune", "Amarillo", "Gelb"],
    "gold": ["Gold", "Vàng kim", "Or", "Dorado", "Gold"], "green": ["Green", "Xanh lá", "Vert", "Verde", "Grün"],
    "blue": ["Blue", "Xanh dương", "Bleu", "Azul", "Blau"], "purple": ["Purple", "Tím", "Violet", "Morado", "Lila"],
    "white": ["White", "Trắng", "Blanc", "Blanco", "Weiß"], "dark": ["Dark", "Tối", "Sombre", "Oscuro", "Dunkel"],
    "liked": ["Favourites", "Yêu thích", "Favoris", "Favoritos", "Favoriten"],
    "like": ["Add to favourites", "Thêm vào yêu thích", "Ajouter aux favoris", "Añadir a favoritos", "Zu Favoriten"],
    "unlike": ["Remove from favourites", "Bỏ yêu thích", "Retirer des favoris", "Quitar de favoritos", "Aus Favoriten entfernen"],
    "search": ["Name of a design", "Tên mẫu thiệp", "Nom du modèle", "Nombre del diseño", "Name des Designs"],
    "nothing": ["No design fits. Try another colour or style.", "Không có mẫu nào khớp. Bạn thử màu hoặc kiểu khác nhé.", "Aucun modèle. Essayez une autre couleur ou un autre style.", "Ningún diseño. Prueba otro color o estilo.", "Kein Design passt. Andere Farbe oder anderen Stil wählen."],
    "back": ["Back", "Quay lại", "Retour", "Atrás", "Zurück"], "done": ["Done", "Xong", "OK", "Listo", "Fertig"], "cancel": ["Cancel", "Huỷ", "Annuler", "Cancelar", "Abbrechen"], "ok": ["OK", "Đồng ý", "OK", "Aceptar", "OK"],
    "nocards": ["No cards yet", "Chưa có thiệp nào", "Pas encore de carte", "Aún no hay tarjetas", "Noch keine Karten"],
    "nocardsp": ["When you publish an online card, it appears here with the answers of your guests.", "Khi bạn tạo thiệp online, thiệp sẽ nằm ở đây cùng câu trả lời của khách.", "Vos cartes en ligne apparaîtront ici avec les réponses des invités.", "Tus tarjetas online aparecerán aquí con las respuestas de los invitados.", "Hier erscheinen deine Online-Karten mit den Antworten der Gäste."],
    "choose": ["Choose a design", "Chọn mẫu thiệp", "Choisir un modèle", "Elegir un diseño", "Design wählen"],
    "add": ["Add a card made on the website", "Thêm thiệp đã làm trên web", "Ajouter une carte du site", "Añadir una tarjeta de la web", "Karte von der Website hinzufügen"],
    "addp": ["Paste the private link of the card.", "Dán link riêng (link quản lý) của thiệp.", "Collez le lien privé de la carte.", "Pega el enlace privado de la tarjeta.", "Den privaten Link der Karte einfügen."],
    "addbad": ["This is not a private link of a card.", "Đây không phải link riêng của thiệp.", "Ce n’est pas le lien privé d’une carte.", "No es el enlace privado de una tarjeta.", "Das ist kein privater Link einer Karte."],
    "share": ["Send to guests", "Gửi cho khách", "Envoyer aux invités", "Enviar a los invitados", "An Gäste senden"],
    "named": ["Send with the name of a guest", "Gửi kèm tên khách", "Envoyer avec le nom d’un invité", "Enviar con el nombre del invitado", "Mit Namen eines Gastes senden"],
    "guest": ["Name of the guest", "Tên khách", "Nom de l’invité", "Nombre del invitado", "Name des Gastes"],
    "contacts": ["Choose from contacts", "Chọn từ danh bạ", "Choisir dans les contacts", "Elegir de los contactos", "Aus Kontakten wählen"],
    "copy": ["Copy the link", "Chép link", "Copier le lien", "Copiar el enlace", "Link kopieren"], "copied": ["Copied", "Đã chép", "Copié", "Copiado", "Kopiert"],
    "qr": ["QR code", "Mã QR", "Code QR", "Código QR", "QR-Code"], "open": ["See the card", "Xem thiệp", "Voir la carte", "Ver la tarjeta", "Karte ansehen"], "edit": ["Change the card", "Sửa thiệp", "Modifier", "Cambiar", "Ändern"],
    "replies": ["Answers of the guests", "Khách trả lời", "Réponses", "Respuestas", "Antworten"],
    "noreplies": ["Nobody has answered yet.", "Chưa có ai trả lời.", "Pas encore de réponse.", "Aún no hay respuestas.", "Noch keine Antwort."],
    "coming": ["coming", "người sẽ đến", "présents", "asistirán", "kommen"], "notcoming": ["cannot come", "không đến được", "absents", "no podrán", "kommen nicht"],
    "yes": ["Coming", "Sẽ đến", "Vient", "Asistirá", "Kommt"], "no": ["Not coming", "Không đến", "Ne vient pas", "No asistirá", "Kommt nicht"], "new": ["new", "mới", "nouv.", "nuevas", "neu"],
    "remove": ["Remove", "Xoá", "Supprimer", "Eliminar", "Löschen"],
    "remind": ["Remind me", "Nhắc tôi", "Me le rappeler", "Recordármelo", "Erinnere mich"],
    "r1": ["1 day before", "Trước 1 ngày", "1 jour avant", "1 día antes", "1 Tag vorher"], "r3": ["3 days before", "Trước 3 ngày", "3 jours avant", "3 días antes", "3 Tage vorher"], "r7": ["7 days before", "Trước 7 ngày", "7 jours avant", "7 días antes", "7 Tage vorher"], "r0": ["No reminder", "Không nhắc", "Aucun rappel", "Sin recordatorio", "Keine Erinnerung"],
    "rdenied": ["Notifications are off for this app. You can turn them on in the Settings of the phone.", "Thông báo của app đang tắt. Bạn có thể bật trong Cài đặt của máy.", "Les notifications sont désactivées dans les réglages.", "Las notificaciones están desactivadas en Ajustes.", "Mitteilungen sind in den Einstellungen ausgeschaltet."],
    "rlate": ["That day has already passed.", "Ngày đó đã qua rồi.", "Cette date est passée.", "Esa fecha ya pasó.", "Dieser Tag ist schon vorbei."],
    "calendar": ["Add to my calendar", "Thêm vào lịch", "Ajouter au calendrier", "Añadir al calendario", "In den Kalender"],
    "days": ["days to go", "ngày nữa", "jours restants", "días restantes", "Tage noch"], "today": ["Today!", "Hôm nay!", "Aujourd’hui !", "¡Hoy!", "Heute!"],
    "more": ["E-mail summaries and more", "Email tóm tắt và mục khác", "Résumés par e-mail et plus", "Resúmenes por correo y más", "E-Mail-Berichte und mehr"],
    "delete": ["Delete this card", "Xoá thiệp này", "Supprimer la carte", "Eliminar la tarjeta", "Karte löschen"],
    "deleteq": ["The card, its photos and all answers will be deleted from the server. The link will stop working.", "Thiệp, ảnh và mọi câu trả lời sẽ bị xoá khỏi máy chủ. Link sẽ không mở được nữa.", "La carte, ses photos et les réponses seront supprimées du serveur.", "La tarjeta, sus fotos y las respuestas se borrarán del servidor.", "Karte, Fotos und Antworten werden vom Server gelöscht."],
    "forget": ["Remove from this list", "Bỏ khỏi danh sách", "Retirer de la liste", "Quitar de la lista", "Aus der Liste entfernen"],
    "net": ["No connection. Please try again.", "Không kết nối được. Bạn thử lại nhé.", "Pas de connexion. Réessayez.", "Sin conexión. Inténtalo de nuevo.", "Keine Verbindung. Bitte erneut versuchen."], "gone": ["This card is no longer on the server.", "Thiệp này không còn trên máy chủ.", "Cette carte n’existe plus.", "Esta tarjeta ya no existe.", "Diese Karte gibt es nicht mehr."],
    "print": ["Print", "In", "Imprimer", "Imprimir", "Drucken"], "photos": ["Save to Photos", "Lưu vào Ảnh", "Enregistrer dans Photos", "Guardar en Fotos", "In Fotos sichern"], "send": ["Send or save the file", "Gửi hoặc lưu tệp", "Envoyer ou enregistrer", "Enviar o guardar", "Senden oder sichern"],
    "saved": ["Saved to Photos", "Đã lưu vào Ảnh", "Enregistré", "Guardado", "Gesichert"], "nosave": ["The app may not add pictures to Photos. You can allow it in the Settings of the phone.", "App chưa được phép lưu vào Ảnh. Bạn có thể cho phép trong Cài đặt của máy.", "Accès à Photos refusé dans les réglages.", "Sin permiso para Fotos en Ajustes.", "Kein Zugriff auf Fotos. Bitte in den Einstellungen erlauben."],
    "ready": ["Your file is ready", "Tệp đã sẵn sàng", "Fichier prêt", "Archivo listo", "Datei ist fertig"], "printhint": ["Print at 100 %, not “fit to page”.", "Khi in, chọn cỡ 100%, không chọn “vừa trang”.", "Imprimez à 100 %.", "Imprime al 100 %.", "Mit 100 % drucken."],
    "language": ["Language", "Ngôn ngữ", "Langue", "Idioma", "Sprache"], "privacy": ["Privacy", "Quyền riêng tư", "Confidentialité", "Privacidad", "Datenschutz"], "rules": ["Rules for cards", "Quy định về nội dung", "Règles", "Normas", "Regeln"], "about": ["About", "Giới thiệu", "À propos", "Acerca de", "Über"],
    "aboutp": ["Free for everyone, no account, no adverts.", "Miễn phí cho mọi người, không cần tài khoản, không quảng cáo.", "Gratuit, sans compte ni publicité.", "Gratis, sin cuenta ni anuncios.", "Kostenlos, ohne Konto, ohne Werbung."],
    "credits": ["The pictures were made with AI, and so were the people in the sample photos. Piano sound: Salamander Grand Piano by Alexander Holm, CC BY 3.0. Fonts: SIL Open Font License.", "Hình trong thiệp và người trong ảnh mẫu do AI vẽ. Tiếng piano: Salamander Grand Piano của Alexander Holm, CC BY 3.0. Phông chữ: SIL Open Font License.", "Images et personnes des exemples créées par IA. Piano : Salamander Grand Piano, Alexander Holm, CC BY 3.0. Polices : SIL Open Font License.", "Imágenes y personas de ejemplo creadas con IA. Piano: Salamander Grand Piano, Alexander Holm, CC BY 3.0. Fuentes: SIL Open Font License.", "Bilder und Beispielpersonen mit KI erstellt. Klavier: Salamander Grand Piano, Alexander Holm, CC BY 3.0. Schriften: SIL Open Font License."],
    "help": ["Help and contact", "Trợ giúp và liên hệ", "Aide et contact", "Ayuda y contacto", "Hilfe und Kontakt"], "version": ["Version", "Phiên bản", "Version", "Versión", "Version"],
    "toolsp": ["Your lists stay on this device.", "Danh sách của bạn chỉ nằm trên máy này.", "Vos listes restent sur cet appareil.", "Tus listas se quedan en este dispositivo.", "Deine Listen bleiben auf diesem Gerät."]
]
