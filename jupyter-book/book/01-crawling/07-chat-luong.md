---
kernelspec:
  name: python3
  display_name: Python 3
---
# 1.7 Chất lượng dữ liệu và bảng dữ liệu

```{code-cell} python
:tags: [remove-cell]
import sys
from pathlib import Path
import pandas as pd

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

m1 = unified.load_json("m1_final_corpus")
batch = unified.load_json("m1_batch_summary")
OWNERS = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
```

Mục này trả lời hai câu hỏi về dữ liệu thu được ở Milestone 1: dữ liệu có đúng cấu trúc không, và dữ liệu đã đủ chưa. Sau đó mục này trình bày cách dữ liệu được đưa vào hai bảng `papers` và `references` mà đề yêu cầu. Các chỉ số tổng hợp như tỷ lệ thành công hay số reference trung bình nằm ở mục 1.6.

## 1. Hai lớp kiểm tra: đúng cấu trúc và đủ dữ liệu

Sau mỗi lần chạy, dữ liệu được kiểm tra theo hai câu hỏi khác nhau.

| | Kiểm tra cấu trúc | Kiểm tra độ đầy đủ |
|---|---|---|
| Câu hỏi | Dữ liệu có đúng cấu trúc và nhất quán không? | Dữ liệu đã thu thập đủ chưa? |
| Khi không đạt | Không được dùng bộ dữ liệu đó | Dữ liệu vẫn dùng được nhưng còn việc chưa xong; phải ghi rõ phạm vi khi báo cáo |
| Ví dụ lỗi | Sai kiểu trường, một bài có hai kết quả, nguồn của một phiên bản mà metadata không liệt kê | Còn ID chưa xử lý, metadata chưa đầy đủ, phiên bản thiếu TeX, references chưa xong |

Như vậy một lần chạy có thể đúng cấu trúc nhưng chưa đủ dữ liệu, chẳng hạn khi lần chạy dừng giữa chừng do giới hạn thời gian của Colab. Ngược lại, chỉ cần sai cấu trúc là toàn bộ dữ liệu của lần chạy đó không được dùng. Khi tổng hợp dữ liệu của cả nhóm, chỉ những lần chạy đạt kiểm tra cấu trúc mà không có lỗi nào mới được nhận.

### 1.1. Các luật kiểm tra cấu trúc

Mỗi kết quả được kiểm tra riêng trước, sau đó cả tập được kiểm tra chéo:

1. Kiểu và trường: đúng định dạng thống nhất của nhóm, không thiếu và không thừa trường, giá trị số hợp lệ.
2. Kết quả hợp lệ theo bước: ví dụ "không có TeX" chỉ xuất hiện ở bước tải nguồn, "không có tham khảo" chỉ xuất hiện ở bước lấy references.
3. Đối tượng: bước tìm bài có một kết quả chung cho cả dải ID; các bước còn lại mỗi kết quả phải gắn với một arXiv ID hợp lệ, và riêng bước tải nguồn còn phải ghi rõ số phiên bản.
4. Nhất quán: kết quả lỗi không có dữ liệu và phải ghi lý do lỗi; kết quả thành công không được kèm lỗi; danh sách trường thiếu chỉ được nêu những trường có thật.
5. Thời gian: thời điểm kết thúc không sớm hơn thời điểm bắt đầu; số lần thử và thời gian chạy không âm.
6. Kiểm tra chéo: mỗi bài (hoặc mỗi phiên bản) ở mỗi bước chỉ có một kết quả được nhận; bài nằm trong dải ID được giao cho thành viên đó; số đếm tổng hợp khớp với dữ liệu; mỗi phiên bản có nguồn phải nằm trong danh sách phiên bản của metadata; dữ liệu thử nghiệm không bị trộn với dữ liệu thật.

### 1.2. Các luật kiểm tra độ đầy đủ

Với mỗi dải ID được giao, bước tìm bài (mục 1.2) phải không lỗi và không còn ID chưa xử lý. Với mỗi bài:

- metadata phải ở trạng thái thành công;
- mọi phiên bản trong danh sách phiên bản phải tải được nguồn TeX;
- references phải lấy xong, hoặc xác nhận bài thật sự không có tài liệu tham khảo.

Luật này khắt khe hơn kiểm tra cấu trúc: một phiên bản không có TeX là kết quả hợp lệ (không sai cấu trúc) nhưng vẫn bị tính là chưa đủ, vì bài đó không có đủ nguồn TeX cho Milestone 2.

### 1.3. Kết quả trên dữ liệu chốt 25,000 bài

Mỗi thành viên có một lần chạy chính thức cho dải 5,000 bài của mình. [](#tbl-1-7-validation) ghi lại kết quả hai lớp kiểm tra của từng người. Bốn lần chạy đạt kiểm tra cấu trúc và không có lỗi nào. Lần chạy của Khang có đúng một lỗi cấu trúc: dữ liệu được lưu đúng lúc chương trình đang cập nhật, nên một số thống kê chi tiết của Khang không có. Số liệu cấp bài của Khang trong báo cáo vẫn đầy đủ.

Về độ đầy đủ, bốn lần chạy có ghi nhận (Huỳnh Nhi, Hoàng, Trọng, Khang) đều chưa đạt, còn lần chạy của Mẫn Nhi không ghi nhận kết quả này. Điều này đúng với luật ở mục 1.2: còn các phiên bản không có TeX và một số bài chưa đủ references, nên dữ liệu dùng được nhưng không phải bài nào cũng đủ cả ba bước.

```{code-cell} python
:tags: [remove-input]
:label: tbl-1-7-validation
:caption: Kết quả kiểm tra cấu trúc và độ đầy đủ của từng thành viên
def _label(v):
    if v is None:
        return "không ghi nhận"
    return "Đạt" if v else "Chưa đạt"

rows = []
for o in OWNERS:
    d = batch["by_owner"][o]
    rows.append({
        "Thành viên": o,
        "Cấu trúc": _label(d["validation"]["valid"]),
        "Số lỗi cấu trúc": len(d["validation"]["issues"]),
        "Độ đầy đủ": _label(d["quality_valid"]),
        "Bài đã xử lý xong": d["assignment"]["papers_complete"],
        "Tỷ lệ (%)": round(d["assignment"]["paper_success_rate"] * 100, 2),
    })
pd.DataFrame(rows)
```

Toàn nhóm có 24,732 / 25,000 bài (98.93%) đã xử lý xong, trong đó phiên bản không có TeX vẫn được tính là đã xử lý. Nếu chỉ đếm những bài có đủ nguồn TeX cho mọi phiên bản thì con số thấp hơn, như đã nêu ở mục 1.4.

## 2. Bảng `papers`

Đề quy định bảng `papers` có một dòng cho mỗi bài. Mỗi dòng lấy từ metadata của bài (mục 1.3):

| Cột của đề | Kiểu theo đề | Nguồn |
|---|---|---|
| `arxiv_id` | string, non-null | arXiv ID đã đối chiếu với phản hồi |
| `title` | string | `<title>` |
| `authors` | list of strings | `<authors>`, tách theo quy tắc ở mục 1.3 |
| `submission_date` | ISO string | Ngày nộp v1 |
| `revised_dates` | list of strings | Ngày nộp v2…vN |
| `venue` | string, nullable | `<journal-ref>` |

Danh sách phiên bản và danh sách trường thiếu không đưa vào bảng, chỉ dùng cho các kiểm tra ở trên. Bảng `papers` cuối cùng có 25,000 dòng, dung lượng Parquet 3,908,515 byte. [](#tbl-1-7-papers-sample) là 12 dòng thật lấy từ file Parquet (cột danh sách hiển thị dạng JSON; cột `venue` rỗng nghĩa là không có).

```{code-cell} python
:tags: [remove-input]
:label: tbl-1-7-papers-sample
:caption: 12 dòng thật của bảng papers
pd.read_csv(root / "data" / "unified" / "samples" / "papers.csv", dtype={"arxiv_id": str})
```

## 3. Bảng `references`

Bảng `references` có một dòng cho mỗi cặp (bài trích dẫn, bài được trích dẫn). Mỗi dòng lấy từ danh sách tham khảo của bài (mục 1.5), với khóa là arXiv ID đã chuẩn hóa của bài được trích dẫn:

| Cột của đề | Kiểu theo đề | Nguồn |
|---|---|---|
| `arxiv_id` | string, non-null | arXiv ID của bài trích dẫn |
| `ref_arxiv_id` | string, non-null | arXiv ID đã chuẩn hóa của bài được trích dẫn |
| `ref_title` | string | Tiêu đề bài được trích dẫn |
| `ref_authors` | list of strings | Tác giả bài được trích dẫn |
| `ref_submission_date` | string | Ngày nộp lấy từ arXiv API (không dùng `publicationDate` của Semantic Scholar) |
| `ref_s2_id` | string | ID của bài trên Semantic Scholar |

Chỉ những tài liệu tham khảo có arXiv ID mới trở thành dòng của bảng `references`, vì bảng này dùng arXiv ID làm khóa và là tập đối sánh cho Milestone 3. Danh sách đầy đủ mà Semantic Scholar trả về, kể cả các mục không có arXiv ID, vẫn được nhóm lưu lại theo yêu cầu của đề, nhưng không đưa vào bảng.

Bảng `references` cuối cùng có 466,763 dòng từ 20,878 bài có ít nhất một tham khảo arXiv (83.51% số bài), dung lượng Parquet 78,657,673 byte. Có 465,709 dòng (99.77%) đủ các trường bắt buộc. [](#tbl-1-7-references-sample) là 12 dòng thật.

```{code-cell} python
:tags: [remove-input]
:label: tbl-1-7-references-sample
:caption: 12 dòng thật của bảng references
pd.read_csv(root / "data" / "unified" / "samples" / "references.csv", dtype={"arxiv_id": str, "ref_arxiv_id": str})
```

## 4. Tài liệu tham khảo

- Semantic Scholar. *Academic Graph API*. https://api.semanticscholar.org/api-docs/graph
