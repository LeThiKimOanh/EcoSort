from flask import Flask, request, jsonify
from ultralytics import YOLO
import os
from pathlib import Path
from PIL import Image, ImageOps
import numpy as np

app = Flask(__name__)

# =========================
# CẤU HÌNH NGƯỠNG NHẬN DIỆN
# =========================
CONF_THRESHOLD = 0.40   # Ngưỡng độ tin cậy tối thiểu (40%)

# =========================
# LOAD YOLO CLASSIFICATION MODEL
# =========================
def resolve_model_path() -> Path:
    base_dir = Path(__file__).resolve().parent
    env_model_path = os.getenv("MODEL_PATH")

    candidate_paths = [
        Path(env_model_path) if env_model_path else None,
        base_dir / "Model_train" / "best_cls.pt",
        base_dir.parent / "Model_train" / "" "best_cls.pt",
        base_dir / "Model_train" / "best.pt",
        base_dir.parent / "Model_train" / "best.pt",
    ]

    for path in candidate_paths:
        if path and path.exists():
            return path

    checked = [str(path) for path in candidate_paths if path]
    raise FileNotFoundError(
        "Không tìm thấy file model best_cls.pt hoặc best.pt. "
        f"Đã kiểm tra: {checked}"
    )

model = YOLO(str(resolve_model_path()))

# =========================
# Mapping nhãn classification sang nhóm rác và tên hiển thị tiếng Việt.
# =========================
CLASS_INFO = {
    "cardboard": {"category": "paper",   "item_name": "Bìa carton",     "item_name_en": "Cardboard"},
    "glass":     {"category": "glass",   "item_name": "Chai thủy tinh", "item_name_en": "Glass bottle"},
    "metal":     {"category": "metal",   "item_name": "Lon nước ngọt",  "item_name_en": "Drink can"},
    "paper":     {"category": "paper",   "item_name": "Giấy",           "item_name_en": "Paper"},
    "plastic":   {"category": "plastic", "item_name": "Chai nhựa",      "item_name_en": "Plastic bottle"},
    "trash":     {"category": "other",   "item_name": "Rác hỗn hợp",    "item_name_en": "Mixed trash"},
}

# =========================
# HEALTH CHECK
# =========================
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "message": "EcoSort API running (YOLO11n-cls - 6 classes)",
        "classes": list(model.names.values())
    })

# =========================
# HOME
# =========================
@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "EcoSort Waste Classification API"
    })

# =========================
# PREDICT
# =========================
@app.route("/predict", methods=["POST"])
def predict():
    try:
        if "file" not in request.files:
            return jsonify({
                "success": False,
                "error": "No file uploaded"
            }), 400

        file = request.files["file"]
        if file.filename == "":
            return jsonify({
                "success": False,
                "error": "Empty filename"
            }), 400

        # =====================
        # READ IMAGE (Chuẩn hóa hướng xoay EXIF)
        # =====================
        image = ImageOps.exif_transpose(Image.open(file.stream)).convert("RGB")
        image_np = np.array(image)

        # =====================
        # YOLO CLASSIFICATION INFERENCE
        # =====================
        results = model(image_np, verbose=False)
        result = results[0]

        if result.probs is None:
            return jsonify({
                "success": False,
                "error": "Model hiện tại không phải model Classification (probs is None). Hãy kiểm tra lại file weights."
            }), 500

        top1_idx = int(result.probs.top1)
        confidence = float(result.probs.top1conf)
        prediction = result.names[top1_idx]

        # Nếu độ tự tin dưới ngưỡng CONF_THRESHOLD -> trả về danh sách rỗng để app báo chụp rõ hơn
        if confidence < CONF_THRESHOLD:
            return jsonify({
                "success": True,
                "count": 0,
                "summary": {},
                "detections": []
            })

        info = CLASS_INFO.get(
            prediction,
            {
                "category": "other",
                "item_name": "Rác hỗn hợp",
                "item_name_en": "Mixed trash",
            }
        )

        category = info["category"]

        detections = [
            {
                "bbox": [0, 0, 0, 0],  # Classification không có khung box -> App tự ẩn khung
                "prediction": prediction,
                "category": category,
                "item_name": info["item_name"],
                "item_name_en": info["item_name_en"],
                "confidence": round(confidence, 4)
            }
        ]

        # =====================
        # RESPONSE
        # =====================
        return jsonify({
            "success": True,
            "count": 1,
            "summary": {category: 1},
            "detections": detections
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# =========================
# RUN SERVER
# =========================
if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )