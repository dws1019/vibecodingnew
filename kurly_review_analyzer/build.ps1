# 실행파일(exe) 빌드 스크립트
#   사용법:  powershell -ExecutionPolicy Bypass -File build.ps1
#   결과물:  dist\KurlyReviewInsight.exe

Set-Location $PSScriptRoot
python -m pip install -r requirements.txt pyinstaller pillow openpyxl --quiet
python make_icon.py

python -m PyInstaller `
    --noconfirm --clean `
    --onefile `
    --windowed `
    --name KurlyReviewInsight `
    --icon app.ico `
    --add-data "app.ico;." `
    --exclude-module tkinter `
    --exclude-module IPython `
    --exclude-module PyQt5 `
    --exclude-module PySide6 `
    --exclude-module PySide2 `
    app.py

Write-Host "완료: $PSScriptRoot\dist\KurlyReviewInsight.exe"
