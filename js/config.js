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
const defaultMd = `<!-- header: Mongolian Intercollegiate Programming Contest · 2026.12.27 -->
<!-- footer: page/pages -->

# Хайрцаг ба бөмбөг

Дараалуулан байршуулсан 1, 2, ..., *n* дугаартай хайрцаг тус бүрд *a1, a2, ...,an* бөмбөг бий. Тэгвэл *L, L + 1, ..., R* дугаартай хайрцгуудын хэд нь *K*-аас олонгүй бөмбөгтэй вэ?

**Оролт:**
- Эхний мөрөнд *n* хайрцгийн тоо, *q* асуултын тоо.
- Дараагийн *n* мөрөнд *ai* тоонууд.
- Дараагийн *q* мөрөнд *L, R, K* тоонууд.

**Гаралт:**
Мөр бүрд асуултын хариу болох тоо.

**Хязгаарлалт:**
1 ≤ *n* ≤ 100000, 1 ≤ *q* ≤ 200000, 1 ≤ *ai* ≤ 106, 1 ≤ *L ≤ R ≤ n*, 1 *≤ K ≤*106

**Дэд бодлогууд**

|  | ***n*≤ 10000** | ***n* ≤ 100000** |
| --- | --- | --- |
| *q*≤ 20000 | **5 оноо** | **10 оноо** |
| *q* ≤ 100000 | **10 оноо** | **20 оноо** |
| *q* ≤ 200000 | **20 оноо** | **35 оноо** |

**Жишээ:**

| Оролт | Гаралт | Тайлбар |
| --- | --- | --- |
| 4 2<br>3<br>10<br>1<br>7<br>2 4 5<br>1 3 3 | 1<br>2 | 2 ба 4 дэх хайрцагт 5-аас олон бөмбөг бий<br>2 дахь хайрцагт 3-аас олон бөмбөг бий |

\`\`\`cpp
cin >> n;
cout << n * (n + 1) / 2 << endl;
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


# Залгаа хамгийн богино зам

Танд $N$ ширхэг орой, $M$ ширхэг чиглэлтэй ирмэг бүхий граф өгөгджээ. Ирмэг бүр $w_i$ гэсэн эерэг бүхэл тоон жинтэй.

$e_1, e_2, \\dots, e_k$ жинтэй ирмэгүүдээс тогтох замын утга нь эдгээр жингүүдийг дарааллаар нь залгаж бичсэнээр үүсэх тоо юм. Жишээлбэл, замын ирмэгүүд 12, 5, 807 гэсэн жинтэй бол тухайн замын утга нь 125807 болно. Таны даалгавар бол 1-р оройноос $N$-р орой хүртэлх замуудаас замын утга нь хамгийн бага байх замыг олж, уг утгыг $10^9 + 7$ модулиар гаргах юм.

Утгыг модулиар авсны дараах бага утгыг биш, харин бодит утга нь хамгийн бага байх замыг олох ёстойг анхаарна уу.

**Оролт:**
- Эхний мөрөнд $N$ болон $M$ бүхэл тоонууд өгөгдөнө $(2 \\le N \\le 10^5,\\ 1 \\le M \\le 10^5)$.
- Дараагийн $M$ мөр бүрт $u_i,\\ v_i,\\ w_i$ гэсэн гурван бүхэл тоо өгөгдөх ба энэ нь $u_i$ оройноос $v_i$ орой руу чиглэсэн $w_i$ жинтэй ирмэг байгааг илэрхийлнэ $(1 \\le u_i, v_i \\le N,\\ 1 \\le w_i &lt; 10^9)$.

**Гаралт:**
1-р оройноос $N$-р орой хүртэлх хамгийн бага утгатай замын утгыг $10^9 + 7$ модулиар хэвлэнэ. Хэрэв 1-ээс $N$ хүрэх зам байхгүй бол -1 гэж хэвлэнэ.

**Дэд бодлогууд:**

| Дэд бодлого | Хязгаарлалт | Оноо |
| :---: | :--- | :---: |
| 1 | $N, M \\le 500$, бүх ирмэгийн жин 1-ээс 9-ийн хооронд байна. | **15 оноо** |
| 2 | $N, M \\le 5000$. | **25 оноо** |
| 3 | $N, M \\le 10^5$, бүх ирмэгийн жин ижил цифрийн тоотой. | **30 оноо** |
| 4 | Үндсэн хязгаарлалт. | **30 оноо** |

**Жишээ:**

| Оролт | Гаралт |
| :--- | :--- |
| 4 4<br>1 2 1<br>2 4 2<br>1 3 1<br>3 4 2 | 122 |


## Холбоос   хийх


[Холбогдох] <a href="https:\/\/mail.google.com/mail/?view=cm&fs=1&to=dashdemberel@msue.edu.mn&su= Баярлааа" target="_blank">dashdemberel@msue.edu.mn</a>

[Холбоос] <a href="https:\/\/informatics.edu.mn/onlinejudge/" target="_blank">informatics.edu.mn</a>


`;
