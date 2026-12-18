use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tera::{Context, Tera};

#[derive(Debug, Clone, Serialize, Deserialize)]
struct Portfolio {
    nama: String,
    role: String,
    bio: String,
    github: String,
    proyek: Vec<Proyek>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct Proyek {
    judul: String,
    deskripsi: String,
    tahun: String,
    tag: Vec<String>,
    link: String,
}

/// Mencari folder `workspace` dari folder kerja saat ini atau lokasi file .exe ke atas.
/// Ini diperlukan karena saat `npm run tauri dev`, Rust berjalan dari dalam `src-tauri/`.
fn find_workspace_dir() -> Result<PathBuf, String> {
    if let Ok(cwd) = std::env::current_dir() {
        for dir in cwd.ancestors() {
            let candidate = dir.join("workspace");
            if candidate.is_dir() {
                return Ok(candidate);
            }
        }
    }

    if let Ok(exe) = std::env::current_exe() {
        for dir in exe.ancestors() {
            let candidate = dir.join("workspace");
            if candidate.is_dir() {
                return Ok(candidate);
            }
        }
    }

    Err("Folder 'workspace' tidak ditemukan di proyek porto-app.".to_string())
}

#[tauri::command]
fn load_portfolio() -> Result<Portfolio, String> {
    let json_path = find_workspace_dir()?.join("portfolio.json");
    let json_text = fs::read_to_string(&json_path)
        .map_err(|e| format!("Gagal membaca {}: {e}", json_path.display()))?;

    serde_json::from_str(&json_text)
        .map_err(|e| format!("Format JSON tidak valid: {e}"))
}

#[tauri::command]
fn save_portfolio(data: Portfolio) -> Result<String, String> {
    let json_path = find_workspace_dir()?.join("portfolio.json");
    let json_pretty = serde_json::to_string_pretty(&data)
        .map_err(|e| format!("Gagal mengubah data ke JSON: {e}"))?;

    fs::write(&json_path, json_pretty)
        .map_err(|e| format!("Gagal menyimpan {}: {e}", json_path.display()))?;

    Ok(format!("Data tersimpan di {}", json_path.display()))
}

#[tauri::command]
fn generate_site() -> Result<String, String> {
    let workspace = find_workspace_dir()?;
    let json_path = workspace.join("portfolio.json");
    let template_path = workspace.join("templates").join("index.html");
    let dist_dir = workspace.join("dist");
    let output_path = dist_dir.join("index.html");

    let json_text = fs::read_to_string(&json_path)
        .map_err(|e| format!("Gagal membaca {}: {e}", json_path.display()))?;
    let data: Portfolio = serde_json::from_str(&json_text)
        .map_err(|e| format!("Format JSON tidak valid: {e}"))?;

    let template_html = fs::read_to_string(&template_path)
        .map_err(|e| format!("Gagal membaca {}: {e}", template_path.display()))?;

    let mut tera = Tera::default();
    tera.add_raw_template("index.html", &template_html)
        .map_err(|e| format!("Error pada template HTML: {e}"))?;

    let mut context = Context::new();
    context.insert("porto", &data);

    let hasil_html = tera
        .render("index.html", &context)
        .map_err(|e| format!("Gagal merakit HTML: {e}"))?;

    fs::create_dir_all(&dist_dir)
        .map_err(|e| format!("Gagal membuat folder dist: {e}"))?;
    fs::write(&output_path, hasil_html)
        .map_err(|e| format!("Gagal menulis {}: {e}", output_path.display()))?;

    Ok(output_path.display().to_string())
}

#[tauri::command]
fn open_preview() -> Result<(), String> {
    let index_path = find_workspace_dir()?.join("dist").join("index.html");
    if !index_path.exists() {
        return Err("File dist/index.html belum ada. Klik 'Simpan & Build Web' dulu.".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("cmd")
            .args(["/C", "start", ""])
            .arg(&index_path)
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
        Ok(())
    }

    #[cfg(not(target_os = "windows"))]
    {
        Err("Preview otomatis saat ini hanya dikonfigurasi untuk Windows.".to_string())
    }
}

#[tauri::command]
fn open_dist_folder() -> Result<(), String> {
    let dist_dir = find_workspace_dir()?.join("dist");
    if !dist_dir.exists() {
        return Err("Folder dist belum ada. Klik 'Simpan & Build Web' dulu.".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(&dist_dir)
            .spawn()
            .map_err(|e| format!("Gagal membuka File Explorer: {e}"))?;
        Ok(())
    }

    #[cfg(not(target_os = "windows"))]
    {
        Err("Buka folder otomatis saat ini hanya dikonfigurasi untuk Windows.".to_string())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            load_portfolio,
            save_portfolio,
            generate_site,
            open_preview,
            open_dist_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}