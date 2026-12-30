package art.pureeye.thiepmoi

import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintManager
import android.provider.ContactsContract
import android.provider.MediaStore
import android.util.Base64
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.JsResult
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.addCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream

/**
 * Thiệp Mời for Android. Pages, pictures, fonts and music come from inside the app,
 * so everything except online cards works without internet. Online cards use the server thiepmoi.pureeye.art.
 */
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private var chosen: ValueCallback<Array<Uri>>? = null
    private val pick = registerForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { l -> chosen?.onReceiveValue(l.toTypedArray()); chosen = null }
    private val person = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        r.data?.data?.let { u ->
            contentResolver.query(u, arrayOf(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) web.evaluateJavascript("window.__contact && __contact(${JSONObject.quote(c.getString(0) ?: "")})", null)
            }
        }
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        enableEdgeToEdge()
        web = WebView(this)
        val box = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.paper)); addView(web, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT) }
        setContentView(box)
        ViewCompat.setOnApplyWindowInsetsListener(box) { v, i ->
            val b = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            v.setPadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }
        web.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; setSupportMultipleWindows(true); allowFileAccess = false; allowContentAccess = false }
        web.addJavascriptInterface(Bridge(), "AndroidApp")
        web.webViewClient = Pages()
        web.webChromeClient = Dialogs()
        onBackPressedDispatcher.addCallback(this) { if (web.canGoBack()) web.goBack() else finish() }
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME + "/")
    }
    override fun onSaveInstanceState(out: Bundle) { super.onSaveInstanceState(out); web.saveState(out) }
    override fun onPause() { super.onPause(); web.onPause() }
    override fun onResume() { super.onResume(); web.onResume() }
    override fun onDestroy() { web.destroy(); super.onDestroy() }

    private fun outside(u: Uri) {
        if (u.scheme != "https" && u.scheme != "http") return
        try { startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (_: ActivityNotFoundException) { say(R.string.failed) }
    }
    private fun say(t: Int) = Toast.makeText(this, t, Toast.LENGTH_LONG).show()

    private inner class Pages : WebViewClient() {
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? {
            val u = r.url
            if (u.host != HOST) return null
            var p = u.path.orEmpty().trimStart('/')
            if (p.startsWith("api/") || p.startsWith("photo/")) return null // the real server
            if (p.isEmpty()) p = "cards"
            if (!p.substringAfterLast('/').contains('.')) p += ".html"
            if (p.split('/').any { it == ".." }) return empty()
            return try { file(p, r.requestHeaders.entries.firstOrNull { it.key.equals("range", true) }?.value) } catch (_: IOException) { empty() }
        }
        private fun empty() = WebResourceResponse("text/plain", "utf-8", 404, "Not found", emptyMap(), ByteArrayInputStream(ByteArray(0)))
        private fun file(p: String, range: String?): WebResourceResponse {
            val type = TYPES[p.substringAfterLast('.')] ?: "application/octet-stream"
            val code = if (type.startsWith("text/")) "utf-8" else null
            val s: InputStream = assets.open("web/$p")
            val m = range?.let { Regex("bytes=(\\d*)-(\\d*)").find(it) }
            if (m == null) return WebResourceResponse(type, code, 200, "OK", mapOf("Accept-Ranges" to "bytes"), s)
            val all = s.use { it.readBytes() } // music asks for pieces of the file
            val a = m.groupValues[1].toIntOrNull() ?: 0
            val b = minOf(m.groupValues[2].toIntOrNull() ?: (all.size - 1), all.size - 1)
            if (a > b) return empty()
            return WebResourceResponse(type, code, 206, "Partial Content", mapOf("Accept-Ranges" to "bytes", "Content-Range" to "bytes $a-$b/${all.size}", "Content-Length" to "${b - a + 1}"), ByteArrayInputStream(all, a, b - a + 1))
        }
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
            val p = r.url.path.orEmpty()
            if (r.url.host == HOST && !p.startsWith("/c/") && !p.startsWith("/i/")) return false
            if (r.isForMainFrame) outside(r.url)
            return true
        }
    }

    private inner class Dialogs : WebChromeClient() {
        // links that open a new window go to the browser, maps or calendar
        override fun onCreateWindow(v: WebView, dialog: Boolean, gesture: Boolean, m: android.os.Message): Boolean {
            val t = WebView(this@MainActivity)
            t.webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(w: WebView, r: WebResourceRequest): Boolean { outside(r.url); w.post { w.destroy() }; return true }
            }
            (m.obj as WebView.WebViewTransport).webView = t
            m.sendToTarget()
            return true
        }
        override fun onShowFileChooser(v: WebView, f: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
            chosen?.onReceiveValue(null)
            chosen = f
            val t = p.acceptTypes.filter { it.contains('/') }.ifEmpty { listOf("image/*") }.toTypedArray()
            return try { pick.launch(t); true } catch (_: ActivityNotFoundException) { chosen = null; false }
        }
        override fun onJsConfirm(v: WebView, u: String, m: String, r: JsResult): Boolean {
            AlertDialog.Builder(this@MainActivity).setMessage(m).setPositiveButton(R.string.ok) { _, _ -> r.confirm() }.setNegativeButton(R.string.cancel) { _, _ -> r.cancel() }.setOnCancelListener { r.cancel() }.show()
            return true
        }
        override fun onJsAlert(v: WebView, u: String, m: String, r: JsResult): Boolean {
            AlertDialog.Builder(this@MainActivity).setMessage(m).setPositiveButton(R.string.ok) { _, _ -> r.confirm() }.setOnCancelListener { r.cancel() }.show()
            return true
        }
    }

    /** What the pages may ask the phone for. Only our own pages are ever loaded in this window. */
    @Suppress("unused")
    private inner class Bridge {
        private var name = "card"
        private var type = ""
        private var out: FileOutputStream? = null
        private lateinit var file: File
        @JavascriptInterface fun begin(n: String, t: String) {
            name = n.replace(Regex("[^\\p{L}\\p{N}._ -]"), "").trim('.', ' ').ifEmpty { "card" }
            type = t
            val d = File(cacheDir, "cards").apply { deleteRecursively(); mkdirs() }
            file = File(d, name)
            out = FileOutputStream(file)
        }
        @JavascriptInterface fun part(b: String) { try { out?.write(Base64.decode(b, Base64.DEFAULT)) } catch (_: IOException) { out = null } }
        @JavascriptInterface fun end(): Boolean {
            val o = out ?: return false
            o.close()
            out = null
            runOnUiThread { offer(file, type.substringBefore(';').ifEmpty { "application/octet-stream" }) }
            return true
        }
        @JavascriptInterface fun print() = runOnUiThread { getSystemService(PrintManager::class.java).print("Thiep Moi", web.createPrintDocumentAdapter("Thiep Moi"), null) }
        @JavascriptInterface fun share(t: String) = runOnUiThread { startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), null)) }
        @JavascriptInterface fun copy(t: String) = runOnUiThread { getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Thiệp Mời", t)) }
        @JavascriptInterface fun contact() = runOnUiThread {
            try { person.launch(Intent(Intent.ACTION_PICK).setType(ContactsContract.CommonDataKinds.Phone.CONTENT_TYPE)) } catch (_: ActivityNotFoundException) { say(R.string.failed) }
        }
    }

    private fun offer(f: File, type: String) {
        val b = AlertDialog.Builder(this).setTitle(R.string.ready).setMessage(f.name)
            .setPositiveButton(R.string.save) { _, _ -> say(if (save(f, type)) R.string.saved else R.string.failed) }
            .setNeutralButton(R.string.send) { _, _ ->
                val u = FileProvider.getUriForFile(this, "art.pureeye.thiepmoi.files", f)
                val i = Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                i.clipData = ClipData.newRawUri(f.name, u)
                startActivity(Intent.createChooser(i, null))
            }
        if (type == "application/pdf") b.setNegativeButton(R.string.print) { _, _ -> printPdf(f) } else b.setNegativeButton(R.string.cancel, null)
        b.show()
    }
    /** pictures go to the gallery, other files to Downloads */
    private fun save(f: File, type: String): Boolean = try {
        val picture = type.startsWith("image/") && type != "image/svg+xml"
        if (Build.VERSION.SDK_INT >= 29) {
            val v = ContentValues().apply { put(MediaStore.MediaColumns.DISPLAY_NAME, f.name); put(MediaStore.MediaColumns.MIME_TYPE, type); put(MediaStore.MediaColumns.RELATIVE_PATH, if (picture) "Pictures/Thiep Moi" else "Download/Thiep Moi") }
            val u = contentResolver.insert(if (picture) MediaStore.Images.Media.EXTERNAL_CONTENT_URI else MediaStore.Downloads.EXTERNAL_CONTENT_URI, v) ?: throw IOException()
            (contentResolver.openOutputStream(u) ?: throw IOException()).use { o -> f.inputStream().use { it.copyTo(o) } }
            true
        } else {
            // older phones: the share window can save it without a storage permission
            val u = FileProvider.getUriForFile(this, "art.pureeye.thiepmoi.files", f)
            startActivity(Intent.createChooser(Intent(Intent.ACTION_VIEW).setDataAndType(u, type).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), null))
            true
        }
    } catch (_: Exception) { false }

    private fun printPdf(f: File) {
        getSystemService(PrintManager::class.java).print(f.nameWithoutExtension, object : PrintDocumentAdapter() {
            override fun onLayout(a: PrintAttributes?, n: PrintAttributes, c: CancellationSignal, r: LayoutResultCallback, x: Bundle?) {
                if (c.isCanceled) r.onLayoutCancelled() else r.onLayoutFinished(PrintDocumentInfo.Builder(f.name).setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), a != n)
            }
            override fun onWrite(p: Array<PageRange>, d: ParcelFileDescriptor, c: CancellationSignal, r: WriteResultCallback) {
                try { FileOutputStream(d.fileDescriptor).use { o -> f.inputStream().use { it.copyTo(o) } }; r.onWriteFinished(arrayOf(PageRange.ALL_PAGES)) } catch (e: IOException) { r.onWriteFailed(e.message) }
            }
        }, PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build())
    }

    companion object {
        private const val HOST = "thiepmoi.pureeye.art"
        private const val HOME = "https://$HOST"
        private val TYPES = mapOf("html" to "text/html", "js" to "text/javascript", "css" to "text/css", "jpg" to "image/jpeg", "png" to "image/png", "webp" to "image/webp", "svg" to "image/svg+xml", "woff2" to "font/woff2", "ttf" to "font/ttf", "m4a" to "audio/mp4", "mp3" to "audio/mpeg", "json" to "application/json")
    }
}
