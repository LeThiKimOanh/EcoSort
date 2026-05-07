from pathlib import Path

from flask import Flask, request, jsonify
import numpy as np
from PIL import Image
import tensorflow as tf

app = Flask(__name__)

# Repo: EcoSort/Model_train/model.tflite (app.py nằm trong EcoSort-fe/)
_MODEL_PATH = (
    Path(__file__).resolve().parent.parent / "Model_train" / "model.tflite"
)

if not _MODEL_PATH.is_file():
    raise FileNotFoundError(f"Không thấy model.tflite tại: {_MODEL_PATH}")

# Load TFLite model
interpreter = tf.lite.Interpreter(model_path=str(_MODEL_PATH))
interpreter.allocate_tensors()

input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

print("INPUT:", input_details)
print("OUTPUT:", output_details)

class_names = ['cardboard','glass','metal','paper','plastic','trash']

@app.route("/health", methods=["GET"])
def health():
    """Kiểm tra nhanh server + mạng (không chạy model)."""
    return jsonify({"ok": True})

@app.route("/predict", methods=["POST"])
def predict():
    print("/predict: nhận request", flush=True)
    file = request.files["file"]


    img = Image.open(file.stream).convert("RGB").resize((224, 224))
    img_array = np.array(img) / 255.0
    img_array = np.expand_dims(img_array, axis=0).astype(np.float32)


    interpreter.set_tensor(input_details[0]['index'], img_array)
    print("/predict: đang invoke model...", flush=True)
    interpreter.invoke()
    print("/predict: invoke xong", flush=True)

    pred = interpreter.get_tensor(output_details[0]['index'])[0]

    return jsonify({
        "prediction": class_names[np.argmax(pred)],
        "confidence": float(np.max(pred))
    })

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)