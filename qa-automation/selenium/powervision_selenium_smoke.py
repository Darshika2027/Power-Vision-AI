import sys
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

driver = None

try:
    options = webdriver.ChromeOptions()
    options.add_argument("--headless=new")
    options.add_argument("--window-size=1365,900")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")

    driver = webdriver.Chrome(options=options)
    driver.set_page_load_timeout(30)

    driver.get("http://localhost:4200/login")

    WebDriverWait(driver, 20).until(
        lambda d: d.find_element(By.TAG_NAME, "body")
    )

    print("PAGE_TITLE=" + driver.title)
    print("CURRENT_URL=" + driver.current_url)

    inputs = driver.find_elements(By.TAG_NAME, "input")
    print("INPUT_COUNT=" + str(len(inputs)))

    if len(inputs) < 1:
        raise AssertionError("No input fields found")

    if driver.current_url.find("/login") == -1:
        raise AssertionError("Unexpected page URL")

    print("SELENIUM_RESULT=PASSED")

except Exception as exc:
    print("SELENIUM_RESULT=FAILED")
    print(type(exc).__name__ + ": " + str(exc))
    sys.exit(1)

finally:
    if driver:
        driver.quit()
