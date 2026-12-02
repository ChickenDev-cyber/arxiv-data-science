---
kernelspec:
  name: python3
  display_name: Python 3
---
# 2.1 Phân tích cú pháp phân cấp

## 1. Mục tiêu và phạm vi

Mục tiêu của bước phân tích cú pháp phân cấp là chuyển đổi kho mã nguồn LaTeX của từng phiên bản bài báo (đầu ra Milestone 1) thành một cấu trúc cây phân cấp có kiểm chứng. Quá trình này gồm hai công đoạn nối tiếp:

1. **Tập hợp và giải quyết đường dẫn nguồn TeX:** Xác định tệp gốc chứa `\documentclass`, mở rộng đệ quy các lệnh `\input`, `\include`, `\subfile` theo đúng thứ tự biên dịch, đồng thời ghi nhận các phiên bản không có mã nguồn TeX.
2. **Dựng cây phân cấp:** Quét luồng nội dung văn bản, dựng cây gồm nút gốc `document`, các nút vùng chứa (`section`, `subsection`, `subsubsection`, `paragraph`, `itemize`, `enumerate`, `item`) và các nút lá (`sentence`, `formula`, `figure`), loại trừ phần Tài liệu tham khảo nhưng giữ lại `Acknowledgements` và `Appendix`.

---

## 2. Xác định tệp gốc và hợp nhất nguồn TeX

Một phiên bản bài báo trên arXiv thường chứa nhiều tệp `.tex` (chương, phụ lục, macro, hoặc bản nháp cũ). Công đoạn gom nguồn thực hiện hợp nhất theo 3 bước:

### 2.1. Phân loại trạng thái nguồn

Hệ thống quét toàn bộ cây thư mục của phiên bản để liệt kê các tệp `.tex`, `.bib`, `.bbl`:
- Nếu không có tệp `.tex` nào (chỉ có PDF/DOCX), phiên bản được đánh dấu rỗng (`empty_source`), không sinh nút nào nhưng vẫn được ghi nhận vào thống kê độ phủ phiên bản.
- Nếu có `.tex` nhưng không có tệp nào chứa `\documentclass` hoặc `\documentstyle` ngoài vùng chú thích, hệ thống ghi nhận trạng thái không tìm thấy tệp gốc (`no_root_file`).

### 2.2. Xếp hạng ứng viên tệp gốc

Để chọn đúng tệp LaTeX chính mà arXiv dùng để biên dịch, hệ thống quét tất cả tệp `.tex` trên bản sao đã che chú thích `%` (giữ nguyên vị trí ký tự), tìm những tệp có `\documentclass` rồi sắp xếp theo khóa thứ tự từ điển 9 tiêu chí và chọn ứng viên nhỏ nhất:

$$K(p) = \bigl(k_1(p),\, k_2(p),\, k_3(p),\, k_4(p),\, k_5(p),\, k_6(p),\, -L_{\text{exp}}(p),\, d(p),\, p\bigr)$$

| Thành phần | Tiêu chí (`0` ưu tiên hơn `1`) | Ý nghĩa |
|---:|---|---|
| $k_1(p)$ | Không phải tệp tạm trình soạn thảo | Loại các tệp như `_region_.tex` (AUCTeX) |
| $k_2(p)$ | Có `\begin{document}` | Ưu tiên tài liệu hoàn chỉnh thay vì tệp cấu hình |
| $k_3(p)$ | Không phải lớp `standalone` / `subfiles` | Tránh chọn nhầm hình vẽ hoặc chương lẻ |
| $k_4(p)$ | Không bị tệp `.tex` khác `\input` / `\include` | Tệp gốc là điểm vào cao nhất |
| $k_5(p)$ | Nằm ở thư mục gốc phiên bản | Tránh chọn bản sao trong thư mục con (`OldFiles/`, `doc/`) |
| $k_6(p)$ | Tên tệp phổ biến | Ưu tiên `main.tex`, `ms.tex`, `paper.tex`, `article.tex`, `manuscript.tex` |
| $-L_{\text{exp}}(p)$ | Âm độ dài sau mở rộng | Chọn tệp biên dịch ra nội dung đầy đủ nhất |
| $d(p), p$ | Độ sâu thư mục và tên đường dẫn | Phá hòa tất định khi các tiêu chí trên bằng nhau |

### 2.3. Mở rộng đệ quy `\input` / `\include`

Từ tệp gốc được chọn, bộ mở rộng duyệt và chèn nội dung các tệp được gọi qua `\input`, `\include`, `\subfile`:
- **Thứ tự tìm tệp:** Thư mục chứa tệp gốc $\rightarrow$ thư mục chứa tệp đang gọi $\rightarrow$ thư mục gốc nguồn.
- **Xử lý lệnh đặc biệt:** Dừng đọc tệp tại `\endinput`; với `\subfile{x}`, chỉ trích phần thân giữa `\begin{document}` và `\end{document}` để bỏ preamble trùng; hỗ trợ mở rộng macro đường dẫn đơn giản từ `\newcommand` và `\def`.
- **Chống lặp vô hạn:** Giới hạn độ sâu đệ quy tối đa $D_{\max} = 64$. Nếu tệp đích đã nằm trên ngăn xếp gọi hiện tại, hệ thống ghi nhận chu trình và bỏ qua để tránh vòng lặp; các tệp không tìm thấy cũng được ghi nhận lại.

---

## 3. Dựng cây phân cấp tài liệu

Sau khi hợp nhất được luồng văn bản TeX, bộ phân tích dựng cây phân cấp theo quy trình sau:

:::{figure} ../figures/m2-hierarchy-flow.svg
:name: fig-m2-hierarchy-flow
:alt: Sơ đồ quy trình dựng cây phân cấp tài liệu TeX trong Milestone 2
:width: 100%

Quy trình tiền xử lý, quét luồng token cấu trúc theo ngăn xếp và kiểm tra 6 bất biến toàn vẹn cây phân cấp.
:::

### 3.1. Tiền xử lý và lọc chú thích

Trước khi quét cấu trúc, hệ thống loại bỏ các chú thích LaTeX qua hai lớp:
- **Chú thích dòng `%`:** Xóa phần từ dấu `%` chưa escape (số lượng dấu `\` đứng trước là số chẵn) đến hết dòng, giữ nguyên `\%`.
- **Môi trường chú thích:** Xóa toàn bộ vùng `\begin{comment}...\end{comment}`, nhưng **bảo toàn nguyên vẹn** nội dung bên trong `\begin{verbatim}`, `\begin{lstlisting}`, `\begin{minted}` và `\verb|...|`.

Tiếp theo, tiêu đề tài liệu được trích từ `\title[short]{long}`, và phần thân văn bản được cắt từ `\begin{document}` đến `\end{document}` để tránh các khai báo macro ở preamble lọt vào cây nội dung.

### 3.2. Các loại nút và quy tắc ngăn xếp

Hệ thống duy trì ngăn xếp các vùng chứa đang mở để gán nút cha cho mọi phần tử mới:

| Nhóm | Loại nút | Mức / Vai trò | Quy tắc xử lý |
|---|---|---|---|
| Gốc | `document` | `0` (gốc duy nhất) | Khởi tạo mặc định, không có nút cha |
| Phân mục | `section` (gồm cả `chapter`), `subsection`, `subsubsection`, `paragraph` | `2` (hoặc `1` cho `chapter`), `3`, `4`, `5` | Khi mở mục mới ở mức $L$, tự động đóng các mục/item có `level >= L` (dừng trước `document`) |
| Danh sách | `itemize`, `enumerate`, `item` | `parent_level + 10` và `+ 1` | `item` mới tự đóng `item` anh em trước đó; `\end{itemize}` / `\end{enumerate}` kiểm tra tồn tại trên ngăn xếp trước khi đóng |
| Nút lá | `sentence`, `formula`, `figure` | Nút tận cùng (không đẩy vào ngăn xếp) | Gắn trực tiếp vào vùng chứa đang hoạt động |

Ba loại nút lá được tạo ở tầng lá:
- **`sentence`:** Văn bản xuôi giữa các dấu phân cách cấu trúc được lọc nhãn/wrapper (`\label`, `proof`, `abstract`), chuẩn hóa định dạng và tách câu.
- **`formula`:** Các công thức khối (`equation`, `align`, `gather`, `multline`, `eqnarray`, `flalign`, `alignat`, `displaymath`, `\[...\]`, `$$...$$`) được đưa về dạng chuẩn `\begin{equation}...\end{equation}`.
- **`figure`:** Các môi trường `figure`, `table`, `wrapfigure`, `wraptable`, `tabular`, `longtable` (kể cả dạng có dấu `*`) được gộp chung vào loại `figure` sau khi làm sạch lệnh dàn trang.

### 3.3. Loại trừ Tài liệu tham khảo và giữ Phụ lục

Bộ quét nhận diện các khối tham khảo để loại trừ khỏi cây nội dung:
- Các môi trường `\begin{thebibliography}`, `bibdiv`, `biblist` và các lệnh `\bibliography`, `\bibliographystyle`, `\addbibresource`, `\printbibliography`, `\putbib`.
- Các mục `\section{...}` có tiêu đề sau chuẩn hóa thuộc nhóm tham khảo (`references`, `reference`, `bibliography`, `works cited`, `literature cited`) sẽ bật cờ bỏ qua nội dung bên trong.
- Khi gặp `\appendix` hoặc một `\section` thông thường mới, cờ loại trừ được tắt để **giữ lại đầy đủ** phần `Acknowledgements` và các phụ lục (`Appendix`).

Mỗi nút trong cây được gán định danh chuẩn dạng `<arxiv_id>#<loại_nút><số_thứ_tự>` (ví dụ `2504.17523#root1` cho nút gốc phiên bản 1, `2504.17523#h1` cho tiêu đề mục, `2504.17523#s1` cho câu) để đồng bộ khi hợp nhất đa phiên bản ở mục 2.5.

---

## 4. Kiểm tra toàn vẹn cây

Mỗi cây phân cấp phiên bản sinh ra bắt buộc vượt qua 6 bất biến kiểm định:

1. Nếu danh sách nút rỗng, cây được xem là hợp lệ cho phiên bản không có TeX.
2. Nếu cây không rỗng, phải có **đúng một** nút gốc không có cha và mang loại `document`.
3. Mọi định danh nút trong cùng phiên bản phải không rỗng và duy nhất.
4. Mọi loại nút phải thuộc tập hợp 11 loại hợp lệ.
5. Mọi nút khác gốc phải trỏ tới một nút cha tồn tại trong cây.
6. Đồ thị cha–con không được chứa chu trình (kiểm tra bằng duyệt ngược tới gốc cho từng nút).

---

## 5. Hợp nhất thư mục tham khảo và 4 rào chắn an toàn

Song song với việc dựng cây nội dung, hệ thống trích xuất tài liệu tham khảo từ ba nguồn: các tệp `.bib` được khai báo, khối `\begin{thebibliography}` / `\thebibliography` nội tuyến (`\bibitem`), và khối AMSRefs (`\begin{biblist}` / `\bib`). Quá trình hợp nhất qua mọi phiên bản áp dụng 4 rào chắn an toàn để chống trộn nhầm các tài liệu khác nhau:

1. **Chặn trùng khóa trong cùng phiên bản:** Nếu cùng một `citation_key` xuất hiện nhiều lần trong cùng một phiên bản nhưng khác DOI hoặc khác tiêu đề chuẩn hóa, hệ thống không gộp theo khóa và không đổi tên `\cite{}` cho khóa nhập nhằng đó.
2. **Bất biến DOI:** Hai mục có DOI khác nhau tuyệt đối không được gộp chung kể cả khi tiêu đề gần giống; bản ghi không có DOI không được dùng làm cầu nối giữa hai DOI xung đột.
3. **Kiểm tra độ tin cậy tiêu đề:** Chỉ cho phép dùng tiêu đề chuẩn hóa làm khóa định danh gộp khi tiêu đề đủ tin cậy, tránh gộp nhầm các tiêu đề ngắn hoặc chung chung.
4. **Hợp nhất đơn trị:** Chỉ thực hiện hợp nhất trường (hợp danh sách tác giả không trùng, điền bổ sung `year`/`doi`/`journal`/`url`) khi chỉ có **duy nhất một** mục chuẩn ứng viên khớp; nếu có nhiều ứng viên cạnh tranh thì giữ tách biệt thành mục mới.

---

## 6. Kết quả thực nghiệm toàn nhóm (25,000 bài báo)

Trên toàn bộ **25,000 bài báo** (`40,896` phiên bản khai báo), công đoạn phân tích cú pháp phân cấp đạt:

| Chỉ số toàn nhóm | Giá trị | Ghi chú |
|---|---:|---|
| Số bài báo dựng được cây | **22,961** (`91.84%`) | `2,039` bài rỗng hoàn toàn (`8.16%`) |
| Số phiên bản dựng được cây | **37,967 / 40,896** (`92.84%`) | Trung bình `426.3` cạnh/phiên bản có cây |
| Phần tử duy nhất (`elements`) | **11,098,189** | Giảm `31.59%` từ `16,223,222` phần tử thô |
| Tổng số cạnh cha–con (`hierarchy`) | **16,185,255** | Kết nối toàn bộ 11 loại nút `ElementKind` |
| Tổng mục `bibtex` sau hợp nhất | **975,674** | Trên `19,204` bài có thư mục tham khảo |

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
kinds = m2["element_kind_distribution"]
k_labels = list(kinds.keys())
k_vals = [kinds[k] for k in k_labels]

owners = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
v_rate = [round(m2["by_owner"][o]["parsed_version_rate"] * 100, 2) for o in owners]
edges = [m2["by_owner"][o]["hierarchy_edges"] for o in owners]

fig = make_subplots(
    rows=1, cols=2,
    subplot_titles=(
        f"11 loại nút elements ({m2['total_unique_elements']:,})",
        f"Cạnh hierarchy ({m2['total_hierarchy_edges']:,})",
    ),
    horizontal_spacing=0.12,
)
fig.add_trace(
    go.Bar(name="elements", x=k_labels, y=k_vals, marker_color="#2563eb", text=[f"{v:,}" for v in k_vals], textposition="outside"),
    row=1, col=1,
)
fig.add_trace(
    go.Bar(name="Cạnh hierarchy", x=owners, y=edges, marker_color="#0ea5e9", text=[f"{v/1e6:.2f}M" for v in edges], textposition="outside"),
    row=1, col=2,
)
fig.update_yaxes(type="log", range=[4.0, 7.6], title_text="Số lượng (thang log)", row=1, col=1)
fig.update_yaxes(title_text="Số cạnh hierarchy", range=[0, 3.9e6], row=1, col=2)
fig.update_xaxes(tickangle=-25, row=1, col=1)
fig.update_layout(
    title="Kết quả phân tích cú pháp phân cấp toàn nhóm (25,000 bài)",
    showlegend=False,
    template="plotly_white",
    margin=dict(t=80, b=65, l=55, r=20),
)
unified.render_plotly(fig, height=420)
```

---

## 7. Tài liệu tham khảo

- Đề bài Milestone 2: [Parsing Statement](https://hcmus-cs-ta.github.io/lab-book/intro-ds/statement/parsing)
