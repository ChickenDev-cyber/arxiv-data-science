# Milestone 1: Thu thập và đóng gói corpus arXiv

Gói `runner` điều phối 4 công đoạn thu thập (`discovery`, `metadata`, `sources`, `references`), ghi trạng thái xuống SQLite (`state.sqlite`), đóng gói snapshot và kiểm tra toàn vẹn đầu ra.

## Chạy thử offline (mock)

Chạy kiểm thử trọn luồng bằng dữ liệu giả lập, không gửi request mạng:

```bash
PYTHONPATH=src python -m arxiv_pipeline.runner \
  --mock --owner trong --run-id test-mock --output-root /tmp/arxiv-mock
```

## Chạy trên Colab CPU

Pipeline hỗ trợ chạy từng công đoạn (`--stage discovery|metadata|sources|references|all`), giới hạn mẫu (`--max-candidates`, `--max-papers`) hoặc toàn dải (`--full-range`), giới hạn thời gian mềm (`--stop-after-seconds`) và chạy tiếp từ checkpoint (`--resume`):

```bash
PYTHONPATH=src python -m arxiv_pipeline.runner \
  --owner trong --run-id m1-trong-01 --output-root /content/m1-corpus \
  --full-range --s2-delay-seconds 1.0
```

Khi chạy lại sau ngắt quãng trên cùng `--output-root` và `--run-id`:

```bash
PYTHONPATH=src python -m arxiv_pipeline.runner \
  --run-id m1-trong-01 --output-root /content/m1-corpus --resume
```

Khi chạy chính thức theo nhóm trên Google Colab CPU, mở [`colab_baseline_smoke.ipynb`](../../colab_baseline_smoke.ipynb) (hoặc [`m1_benchmark_colab.ipynb`](../../m1_benchmark_colab.ipynb) cho biến thể S2-Batch), điền `OWNER` và `COMMIT_SHA` đã push rồi chạy toàn bộ notebook để đo thời gian, RAM/đĩa bằng `psutil` và sao lưu snapshot lên Google Drive.

## Kiểm tra, gom collection và xuất thống kê

Sau khi thu thập xong hoặc khi kết hợp dữ liệu của 5 thành viên:

```bash
# Kiểm tra một lượt chạy (chỉ đọc)
PYTHONPATH=src python -m arxiv_pipeline.collection inspect \
  --output-root /path/to/corpus --run-id m1-trong-01

# Gom các snapshot đã giải nén thành một collection dùng chung
PYTHONPATH=src python -m arxiv_pipeline.collection assemble \
  --root /path/to/collection --collection-id team-final \
  hoang huynh-nhi khang man-nhi trong

# Kiểm tra lại toàn bộ collection và sinh file thống kê Schema 1.2
PYTHONPATH=src python -m arxiv_pipeline.collection check --root /path/to/collection
PYTHONPATH=src python -m arxiv_pipeline.statistics --collection /path/to/collection --output-dir /path/to/stats
```

## Quy ước dữ liệu chính

- `is_mock=false` chỉ xác nhận dùng nguồn mạng thật; vẫn cần đối chiếu `scope.json` và `validation.json` trước khi đưa số liệu vào báo cáo.
- Bài PDF-only hoặc bản rút bài (404 ở `/src/`) được giữ nguyên metadata và gắn trạng thái nguồn tương ứng (`unsupported` hoặc `not_found`), không loại khỏi mẫu số hoàn thành bài báo.
- Biến môi trường `S2_API_KEY` (nếu có) chỉ truyền qua biến môi trường khi gọi Semantic Scholar, không ghi vào mã nguồn hoặc log.

## Kiểm thử

```bash
PYTHONPATH=src:tests python -m unittest discover -s tests/runner -v
PYTHONPATH=src:tests python -m unittest tests/test_discovery.py tests/test_metadata.py tests/test_references.py -v
```
