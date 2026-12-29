@echo off
set "SRC=%~dp0extension\com.fakheri.codelab"
set "DST=%APPDATA%\Adobe\CEP\extensions\com.fakheri.codelab"
if not exist "%SRC%\index.html" (
  echo Please extract the whole ZIP first, then run this file again.
  pause
  exit /b 1
)
if exist "%DST%" rmdir /S /Q "%DST%"
xcopy "%SRC%" "%DST%" /E /I /Y >nul || (echo Copy failed. & pause & exit /b 1)
for %%v in (9 10 11 12 13 14 15 16) do reg add "HKCU\Software\Adobe\CSXS.%%v" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
echo.
echo Installed. Restart After Effects, then open Window ^> Extensions ^> XGraph
pause
