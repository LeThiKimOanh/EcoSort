from flask import Flask, request, jsonify
from ultralytics import YOLO

from PIL import Image
import numpy as np

app = Flask(__name__)

# =========================
# LOAD YOLO MODEL
# =========================
model = YOLO(
    "D:/DO AN/DACN3/EcoSort/Model_train/best1.pt"
)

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

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )