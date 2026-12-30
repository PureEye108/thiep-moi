#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! Thiệp Mời for Windows and Linux. The pages, pictures and music lie beside the program; only online cards use the server.
use percent_encoding::percent_decode_str;
use std::{io::Read, path::{Component, Path, PathBuf}, time::Duration};
use tauri::{http::{Request, Response}, Manager, WebviewUrl, WebviewWindowBuilder};

const SERVER: &str = "https://thiepmoi.pureeye.art";
type Answer = Response<Vec<u8>>;

fn answer(status: u16, kind: &str, body: Vec<u8>) -> Answer {
    Response::builder().status(status).header("Content-Type", kind).header("Cache-Control", "no-cache").body(body).unwrap()
}

/// asks the real server; the page never leaves the app
fn remote(method: &str, path: &str, req: &Request<Vec<u8>>) -> Answer {
    let agent = ureq::AgentBuilder::new().try_proxy_from_env(true).timeout(Duration::from_secs(40)).build();
    let mut r = agent.request(method, &format!("{SERVER}{path}"));
    for h in ["x-key", "content-type"] {
        if let Some(v) = req.headers().get(h).and_then(|v| v.to_str().ok()) { r = r.set(h, v); }
    }
    let got = if req.body().is_empty() { r.call() } else { r.send_bytes(req.body()) };
    match got {
        Ok(a) | Err(ureq::Error::Status(_, a)) => {
            let (s, k) = (a.status(), a.content_type().to_string());
            let mut b = Vec::new();
            match a.into_reader().take(20_000_000).read_to_end(&mut b) { Ok(_) => answer(s, &k, b), Err(_) => answer(502, "application/json", b"{\"error\":\"net\"}".to_vec()) }
        }
        Err(_) => answer(502, "application/json", b"{\"error\":\"net\"}".to_vec()),
    }
}

fn kind(p: &Path) -> &'static str {
    match p.extension().and_then(|e| e.to_str()).unwrap_or("") {
        "html" => "text/html; charset=utf-8", "js" => "text/javascript; charset=utf-8", "css" => "text/css; charset=utf-8",
        "jpg" => "image/jpeg", "png" => "image/png", "webp" => "image/webp", "svg" => "image/svg+xml",
        "woff2" => "font/woff2", "ttf" => "font/ttf", "m4a" => "audio/mp4", "mp3" => "audio/mpeg", "json" => "application/json", _ => "application/octet-stream",
    }
}

fn local(root: &Path, path: &str, req: &Request<Vec<u8>>) -> Answer {
    let mut p = percent_decode_str(path).decode_utf8_lossy().trim_start_matches('/').to_string();
    if p.is_empty() { p = "cards".into(); }
    if Path::new(&p).extension().is_none() { p += ".html"; }
    let rel = PathBuf::from(&p);
    if !rel.components().all(|c| matches!(c, Component::Normal(_))) { return answer(404, "text/plain", vec![]); }
    let f = root.join(&rel);
    let Ok(d) = std::fs::read(&f) else { return answer(404, "text/plain", vec![]) };
    // music asks for pieces of the file
    if let Some(r) = req.headers().get("range").and_then(|v| v.to_str().ok()).and_then(|v| v.strip_prefix("bytes=")) {
        let (a, b) = r.split_once('-').unwrap_or((r, ""));
        let (a, b) = (a.parse::<usize>().unwrap_or(0), b.parse::<usize>().unwrap_or(usize::MAX).min(d.len().saturating_sub(1)));
        if a <= b && a < d.len() {
            return Response::builder().status(206).header("Content-Type", kind(&f)).header("Accept-Ranges", "bytes").header("Content-Range", format!("bytes {a}-{b}/{}", d.len())).body(d[a..=b].to_vec()).unwrap();
        }
    }
    Response::builder().status(200).header("Content-Type", kind(&f)).header("Accept-Ranges", "bytes").body(d).unwrap()
}

/// the person chooses where the finished card goes
fn save(query: &str, body: &[u8]) -> Answer {
    let name = query.split('&').find_map(|q| q.strip_prefix("name=")).map(|n| percent_decode_str(n).decode_utf8_lossy().to_string()).unwrap_or_default();
    let name: String = name.chars().filter(|c| !"/\\:*?\"<>|".contains(*c) && !c.is_control()).collect();
    let name = if name.trim_matches('.').is_empty() { "card".to_string() } else { name };
    let done = |v: serde_json::Value| answer(200, "application/json", v.to_string().into_bytes());
    let mut d = rfd::FileDialog::new().set_file_name(&name);
    if let Some(e) = Path::new(&name).extension().and_then(|e| e.to_str()) { d = d.add_filter(e.to_uppercase(), &[e]); }
    match d.save_file() {
        None => done(serde_json::json!({})),
        Some(p) => match std::fs::write(&p, body) {
            Ok(_) => { let _ = open::that_detached(&p); done(serde_json::json!({ "path": p.to_string_lossy() })) }
            Err(e) => done(serde_json::json!({ "error": e.to_string() })),
        },
    }
}

fn web_folder(app: &tauri::AppHandle) -> PathBuf {
    let mut l = vec![];
    if let Ok(r) = app.path().resource_dir() { l.push(r.join("web")); }
    if let Some(d) = std::env::current_exe().ok().and_then(|e| e.parent().map(Path::to_path_buf)) { l.push(d.join("web")); }
    l.push(PathBuf::from(concat!(env!("CARGO_MANIFEST_DIR"), "/../web")));
    l.iter().find(|p| p.join("cards.html").exists()).cloned().unwrap_or_else(|| l[0].clone())
}

fn main() {
    // some graphics drivers on Linux show an empty window otherwise
    #[cfg(target_os = "linux")]
    if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() { std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1"); }
    let start = std::env::args().nth(1).filter(|a| a.starts_with('/')).unwrap_or_default();
    tauri::Builder::default()
        .register_asynchronous_uri_scheme_protocol("thiepmoi", |ctx, req, reply| {
            let root = web_folder(ctx.app_handle());
            std::thread::spawn(move || {
                let (p, q, m) = (req.uri().path().to_string(), req.uri().query().unwrap_or("").to_string(), req.method().as_str().to_string());
                let full = if q.is_empty() { p.clone() } else { format!("{p}?{q}") };
                reply.respond(if p.starts_with("/api/") || (p.starts_with("/photo/") && m == "GET") { remote(&m, &full, &req) } else if p == "/app/save" && m == "POST" { save(&q, req.body()) } else { local(&root, &p, &req) });
            });
        })
        .setup(move |app| {
            let ours = |u: &tauri::Url| u.scheme() == "thiepmoi" || u.host_str() == Some("thiepmoi.localhost") || u.scheme() == "about" || u.scheme() == "blob";
            let outside = |u: &tauri::Url| if ["http", "https"].contains(&u.scheme()) { let _ = open::that_detached(u.as_str()); };
            WebviewWindowBuilder::new(app, "main", WebviewUrl::CustomProtocol(format!("thiepmoi://localhost{start}").parse().unwrap()))
                .title("Thiệp Mời").inner_size(1200.0, 860.0).min_inner_size(400.0, 560.0)
                .on_navigation(move |u| { let o = ours(u); if !o { outside(u); } o })
                .on_new_window(move |u, _| { outside(&u); tauri::webview::NewWindowResponse::Deny })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("the window could not be opened");
}
