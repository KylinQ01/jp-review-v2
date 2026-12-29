@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================
echo   日语初级复习站 - 本地服务启动中
echo   地址: http://localhost:8765/
echo   关闭本窗口即停止服务
echo ==========================================
start "" "http://localhost:8765/"
python -m http.server 8765
pause
