// DOM элементүүд болон үндсэн тохиргоо
const input = document.getElementById("md-input");
const preview = document.getElementById("md-preview");
const paneEditor = document.getElementById("pane-editor");
const panePreview = document.getElementById("pane-preview");
const editorArea = document.getElementById("editor-area");
const divider = document.getElementById("divider");

function lsGet(k) {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return null;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch (e) {}
}

// Өдөр/шөнийн горим
function updateThemeBtn() {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const b = document.getElementById("theme-btn");
  b.innerHTML = dark
    ? '<i class="ti ti-sun"></i>'
    : '<i class="ti ti-moon"></i>';
  b.title = dark ? "light горим" : "dark горим";
  b.setAttribute("aria-label", b.title);
}
function toggleTheme() {
  const next =
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "light"
      : "dark";
  document.documentElement.setAttribute("data-theme", next);
  lsSet("mdeditor-theme", next);
  updateThemeBtn();
}

// Анхны жишээ MD текст
const defaultMd = `<!-- header: Онсайт олимпиад-02. 2026-11-07 · Ангилал : Ахлах -->
<!-- footer: page -->

# Зарим тэмдэглэгээний жишээ

**Тод**  
_Налуу_   
~Дундуур зураас~  
normal text

## Хялбар томъёо

$ \\sqrt{n} $, $ O(n \\log n) $, $ n \\le 10^5 $

## Дэлгэрэнгүй томъёо
$$
\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}
$$

## Жагсаалт

- Зүйл нэг
- Зүйл хоёр
- Зүйл хоёр
- Дэд зүйл

# Хүснэгт

| Дэд бодлого | Хязгаарлалт | Оноо |
| :-----: | ----------- | :----: |
| 1       | $n \\le 3$   | 5      |
| 2       | $n \\le 15$  | 10     |
| 3       | $n \\le \\sqrt{n}$ | 20 |
| 4       | Нэмэлт хязгаарлалт байхгүй | 65 |

<!-- cols -->
## Жишээ 1

Оролт
\`\`\`
3
1 2 3
\`\`\`
Гаралт
\`\`\`
6
\`\`\`
<!-- col -->
## Жишээ 2

Оролт
\`\`\`
4
1 2 3 4
\`\`\`
Гаралт
\`\`\`
10
\`\`\`
<!-- /cols -->

## Зураг

![жишээ|200|right](Markdown-mark.svg)

Харах цонхонд зургыг сонгоход тохиргоо гарна. 


## Програмын код

\`\`\`cpp
\/\/C++
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    cout << n * (n + 1) / 2 << endl;
}
\`\`\`

\`\`\`csharp
\/\/C#
using System;
class Program
{
    \/\/ 1-ээс n хүртэлх тооны нийлбэр
    static void Main()
    {
        long n = long.Parse(Console.ReadLine());
        Console.WriteLine(n * (n + 1) / 2);
    }
}
\`\`\`

## Холбоос   хийх

[Холбогдох] <a href="https:\/\/mail.google.com/mail/?view=cm&fs=1&to=dashdemberel@msue.edu.mn&su= Баярлааа" target="_blank">dashdemberel@msue.edu.mn</a>

[Холбоос] <a href="https:\/\/informatics.edu.mn/onlinejudge/" target="_blank">informatics.edu.mn</a>

> Иш татсан текст энд байна.
`;
