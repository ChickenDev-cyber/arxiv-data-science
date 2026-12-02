---
kernelspec:
  name: python3
  display_name: Python 3
---
# 1.4 Nguồn TeX/BibTeX và loại hình

```{code-cell} python
:tags: [remove-cell]
import sys
from pathlib import Path
import pandas as pd
import plotly.graph_objects as go

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

m1 = unified.load_json("m1_final_corpus")
OWNERS = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
```

Với mỗi phiên bản của mỗi bài, nhóm tải gói nguồn mà tác giả đã nộp lên arXiv, giải nén an toàn, chỉ giữ lại file `.tex` và `.bib`, và đo dung lượng trước và sau khi lọc. Kho nguồn này là đầu vào của Milestone 2 (Chương 2).

## 1. Tải nguồn theo từng phiên bản

Nguồn của phiên bản N được tải từ endpoint:

```text
https://export.arxiv.org/src/<arxiv_id>v<N>
```

Danh sách phiên bản lấy từ metadata đã được xác nhận (mục 1.3), nên một bài có N phiên bản sẽ có N lần tải nguồn. Mỗi phiên bản được xử lý độc lập: một phiên bản lỗi không làm mất các phiên bản khác của cùng bài.

File được tải theo luồng (streaming), hai request cách nhau tối thiểu 3 giây như ở mục 1.3, và file lớn hơn 200 MiB bị từ chối. Mỗi phiên bản được thử tối đa 3 lần, tính chung cho cả tải và giải nén. Một file gzip bị cắt cụt (thường do đường truyền) được tải lại; các lỗi cấu trúc khác của gói thì không.

Kết quả chốt trên corpus 25,000 bài: metadata khai báo tổng cộng 40,896 phiên bản; trong đó 37,963 phiên bản (92.83%) tải và giải nén thành công, 2,751 phiên bản (6.73%) không có nguồn TeX và 182 phiên bản (0.45%) chưa xử lý được. [](#tbl-1-4-owner) tách theo từng thành viên.

```{code-cell} python
:tags: [remove-input]
:label: tbl-1-4-owner
:caption: Kết quả tải nguồn theo phiên bản của từng thành viên
rows = []
for o in OWNERS:
    s = m1["by_owner"][o]["colab_statistics_snapshot"]
    rows.append({
        "Thành viên": o,
        "Phiên bản khai báo": s["source_versions_expected"],
        "Thành công": s["source_versions_success"],
        "Không có TeX": s["source_versions_unsupported"],
        "Chưa xử lý được": s["source_versions_unresolved"],
        "Tỷ lệ thành công (%)": round(s["source_success_rate"] * 100, 2),
    })
df = pd.DataFrame(rows)
sums = df.drop(columns=["Thành viên", "Tỷ lệ thành công (%)"]).sum()
tot = {
    "Thành viên": "Tổng",
    **{k: int(v) for k, v in sums.items()},
    "Tỷ lệ thành công (%)": round(float(sums["Thành công"]) / float(sums["Phiên bản khai báo"]) * 100, 2),
}
pd.concat([df, pd.DataFrame([tot])], ignore_index=True)
```

Tính theo bài, 24,732 / 25,000 bài (98.93%) đã xử lý xong mọi phiên bản. Ở cách đếm này, phiên bản không có TeX (chỉ có PDF hoặc DOCX) vẫn được tính là đã xử lý, vì đó là kết quả hợp lệ. Nếu chỉ đếm những bài mà mọi phiên bản đều có nguồn TeX thì tỷ lệ thấp hơn, khoảng 84% đến 92% tùy thành viên.

## 2. Nhận diện định dạng

arXiv trả nguồn ở nhiều dạng mà không ghi rõ định dạng trong tên file, vì vậy nhóm đọc vài byte đầu của file (magic bytes) để phân loại.

| Loại nguồn | Cách nhận diện | Xử lý |
|---|---|---|
| Tar nén gzip | Bắt đầu bằng `1f 8b` (gzip) và bên trong là tar | Giải nén tar, lọc file |
| Tar | Tar không nén | Giải nén tar, lọc file |
| Gzip của một file TeX | Gzip của một file văn bản (bài chỉ có một file `.tex`) | Giải nén thành một file `.tex` |
| TeX thuần | Văn bản thuần, không phải trang HTML | Giữ nguyên làm file `.tex` |
| Chỉ có PDF | Bắt đầu bằng `%PDF-` (tác giả chỉ nộp PDF) | Ghi nhận là không có TeX |
| Khác | Không thuộc các loại trên (gồm gói DOCX) | DOCX được ghi nhận là không có TeX; còn lại là lỗi định dạng |

Một file văn bản được coi là TeX khi không chứa byte NUL, giải mã được bằng UTF-8 hoặc latin-1, và không phải trang HTML (để tránh nhận nhầm trang báo lỗi thành mã nguồn). Bước này không bắt buộc phải có lệnh TeX ở đầu file, vì nhiều bài mở đầu bằng một đoạn chú thích dài; việc phân tích cú pháp TeX thuộc về Milestone 2.

## 3. Lọc file: giữ `.tex`/`.bib`, giữ lệnh hình trong TeX

Sau khi giải nén, mỗi file được phân vào một trong ba nhóm theo phần mở rộng (không phân biệt hoa thường):

| Nhóm | Phần mở rộng | Xử lý |
|---|---|---|
| Giữ lại | `.tex`, `.bib` | Lưu vào thư mục nguồn của phiên bản |
| Hình | `.png`, `.pdf`, `.jpg`, `.jpeg`, `.eps`, `.ps`, `.svg`, `.gif`, `.bmp`, `.tiff`, `.tif` | Bỏ, tính vào dung lượng hình bị bỏ |
| Khác | mọi file còn lại (`.sty`, `.cls`, `.bbl`, `README`, …) | Bỏ, tính vào dung lượng file khác bị bỏ |

Chỉ file hình bị bỏ, còn nội dung TeX được giữ nguyên: các lệnh `\begin{figure}`, `\includegraphics{...}`, `\caption{...}` vẫn còn trong file `.tex`. Milestone 2 cần các lệnh này để dựng nút Figure trong cây phân cấp, nên bước tải nguồn không sửa nội dung TeX.

File `.bbl` (danh mục tham khảo do BibTeX sinh sẵn) thuộc nhóm "khác" nên bị bỏ. Những bài khai báo tài liệu tham khảo bằng `\bibitem` ngay trong `.tex` thì vẫn giữ được, còn những bài chỉ có `.bbl` mà không có `.bib` sẽ không còn danh mục tham khảo. Chương 2 thống kê được 3,182 bài thuộc nhóm này.

## 4. Phiên bản không có TeX vẫn được ghi nhận

Một phiên bản được ghi nhận là không có TeX khi tác giả chỉ nộp PDF, nộp gói Word (DOCX), hoặc gói tar không chứa file `.tex` nào. Phiên bản này không bị bỏ qua: nó vẫn được ghi lại với danh sách file rỗng và dung lượng giữ lại bằng 0, và không bị tính là lỗi. Đề Milestone 2 yêu cầu phiên bản không có TeX phải được ghi là rỗng và tính vào độ phủ phiên bản, nên bản ghi rỗng này là cần thiết. Mỗi phiên bản có một trong bốn kết quả:

| Kết quả | Khi nào |
|---|---|
| Thành công | Có ít nhất một file `.tex` sau khi lọc |
| Không có TeX | Chỉ có PDF, DOCX, hoặc gói không có `.tex`; vẫn giữ bản ghi rỗng |
| Không tồn tại | arXiv xác nhận không có nguồn cho phiên bản này |
| Lỗi | Lỗi mạng, định dạng không nhận diện được, gói không an toàn hoặc vượt giới hạn kích thước |

## 5. Giải nén an toàn

Gói nguồn là dữ liệu do người ngoài tải lên, nên nhóm không giải nén toàn bộ gói một lần mà kiểm tra từng thành phần trước khi ghi ra đĩa:

- Đường dẫn: từ chối đường dẫn tuyệt đối, có `..`, dấu `\`, ký tự ổ đĩa Windows (`C:`) hoặc byte NUL, để không ghi được ra ngoài thư mục đích (lỗ hổng *path traversal*).
- Loại thành phần: chỉ chấp nhận file thường và thư mục; symlink, hardlink và file thiết bị bị từ chối.
- Trùng lặp: hai thành phần cùng đường dẫn, hoặc một đường dẫn vừa là file vừa là thư mục, bị từ chối.
- Giới hạn kích thước (chống *zip bomb*): tối đa 10.000 thành phần, 200 MiB mỗi file và 1 GiB tổng sau giải nén. Dung lượng được đếm trong lúc đọc dữ liệu chứ không chỉ tin vào header.

Giải nén diễn ra trong thư mục tạm; chỉ khi thành công, kết quả mới được chuyển sang vị trí chính thức. Vì vậy một lần chạy lỗi không để lại nguồn dở dang.

## 6. Năm số đo dung lượng

Với mỗi phiên bản, nhóm ghi năm số đo:

| Số đo | Ý nghĩa |
|---|---|
| Dung lượng tải về | Kích thước file tải về (đã nén) |
| Dung lượng trước lọc | Tổng dung lượng mọi file sau giải nén, trước khi lọc |
| Dung lượng giữ lại | Tổng dung lượng các file `.tex`/`.bib` được giữ |
| Dung lượng hình bị bỏ | Tổng dung lượng file hình bị bỏ |
| Dung lượng file khác bị bỏ | Tổng dung lượng các file khác bị bỏ |

Ba phần cuối phải cộng lại bằng dung lượng trước lọc:

$$
S_{\text{raw}} = S_{\text{retained}} + S_{\text{figure\_dropped}} + S_{\text{other\_dropped}}
$$

trong đó $S_{\text{raw}}$ là dung lượng trước lọc, $S_{\text{retained}}$ là dung lượng giữ lại, $S_{\text{figure\_dropped}}$ là dung lượng hình bị bỏ và $S_{\text{other\_dropped}}$ là dung lượng file khác bị bỏ.

Với phiên bản không có TeX, dung lượng trước lọc và hai phần bị bỏ không được đo (vì không giải nén), còn dung lượng giữ lại bằng 0. Đẳng thức trên được kiểm tra trên mọi phiên bản có đủ số đo.

Các số đo ở mục này tính theo phiên bản, trên 37,963 phiên bản có số đo. Trung bình mỗi phiên bản có 5,543,702 byte (5.29 MiB) trước lọc và 322,043 byte (0.31 MiB) sau lọc, tức giảm 94.19% ([](#fig-1-4-size)). Phần lớn dung lượng của một gói nguồn là hình và file phụ trợ, trong khi văn bản TeX mà Milestone 2 cần chỉ chiếm phần nhỏ. Kích thước trung bình mỗi bài (cộng mọi phiên bản), theo đúng câu hỏi của đề, được trình bày ở mục 1.6.

```{code-cell} python
:tags: [remove-input]
:label: fig-1-4-size
:caption: Dung lượng nguồn trung bình mỗi phiên bản trước và sau khi lọc, theo từng thành viên (MiB)
before = [m1["by_owner"][o]["colab_statistics_snapshot"]["mean_extracted_bytes_before_filter"] / 2**20 for o in OWNERS]
after = [m1["by_owner"][o]["colab_statistics_snapshot"]["mean_retained_source_bytes"] / 2**20 for o in OWNERS]
fig = go.Figure()
fig.add_bar(name="Trước lọc", x=OWNERS, y=[round(v, 2) for v in before])
fig.add_bar(name="Sau lọc (.tex/.bib)", x=OWNERS, y=[round(v, 2) for v in after])
fig.update_layout(barmode="group", yaxis_title="MiB mỗi phiên bản", margin=dict(t=30, b=40))
unified.render_plotly(fig, height=360)
```

## 7. Tài liệu tham khảo

- arXiv. *Accessing arXiv source files*. https://info.arxiv.org/help/bulk_data.html
- arXiv. *Terms of Use for arXiv APIs*. https://info.arxiv.org/help/api/tou.html
- Python Software Foundation. *tarfile: Extraction filters*. https://docs.python.org/3/library/tarfile.html#extraction-filters
