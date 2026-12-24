from flask import Flask, request, jsonify
from ultralytics import YOLO
import os
from pathlib import Path

from PIL import Image
import numpy as np

app = Flask(__name__)

# =========================
# LOAD YOLO MODEL
# =========================
def resolve_model_path() -> Path:
    base_dir = Path(__file__).resolve().parent
    env_model_path = os.getenv("MODEL_PATH")

    candidate_paths = [
        Path(env_model_path) if env_model_path else None,
        base_dir / "Model_train" / "best.pt",
        base_dir.parent / "Model_train" / "best.pt",
    ]

    for path in candidate_paths:
        if path and path.exists():
            return path

    checked = [str(path) for path in candidate_paths if path]
    raise FileNotFoundError(
        "Không tìm thấy file model best.pt. "
        "Hãy đặt file vào EcoSort-fe/Model_train/best.pt hoặc set biến MODEL_PATH. "
        f"Đã kiểm tra: {checked}"
    )


model = YOLO(str(resolve_model_path()))

# =========================
# CLASS INFO
# =========================
CLASS_INFO = {
    "plastic": {
        "category": "plastic",
        "item_name": "Plastic"
    },

    "metal": {
        "category": "metal",
        "item_name": "Metal"
    },

    "paper": {
        "category": "paper",
        "item_name": "Paper"
    },

    "glass": {
        "category": "glass",
        "item_name": "Glass"
    },

    "other": {
        "category": "other",
        "item_name": "Other Waste"
    }
}

# =========================
# HEALTH CHECK
# =========================
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "message": "EcoSort API running"
    })

# =========================
# HOME
# =========================
@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "EcoSort Waste Detection API"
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

        # =====================
        # READ IMAGE
        # =====================
        image = Image.open(file.stream).convert("RGB")

        image_np = np.array(image)

        # =====================
        # YOLO INFERENCE
        # =====================
        results = model(image_np)

        detections = []

        result = results[0]

        # =====================
        # LOOP DETECTIONS
        # =====================
        for box in result.boxes:

            # BBOX
            x1, y1, x2, y2 = map(
                int,
                box.xyxy[0]
            )

            # CONFIDENCE
            confidence = float(box.conf[0])

            # CLASS ID
            class_id = int(box.cls[0])

            # CLASS NAME
            prediction = result.names[class_id]

            # CATEGORY INFO
            info = CLASS_INFO.get(
                prediction,
                {
                    "category": "other",
                    "item_name": prediction
                }
            )

            detections.append({
                "bbox": [x1, y1, x2, y2],

                "prediction": prediction,

                "category": info["category"],

                "item_name": info["item_name"],

                "confidence": round(confidence, 4)
            })

        # =====================
        # RESPONSE
        # =====================
        return jsonify({
            "success": True,

            "count": len(detections),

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
    port = int(os.getenv("PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "").strip().lower() in ("1", "true", "yes")
    app.run(
        host="0.0.0.0",
        port=port,
        debug=debug
    )