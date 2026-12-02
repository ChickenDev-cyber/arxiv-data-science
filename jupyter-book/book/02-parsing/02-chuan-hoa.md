---
kernelspec:
  name: python3
  display_name: Python 3
---
# 2.2 Chuẩn hóa và khử trùng lặp

Theo kiến trúc đảo thứ tự đã trình bày ở [mục giới thiệu Chương 2](index.md) và [mục 2.1](01-phan-cap.md), dữ liệu thư mục tham khảo từ `.bib`, `\bibitem` và khối AMSRefs đã được trích xuất và hợp nhất ở Mức 1 thành `975,674` dòng `bibtex` trên `19,204` bài báo, đồng thời toàn bộ khóa `\cite{...}` trong mã nguồn LaTeX đã được viết lại về khóa đại diện thống nhất trước khi dựng cây. Nhờ tiền điều kiện này, công đoạn chuẩn hóa và khử trùng lặp Mức 2 tập trung xử lý nội dung từng nút trên cây phân cấp phiên bản qua ba bước nối tiếp: (1) làm sạch lệnh dàn trang một lượt quét và quy chuẩn hóa cú pháp công thức toán, (2) tách câu theo lát cắt bù trừ thông qua hình chiếu bảo toàn độ dài $M[i]$, và (3) khử trùng lặp toàn văn xuyên phiên bản, đưa `16,223,222` lượt phần tử thô xuống còn `11,098,189` phần tử độc bản (giảm `31.59%`).

---

## 1. Làm sạch LaTeX một lượt quét và chuẩn hóa biểu diễn toán học

### 1.1. Bộ quét tuyến tính bảo toàn ngoặc cân bằng và vùng toán

Mã nguồn LaTeX trên arXiv chứa nhiều cặp ngoặc lồng nhau sâu (chẳng hạn `\caption{\textbf{...}}` hay `\cite[Theorem~1]{...}`) khiến các biểu thức chính quy đơn giản dạng `\{[^}]*\}` dễ dừng sai tại dấu ngoặc đóng đầu tiên hoặc làm hỏng công thức toán học. Để xử lý an toàn mà không phải biên dịch TeX đầy đủ, tầng làm sạch sử dụng một bộ quét tuyến tính một lượt từ trái sang phải có độ phức tạp $O(|S|)$ theo chiều dài chuỗi đầu vào $S$.

Bộ quét duy trì ngăn xếp cân bằng cho `{...}` và `[...]`, bỏ qua các ký tự thoát `\{`, `\}`, `\$`, `\\`, đồng thời nhận diện ngay các vùng toán (`$$...$$` được kiểm tra trước `$...$`, `\(...\)`, `\[...\]`, cùng 9 môi trường toán học chuẩn gồm `math`, `displaymath`, `equation`, `align`, `gather`, `multline`, `eqnarray`, `flalign`, `alignat` và biến thể có dấu `*`) để sao chép nguyên vẹn mà không sửa khoảng trắng hay dấu câu bên trong. Bên ngoài vùng toán, năm nhóm quy tắc sau được áp dụng nhất quán:

| Nhóm cấu trúc ngoài vùng toán | Phạm vi áp dụng cụ thể | Hành vi xử lý |
|:---|:---|:---|
| **Lệnh dàn trang không đối số** | `\centering`, `\raggedright`, `\clearpage`, `\newpage`, `\toprule`, `\midrule`, `\bottomrule`, `\flushbottom`, `\raggedbottom`, `\noindent`, `\smallskip`, `\medskip`, `\bigskip`, `\selectfont`, cỡ chữ `\tiny`…`\Huge`, tùy chọn vị trí `[htbpH!]` sau `\begin{figure}` hoặc `\begin{table}` | Loại bỏ khỏi luồng văn bản, chèn khoảng trắng phân tách khi cần thiết |
| **Lệnh bố cục cố định số đối số và khai báo macro** | `\setlength`, `\addtolength`, `\setcounter`, `\addtocounter`, `\fontsize` (2 đối số); `\pagestyle`, `\thispagestyle`, `\vspace`, `\hspace` (1 đối số); phép gán `\parindent`; khai báo `\newcommand`, `\renewcommand`, `\providecommand`, `\DeclareRobustCommand`, `\def`, `\gdef`, `\edef`, `\xdef` | Tiêu thụ đúng số nhóm ngoặc cân bằng của lệnh để thân khai báo không lọt thành câu văn xuôi, trong khi lời gọi macro trong thân bài vẫn được giữ nguyên |
| **Lệnh bọc kiểu chữ và khung co giãn** | `\textbf`, `\textit`, `\emph`, `\textrm`, `\textnormal`, `\underline`, cùng phần nội dung văn bản của `\twocolumn[...]`, `\resizebox{}{}{...}` và `\scalebox{}{...}` | Gỡ lớp vỏ định dạng và đệ quy làm sạch phần thân văn xuôi bên trong |
| **Chú thích hình ảnh và bảng biểu** | `\caption[...]{...}` và biến thể `\caption*` (bảo toàn kèm `\includegraphics{...}`) | Giữ nguyên vỏ lệnh `\caption` để nút `figure` bảo toàn ngữ nghĩa cấu trúc, đồng thời làm sạch đệ quy văn bản mô tả bên trong các nhóm đối số |
| **Lệnh chưa hỗ trợ và cú pháp khuyết ngoặc** | `\cite`, `\ref`, `\eqref`, `\url`, macro ký hiệu tự định nghĩa của tác giả, hoặc cặp ngoặc mở không tìm thấy ngoặc đóng tương ứng | Giữ nguyên toàn bộ tên lệnh và các đối số đi kèm; nếu khuyết ngoặc đóng thì giữ nguyên phần còn lại của đoạn thay vì cắt đoán |

Ngoài vùng toán, mọi chuỗi khoảng trắng và ký tự xuống dòng liên tiếp được gộp về một dấu cách đơn. Nhờ giữ bảo thủ các lệnh lạ và giữ nguyên lời gọi macro chuyên ngành, quá trình làm sạch giữ được tính lũy đẳng: chạy lại thao tác làm sạch và chuẩn hóa toán lần thứ hai trên toàn bộ `1,580` khối văn xuôi kiểm định đều cho đầu ra trùng khớp từng ký tự.

### 1.2. Chuẩn hóa công thức toán học về dạng thống nhất

Thứ tự xử lý luôn đặt **làm sạch định dạng trước chuẩn hóa toán học và tách câu**. Lý do kỹ thuật gồm hai chiều: thứ nhất, việc mở vỏ `\textbf{...}` hoặc `\emph{...}` giúp bộc lộ dấu chấm kết thúc câu nằm bên trong khối định dạng (nhiều bài đặt cả câu tóm tắt mở đầu trong `\textbf{...}`); thứ hai, quy đổi mọi ký hiệu toán tương đương về cùng một dạng chuẩn trước khi băm toàn văn bảo đảm hai phiên bản viết `\( x \)` và `$x$` được nhận diện là cùng một phần tử khi khử trùng lặp.

| Dạng công thức | Các cú pháp gặp trong mã nguồn TeX | Dạng chuẩn sau quy đổi | Cơ chế bảo toàn |
|:---|:---|:---|:---|
| **Toán nội dòng** | `` `$...$` ``, `` `\(...\)` ``, `` `\begin{math}...\end{math}` `` | `` `$...$` `` | Kiểm tra tính chẵn/lẻ của chuỗi `\` đứng liền trước dấu đóng để không nhầm `\$` thành dấu kết thúc công thức; cắt khoảng trắng thừa ở hai đầu biểu thức |
| **Toán khối** | `` `$$...$$` ``, `` `\[...\]` ``, `` `\begin{displaymath}` ``, `` `\begin{equation*}` ``, `` `align` ``, `` `gather` ``, `` `multline` ``, `` `eqnarray` ``, `` `flalign` ``, `` `alignat` `` (kể cả dạng `*`) | `` `\begin{equation}...\end{equation}` `` | Sao chép nguyên văn phần biểu thức toán bên trong; nếu gặp cặp mở thiếu dấu đóng hợp lệ thì giữ nguyên đoạn còn lại |

Dưới đây là các ví dụ thực tế trích từ kho ngữ liệu arXiv của nhóm minh họa tác động kết hợp của bước làm sạch và chuẩn hóa toán:

```latex
% Ví dụ 1 — Chú thích hình và lệnh dàn trang (mã bài 2506.20793v1, fig_1):
% Trước làm sạch:
\begin{figure}[htbp]
  \centering
  \includegraphics{overview.pdf}
  \caption{\textbf{Overview of our pipeline.} Results are evaluated in \( F_1 \).}
\end{figure}

% Sau làm sạch và chuẩn hóa toán (bỏ [htbp], \centering, mở vỏ \textbf trong \caption):
\begin{figure} \includegraphics{overview.pdf} \caption{Overview of our pipeline. Results are evaluated in $F_1$.} \end{figure}

% Ví dụ 2 — Lệnh bố cục trong danh sách và câu chứa trích dẫn đã đồng nhất khóa:
% Trước (2506.20793v1): \setlength{\itemsep}{0pt} -> Sau làm sạch: loại bỏ lệnh bố cục.
% Trước (2506.20797v1): ... satisfies \( \epsilon \)-LDP ... -> Sau chuẩn hóa: ... satisfies $\epsilon$-LDP ...
% Câu lá giữ nguyên trích dẫn đã chuẩn hóa khóa (2504.17523v1, phần tử #s10):
To address these privacy challenges, Local Differential Privacy (LDP)~\cite{duchi2013local,kasiviswanathan2011can} has emerged as the predominant privacy model in many large-scale distributed systems...
```

---

## 2. Tách câu theo lát cắt bù trừ bằng hình chiếu bảo toàn độ dài

Một nhược điểm phổ biến khi tách câu trên văn bản LaTeX là cơ chế thay thế bằng chuỗi giữ chỗ có độ dài khác biệt (ví dụ đổi `$x_i + y_i$` thành `__MATH_0__` hoặc đổi `\cite{duchi2013local}` thành `@CITE_1@`). Cách làm này làm xê dịch toàn bộ vị trí ký tự, tạo ra các mã token nhân tạo làm nhiễu bộ tách câu thống kê hoặc học sâu, và tiềm ẩn rủi ro lọt chuỗi giữ chỗ vào dữ liệu xuất bản nếu mô hình vô tình cắt ngay giữa chuỗi thay thế.

Để khắc phục các rủi ro này, công đoạn tách câu áp dụng **kiến trúc lát cắt bù trừ không dùng chuỗi giữ chỗ** trên văn bản đã chuẩn hóa $S$ có độ dài $n = |S|$:

1. **Xây dựng tập khoảng bảo vệ $\mathcal{R} = \{[a_1, b_1), \dots, [a_k, b_k)\}$ không giao nhau:** Bộ quét đi tuyến tính qua $S$ và ghi nhận các đoạn không được phép tách câu gồm:
   - Toàn bộ vùng toán nội dòng và toán khối.
   - Mọi lệnh LaTeX kèm chuỗi đối số ngoặc nhọn/vuông cân bằng đi sau (bảo toàn nguyên khối `\cite[...]{...}`, `\ref{...}`, `\eqref{...}`).
   - Địa chỉ email và URL, trong đó điểm kết thúc URL được lùi qua các dấu chấm câu cuối chuỗi nếu dấu ngoặc đơn/vuông/nhọn bên trong đã cân bằng (nhờ vậy giữ lại nguyên vẹn các URL có ngoặc như liên kết Wikipedia, đồng thời vẫn nhả dấu chấm kết thúc câu đứng ngay sau URL).
   - Danh mục `21` viết tắt học thuật chuẩn hóa (`i.e.`, `e.g.`, `eg.`, `et al.`, `et seq.`, `fig.`, `figs.`, `eq.`, `eqs.`, `dr.`, `prof.`, `vs.`, `cf.`, `vol.`, `no.`, `sec.`, `approx.`, `viz.`, `ca.`, `dept.`, `al.`) biên dịch thành biểu thức chính quy ưu tiên khớp mẫu dài trước, đồng thời cho phép chèn khoảng cách LaTeX nội bộ (`e.g.`, `e. g.`, `e.\,g.`) nhưng không nuốt khoảng trắng sau dấu chấm kết thúc.

2. **Tạo hình chiếu bảo toàn độ dài $M[i]$:** Thay vì thu gọn hoặc chèn ký hiệu giữ chỗ, mỗi ký tự ở vị trí $i$ ($0 \le i < n$) được ánh xạ giữ nguyên chỉ số theo quy tắc:

$$
M[i] = \begin{cases}
S[i], & \text{if } i \notin \bigcup_{[a,b) \in \mathcal{R}} [a, b) \text{ or } S[i] \text{ is whitespace} \\
\texttt{'x'}, & \text{otherwise}
\end{cases}
$$

Do $|M| = |S|$ và vị trí mọi khoảng trắng được bảo toàn nguyên vẹn, bất kỳ vị trí kết thúc câu ứng viên $e$ nào được phát hiện trên $M$ đều tương ứng $1\text{–}1$ với đúng chỉ số $e$ trên chuỗi gốc $S$.

3. **Hậu kiểm ranh giới và trích lát cắt trực tiếp trên $S$:** Trước khi xác nhận một ranh giới ứng viên $e$, hệ thống mở rộng qua các dấu ngoặc hoặc ngoặc kép đóng thuộc câu trước (`"'’”)]}`) rồi áp dụng ba điều kiện kiểm định:
   - Sau $e$ phải là khoảng trắng hoặc kết thúc chuỗi $S$ (tránh tách sai tại các biểu thức dính liền như `\ref{thm1}.(ii)` hoặc tên tệp).
   - Điểm $e$ không được nằm lọt vào phần trong $(a, b)$ của bất kỳ khoảng bảo vệ $[a, b) \in \mathcal{R}$ nào.
   - Ký tự dấu câu ngay trước cụm ngoặc đóng phải là dấu chấm `.` (riêng với bộ tách câu dựa trên luật, dấu chấm kẹp giữa hai chữ số như `3.14` hay `1.2.3` được bỏ qua để không ngắt ngang số thập phân và số hiệu mục).

Mỗi phần tử `sentence` xuất ra là lát cắt trực tiếp $\mathrm{strip}(S[s:e])$ trên chuỗi gốc $S$ đã chuẩn hóa. Nhờ không bao giờ ghép lại từ chuỗi giả, dữ liệu đầu ra thỏa mãn bất biến bảo toàn ký tự phi khoảng trắng trên toàn bộ `1,574` khối văn xuôi kiểm định.

---

## 3. Đối sánh thực nghiệm 4 bộ tách câu và lựa chọn cho sản xuất

Để đánh giá khách quan trước khi chạy toàn bộ kho `25,000` bài báo, nhóm cài đặt cả bốn bộ tách câu — gồm **bộ quy tắc (`rule`)**, **NLTK `Punkt`** (`punkt_tab` tiếng Anh), **spaCy `senter`** (`en_core_web_sm` `3.8.0`) và **SaT** (`wtpsplit` `2.2.2`, mô hình `sat-3l-sm` chạy `ONNX` trên CPU) — phía sau **cùng một tầng làm sạch, cùng tập khoảng bảo vệ $\mathcal{R}$ và cùng lớp cắt bù trừ $M[i]$**.

### 3.1. Kết quả trên tập chẩn đoán 11 bài thực tế và thử nghiệm mở rộng 100 bài

Bộ chẩn đoán ban đầu gồm `11` bài có TeX đầu dải của Phúc Khang (`2506.20788–2506.20798` bản `v1`, kèm `2506.20799v1` là bản PDF-only, tổng `1,574` khối văn xuôi). Bộ đánh giá tách riêng hai thước đo độc lập: **`12` ca chẩn đoán khó** (tên viết tắt chữ cái đầu đứng giữa và cuối câu như `I.-M.I.`, `K.D.`, `L.B.`, từ viết tắt tên quốc gia `U.S.`, số thập phân, công thức toán, trích dẫn và URL) và **`40` ca kiểm thử hợp đồng ranh giới** bảo toàn cấu trúc câu LaTeX.

| Phương pháp | Cấu hình thử nghiệm | Ca chẩn đoán đạt (`/12`) | Hợp đồng ranh giới (`/40`) | Số câu trích xuất | Khối thay đổi so với `rule` | Thời gian 11 bài (`s`) |
|:---|:---|---:|---:|---:|---:|---:|
| **`rule` (chọn sản xuất)** | Python thuần + biểu thức chính quy & từ điển | `7 / 12` (`58.3%`) | **`40 / 40` (`100.0%`)** | `5,635` | `0` | **`0.54–0.80`** |
| **`punkt`** | NLTK `3.10.4` (`punkt_tab` English) | `8 / 12` (`66.7%`) | `38 / 40` (`95.0%`) | `5,630` | `4` | `0.79` |
| **`spacy`** | spaCy `3.8.18` (`en_core_web_sm`, chỉ `senter`) | **`10 / 12` (`83.3%`)** | `35 / 40` (`87.5%`) | `5,608` | `16` | `3.37` |
| **`sat`** | `wtpsplit 2.2.2` (`sat-3l-sm` `ONNX` CPU) | `9 / 12` (`75.0%`) | `27 / 40` (`67.5%`) | `5,466` | `139` | `222.13` |

Một phát hiện quan trọng từ dữ liệu đối chứng là nguyên nhân khiến `spaCy` (`35/40`) và `SaT` (`27/40`) hụt điểm hợp đồng không phải do cắt vỡ công thức toán hay trích dẫn — vì tầng khoảng bảo vệ $\mathcal{R}$ đã ngăn trước khi xuất lát cắt — mà do **hiện tượng gộp nhầm hai câu liên tiếp**. Tổng số câu trích xuất giảm từ `5,635` (`rule`) xuống `5,608` (`spaCy`, lệch `16` khối) và `5,466` (`SaT`, lệch `139` khối): khi các cụm toán hoặc danh sách trích dẫn dài bị chiếu thành chuỗi `'xxxx'` để giữ độ dài, mô hình nơ-ron mất tín hiệu ngữ pháp lân cận dấu chấm (hoặc gặp chữ viết tắt ở cuối câu như `U.S.`, `K.D.`) nên bỏ sót ranh giới ngắt câu thật.

Khi mở rộng đo lường trên mẫu `100` bài báo hệ thống dọc theo dải `2506.20788–2507.01658` (`93` bài có TeX, `6` bản không có TeX, `1` lỗi tải; tổng `7,525` khối văn xuôi và `4,803,251` ký tự trên CPU Intel Core i5-8365U @ `1.60 GHz`), sự phân hóa về chi phí tính toán càng rõ rệt:
- **`spaCy` (`senter`):** gọi từng khối mất `17.28s` (`0.186s`/phiên bản, RAM đỉnh `151.54 MiB`, ngoại suy khoảng `2.06` giờ riêng bước tách câu cho `40,000` phiên bản TeX); khi gom lô kích thước `32`, thời gian giảm xuống `9.70s` (`0.104s`/phiên bản, ngoại suy `1.16` giờ, RAM đỉnh `163.59 MiB`) với mã băm `SHA-256` đầu ra trùng khớp từng bit.
- **`SaT` (`sat-3l-sm` `ONNX`):** ở cấu hình `outer_batch=1, internal_batch=1`, thời gian chạy `93` bài vọt lên `1,283.91s` (~`21.4` phút, tức `13.81s`/phiên bản, ngoại suy **`153.39` giờ** $\approx 6.4$ ngày chạy CPU liên tục cho `40,000` phiên bản, RAM đỉnh `1,310.14 MiB`). Thử nghiệm gom lô trên `3` bài đại diện (`236` khối) cho thấy tăng lô từ `1/1` lên `32/32` thậm chí kéo dài thời gian suy luận từ `29.53s` lên `37.34s` và đẩy RAM đỉnh lên `2,270.78 MiB` do chi phí đệm chuỗi theo đoạn dài nhất trong lô.

```{code-cell} python
:tags: [remove-input]
import sys
from pathlib import Path
import plotly.graph_objects as go
from plotly.subplots import make_subplots

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

tb = unified.load_json("m2_tokenizer_benchmark")
methods = tb["diagnostic_11_papers"]["methods"]
range_rows = tb["range_benchmark_100_papers"]["rows"]

names = [m["label"] for m in methods]
contract_pct = [round(m["contract_passed"] / m["contract_total"] * 100, 1) for m in methods]
diag_pct = [round(m["diagnostic_passed"] / m["diagnostic_total"] * 100, 1) for m in methods]
changed = [m["changed_blocks"] for m in methods]
latencies = [m.get("seconds", m.get("seconds_max")) for m in methods]
latency_labels = [
    f"{m['seconds_min']:.2f}–{m['seconds_max']:.2f}s" if "seconds_min" in m else f"{m['seconds']:.2f}s"
    for m in methods
]

fig = make_subplots(
    rows=1,
    cols=2,
    subplot_titles=(
        "Chất lượng trên 11 bài (1,574 khối)",
        "Độ trễ 11 bài (log) & ngoại suy 40k bản",
    ),
    horizontal_spacing=0.12,
)

fig.add_trace(
    go.Bar(
        name="Hợp đồng ranh giới (/40)",
        x=names,
        y=contract_pct,
        text=[f"{m['contract_passed']}/40 ({p:.1f}%)" for m, p in zip(methods, contract_pct)],
        textposition="outside",
        marker_color="#1d4ed8",
        customdata=changed,
        hovertemplate="%{x}<br>Hợp đồng: %{text}<br>Khối lệch: %{customdata}<extra></extra>",
    ),
    row=1,
    col=1,
)

fig.add_trace(
    go.Bar(
        name="Ca chẩn đoán khó (/12)",
        x=names,
        y=diag_pct,
        text=[f"{m['diagnostic_passed']}/12 ({p:.1f}%)" for m, p in zip(methods, diag_pct)],
        textposition="outside",
        marker_color="#f59e0b",
        customdata=[m["sentences"] for m in methods],
        hovertemplate="%{x}<br>Chẩn đoán: %{text}<br>Tổng câu: %{customdata:,}<extra></extra>",
    ),
    row=1,
    col=1,
)

fig.add_trace(
    go.Bar(
        name="Thời gian 11 bài (giây, thang log)",
        x=names,
        y=latencies,
        text=latency_labels,
        textposition="outside",
        marker_color=["#059669", "#0ea5e9", "#6366f1", "#dc2626"],
        hovertemplate="%{x}<br>Thời gian 11 bài: %{text}<extra></extra>",
        showlegend=False,
    ),
    row=1,
    col=2,
)

spacy_b1 = next(r for r in range_rows if r["backend"] == "spacy" and r["outer_batch"] == 1)
spacy_b32 = next(r for r in range_rows if r["backend"] == "spacy" and r["outer_batch"] == 32)
sat_b1 = next(r for r in range_rows if r["backend"] == "sat")

fig.add_annotation(
    xref="x2 domain",
    yref="y2 domain",
    x=0.03,
    y=0.96,
    showarrow=False,
    align="left",
    bgcolor="rgba(248, 250, 252, 0.92)",
    bordercolor="#cbd5e1",
    borderwidth=1,
    font=dict(size=11),
    text=(
        "<b>Mẫu mở rộng 93 bài TeX (7,525 khối):</b><br>"
        f"• spaCy (lô 1): {spacy_b1['seconds']:.2f}s | {spacy_b1['peak_rss_mib']:.0f} MiB (~{spacy_b1['hours_for_40000_tex_versions']:.2f}h/40k)<br>"
        f"• spaCy (lô 32): {spacy_b32['seconds']:.2f}s | {spacy_b32['peak_rss_mib']:.0f} MiB (~{spacy_b32['hours_for_40000_tex_versions']:.2f}h/40k)<br>"
        f"• SaT (lô 1/1): {sat_b1['seconds']:.2f}s | {sat_b1['peak_rss_mib']:.0f} MiB (~{sat_b1['hours_for_40000_tex_versions']:.1f}h/40k)"
    ),
)

fig.update_yaxes(title_text="Tỷ lệ đạt (%)", range=[0, 122], row=1, col=1)
fig.update_yaxes(title_text="Thời gian (giây)", type="log", range=[-0.4, 3.1], row=1, col=2)
fig.update_layout(
    barmode="group",
    title="Đối sánh 4 bộ tách câu: chất lượng chẩn đoán & chi phí CPU",
    template="plotly_white",
    legend=dict(orientation="h", yanchor="top", y=-0.20, xanchor="center", x=0.5),
    margin=dict(t=85, b=85, l=55, r=25),
)
unified.render_plotly(fig, height=460)
```

### 3.2. Lý giải quyết định chốt `rule` cho sản xuất 25,000 bài

Dù `spaCy` đạt điểm cao hơn trên `12` ca chẩn đoán viết tắt, nhóm thống nhất lựa chọn bộ tách câu **`rule`** để triển khai toàn bộ `25,000` bài báo trên Google Colab (`2` vCPU) dựa trên bốn đánh đổi kỹ thuật đã được kiểm chứng:

1. **Bảo toàn hợp đồng ranh giới `40/40` (`100.0%`):** Bộ `rule` không bị hiện tượng gộp nhầm câu khi vùng toán hoặc danh sách trích dẫn dài được che bằng `'x'`, giữ nguyên cấu trúc câu độc lập phục vụ truy xuất và khử trùng lặp phía sau.
2. **Thông lượng và bộ nhớ phù hợp Colab CPU:** Khi chạy toàn bộ chu trình Milestone 2 trên `5` phân dải (`5,000` bài/thành viên), `rule` hoàn thành mỗi dải trong **`1.06–1.72` giờ** (`3,807.28s–6,203.72s`, trung bình toàn nhóm **`1.09s`/bài**) với RAM đỉnh toàn nhóm ổn định trong ngưỡng **`674.16–701.77 MiB`** (RAM trung bình `130.04–200.72 MiB`).
3. **Không phụ thuộc tải mô hình ngoài:** Tránh được rủi ro lỗi tải gói trọng số hoặc xung đột phiên bản nhị phân `ONNX` / mô hình ngôn ngữ khi khởi tạo máy ảo Colab tạm thời.
4. **Tính tất định lặp lại cho cơ chế khôi phục tiến độ:** Đầu ra của `rule` trùng khớp từng bit qua mọi phiên bản Python và môi trường thực thi, đáp ứng điều kiện đối chiếu mã băm `SHA-256` từng bài báo khi ngắt và chạy tiếp quy trình kiểm định.

---

## 4. Khử trùng lặp toàn văn Mức 2 và hai ngoại lệ bảo toàn cấu trúc

### 4.1. Khóa định danh nội dung xuyên phiên bản

Sau khi làm sạch, chuẩn hóa toán học và tách câu, hai phiên bản của cùng một bài báo (chẳng hạn `v1` và `v2`) thường chia sẻ phần lớn tiêu đề mục, đoạn văn xuôi và công thức toán không sửa đổi. Trước khi so khớp, nội dung mỗi nút được chuẩn hóa khoảng trắng lần cuối (quy đổi ký tự xuống dòng `\r\n` và `\r` về `\n`, cắt khoảng trắng đầu/cuối dòng, bỏ dòng trống và gộp khoảng trắng liên tiếp về một dấu cách đơn).

Cơ chế khử trùng lặp Mức 2 áp dụng bảng băm cục bộ trong phạm vi từng bài báo (`arxiv_id`) theo khóa ghép **`(kind, normalized_content)`**:
- Nếu cặp `(kind, normalized_content)` chưa xuất hiện ở các phiên bản trước của bài báo đó, hệ thống cấp một mã định danh `element_id` chuẩn mới theo dạng `<arxiv_id>#<tiền_tố><chỉ_số>` (với các tiền tố `root`, `h`, `p`, `list`, `item`, `s`, `eq`, `fig` ứng với từng nhóm loại nút) và ghi đúng một dòng vào bảng `elements`.
- Nếu cặp `(kind, normalized_content)` đã tồn tại ở một phiên bản trước, hệ thống **tái sử dụng lại đúng `element_id` đó** và không ghi thêm dòng dư thừa vào bảng `elements`.

Tách biệt với bảng `elements`, bảng `hierarchy` vẫn ghi nhận đầy đủ mọi cạnh quan hệ cha–con `(arxiv_id, version, element_id, parent_id)` của từng phiên bản (sau khi loại bỏ cạnh tự trỏ suy biến nếu có). Chẳng hạn ở bài `2504.17523`, các câu lá giữ nguyên trích dẫn đã đồng nhất khóa như `2504.17523#s10` được dùng chung giữa các phiên bản khi nội dung trùng khớp, giúp giảm mạnh dung lượng lưu trữ mà vẫn tái dựng nguyên vẹn cây của từng phiên bản riêng lẻ.

### 4.2. Hai ngoại lệ bắt buộc không gộp để bảo toàn cấu trúc cây

Nếu áp dụng mù khóa `(kind, normalized_content)` cho mọi loại nút, cấu trúc đồ thị `hierarchy` sẽ bị sai lệch nghiêm trọng ở hai trường hợp biên. Do đó hệ thống quy định hai ngoại lệ bắt buộc luôn cấp `element_id` mới:

1. **Nút gốc từng phiên bản (`kind = "document"`):** Mỗi phiên bản có cây phân cấp luôn nhận định danh gốc riêng `<arxiv_id>#root<version>` (ví dụ `#root1`, `#root2`), ngay cả khi nhan đề bài báo giữa `v1` và `v2` trùng khớp nhau. Nếu gộp chung nút gốc giữa các phiên bản, điểm neo bắt đầu của từng cây phiên bản trong `hierarchy` sẽ bị nhập nhằng. Số liệu kiểm định toàn nhóm xác nhận tổng số nút `document` trong bảng `elements` bằng đúng **`37,967`**, khớp chính xác từng đơn vị với `37,967` phiên bản có nguồn TeX dựng cây thành công.
2. **Vật chứa danh sách rỗng và nút thiếu nội dung phân biệt:** Các nút cấu trúc danh sách `itemize`, `enumerate` hoặc `item` mang chuỗi chuẩn hóa rỗng `""` hoặc chỉ còn khung môi trường (`\begin{itemize}`, `\begin{enumerate}`), cũng như bất kỳ nút nào có nội dung chuẩn hóa rỗng, đều không có văn bản đặc trưng để phân biệt ngữ nghĩa. Nếu gộp theo khóa `(kind, "")`, mọi danh sách gạch đầu dòng hoặc đánh số khác nhau trong cùng một phiên bản (và xuyên các phiên bản) sẽ bị chập vào chung một nút cha duy nhất, làm trộn lẫn các mục `\item` con của các danh sách độc lập. Việc cấp `element_id` riêng cho nhóm nút khung này bảo toàn đúng topology của từng khối danh sách (`80,860` nút `itemize` và `57,865` nút `enumerate` trên toàn tập dữ liệu).

### 4.3. Hiệu quả nén thực nghiệm trên toàn bộ kho 25,000 bài báo

Trên toàn bộ kho ngữ liệu `25,000` bài báo (`40,896` phiên bản khai báo), pipeline phân tích thành công `22,961` bài (`91.84%`) và `37,967` phiên bản (`92.84%`). Việc làm sạch, chuẩn hóa toán và đồng nhất khóa `\cite{}` trước khi so khớp đã giúp khử trùng lặp Mức 2 đạt mức nén nhất quán trên cả năm phân dải:

- **Toàn nhóm:** Giảm từ **`16,223,222`** lượt phần tử thô xuống còn **`11,098,189`** phần tử độc bản — loại bỏ **`5,125,033`** bản sao xuyên phiên bản, đạt tỷ lệ tiết kiệm **`31.59%`**.
- **Bất biến kiểm chứng cây toàn nhóm:** Vì mọi nút trừ nút gốc phiên bản (`document`) đều tạo đúng một cạnh trỏ về nút cha trong `hierarchy`, tổng số lượt phần tử thô trừ đi đúng số nút gốc phiên bản cho chính xác tổng số cạnh trong bảng `hierarchy`: $16{,}223{,}222 - 37{,}967 = 16{,}185{,}255$ cạnh.

- **Phân dải Phúc Khang (`2506.20788–2507.01658`, `5,000` bài):** Phân tích được `4,590` bài có TeX (`91.80%`, `410` bài rỗng) và `7,351 / 7,933` phiên bản (`92.66%`); khử trùng lặp đưa **`3,155,248`** phần tử thô xuống **`2,223,044`** phần tử độc bản (loại bỏ `932,204` bản sao, giảm **`29.54%`**), thỏa mãn chính xác đẳng thức `3,155,248 - 7,351 = 3,147,897` cạnh `hierarchy`.

| Phân dải thành viên | Bài có TeX (`/5,000`) | Phiên bản có cây | Phần tử thô | Phần tử độc bản (`elements`) | Giảm trùng lặp | Số cạnh `hierarchy` |
|:---|---:|---:|---:|---:|---:|---:|
| **Huỳnh Nhi** (`huynh-nhi`) | `4,578` (`91.56%`) | `7,687 / 8,268` | `3,194,213` | `2,167,101` | `-1,027,112` (`32.16%`) | `3,186,526` |
| **Mẫn Nhi** (`man-nhi`) | `4,544` (`90.88%`) | `7,592 / 8,251` | `3,276,789` | `2,221,136` | `-1,055,653` (`32.22%`) | `3,269,197` |
| **Huy Hoàng** (`hoang`) | `4,664` (`93.28%`) | `7,888 / 8,384` | `3,262,182` | `2,198,596` | `-1,063,586` (`32.60%`) | `3,254,294` |
| **Minh Trọng** (`trong`) | `4,585` (`91.70%`) | `7,449 / 8,060` | `3,334,790` | `2,288,312` | `-1,046,478` (`31.38%`) | `3,327,341` |
| **Phúc Khang** (`khang`) | `4,590` (`91.80%`) | `7,351 / 7,933` | `3,155,248` | `2,223,044` | `-932,204` (`29.54%`) | `3,147,897` |
| **Toàn nhóm** | **`22,961` (`91.84%`)** | **`37,967 / 40,896`** | **`16,223,222`** | **`11,098,189`** | **`-5,125,033` (`31.59%`)** | **`16,185,255`** |

```{code-cell} python
:tags: [remove-input]
import sys
from pathlib import Path
import plotly.graph_objects as go
from plotly.subplots import make_subplots

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

m2 = unified.load_json("m2_unified_summary")
owners_order = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
owner_labels = {
    "huynh-nhi": "Huỳnh Nhi",
    "man-nhi": "Mẫn Nhi",
    "hoang": "Huy Hoàng",
    "trong": "Minh Trọng",
    "khang": "Phúc Khang",
}

x_owners = [owner_labels[o] for o in owners_order]
raw_counts = [m2["by_owner"][o]["raw_element_occurrences"] for o in owners_order]
uniq_counts = [m2["by_owner"][o]["unique_elements"] for o in owners_order]
red_rates = [m2["by_owner"][o]["dedup_reduction_rate"] * 100 for o in owners_order]

kinds = m2["element_kind_distribution"]
sorted_kinds = sorted(kinds.items(), key=lambda kv: kv[1])
k_names = [k for k, _ in sorted_kinds]
k_vals = [v for _, v in sorted_kinds]
total_uniq = m2["total_unique_elements"]

leaf_kinds = {"sentence", "formula", "figure"}
exception_kinds = {"document", "itemize", "enumerate"}
k_colors = [
    "#059669" if k in leaf_kinds else ("#d97706" if k in exception_kinds else "#3b82f6")
    for k in k_names
]

fig = make_subplots(
    rows=1,
    cols=2,
    subplot_titles=(
        f"Khử trùng lặp theo thành viên (-{m2['dedup_reduction_rate']*100:.2f}%)",
        f"11 loại nút ({total_uniq:,} phần tử)",
    ),
    horizontal_spacing=0.16,
)

fig.add_trace(
    go.Bar(
        name="Phần tử thô",
        x=x_owners,
        y=[v / 1e6 for v in raw_counts],
        text=[f"{v/1e6:.2f}M" for v in raw_counts],
        textposition="outside",
        marker_color="#94a3b8",
        customdata=raw_counts,
        hovertemplate="%{x}<br>Thô: %{customdata:,}<extra></extra>",
    ),
    row=1,
    col=1,
)

fig.add_trace(
    go.Bar(
        name="Phần tử độc bản",
        x=x_owners,
        y=[v / 1e6 for v in uniq_counts],
        text=[f"{v/1e6:.2f}M<br>(-{r:.1f}%)" for v, r in zip(uniq_counts, red_rates)],
        textposition="outside",
        marker_color="#2563eb",
        customdata=uniq_counts,
        hovertemplate="%{x}<br>Độc bản: %{customdata:,}<extra></extra>",
    ),
    row=1,
    col=1,
)

fig.add_trace(
    go.Bar(
        name="Phân bố loại nút",
        y=k_names,
        x=k_vals,
        orientation="h",
        marker_color=k_colors,
        text=[f"{v:,} ({v / total_uniq * 100:.2f}%)" for v in k_vals],
        textposition="outside",
        hovertemplate="%{y}: %{x:,} nút<extra></extra>",
        showlegend=False,
    ),
    row=1,
    col=2,
)

fig.update_yaxes(title_text="Số phần tử (triệu)", range=[0, 4.1], row=1, col=1)
fig.update_xaxes(title_text="Số phần tử độc bản (thang log)", type="log", range=[4.3, 7.9], row=1, col=2)
fig.update_layout(
    barmode="group",
    title="Hiệu quả khử trùng lặp Mức 2 & cấu trúc bảng elements",
    template="plotly_white",
    legend=dict(orientation="h", yanchor="top", y=-0.20, xanchor="center", x=0.5),
    margin=dict(t=85, b=90, l=55, r=35),
)
unified.render_plotly(fig, height=470)
```

---

## 5. Tài liệu tham khảo

- Lamport, L. (1994). *LaTeX: A Document Preparation System* (2nd ed.). Addison-Wesley.
- Kiss, T., & Strunk, J. (2006). Unsupervised multilingual sentence boundary detection. *Computational Linguistics*, 32(4), 485–525.
- Honnibal, M., Montani, I., Van Landeghem, S., & Boyd, A. (2020). *spaCy: Industrial-strength Natural Language Processing in Python*. https://spacy.io
- Frohmann, M., Sterner, I., Vulić, I., Minixhofer, B., & Schedl, M. (2024). Segment Any Text: A universal approach for robust, efficient and adaptable sentence segmentation. *Proceedings of EMNLP 2024*, 11908–11941.
- Đề bài Milestone 2: [Parsing Statement](https://hcmus-cs-ta.github.io/lab-book/intro-ds/statement/parsing)
