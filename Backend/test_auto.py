from selenium import webdriver
from selenium.webdriver.common.by import By
import time

driver = webdriver.Chrome()

driver.get("http://localhost:3000")

time.sleep(2)

driver.find_element(By.ID, "name").send_keys("Test User")
driver.find_element(By.ID, "location").send_keys("Chennai")

# IMPORTANT: give a real local image path
driver.find_element(By.ID, "image").send_keys("C:/Users/YourName/Downloads/test.jpg")

driver.find_element(By.ID, "submit").click()

time.sleep(2)

print("Complaint ID:", driver.find_element(By.ID, "complaintId").text)

time.sleep(3)
driver.quit()
