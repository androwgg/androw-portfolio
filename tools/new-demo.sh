#!/bin/sh
# Writes work/<slug>/index.html for a kit demo. DB=1 adds SQLite (work/_kit/db.js). Usage: tools/new-demo.sh slug "title" "description" "#theme" "favicon svg path" "#fg"
d="$(dirname "$0")/../work/$1"; mkdir -p "$d"
if [ -n "$DB" ]; then W=" 'wasm-unsafe-eval'"; C="'self'"; X='
<script src="../_kit/sql/sql-wasm.js" defer></script>'; else W=; C="'none'"; X=; fi
cat > "$d/favicon.svg" <<X
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="$4"/><path d="$5" transform="translate(12 12) scale(1.667)" fill="none" stroke="$6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
X
cat > "$d/index.html" <<X
<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'$W; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src $C; base-uri 'none'; form-action 'none'; object-src 'none'; require-trusted-types-for 'script'; trusted-types 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>$2 (نسخة تجريبية)</title>
<meta name="description" content="$3 نسخة تجريبية ببيانات وهمية.">
<meta name="theme-color" content="$4">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../_kit/kit.css?v=4">
<link rel="stylesheet" href="style.css?v=1">$X
<script type="module" src="app.js?v=1"></script>
</head>
<body>
<a class="skip" href="#main">تخطي للمحتوى</a>
<div id="app"><noscript><p class="noscript">النموذج محتاج JavaScript يكون شغال في المتصفح.</p></noscript></div>
</body>
</html>
X
