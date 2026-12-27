$ErrorActionPreference = 'Stop'
$root = 'd:\md-main my'
$outDocx = Join-Path $root 'Системийн_хөгжүүлэлт.docx'
$pkg = Join-Path $root '_docx_package'
if (Test-Path $pkg) { Remove-Item $pkg -Recurse -Force }
New-Item -ItemType Directory -Path (Join-Path $pkg 'word\media') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $pkg 'word\_rels') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $pkg '_rels') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $pkg 'docProps') -Force | Out-Null

function X([string]$text) {
  if ($null -eq $text) { return '' }
  return [Security.SecurityElement]::Escape($text)
}
function P([string]$text, [string]$style='Normal') {
  return "<w:p><w:pPr><w:pStyle w:val='$style'/></w:pPr><w:r><w:t xml:space='preserve'>$(X $text)</w:t></w:r></w:p>"
}
function PH([string]$text, [string]$style='Heading1') {
  return "<w:p><w:pPr><w:pStyle w:val='$style'/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t xml:space='preserve'>$(X $text)</w:t></w:r></w:p>"
}
function Bullet([string]$text) {
  return "<w:p><w:pPr><w:pStyle w:val='ListBullet'/></w:pPr><w:r><w:t xml:space='preserve'>$(X $text)</w:t></w:r></w:p>"
}
function Image([string]$fileName, [string]$caption, [int]$width=6000) {
  $rid = 'rId' + ([guid]::NewGuid().ToString('N').Substring(0,8))
  $docRelScript = $script:docRelCounter
  $script:docRelCounter++
  $rid = 'rId' + (20 + $script:docRelCounter)
  $script:imageRels += "<Relationship Id='$rid' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/image' Target='media/$fileName'/>"
  $height = [int]($width * 0.56)
  $draw = "<w:p><w:r><w:drawing><wp:inline xmlns:wp='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing' distT='0' distB='0' distL='0' distR='0'><wp:extent cx='$($width*9525)' cy='$($height*9525)'/><wp:docPr id='$($script:docRelCounter)' name='UI зураг $($script:docRelCounter)' descr='$(X $caption)'/><a:graphic xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main'><a:graphicData uri='http://schemas.openxmlformats.org/drawingml/2006/picture'><pic:pic xmlns:pic='http://schemas.openxmlformats.org/drawingml/2006/picture'><pic:nvPicPr><pic:cNvPr id='$($script:docRelCounter)' name='$fileName'/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed='$rid'/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x='0' y='0'/><a:ext cx='$($width*9525)' cy='$($height*9525)'/></a:xfrm><a:prstGeom prst='rect'><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>"
  return $draw + (P ('Зураг: ' + $caption) 'Caption')
}

$script:docRelCounter = 0
$script:imageRels = @()
$images = @(
  'Системийн_хөгжүүлэлт_үндсэн_UI.png',
  'Системийн_хөгжүүлэлт_бодлогын_цонх.png',
  'Системийн_хөгжүүлэлт_засварлах_горим.png',
  'Системийн_хөгжүүлэлт_харах_горим.png'
)
foreach ($name in $images) { Copy-Item (Join-Path $root $name) (Join-Path $pkg 'word\media\' $name) }

$body = @()
$body += PH 'Системийн хөгжүүлэлт'
$body += P 'Системийн нэр: MD файл засварлагч 1.0.1'
$body += P 'Хөгжүүлсэн зорилго: Олимпиадын бодлогын Markdown баримт бэлтгэх, засварлах, урьдчилан харах, импортлох, форматлах, PDF хэлбэрээр хэвлэх.
'

$body += PH '1. Системийн хөгжүүлэлтийн зорилго, хэрэгцээ' 'Heading1'
$body += P 'Олимпиадын бодлогыг Word/Markdown текстээр зохих бүтэцтэй бэлтгэхэд гарчиг, хугацаа, санах ойн хязгаар, оролт, гаралт, хүснэгт, жишээ, томьёо, код, зураг зэрэг элементүүдийг нэг баримтанд цэгцлэх шаардлагатай. Манай систем эдгээр элементүүдийг нэг веб интерфэйсэд нэгтгэж, Markdown засварлагчаас шууд урьдчилан харалтыг үзэх боломжийг бий болгосон.'
$body += Bullet 'Бодлогын баримт бэлтгэх засварлах хугацаа багасгах.'
$body += Bullet 'Математик томьёо, хүснэгт, код болон зургийг нэгжүүлэн харуулж хэвлэх.'
$body += Bullet 'Word/DOCX болон MD/текст баримтыг импортлон боловсруулж, PDF/хэвлэх форматад гаргах.'
$body += Bullet 'Олон дэлгэц, цонх, харагдах горимд үүрэглэсэн интерфейсээр ажиллах.'

$body += PH '2. Системийн ерөнхий архитектур' 'Heading1'
$body += P 'Систем нь хоёрдмол биш архитектурын дагуу браузер дотор ажиллах нэг хуудсан дээр хөгжүүлсэн. Гол модулууд нь interface, Markdown parser, file I/O, image manager, problem builder, PDF export болон cursor synchronization хэсгүүд юм.'
$body += Bullet 'index.html — гарчиг, toolbar, редактор/харуулах цонх, статус мөр, цэс болон цонхны загварын DOM бүтэц.'
$body += Bullet 'js/config.js — системийн үндсэн DOM элементүүд болон тохиргооны утгууд.'
$body += Bullet 'js/editor-ui.js — форматлах товч, харагдах горимууд, цонхны хуваалт болон synchronized scroll.'
$body += Bullet 'js/parser.js — Markdown задлал, гарчиг танилт, бодлогын metadata задрал.'
$body += Bullet 'js/file-io.js — MD, TEXT, DOCX нээх болон хадгалах үйлдэл.'
$body += Bullet 'js/image-manager.js — зураг шахах, хадгалах, хэмжээ, өргөн, өндөр, байрлал өөрчлөх.'
$body += Bullet 'js/problems-builder.js — MD/DOCX-г олон бодлогын хуудас болгон задлах.'
$body += Bullet 'js/pdf-export.js — Header/Footer, хуудасны хугаралт, PDF хэвлэх загвар.'
$body += Bullet 'js/main.js — state, undo/redo, render цикл, cursor-to-preview синхрончлол, detached panes.'

$body += PH '3. Үндсэн хэрэглэгчийн интерфейс (UI)' 'Heading1'
$body += Image 'Системийн_хөгжүүлэлт_үндсэн_UI.png' 'Үндсэн интерфейс: засварлах цонх, урьдчилан харах цонх, toolbar, статус мөр.' 5600
$body += P 'Зурагт баруун талыг засварлах цонх, зүүн талыг урьдчилан харах цонх гэж чиглэсэн. Дээд хэсэгт файл цэс, файл нэр, tema шилжүүлэгч, toolbar, харуулалтын горимууд байрлана. Доод статус мөрөнд тэмдэгт, үг, мөрийн тоо болон ашигласан сангуудын мэдээлэл харагдана.'

$body += PH '3.1 Файл цэс, нээх болон хадгалах үйлдэл' 'Heading2'
$body += P '“Файл” цэснээс .md, .markdown, .txt, .docx файлыг нээж, одоогийн баримтыг хадгалж, өөр нэрээр хадгалж, PDF/хэвлэх боломжтой. DOCX файлыг Mammoth.js сангаар HTML/Markdown хэлбэрт хөрвүүлнэ.'
$body += P 'Үйлдлийн дараалал: Файл → Нээх... → файлаа сонгох. Markdown текстийг шууд уншина. DOCX сонгосон тохиолдолд DOCX-г HTML болгон хөрвүүлж, түүнийг Markdown-д хувирган засварлах цонхонд ачаална.'

$body += PH '3.2 Форматлах, оруулах, гарчиг, бодлогын хэрэгслүүд' 'Heading2'
$body += P 'Toolbar дээр тод, налуу, зураас, код форматлах; H1-H3 гарчиг оруулах; жагсаалт, дугаарлагдсан жагсаалт, ишлэл, хөндлөн зураас, формат цэвэрлэх; холбоос, зураг, багана, хүснэгт оруулах; inline/display math; header/footer/page break; бодлогын мэдээлэл цонх зэрэг үйлдэлүүд байна.'
$body += Bullet 'Текст сонгож B/I/S/Code товч дарахад сонгосон текстийн талаар Markdown таг орно.'
$body += Bullet 'H1-H3 товч нь курсор байгаа мөрийн эхэнд тухайн гарчгийн тэмдэглэгээг оруулна.'
$body += Bullet 'Жагсаалт/ишлэл/хөндлөн зураас нь курсорын байрлалд мөрийн Markdown синтакс нэмнэ.'
$body += Bullet '“Холбоос” товч нь [холбоос](https://) загвар үүсгэнэ.'
$body += Bullet '“Зураг оруулах” товч нь локал зураг сонгон, зурагны өгөгдлийг шахаж image store-д хадгалж Markdown руу оруулна.'
$body += Bullet '“Багана” товч нь cols/col тэмдэглэгээ бүхий хоёр баганын блок үүсгэнэ.'
$body += Bullet '“Хүснэгт” товч нь багана, дэд бодлого, онооны хүснэгтийн загвар оруулна.'
$body += Bullet '∑ товч нь inline math, ∫∫ товч нь дэлгэрэнгүй KaTeX блок оруулна.'

$body += PH '3.3 Bodлогын мэдээлэл цонх' 'Heading2'
$body += Image 'Системийн_хөгжүүлэлт_бодлогын_цонх.png' 'Бодлогын мэдээлэл цонх: MD/DOCX импорт, гарчиг, хугацаа, санах ой, агуулга.' 5600
$body += P 'Бодлогын мэдээлэл товчийг дарвал modal цонх нээгдэнэ. Бодлого бүрийг гарчгаар таньж тусдаа карт болгоно. Хэрэглэгч гарчиг, хугацааны хязгаар, санах ойн хязгаар, агуулгын Markdown текстийг засварлаж “Хуудсууд үүсгэх” дарж засварлах контент руу буцаана.'
$body += P 'Нэг MD/DOCX файл сонгоход файлд байгаа H1 бүрийг шинэ бодлого болгож задлана. H1 байхгүй бол өмнөх тохиргоо болон өргөн текстээс нэг бодлого үүсгэнэ.'

$body += PH '3.4 Засварлах горим' 'Heading2'
$body += Image 'Системийн_хөгжүүлэлт_засварлах_горим.png' 'Зөвхөн засварлах горим сонгосон интерфейс.' 5600
$body += P 'Засварлах горимд редактор цонх л харагдана. Хэрэглэгч текст засварлах, форматлах, бусад toolbar үйлдлийг хийж болно. “Харах цонхыг тусдаа цонхонд нээх” товчоор browser popup үүсгэнэ.'

$body += PH '3.5 Харах горим' 'Heading2'
$body += Image 'Системийн_хөгжүүлэлт_харах_горим.png' 'Зөвхөн харах горим сонгосон интерфейс.' 5600
$body += P 'Харах горимд урьдчилан харах цонх л харагдана. Markdown-аас гарсан H1-H6, хүснэгт, блок, зураг, томьёо, кодыг форматалсан хэлбэрээр дүрслэнэ.'

$body += PH '3.6 Харагдах горимуудын сонголт' 'Heading2'
$body += P 'Toolbar-ийн төгсгөлд засварлах горим, тэнцүү хуваасан горим, чөлөөтэй байрлуулах горим, зөвхөн харах горимын дөрвөн товч байдаг.'
$body += Bullet 'Засварлах горим: зөвхөн текст редактор харуулна.'
$body += Bullet 'Тэнцүү хуваасан горим: засварлах ба урьдчилан харах цонхыг 50:50 эсвэл хэрэглэгчийн суулгасан харьцаагаар харуулна.'
$body += Bullet 'Float горим: хоёр цонхыг чирж байрлуулах, хэмжээг өөрчлөх боломжтой болгоно.'
$body += Bullet 'Харах горим: зөвхөн урьдчилан харалт харуулна.'

$body += PH '3.7 Зургийн удирдлагын үйлдэл' 'Heading2'
$body += P 'Preview доторх зургийг дарахад зургийн тохиргооны самбар нээгдэнэ. Өргөн талбарт px эсвэл %, өндрийг px, 25/50/100% эсвэл анхны өргөн сонголт, зүүн/гол/баруун байрлал/текст ороохгүй сонголтыг өөрчилнө.'
$body += P 'Өөрчлөлтийг хийсэн даруй Markdown alt string-д шинэ хэмжээ, байрлалд хөрвүүлж засварлах текстеэр хадгална. Утга нь `![зураг|200|right](img:1)` форматтай байж болно.'

$body += PH '3.8 Гүйлгэх, курсор, буцаах/дахин хийх' 'Heading2'
$body += Bullet 'Синхрон гүйлгэх товч идэвхтэй үед засварлах ба харах цонхны scroll position харьцааг тогтмол хадгална.'
$body += Bullet 'Editor курсорын байрлал өөрчлөгдөхөд тухайн cursor-тэй блок, хүснэгтийн нүд, кодын мөр, жагсаалт эсвэл математик хэсгийг preview дээр тодруулна.'
$body += Bullet 'Ctrl+Z нь буцаах, Ctrl+Y эсвэл Ctrl+Shift+Z нь дахин хийх.'
$body += Bullet 'Typing үйлдлийг 700ms доторх богино цонхонд нэг history group болгоно.'
$body += Bullet 'Доод статус мөрийн “Дээд хэсэг рүү гүйлгэх” товч scrollTop 180px-аас доошлох үед харагдана.'

$body += PH '4. Хөгжүүлэлтийн үйл явц' 'Heading1'
$body += P 'Хөгжүүлэлт нь дараах дарааллаар явсан.'
$body += Bullet '1-р алхам: Хэрэглэгчийн шаардлагад тулгуурлан редакторын үндсэн интерфейс, засварлах/харуулах цонхыг HTML/CSS-ээр төлөвлөсөн.'
$body += Bullet '2-р алхам: marked.js, KaTeX, highlight.js, Mammoth.js багцуудыг суулгаж холбосон.'
$body += Bullet '3-р алхам: Markdown parser, formatting, layout, history, cursor sync модулыг хэрэгжүүлсэн.'
$body += Bullet '4-р алхам: Файл нээх/хадгалах, DOCX→Markdown хөрвүүлэлт, зураг шахах/байрлуулах үйлдлийг нэмсэн.'
$body += Bullet '5-р алхам: Бодлогын metadata modal, олон H1→олон бодлого задрал, header/footer/page break-г хөгжүүлсэн.'
$body += Bullet '6-р алхам: PDF/print CSS, detached editor/preview цонх, зурагны тохиргооны самбар, synchronized scroll-г нэмсэн.'
$body += Bullet '7-р алхам: Desktop/mobile responsive layout, theme, status counters, test screenshots-ийг шалгасан.'

$body += PH '5. Түршилт болон чанарын шалгалт' 'Heading1'
$body += P 'Туршилтыг тохиргооны, харагдах горим, текст засварлах, форматлах, бодлогын цонх, зураг болон хэвлэх чиглэлээр хийсэн.'
$body += Bullet 'Markdown текст засварлах үед preview дутагдалгүй шинэчлэгдэхийг шалгасан.'
$body += Bullet '$...$, $$...$$ томьёо, H1-H3, хүснэгт, code block-ын дүрслэлийг шалгасан.'
$body += Bullet 'Тэнцүү, засварлах, харах, float горимын өөрчлөлтийг шалгасан.'
$body += Bullet 'DOCX нээх үед текстийн үндсэн гарчиг/параграф хөрвүүлэгдэхийг шалгасан.'
$body += Bullet 'Undo/redo болон Ctrl+Z/Ctrl+Y үйлдлийг шалгасан.'
$body += Bullet 'File save/download болон dirty-dot төлөвийн өөрчлөлтийг шалгасан.'

$body += PH '6. Системийн хөгжүүлэлтийн дүгнэлт' 'Heading1'
$body += P 'Системийн хөгжүүлэлтээр хэрэглэгчид MD/DOCX/текст баримт нээж засварлах, Markdown форматлах, математик болон кодын дүрслэл хийх, олон бодлогын metadata удирдах, PDF/хэвлэх формат үүсгэх иж бүрэн хэрэгслийг нэгтгэв.'
$body += P 'Хөгжүүлсэн архитектур нь browser суурьтай, харагдахуйц, суулгалт шаардлагагүй. Модульчилсон бүтэц нь цаашид DOCX экспорт, server/DB хадгалах, бүртгэл, үүлэн синхрончлол, AI assist болон test runner нэмэхэд уян хатан үндэс болсон.'

$documentXml = @"
<?xml version='1.0' encoding='UTF-8' standalone='yes'?>
<w:document xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main' xmlns:r='http://schemas.openxmlformats.org/officeDocument/2006/relationships' xmlns:wp='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing' xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main' xmlns:pic='http://schemas.openxmlformats.org/drawingml/2006/picture'><w:body>$($body -join '')<w:sectPr><w:pgSz w:w='11906' w:h='16838'/><w:pgMar w:top='1440' w:right='1440' w:bottom='1440' w:left='1440' w:header='720' w:footer='720' w:gutter='0'/></w:sectPr></w:body></w:document>
"@
Set-Content -Encoding UTF8 -NoNewline -LiteralPath (Join-Path $pkg 'word\document.xml') -Value $documentXml

@' 
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>
'@ | Set-Content -Encoding UTF8 -NoNewline (Join-Path $pkg '_rels\.rels')

@'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>
'@ | Set-Content -Encoding UTF8 -NoNewline (Join-Path $pkg 'word\_rels\document.xml.rels')

@"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
$($script:imageRels -join '')
</Relationships>
"@ | Set-Content -Encoding UTF8 -NoNewline (Join-Path $pkg 'word\_rels\document.xml.rels')

@'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>
'@ | Set-Content -Encoding UTF8 -NoNewline (Join-Path $pkg '[Content_Types].xml')

@'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Системийн хөгжүүлэлт</dc:title><dc:creator>J.Dashdemberel</dc:creator></cp:coreProperties>
'@ | Set-Content -Encoding UTF8 -NoNewline (Join-Path $pkg 'docProps\core.xml')

@'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Microsoft Office Word</Application></Properties>
'@ | Set-Content -Encoding UTF8 -NoNewline (Join-Path $pkg 'docProps\app.xml')

if (Test-Path $outDocx) { Remove-Item $outDocx -Force }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($pkg, $outDocx)
Write-Output $outDocx
