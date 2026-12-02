# Milestone 2: Chuẩn hóa LaTeX và tách câu (`standardization`)

Module 2 cung cấp các hàm làm sạch lệnh trình bày LaTeX, chuẩn hóa công thức toán học và tách đoạn văn xuôi thành từng câu lá cho Module 3 (`hierarchy`).

## Giao diện sử dụng

```python
from arxiv_pipeline.standardization import (
    clean_latex,
    normalize_math,
    tokenize_sentences,
    process_prose,
)

clean_latex(r"\textbf{Result}")                       # 'Result'
normalize_math(r"Use \( x \).")                       # 'Use $x$.'
sentences = process_prose(r"\textbf{Our method} works. Another result follows.")
```

Các hàm chính:
- `clean_latex(text)`: xóa các lệnh căn lề/bố cục (`\centering`, `\vspace`, `[htpb]`), mở nội dung trong lệnh kiểu chữ (`\textbf`, `\emph`), làm sạch đệ quy nội dung caption, đồng thời giữ nguyên công thức toán và `\cite`/`\ref`.
- `normalize_math(text)`: đưa công thức nội dòng (`\( ... \)`, `\begin{math}`) về `$ ... $` và công thức khối (`$$ ... $$`, `\[ ... \]`, `align`, `gather`) về `\begin{equation} ... \end{equation}`.
- `tokenize_sentences(text, *, backend=None)`: tách văn bản đã chuẩn hóa thành từng câu theo dấu chấm cuối câu, giữ nguyên dấu câu và tránh cắt nhầm bên trong công thức toán, trích dẫn, số thập phân, URL/email hoặc các từ viết tắt phổ biến (`Fig.`, `Eq.`, `et al.`, `i.e.`, `e.g.`).
- `process_prose(text, custom_tokenizer=None)`: chạy nối tiếp `clean_latex` -> `normalize_math` -> `tokenize_sentences`.

## Lựa chọn backend tách câu

Biến môi trường `ARXIV_SENTENCE_BACKEND` nhận một trong 4 giá trị `rule` (mặc định), `spacy`, `punkt`, hoặc `sat`. Nếu truyền tham số `backend="..."` trực tiếp vào `tokenize_sentences`, tham số này sẽ ghi đè biến môi trường. Module không tự fallback khi thiếu model hoặc thư viện của backend đang chọn.

Mặc định pipeline chạy backend `rule` (chỉ dùng biểu thức chính quy và danh sách từ vựng nội bộ `vocab.txt`, không cần tải model ngoài). Nếu cần đối chiếu thêm với backend `spacy` (`en_core_web_sm` 3.8.0) hoặc `sat`, cài đặt thư viện tương ứng và tải model trước qua:

```bash
PYTHONPATH=src python -m arxiv_pipeline.standardization.download_models
```

## Giới hạn đã biết

- Bộ làm sạch xử lý bảo toàn theo cú pháp phổ biến, không biên dịch macro tự định nghĩa hoặc các lệnh lồng phức tạp (như `\resizebox`), nên những đoạn lỗi cú pháp nặng được giữ nguyên ở mức an toàn.
- Ở bài toán tách câu, một số viết tắt tên riêng kết thúc bằng dấu chấm ở cuối câu có thể bị gộp sang câu kế tiếp khi dùng bộ tách câu học máy.

## Kiểm thử

```bash
PYTHONPATH=src python -m unittest \
  tests/test_tokenizer_backend.py \
  tests/test_standardization_math.py \
  tests/test_standardization_prose.py \
  tests/test_standardization_tokenizer.py \
  tests/test_model_setup.py -v
```
