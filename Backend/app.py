from flask import Flask, request, jsonify
from flask_cors import CORS
from automation import run_automation
import traceback
import requests
import os
import uuid

app = Flask(__name__)
CORS(app)


# 🔽 Download image from URL → local file
def download_image(url):
    try:
        filename = f"temp_{uuid.uuid4().hex}.jpg"
        filepath = os.path.abspath(filename)

        print("⬇️ Downloading image from:", url)

        response = requests.get(url, timeout=10)

        if response.status_code != 200:
            raise Exception("Failed to download image")

        with open(filepath, "wb") as f:
            f.write(response.content)

        if not os.path.exists(filepath):
            raise Exception("File not saved properly")

        print("✅ Image saved at:", filepath)
        return filepath

    except Exception as e:
        print("❌ Image download failed:", str(e))
        raise


@app.route("/", methods=["GET"])
def home():
    return jsonify({"message": "Backend running"})


@app.route("/submit-complaint", methods=["POST"])
def submit():
    temp_path = None

    try:
        data = request.get_json()

        print("📥 RAW DATA RECEIVED:", data)

        if not data:
            return jsonify({"status": "failed", "error": "No data received"}), 400

        # 🔥 GET ALL FIELDS (INCLUDING DESCRIPTION)
        name = data.get("name")
        location = data.get("location")
        image = data.get("image")
        description = data.get("description")   # ✅ NEW

        # 🔥 DEBUG
        if not name:
            print("❌ Missing: name")
        if not location:
            print("❌ Missing: location")
        if not image:
            print("❌ Missing: image")

        # 🔥 SAFE FALLBACKS
        if not name:
            name = "Test User"
        if not location:
            location = "Chennai"
        if not description:
            description = "No description provided"

        if not image:
            return jsonify({
                "status": "failed",
                "error": "Image is required"
            }), 400

        print("📦 Final values:")
        print("   name:", name)
        print("   location:", location)
        print("   description:", description)
        print("   image:", image)

        # 🔥 Convert image URL → local file
        if image.startswith("http"):
            temp_path = download_image(image)
        else:
            temp_path = os.path.abspath(image)

        print("📁 Using image path:", temp_path)

        # 🔥 PASS DESCRIPTION TO AUTOMATION
        complaint_id = run_automation(name, location, temp_path, description)

        if not complaint_id or complaint_id == "FAILED":
            return jsonify({
                "status": "failed",
                "error": "Automation failed"
            }), 500

        print("✅ Automation success:", complaint_id)

        return jsonify({
            "status": "success",
            "complaint_id": complaint_id
        })

    except Exception as e:
        print("❌ ERROR:", str(e))
        traceback.print_exc()

        return jsonify({
            "status": "failed",
            "error": str(e)
        }), 500

    finally:
        # 🧹 Cleanup temp file
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
                print("🧹 Temp file deleted")
            except Exception as cleanup_err:
                print("⚠️ Cleanup failed:", cleanup_err)


if __name__ == "__main__":
    print("🚀 Flask server running on http://localhost:5000")
    app.run(host="0.0.0.0", port=5000, debug=True)