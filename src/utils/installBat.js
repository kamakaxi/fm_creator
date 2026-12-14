import { FM_DB_PATH } from "../data/constants.js";

const buildPathFinderBlock = () => {
  // Strip drive letter (e.g. "C:\XboxGames\..." -> "\XboxGames\...")
  const relPath = FM_DB_PATH.replace(/^[A-Za-z]:/, "");

  return [
    `set "DB_PATH=${FM_DB_PATH}"`,
    'if not exist "%DB_PATH%" (',
    `  for %%D in (C D E F G H) do (`,
    `    if exist "%%D:${relPath}" set "DB_PATH=%%D:${relPath}"`,
    "  )",
    ")",
    'if not exist "%DB_PATH%" (',
    "  echo.",
    "  echo Could not automatically find your FM27 Console database folder.",
    "  echo Drag and drop your db folder here (e.g. ...\\data\\database\\db\\2700) and press Enter:",
    '  set /p "DB_PATH=> "',
    ")",
    'set "DB_PATH=%DB_PATH:"=%"',
    'if not exist "%DB_PATH%" (',
    "  echo.",
    "  echo Folder not found: %DB_PATH%",
    "  pause",
    "  exit /b 1",
    ")"
  ];
};

const buildRunningCheckBlock = (actionWord) => [
  'tasklist 2>nul | findstr /I "fm.exe fm27.exe" >nul',
  "if not errorlevel 1 (",
  "  echo.",
  "  echo WARNING: Football Manager 27 Console appears to be running!",
  `  echo Please close the game first before ${actionWord} database files.`,
  "  echo.",
  `  choice /M "Continue ${actionWord} anyway"`,
  "  if errorlevel 2 exit /b 0",
  ")"
];

export const buildDbInstallBat = ({ edtFiles = [], ddtFiles = [], lncFiles = [] }) => {
  const lines = [
    "@echo off",
    "setlocal",
    ...buildRunningCheckBlock("installing"),
    ...buildPathFinderBlock(),
    "echo.",
    'echo Target DB folder: "%DB_PATH%"',
    "echo."
  ];

  const addCopies = (files, subFolder) => {
    if (!files.length) return;
    lines.push(`if not exist "%DB_PATH%\\${subFolder}" mkdir "%DB_PATH%\\${subFolder}"`);
    for (const file of files) {
      lines.push(`copy /Y "%~dp0${file}" "%DB_PATH%\\${subFolder}\\${file}" >nul`);
      lines.push("if errorlevel 1 (");
      lines.push(`  echo Failed to copy ${file}. Try extracting the ZIP first or Run as Administrator.`);
      lines.push("  pause");
      lines.push("  exit /b 1");
      lines.push(")");
      lines.push(`echo Installed: ${subFolder}\\${file}`);
    }
  };

  addCopies(edtFiles, "edt\\permanent");
  addCopies(ddtFiles, "ddt");
  addCopies(lncFiles, "lnc\\all");

  lines.push(
    "echo.",
    "echo Done! Start a new career (or restart FM27 Console for .lnc changes).",
    "echo.",
    "pause"
  );

  return lines.join("\r\n");
};

export const buildDbUninstallBat = ({ edtFiles = [], ddtFiles = [], lncFiles = [] }) => {
  const lines = [
    "@echo off",
    "setlocal",
    ...buildRunningCheckBlock("uninstalling"),
    ...buildPathFinderBlock(),
    "echo."
  ];

  const addDeletes = (files, subFolder) => {
    for (const file of files) {
      lines.push(`if exist "%DB_PATH%\\${subFolder}\\${file}" (`);
      lines.push(`  del /F /Q "%DB_PATH%\\${subFolder}\\${file}"`);
      lines.push(`  echo Removed: ${subFolder}\\${file}`);
      lines.push(") else (");
      lines.push(`  echo Not found (skipped): ${subFolder}\\${file}`);
      lines.push(")");
    }
  };

  addDeletes(edtFiles, "edt\\permanent");
  addDeletes(ddtFiles, "ddt");
  addDeletes(lncFiles, "lnc\\all");

  lines.push("echo.", "echo Uninstall complete.", "echo.", "pause");

  return lines.join("\r\n");
};