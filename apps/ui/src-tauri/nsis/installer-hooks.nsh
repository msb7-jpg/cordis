!macro NSIS_HOOK_POSTINSTALL
  nsExec::ExecToLog "powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command $\"$$dir = '$INSTDIR\resources\cli'; $$scope = if ($$dir.StartsWith($$env:ProgramFiles, [StringComparison]::OrdinalIgnoreCase)) { 'Machine' } else { 'User' }; $$current = [Environment]::GetEnvironmentVariable('Path', $$scope); $$parts = @(if ($$current) { $$current.Split(';') | Where-Object { $$_ -and $$_.TrimEnd('\') -ine $$dir.TrimEnd('\') } }); $$parts += $$dir; [Environment]::SetEnvironmentVariable('Path', ($$parts -join ';'), $$scope)$\""
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  nsExec::ExecToLog "powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command $\"$$dir = '$INSTDIR\resources\cli'; $$scope = if ($$dir.StartsWith($$env:ProgramFiles, [StringComparison]::OrdinalIgnoreCase)) { 'Machine' } else { 'User' }; $$current = [Environment]::GetEnvironmentVariable('Path', $$scope); if ($$current) { $$parts = @($$current.Split(';') | Where-Object { $$_ -and $$_.TrimEnd('\') -ine $$dir.TrimEnd('\') }); [Environment]::SetEnvironmentVariable('Path', ($$parts -join ';'), $$scope) }$\""
!macroend
