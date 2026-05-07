from pathlib import Path

from flask import Flask, request, jsonify
from ultralytics import YOLO

import tensorflow as tf
import numpy as np
from PIL import Image
import cv2

app = Flask(__name__)

# =========================
# LOAD YOLO MODEL
# =========================
yolo_model = YOLO(
    "D:/DO AN/DACN3/EcoSort/Model_train/best.pt"
)

# =========================
# LOAD TFLITE MODEL
# =========================
interpreter = tf.lite.Interpreter(
    model_path="D:/DO AN/DACN3/EcoSort/Model_train/model.tflite"
)


interpreter.allocate_tensors()

input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

# =========================
# CLASS NAMES
# =========================
class_names = [
    'cardboard',
    'glass',
    'metal',
    'paper',
    'plastic',
    'trash'
]

# =========================
# MAP CATEGORY
# =========================
CLASS_TO_CATEGORY = {
    "plastic": "plastic",
    "metal": "metal",
    "paper": "paper",
    "cardboard": "paper",
    "glass": "glass",
    "trash": "other"
}

# =========================
# MAP ITEM
# =========================
CLASS_TO_ITEM = {
    "plastic": "plastic bottle",
    "metal": "drink can",
    "paper": "paper",
    "cardboard": "cardboard",
    "glass": "glass bottle",
    "trash": "mixed trash"
}

# =========================
# PREDICT API
# =========================
@app.route("/predict", methods=["POST"])
def predict():

    if "file" not in request.files:
        return jsonify({
            "error": "No file uploaded"
        }), 400


    file = request.files["file"]

    # =====================
    # READ IMAGE
    # =====================
    image = Image.open(file.stream).convert("RGB")

    image_np = np.array(image)

    # =====================
    # YOLO DETECT
    # =====================
    results = yolo_model(image_np)


    detections = []


    # =====================
    # LOOP BBOX
    # =====================
    for box in results[0].boxes:

        x1, y1, x2, y2 = map(
            int,
            box.xyxy[0]
        )

        # crop object
        crop = image_np[y1:y2, x1:x2]

        if crop.size == 0:
            continue

        # =================
        # TFLITE PREPROCESS
        # =================
        crop_pil = Image.fromarray(crop)

        crop_pil = crop_pil.resize((224, 224))

        img_array = np.array(crop_pil)

        img_array = img_array / 255.0

        img_array = np.expand_dims(
            img_array,
            axis=0
        ).astype(np.float32)

        # =================
        # RUN TFLITE
        # =================
        interpreter.set_tensor(
            input_details[0]["index"],
            img_array
        )

        interpreter.invoke()

        pred = interpreter.get_tensor(
            output_details[0]["index"]
        )[0]

        pred_index = int(np.argmax(pred))

        pred_class = class_names[pred_index]

        confidence = float(np.max(pred))

        # =================
        # MAP RESULT
        # =================
        category = CLASS_TO_CATEGORY[pred_class]

        item_name = CLASS_TO_ITEM[pred_class]

        detections.append({
            "bbox": [x1, y1, x2, y2],
            "prediction": pred_class,
            "category": category,
            "item_name": item_name,
            "confidence": round(confidence, 4)
        })

    # =====================
    # RESPONSE
    # =====================
    return jsonify({
        "count": len(detections),
        "detections": detections
    })

# =========================
# RUN SERVER
# =========================
if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )