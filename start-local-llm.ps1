$ErrorActionPreference = 'Stop'
$root = if ($env:DAYASAGAR_MODEL_DIR) {
    [System.IO.Path]::GetFullPath($env:DAYASAGAR_MODEL_DIR)
} else {
    Join-Path $PSScriptRoot 'local-model'
}
$weights = Join-Path $root 'Qwen2.5-0.5B-Instruct-Q4_K_M.gguf'
$runtime = Get-ChildItem -LiteralPath (Join-Path $root 'runtime') -Filter 'llama-server.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $runtime -or -not (Test-Path -LiteralPath $weights)) {
    throw 'The local model or its runtime is missing. See README.md for the Ollama alternative.'
}

$ready = $false
try { $ready = (Invoke-RestMethod 'http://127.0.0.1:8087/health' -TimeoutSec 2).status -eq 'ok' } catch {}
if (-not $ready) {
    Start-Process -FilePath $runtime.FullName -ArgumentList "--model `"$weights`" --host 127.0.0.1 --port 8087 --alias dayasagar-local -c 1536 -np 1" -WindowStyle Hidden -RedirectStandardError (Join-Path $root 'model.log')
}
for ($attempt = 0; -not $ready -and $attempt -lt 40; $attempt++) {
    try { $ready = (Invoke-RestMethod 'http://127.0.0.1:8087/health' -TimeoutSec 2).status -eq 'ok' } catch { Start-Sleep -Milliseconds 750 }
}
if (-not $ready) { throw "The local model did not start. See $root\model.log" }
$env:DAYASAGAR_LLAMA_CPP = '1'
node (Join-Path $PSScriptRoot 'server.js')
