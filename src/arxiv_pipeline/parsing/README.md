# Milestone 2: Phân tích cú pháp và khử trùng lặp (`parsing`)

Module `parsing` điều phối chuỗi xử lý `gathering` -> `bibtex` -> `standardization` -> `hierarchy` -> khử trùng lặp xuyên phiên bản, lưu kết quả vào `parsing.sqlite` và xuất 3 bảng Parquet (`elements`, `hierarchy`, `bibtex`).

## Chuẩn bị môi trường

Yêu cầu Python 3.10 trở lên (trên Colab CPU chạy và kiểm chứng bằng Python 3.11+ với backend `rule`). Cài đặt thư viện từ gốc repo:

```bash
python -m pip install -r src/requirements.txt
```

Backend `rule` không cần tải thêm model NLP và là backend duy nhất dùng cho luồng resume checkpoint đã kiểm chứng.

## Chạy mới và đo benchmark

Mỗi thành viên hoặc lượt chạy dùng một thư mục `--output-dir` chưa tồn tại và đường dẫn `--backup-db` local riêng:

```bash
PYTHONPATH=src python -m arxiv_pipeline.parsing.benchmark \
  --corpus /content/m1-input/corpus/raw/trong \
  --output-dir /content/m2-trong-fresh-01 \
  --backend rule --parquet --checkpoint \
  --backup-db /content/m2-trong-fresh-01-backup/checkpoint.sqlite \
  --backup-every 1000
```

Lưu ý khi vận hành:
- Không trỏ `--output-dir` hoặc `--backup-db` trực tiếp vào thư mục Google Drive mount; hãy chạy trên ổ local rồi sao lưu snapshot sang Drive qua notebook.
- Ghi nhận hash mã nguồn trước khi chạy bằng `PYTHONPATH=src python -c "from arxiv_pipeline.parsing.benchmark import source_fingerprint; print(source_fingerprint())"`.
- Khi cần chạy toàn dải trên Colab CPU kèm guardian tự đồng bộ snapshot lên Drive, dùng [`m2_colab_runbook.ipynb`](../../m2_colab_runbook.ipynb) và điền đúng 40 ký tự `COMMIT_SHA` của commit đã push.

## Chạy tiếp khi gián đoạn (resume)

Khi khôi phục từ một snapshot đã kiểm định (`complete.json`, `checkpoint.sqlite`, `.sqlite.sha256` và `run.json`), phải giải nén lại đúng input M1 về ổ local, giữ nguyên mã nguồn (`COMMIT_SHA`) và backend như lúc tạo checkpoint, rồi chạy vào một `--output-dir` mới:

```bash
PYTHONPATH=src python -m arxiv_pipeline.parsing.benchmark \
  --corpus /content/m1-input/corpus/raw/trong \
  --output-dir /content/m2-trong-resume-02 \
  --backend rule --parquet \
  --resume-from /content/m2-restored/checkpoint.sqlite \
  --backup-db /content/m2-trong-resume-02-backup/checkpoint.sqlite \
  --backup-every 1000
```

Nếu sửa mã nguồn hoặc thay đổi tập input, runner tự tính lại những bài bị ảnh hưởng thay vì bỏ qua theo checkpoint cũ.

## Cấu trúc đầu ra và cách đọc số liệu

Mỗi lượt hoàn tất (`status=complete` trong `benchmark.json`, exit code `0`) tạo ra:
- `benchmark.json`: wall time, đỉnh RSS lấy mẫu mỗi 50 ms (trên cây tiến trình supervisor + parser), dung lượng output, hash code và phiên bản thư viện.
- `pipeline.json`, `stdout.log`, `stderr.log`: số bài, số phiên bản và log lỗi.
- `parsing.sqlite` và `parquet/`: 3 bảng đầu ra (`elements`, `hierarchy`, `bibtex`).
- `statistics/summary.json`, `publications.json`, `publications.csv`: độ phủ từng bài và số lượng phần tử trước/sau khi khử trùng lặp.

Khi tổng hợp số liệu báo cáo:
- `checkpoint_backup_seconds` đã nằm sẵn trong tổng wall time; thao tác dựng VM, giải nén input trước lượt và copy sang Drive nằm ngoài bộ đếm giờ của parser.
- Phiên bản không có file `.tex` được ghi nhận trạng thái `empty` trong bảng thống kê để phản ánh đúng tỷ lệ phiên bản phân tích được.
- Số BibTeX trước khử trùng lặp là tổng số mục hợp lệ trước khi gộp khóa giữa các phiên bản.

## Kiểm thử

```bash
PYTHONPATH=src python -m unittest discover -s tests/parsing -v
```
