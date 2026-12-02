# Tệp nguồn Jupyter Book trong repository nộp bài

Thư mục này lưu bản đồng bộ nội dung từ [arvix-report](https://github.com/ChickenDev-cyber/arvix-report) qua đầy đủ 3 giai đoạn (Milestone 1, Milestone 2 và Milestone 3), để repository nộp bài chứa cả mã nguồn pipeline và các tệp dùng viết Jupyter Book. Bản xuất bản trực tuyến đặt tại https://chickendev-cyber.github.io/arvix-report/.

## Nội dung

- `book/`: Trang chủ, Chương 1 (`01-crawling/`), Chương 2 (`02-parsing/`), Chương 3 (`03-matching/`), hình ảnh SVG/PNG trong `figures/` và module đọc số liệu/vẽ biểu đồ `lib/unified.py`.
- `data/unified/`: Các tệp JSON tổng hợp và các file mẫu 12 dòng CSV trong `data/unified/samples/` (không chứa corpus TeX thô hay bảng Parquet đầy đủ).
- `scripts/`: Script chuẩn bị số liệu trung gian.
- `tests/test_unified.py`: Kiểm tra cấu trúc dữ liệu `data/unified/` trước khi biên dịch sách.
- `myst.yml`, `requirements.txt`, `reqs/`: Cấu hình và dependencies để build sách.

## Build và kiểm tra tại máy local

Từ thư mục `jupyter-book/`:

```bash
cd jupyter-book
python -m venv .venv
source .venv/bin/activate        # Trên Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pytest tests/test_unified.py
python -m jupyter_book build --html --execute
```

HTML được tạo tại `_build/html/`. Có thể xem tại `http://localhost:3000` bằng:

```bash
python -m http.server 3000 --directory _build/html
```
