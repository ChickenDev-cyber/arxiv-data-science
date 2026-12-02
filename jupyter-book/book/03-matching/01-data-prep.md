---
kernelspec:
  name: python3
  display_name: Python 3
---
# 3.1 Chuẩn bị & kiểm kê dữ liệu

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

m2 = unified.load_json("m2_unified_summary")
m3 = unified.load_json("m3_unified_summary")
OWNERS = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
```

Mục này trình bày việc kiểm kê dữ liệu đầu vào từ Milestone 1 và 2, cùng các ràng buộc khóa `(arxiv_id, citation_key)` cần thỏa trước khi trích xuất đặc trưng. Đây là khâu đầu tiên của Chương 3, để các khâu sau đọc đúng dữ liệu, đúng phiên bản và các bảng nối được với nhau.

## 1. Đầu vào và phạm vi

Chương 3 dùng đầu ra của hai milestone trước, mỗi thành viên một bộ cho dải 5,000 bài của mình:

| Nguồn | Bảng | Vai trò trong Chương 3 |
|---|---|---|
| Milestone 1 | `papers` | Danh sách bài và metadata |
| Milestone 1 | `references` | Tập đích $\mathcal{R}_p$: các bài arXiv mà bài $p$ trích dẫn |
| Milestone 2 | `elements` | Nội dung câu có chứa lệnh trích dẫn |
| Milestone 2 | `hierarchy` | Cây phân cấp của từng phiên bản |
| Milestone 2 | `bibtex` | Tập mục tham khảo $\mathcal{E}_p$ đã hợp nhất của bài $p$ |

Lần chạy chính thức dùng toàn bộ dữ liệu của cả năm thành viên, với hạt giống ngẫu nhiên cố định `seed = 42` để kết quả lặp lại được.

## 2. Kiểm kê dữ liệu đầu vào

Trước khi đọc dữ liệu, nhóm lập danh sách mọi file đầu vào và tính mã băm SHA-256 của từng file. Mục đích là để mọi kết quả ở các mục sau truy ngược được về đúng dữ liệu đầu vào, và để phát hiện ngay nếu có file bị sửa, bị thiếu hoặc bị lẫn giữa các thành viên.

Lần chạy chính thức kiểm kê 159 file đầu vào. Bộ nhãn cuối cùng cũng được tính mã băm riêng, để các mục sau dùng đúng một bộ nhãn duy nhất.

```{code-cell} python
:tags: [remove-input]
:label: tbl-3-1-runconfig
:caption: Thông tin lần chạy chính thức của Milestone 3
rc = m3["run_config"]
pd.DataFrame([
    {"Mục": "Hạt giống ngẫu nhiên (seed)", "Giá trị": rc["seed"]},
    {"Mục": "Số thành viên", "Giá trị": len(rc["owners"])},
    {"Mục": "Số file đầu vào đã kiểm kê (SHA-256)", "Giá trị": rc["input_files_hashed_count"]},
    {"Mục": "Thời gian chạy toàn bộ Chương 3", "Giá trị": f'{rc["elapsed_minutes"]} phút'},
])
```

## 3. Ràng buộc khóa `(arxiv_id, citation_key)`

Bài toán của Chương 3 là với mỗi mục BibTeX trong bài $p$, tìm bài arXiv tương ứng trong danh sách tham khảo của $p$. Để làm được, các bảng phải nối với nhau qua các khóa sau, và nhóm kiểm tra chúng trước khi chuyển sang bước gán nhãn:

| Quan hệ | Khóa nối | Ý nghĩa |
|---|---|---|
| `bibtex` ↔ `papers` | `arxiv_id` | Mọi mục BibTeX phải thuộc một bài có trong `papers` |
| `references` ↔ `papers` | `arxiv_id` | Mọi dòng tham khảo thuộc một bài trích dẫn có thật |
| `bibtex` ↔ `elements` | `(arxiv_id, citation_key)` | Khóa trong lệnh `\cite{}` của `content` phải có trong `bibtex` (Chương 2 đã viết lại `\cite` sang khóa hợp nhất) |
| `bibtex` ↔ ứng viên $\mathcal{R}_p$ | `arxiv_id` | Mục BibTeX của bài $p$ chỉ được so khớp với `references` của chính bài $p$ |

Cặp `(arxiv_id, citation_key)` là khóa duy nhất của bảng `bibtex`. Hai điều được bảo đảm:

1. Không trùng khóa: trong một bài, không có hai mục BibTeX cùng `citation_key`. Việc này do bước khử trùng lặp ở mục 2.2 bảo đảm và được kiểm lại ở đây.
2. Không nối chéo bài: tập ứng viên của một bài chỉ gồm dòng `references` có cùng `arxiv_id`. Hai bài khác nhau có thể dùng cùng một `citation_key` (ví dụ `duchi2013local`) mà không nhầm lẫn, vì khóa nối luôn có cả `arxiv_id`.

Mẫu thật dưới đây cho thấy cùng một bài `2504.17523` xuất hiện ở cả hai bảng, với cùng khóa nối `arxiv_id`:

```{code-cell} python
:tags: [remove-input]
:label: tbl-3-1-bibtex
:caption: Mục BibTeX (bảng bibtex) của bài 2504.17523
unified.load_sample_csv("bibtex")[["arxiv_id", "citation_key", "entry_type", "title", "year"]]
```

```{code-cell} python
:tags: [remove-input]
:label: tbl-3-1-references
:caption: Tập đích (bảng references) của cùng bài 2504.17523
pd.read_csv(root / "data" / "unified" / "samples" / "references.csv", dtype={"arxiv_id": str, "ref_arxiv_id": str})[["arxiv_id", "ref_arxiv_id", "ref_title", "ref_submission_date"]]
```

Mỗi mục BibTeX (ví dụ `bassily2015local`, "Local, private, efficient protocols for succinct histograms") sẽ được so với các dòng của bảng `references` cùng bài (ví dụ `1504.04686` cùng tiêu đề). Các mục 3.2 và 3.3 mô tả cách gán nhãn và chia dữ liệu trên các cặp này.

## 4. Độ phủ: bài nào đủ điều kiện

Không phải bài nào cũng đi tiếp được: một bài chỉ có dòng trong bảng `predictions` khi có cả mục BibTeX (để làm truy vấn) lẫn danh sách tham khảo arXiv (để làm đích). Trong pool 2,525 bài (25 gán nhãn thủ công và 2,500 tự động), 1,934 bài có dòng dự đoán và 591 bài thì không, vì thiếu BibTeX:

- 201 bài không có phiên bản TeX nào phân tích được;
- 390 bài có TeX nhưng không trích ra được mục BibTeX nào.

```{code-cell} python
:tags: [remove-input]
:label: fig-3-1-missing
:caption: Số bài trong pool không có dòng dự đoán, theo thành viên và nguyên nhân
miss = m3["pool_and_split"]["missing_bibtex_by_owner"]
fig = go.Figure()
fig.add_bar(name="Không có phiên bản TeX phân tích được",
            x=OWNERS, y=[miss[o]["no_parsed_tex_versions"] for o in OWNERS])
fig.add_bar(name="Có TeX nhưng không có BibTeX",
            x=OWNERS, y=[miss[o]["has_tex_but_no_bibtex"] for o in OWNERS])
fig.update_layout(barmode="stack", yaxis_title="Số bài", margin=dict(t=30, b=40))
unified.render_plotly(fig, height=340)
```

Các số này khớp với thống kê ở Chương 2: trên 25,000 bài, 19,204 bài có BibTeX, còn 2,558 bài không có danh mục tham khảo nào và 3,182 bài chỉ có `.bbl` đã bị lọc ở bước tải nguồn (mục 1.4), nên những bài thuộc hai nhóm này không có dòng dự đoán.

## 5. Kết quả kiểm tra và bàn giao

Khi cả ba kiểm tra ở trên (kiểm kê đầu vào, ràng buộc khóa, độ phủ) đều đạt, bước gán nhãn (mục 3.2) nhận một tập dữ liệu đã được cố định bằng mã băm. Kiểm định cuối ở mục 3.5 xác nhận không có lỗi toàn vẹn nào trên toàn bộ bảng dự đoán.
