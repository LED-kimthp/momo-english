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
# 붙여넣기 쉬운 작은 창 (휴대폰으로 원격 조종할 때도 누르기 쉽게 크게)
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
$form = New-Object Windows.Forms.Form -Property @{ Text = '모모 키 넣기'; ClientSize = '620,300'; StartPosition = 'CenterScreen'; FormBorderStyle = 'FixedDialog'; MaximizeBox = $false; TopMost = $true; BackColor = 'White'; Font = (New-Object Drawing.Font('Malgun Gothic', 13)) }
$note = New-Object Windows.Forms.Label -Property @{ Text = "모모가 쓸 Claude API 키를 아래 칸에 붙여 넣고 저장을 누르세요.`n글자는 점으로만 보여요."; Location = '24,20'; Size = '572,64' }
$box = New-Object Windows.Forms.TextBox -Property @{ UseSystemPasswordChar = $true; Location = '24,92'; Size = '572,40'; AccessibleName = 'API 키' }
$paste = New-Object Windows.Forms.Button -Property @{ Text = '붙여넣기'; Location = '24,146'; Size = '180,60' }
$save = New-Object Windows.Forms.Button -Property @{ Text = '저장'; Location = '220,146'; Size = '180,60' }
$quit = New-Object Windows.Forms.Button -Property @{ Text = '닫기'; Location = '416,146'; Size = '180,60' }
$said = New-Object Windows.Forms.Label -Property @{ Location = '24,222'; Size = '572,64'; AccessibleName = '알림' }
$paste.Add_Click({ if ([Windows.Forms.Clipboard]::ContainsText()) { $box.Text = [Windows.Forms.Clipboard]::GetText().Trim() } else { $said.Text = '복사해 둔 글이 없어요. 키를 먼저 복사해 주세요.' } })
$save.Add_Click({
  $plain = $box.Text.Trim()
  if ($plain -notmatch '^sk-ant-[A-Za-z0-9_-]{20,}$') { $said.Text = 'API 키 모양이 아니에요. sk-ant- 로 시작하는 키를 처음부터 끝까지 복사해 주세요.'; return }
  try {
    ConvertTo-SecureString $plain -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $Path -Encoding ascii
    $box.Text = ''
    $said.Text = "저장했어요!`n'모모 켜기'를 다시 켜면 Claude 도움이 켜져요."
  } catch { $said.Text = '저장하지 못했어요. 창을 닫고 다시 해 주세요.' }
})
$quit.Add_Click({ $form.Close() })
$form.AcceptButton = $save
$form.Controls.AddRange(@($note, $box, $paste, $save, $quit, $said))
$form.Add_Shown({ $form.Activate(); $box.Focus() })
[void]$form.ShowDialog()