!define MUI_UNICON "icons\icon.ico"

!macro CORDIS_STOP_DAEMON
  nsExec::ExecToLog 'taskkill.exe /F /T /IM "cordis-daemon.exe"'
  Pop $0
  StrCmp $0 "0" 0 +2
  Sleep 500
!macroend

!macro NSIS_HOOK_PREINSTALL
  !insertmacro CORDIS_STOP_DAEMON
!macroend

!macro NSIS_HOOK_POSTINSTALL
  nsExec::ExecToLog "powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command $\"$$dir = '$INSTDIR\resources\cli'; $$scope = if ($$dir.StartsWith($$env:ProgramFiles, [StringComparison]::OrdinalIgnoreCase)) { 'Machine' } else { 'User' }; $$current = [Environment]::GetEnvironmentVariable('Path', $$scope); $$parts = @(if ($$current) { $$current.Split(';') | Where-Object { $$_ -and $$_.TrimEnd('\') -ine $$dir.TrimEnd('\') } }); $$parts += $$dir; [Environment]::SetEnvironmentVariable('Path', ($$parts -join ';'), $$scope)$\""
  Pop $0
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  !insertmacro CORDIS_STOP_DAEMON
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  nsExec::ExecToLog "powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command $\"$$dir = '$INSTDIR\resources\cli'; $$scope = if ($$dir.StartsWith($$env:ProgramFiles, [StringComparison]::OrdinalIgnoreCase)) { 'Machine' } else { 'User' }; $$current = [Environment]::GetEnvironmentVariable('Path', $$scope); if ($$current) { $$parts = @($$current.Split(';') | Where-Object { $$_ -and $$_.TrimEnd('\') -ine $$dir.TrimEnd('\') }); [Environment]::SetEnvironmentVariable('Path', ($$parts -join ';'), $$scope) }$\""
  Pop $0
!macroend
