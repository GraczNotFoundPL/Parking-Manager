# Budowanie aplikacji Windows (.exe) — Parking Manager

Projekt jest gotowy do kompilacji jako samodzielna aplikacja desktopowa Windows (`.exe`) oraz instalatory **NSIS** i **MSI** przy użyciu **Tauri v2**.

## 1. Budowanie automatyczne przez GitHub Actions (najprostsze)

1. Wypchnij kod do repozytorium na GitHubie (gałąź `main`, `master` lub tag np. `v1.0.0`).
2. Workflow `.github/workflows/build-windows.yml` uruchomi się automatycznie (możesz też uruchomić go ręcznie w zakładce **Actions → Budowanie Windows (.exe) → Run workflow**).
3. Po zakończeniu kompilacji pobierz artefakt **Parking-Manager-Windows-x64**, w którym znajdziesz:
   - `parking-manager.exe` (plik wykonywalny)
   - instalator **NSIS** (`*.exe`)
   - instalator **MSI** (`*.msi`)

## 2. Budowanie lokalne na systemie Windows

### Wymagania
- **Node.js 20+**
- **Rust** (`rustup`, toolchain `x86_64-pc-windows-msvc`)
- **Visual Studio Build Tools 2022** z komponentem *Desktop development with C++*
- **WebView2 Runtime** (standardowo zainstalowany w Windows 10/11)

### Polecenia
```powershell
npm install --legacy-peer-deps
npm run tauri:dev     # uruchomienie w trybie deweloperskim
npm run tauri:build   # budowanie produkcyjne .exe + NSIS + MSI
```

Gotowe pliki pojawią się w katalogu:
- `src-tauri/target/release/parking-manager.exe`
- `src-tauri/target/release/bundle/nsis/`
- `src-tauri/target/release/bundle/msi/`
