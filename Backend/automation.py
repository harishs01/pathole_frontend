from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
import time

# 🔥 optional (for better focus)
import ctypes


# 🔥 Human typing
def type_slow(element, text):
    for char in text:
        element.send_keys(char)
        time.sleep(0.05)


# 🔥 Try to bring window to front (safe method)
def bring_to_front():
    try:
        ctypes.windll.user32.SetForegroundWindow(
            ctypes.windll.kernel32.GetConsoleWindow()
        )
    except:
        pass


def run_automation(name, location, image_path, description):
    try:
        options = webdriver.ChromeOptions()
        options.add_argument("--start-maximized")

        driver = webdriver.Chrome(options=options)
        driver.get("http://localhost:3000")

        time.sleep(1)

        # 🔥 Try focus
        bring_to_front()

        wait = WebDriverWait(driver, 15)

        print("🌐 Page loaded")

        wait.until(EC.presence_of_element_located((By.ID, "name")))

        # ✍️ Name
        name_field = driver.find_element(By.ID, "name")
        type_slow(name_field, name)
        time.sleep(0.5)

        # 📍 Location
        location_field = driver.find_element(By.ID, "location")
        type_slow(location_field, location)
        time.sleep(0.5)

        # 📝 Description
        try:
            desc_field = driver.find_element(By.ID, "description")
            type_slow(desc_field, description if description else "No description")
            time.sleep(0.5)
        except:
            print("⚠️ Description field not found")

        # 🖼 Image
        driver.find_element(By.ID, "image").send_keys(image_path)
        time.sleep(0.5)

        # 📤 Submit
        driver.find_element(By.ID, "submit").click()

        print("📤 Submitted form")

        wait.until(lambda d: d.find_element(By.ID, "complaintId").text.strip() != "")

        complaint_id = driver.find_element(By.ID, "complaintId").text.strip()

        print("✅ Got ID:", complaint_id)

        driver.save_screenshot("result.png")

        time.sleep(2)

        driver.quit()

        return complaint_id

    except Exception as e:
        print("❌ Selenium Error:", str(e))
        return "FAILED"