import time
import getpass
import traceback
from datetime import datetime

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException

BASE_URL = "http://localhost:4200"
results = []
driver = None
qa_supplier_name = "QA Selenium Supplier " + datetime.now().strftime("%H%M%S")
created = False

def record(name, passed, detail=""):
    results.append((name, passed, detail))
    status = "PASS" if passed else "FAIL"
    print(f"[{status}] {name} {('- ' + detail) if detail else ''}")

def wait_visible(by, value, timeout=15):
    return WebDriverWait(driver, timeout).until(
        EC.visibility_of_element_located((by, value))
    )

def wait_click(by, value, timeout=15):
    element = WebDriverWait(driver, timeout).until(
        EC.element_to_be_clickable((by, value))
    )
    element.click()
    return element

def supplier_row(name):
    rows = driver.find_elements(By.CSS_SELECTOR, "tbody tr")
    for row in rows:
        if name in row.text:
            return row
    return None

try:
    print("\n===== POWER VISION AI - SUPPLIER SELENIUM UI TEST =====")
    print("Frontend:", BASE_URL)
    print("Test supplier:", qa_supplier_name)

    username = input("Login username/email: ").strip()
    password = getpass.getpass("Login password: ")

    options = webdriver.ChromeOptions()
    options.add_argument("--start-maximized")
    options.add_argument("--disable-notifications")

    driver = webdriver.Chrome(options=options)
    wait = WebDriverWait(driver, 20)

    # 1. Open login page
    driver.get(BASE_URL + "/login")
    wait_visible(By.ID, "username")
    wait_visible(By.ID, "password")
    record("Login page loads", True)

    # 2. Login through browser UI
    driver.find_element(By.ID, "username").send_keys(username)
    driver.find_element(By.ID, "password").send_keys(password)
    driver.find_element(By.CSS_SELECTOR, "button.submit-btn").click()

    wait.until(lambda d: any(
        "Authentication successful" in e.text
        for e in d.find_elements(By.CSS_SELECTOR, '[role="status"]')
    ))
    record("Browser login authentication", True)

    # 3. Open Supplier Management
    driver.get(BASE_URL + "/suppliers")
    wait_visible(By.CSS_SELECTOR, ".supplier-panel")
    time.sleep(5)

    print("\n===== SUPPLIER PAGE DEBUG =====")
    print("Current URL:", driver.current_url)
    print("Page title:", driver.title)
    print("Loading elements:",
          len(driver.find_elements(By.CSS_SELECTOR, ".loading-state")))
    print("Supplier panel:",
          len(driver.find_elements(By.CSS_SELECTOR, ".supplier-panel")))
    print("Table rows:",
          len(driver.find_elements(By.CSS_SELECTOR, "tbody tr")))
    print("Alerts:",
          [e.text for e in driver.find_elements(By.CSS_SELECTOR, "[role='alert']")])
    print("Page text:")
    print(driver.find_element(By.TAG_NAME, "body").text[:4000])

    print("\n===== END SUPPLIER PAGE DEBUG =====")
    record("Supplier page loads", True)

    # 4. Verify supplier table / page controls
    wait_visible(By.CSS_SELECTOR, ".add-button")
    wait_visible(By.CSS_SELECTOR, 'input[type="search"]')
    wait_visible(By.CSS_SELECTOR, 'select[aria-label="Filter supplier status"]')
    record("Supplier page controls displayed", True)

    # 5. Open Add Supplier modal
    wait_click(By.CSS_SELECTOR, ".add-button")
    wait_visible(By.CSS_SELECTOR, '[role="dialog"]')
    wait_visible(By.ID, "supplierName")
    record("Add Supplier modal opens", True)

    # 6. Required-field validation
    save_button = driver.find_element(By.CSS_SELECTOR, ".save-button")
    if not save_button.is_enabled():
        record("Required-field validation", True, "Save disabled for empty form")
    else:
        record("Required-field validation", False, "Save button was enabled")

    # Fill new QA supplier
    driver.find_element(By.ID, "supplierName").send_keys(qa_supplier_name)
    driver.find_element(By.ID, "supplierLocation").send_keys("Matale")
    driver.find_element(By.ID, "supplierTelephone").send_keys("0712345678")
    driver.find_element(By.ID, "supplierEmail").send_keys(
        "qa.selenium@example.com"
    )
    driver.find_element(By.ID, "supplierAddress").send_keys(
        "QA Automation Test Address"
    )
    driver.find_element(By.ID, "supplierProducts").clear()
    driver.find_element(By.ID, "supplierProducts").send_keys("5")

    wait_click(By.CSS_SELECTOR, ".save-button")

    wait.until(lambda d: supplier_row(qa_supplier_name) is not None)
    created = True
    record("Create supplier", True)

    # 7. Search supplier
    search = wait_visible(By.CSS_SELECTOR, 'input[type="search"]')
    search.send_keys(qa_supplier_name)
    wait.until(lambda d: supplier_row(qa_supplier_name) is not None)
    record("Search supplier", True)

    search.clear()
    time.sleep(1)

    # 8. View supplier
    row = supplier_row(qa_supplier_name)
    if row is None:
        raise Exception("QA supplier row not found before View test")

    row.find_element(By.CSS_SELECTOR, ".view-button").click()
    wait_visible(By.CSS_SELECTOR, ".view-modal")
    if qa_supplier_name in driver.find_element(
        By.CSS_SELECTOR, ".view-modal"
    ).text:
        record("View supplier details", True)
    else:
        record("View supplier details", False, "Name not displayed")

    # Close view modal
    view_modal = driver.find_element(By.CSS_SELECTOR, ".view-modal")
    view_modal.find_element(By.CSS_SELECTOR, ".cancel-button").click()
    wait.until(EC.invisibility_of_element_located(
        (By.CSS_SELECTOR, ".view-modal")
    ))

    # 9. Edit supplier
    row = supplier_row(qa_supplier_name)
    row.find_element(By.CSS_SELECTOR, ".edit-button").click()
    wait_visible(By.CSS_SELECTOR, '[role="dialog"]')

    location = driver.find_element(By.ID, "supplierLocation")
    location.clear()
    location.send_keys("Kandy")

    wait_click(By.CSS_SELECTOR, ".save-button")
    wait.until(lambda d: (
        supplier_row(qa_supplier_name) is not None
        and "Kandy" in supplier_row(qa_supplier_name).text
    ))
    record("Edit supplier", True)

    # 10. Change status through View modal
    row = supplier_row(qa_supplier_name)
    row.find_element(By.CSS_SELECTOR, ".view-button").click()
    modal = wait_visible(By.CSS_SELECTOR, ".view-modal")

    status_button = None
    for button in modal.find_elements(By.CSS_SELECTOR, ".cancel-button"):
        if button.text.strip() == "Set Inactive":
            status_button = button
            break

    if status_button is None:
        raise Exception("Set Inactive button not found in View modal")

    status_button.click()

    wait.until(lambda d: (
        supplier_row(qa_supplier_name) is not None
        and "Inactive" in supplier_row(qa_supplier_name).text
    ))
    record("Change supplier status to Inactive", True)

    # Close view modal if still open
    modals = driver.find_elements(By.CSS_SELECTOR, ".view-modal")
    if modals:
        buttons = modals[0].find_elements(By.CSS_SELECTOR, ".cancel-button")
        for button in buttons:
            if button.is_displayed() and button.text.strip() in ("Close", "Cancel"):
                button.click()
                break

    # 11. Filter inactive suppliers
    status_filter = Select(wait_visible(
        By.CSS_SELECTOR, 'select[aria-label="Filter supplier status"]'
    ))
    status_filter.select_by_visible_text("Inactive")
    wait.until(lambda d: supplier_row(qa_supplier_name) is not None)
    record("Inactive status filter", True)

    # Reset filter
    status_filter = Select(wait_visible(
        By.CSS_SELECTOR, 'select[aria-label="Filter supplier status"]'
    ))
    status_filter.select_by_visible_text("All Status")

    # 12. Delete only the QA-created supplier
    row = supplier_row(qa_supplier_name)
    if row is None:
        raise Exception("QA supplier not found before delete")

    driver.execute_script("""
        window.confirm = function(message) {
            window.__qaConfirmMessage = message;
            return true;
        };
    """)

    row.find_element(By.CSS_SELECTOR, ".delete-button").click()

    wait.until(lambda d: supplier_row(qa_supplier_name) is None)
    created = False
    record("Delete QA supplier", True)

    # 13. Verify deletion
    search = wait_visible(By.CSS_SELECTOR, 'input[type="search"]')
    search.clear()
    search.send_keys(qa_supplier_name)
    time.sleep(1)

    if supplier_row(qa_supplier_name) is None:
        record("Verify supplier deletion", True)
    else:
        record("Verify supplier deletion", False, "Supplier still visible")

except Exception as error:
    record("Unexpected test error", False, str(error))
    traceback.print_exc()

finally:
    # Safety cleanup: delete only the uniquely named test record if it remains.
    if driver is not None and created:
        try:
            driver.get(BASE_URL + "/suppliers")
            wait_visible(By.CSS_SELECTOR, ".supplier-panel", 15)
            search = wait_visible(By.CSS_SELECTOR, 'input[type="search"]')
            search.clear()
            search.send_keys(qa_supplier_name)
            time.sleep(1)

            row = supplier_row(qa_supplier_name)
            if row is not None:
                driver.execute_script("""
                    window.confirm = function() { return true; };
                """)
                row.find_element(By.CSS_SELECTOR, ".delete-button").click()
                time.sleep(2)
                print("[CLEANUP] Attempted deletion of QA test supplier.")
        except Exception as cleanup_error:
            print("[CLEANUP WARNING]", cleanup_error)

    if driver is not None:
        driver.quit()

    print("\n===== SUPPLIER UI TEST SUMMARY =====")
    passed = sum(1 for _, ok, _ in results if ok)
    failed = sum(1 for _, ok, _ in results if not ok)

    for name, ok, detail in results:
        print(f"{'PASS' if ok else 'FAIL'} | {name} | {detail}")

    print("------------------------------------")
    print("TOTAL :", len(results))
    print("PASSED:", passed)
    print("FAILED:", failed)
    print("------------------------------------")

