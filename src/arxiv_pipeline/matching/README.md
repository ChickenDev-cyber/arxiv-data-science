# Milestone 3: Đối sánh trích dẫn và xuất dataset (`matching`)

Gói `matching` nối đủ 5 module của Milestone 3: chuẩn bị đầu vào (`data.py`), gán nhãn (`labeling.py`), tạo đặc trưng và mô hình (`features.py`, `modeling.py`, `experiments.py`), đánh giá và kiểm định (`evaluation.py`, `validation.py`), và điều phối chia tập/xếp hạng/đóng gói (`contracts.py`, `splitting.py`, `export.py`, `pipeline.py`).

## Chạy nhanh

```bash
python -m pip install -r src/requirements.txt
PYTHONPATH=src python -m arxiv_pipeline.matching --config configs/run.json --preflight
PYTHONPATH=src python -m arxiv_pipeline.matching --config configs/run.json
```

Trên Google Colab CPU, chuẩn bị 5 bảng đầu vào bằng [`m3_data_prep_colab.ipynb`](../../m3_data_prep_colab.ipynb) và chạy huấn luyện/xuất dataset bằng [`m3_colab_runbook.ipynb`](../../m3_colab_runbook.ipynb).

## Contract đầu vào (`inventory.json`)

```json
{
  "schema_version": 1,
  "owners": {
    "trong": {
      "N": 5000,
      "snapshot": "official-input-snapshot",
      "tables": {
        "papers": ["inputs/trong/papers/part-00000.parquet"],
        "references": ["inputs/trong/references/part-00000.parquet"],
        "elements": ["inputs/trong/elements/part-00000.parquet"],
        "hierarchy": ["inputs/trong/hierarchy/part-00000.parquet"],
        "bibtex": ["inputs/trong/bibtex/part-00000.parquet"]
      },
      "row_counts": {},
      "warnings": []
    }
  }
}
```

Quy ước cho file inventory:
- Khai báo đủ các thành viên tham gia mô hình chung (`trong`, `huynh-nhi`, `man-nhi`, `khang`, `hoang`), dùng đường dẫn tương đối theo file inventory hoặc tuyệt đối (không dùng glob).
- `N` phải khớp số `arxiv_id` phân biệt trong `papers` của thành viên đó; các shard `papers` không trộn owner.
- Mọi shard phải giữ nguyên tên cột và đúng thứ tự trong `contracts.SCHEMAS` kể cả khi bảng rỗng; `version` và `year` dùng kiểu `int32`; mọi `arxiv_id` bỏ hậu tố version và giữ nguyên định dạng cũ như `hep-th/9901001`.

## Contract nhãn, pool và chia tập

- `manual_papers.parquet`: gồm `owner`, `arxiv_id` (mỗi bài một dòng, không trùng).
- `labels.parquet`: gồm `arxiv_id`, `citation_key`, `groundtruth_arxiv_id`, `label_method`, `labeler`, `label_status`, `evidence`, `heuristic_version`.
- `label_method` nhận `manual` hoặc `automatic`; `label_status` nhận `matched`, `no_match`, `ambiguous`, hoặc `unreviewed` (`automatic` không dùng `unreviewed`; chỉ `matched` có `groundtruth_arxiv_id` khác null và phải thuộc `references` của chính bài đó).
- Mỗi thành viên có tối thiểu 5 bài manual (mỗi bài ít nhất 20 cặp `matched`) và `max(2, ceil((N - M) / 10))` bài automatic (không loại bài thiếu metadata khỏi mẫu số `N`).

Quy trình khóa pool và split:

```python
from pathlib import Path
from arxiv_pipeline.matching.splitting import make_pool

pool = make_pool(
    Path("inventory.json"),
    Path("manual_papers.parquet"),
    Path("pool.parquet"),
    seed=42,
)
```

`make_split(pool, labels, output_path, seed=42)` chia theo bài: mỗi thành viên đóng góp 1 bài manual và 1 bài automatic vào `valid`, tương tự vào `test`, phần còn lại vào `train`. Các bài trong `valid` và `test` thuộc nhóm automatic phải có tối thiểu 1 entry `matched`. Không đổi `seed` hay danh sách manual sau khi đã gán nhãn.

## Contract chấm điểm và dự đoán

- `scores.parquet`: gồm `arxiv_id`, `citation_key`, `ref_arxiv_id`, `score` (float64 hữu hạn), bao phủ mọi cặp `(entry, candidate)` thuộc `references` cùng bài của tất cả các bài trong `split` (bài không có reference thì không tạo dòng scores).
- Scorer không đọc `labels`; các hàm đặc trưng trong `features.py` xử lý đồng nhất cho train, valid, test và suy luận.
- Xếp hạng top 5 theo `score` giảm dần, hòa điểm theo `ref_arxiv_id` tăng dần, điền `null` nếu có ít hơn 5 candidate. Mọi entry của các bài trong `split` đều có một dòng trong `predictions.parquet`.

## Chế độ chạy

Cấu hình `run.json` hỗ trợ hai chế độ:

```json
{
  "mode": "artifacts",
  "inventory": "inventory.json",
  "manual_papers": "manual_papers.parquet",
  "labels": "labels.parquet",
  "scores": "scores-model.parquet",
  "output_dir": "runs/trong-unique-run-id",
  "owners": ["trong"],
  "seed": 42
}
```

- `artifacts`: kiểm tra tính hợp lệ, xếp hạng và đóng gói khi đã có sẵn `labels` và `scores` (`status=artifacts_complete`, không huấn luyện và không tính MRR).
- `full`: đổi `mode` sang `"full"`, bổ sung `manual_dir` (và `source_config` nếu chạy lại bước A), bỏ `labels`/`scores` ngoài. Runner gọi lần lượt `labeling.build_labels` -> `splitting.make_split` -> `modeling.train` -> `modeling.score` (cho cả `baseline` và `model`) -> `export.build_predictions` -> `evaluation.evaluate` -> `export.export_owner` -> `validation.validate_dataset`.

`output_dir` phải chưa tồn tại trước khi chạy để tránh ghi đè kết quả cũ. Nếu lỗi giữa chừng, kiểm tra `status=failed`, `failed_stage` và `error` trong `run_config.json`.

## Cấu trúc kết quả và đóng gói

```text
<output_dir>/
├── run_config.json                    # Trạng thái, hash input, seed, thời gian chạy
├── pool.parquet
├── split.parquet
├── model/                             # Thư mục model và cấu hình feature (chế độ full)
├── scores-{baseline,model}.parquet
├── predictions-{baseline,model}.parquet
├── reports/                           # metrics, errors, dataset_validation (chế độ full)
└── export/<owner>/
    ├── README.md                      # Dataset card YAML với 6 config
    └── data/<table>/part-00000.parquet
```

Bộ export cuối chỉ đưa predictions của `model` vào bảng `predictions`, giữ toàn bộ dữ liệu M1/M2 của thành viên ở 5 bảng còn lại (lọc `references` theo `arxiv_id` của bài trích dẫn), tách shard tối đa 250,000 dòng/file. Mỗi thành viên tự kiểm tra đủ 6 bảng, thử streaming trên Hugging Face và nộp link dataset cá nhân.

## Kiểm thử

```bash
python -m pip install -r src/requirements.txt
PYTHONPATH=src python -m unittest discover -s tests/matching -v
PYTHONPATH=src python -m unittest discover -s tests -v
```
