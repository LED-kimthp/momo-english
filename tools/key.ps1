# API 키를 이 컴퓨터의 이 사용자만 풀 수 있게 암호로 바꿔 저장합니다 (Windows DPAPI).
param([switch]$Read, [string]$Path = (Join-Path $env:USERPROFILE '.momo-english-key'))
$ErrorActionPreference = 'Stop'
function Convert-ToPlain($secure) {
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
if ($Read) {
  $secret = (Get-Content -LiteralPath $Path -Raw).Trim() | ConvertTo-SecureString
  [Console]::Out.Write((Convert-ToPlain $secret))
  exit 0
}
Write-Host ''
Write-Host '모모가 쓸 Claude API 키를 붙여넣고 엔터를 누르세요. (글자는 별표로만 보여요)'
Write-Host '그만두려면 아무것도 넣지 말고 엔터를 누르세요.'
$secure = Read-Host -AsSecureString 'API 키'
$plain = (Convert-ToPlain $secure).Trim()
if (-not $plain) { Write-Host '저장하지 않았어요.'; exit 0 }
if ($plain -notmatch '^sk-ant-[A-Za-z0-9_-]{20,}$') { Write-Host 'API 키 모양이 아니에요. sk-ant- 로 시작하는 키를 처음부터 끝까지 복사해 주세요.'; exit 1 }
ConvertTo-SecureString $plain -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $Path -Encoding ascii
Write-Host '저장했어요. "모모 켜기"를 다시 켜면 Claude 도움이 켜져요.'
