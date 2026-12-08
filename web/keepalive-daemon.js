const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const rootDir = __dirname;
const backendDir = path.join(rootDir, "backend");
const frontendDir = path.join(rootDir, "frontend");

const backendLog = fs.openSync(path.join(rootDir, "backend_live.log"), "a");
const frontendLog = fs.openSync(path.join(rootDir, "frontend_live.log"), "a");

function startBackend() {
  const proc = spawn(process.execPath, ["server.js"], {
    cwd: backendDir,
    stdio: ["pipe", backendLog, backendLog],
    windowsHide: true,
  });
  proc.on("exit", () => {
    setTimeout(startBackend, 1500);
  });
}

function startFrontend() {
  const viteBin = path.join(frontendDir, "node_modules", "vite", "bin", "vite.js");
  const proc = spawn(process.execPath, [viteBin, "--port", "5173", "--host"], {
    cwd: frontendDir,
    stdio: ["pipe", frontendLog, frontendLog],
    windowsHide: true,
  });
  proc.on("exit", () => {
    setTimeout(startFrontend, 1500);
  });
}

startBackend();
startFrontend();
setInterval(() => {}, 60000);
