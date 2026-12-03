import subprocess
import time
import os
import tempfile

chrome_path = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
out_dir = r"C:\Users\surya\.gemini\antigravity\brain\668b8d84-e14e-4904-bc7e-31eef14590a7\screenshots"
os.makedirs(out_dir, exist_ok=True)

targets = [
    {"name": "home_desktop", "url": "http://localhost:3000", "size": "1440,900"},
    {"name": "home_tablet", "url": "http://localhost:3000", "size": "768,1024"},
    {"name": "home_mobile", "url": "http://localhost:3000", "size": "375,812"},
    {"name": "assistant_desktop", "url": "http://localhost:3000/assistant", "size": "1440,900"},
    {"name": "assistant_mobile", "url": "http://localhost:3000/assistant", "size": "375,812"},
    {"name": "services_desktop", "url": "http://localhost:3000/services", "size": "1440,900"},
    {"name": "admin_dashboard_desktop", "url": "http://localhost:3000/admin/dashboard", "size": "1440,900"},
    {"name": "admin_services_desktop", "url": "http://localhost:3000/admin/services", "size": "1440,900"},
    {"name": "admin_login_desktop", "url": "http://localhost:3000/admin/login", "size": "1440,900"},
]

user_data_dir = tempfile.mkdtemp(prefix="chrome_headless_")

for t in targets:
    out_file = os.path.join(out_dir, f"{t['name']}.png")
    cmd = [
        chrome_path,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        f"--user-data-dir={user_data_dir}",
        f"--window-size={t['size']}",
        f"--screenshot={out_file}",
        t["url"]
    ]
    print(f"Capturing {t['name']} ({t['size']})...")
    try:
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        if os.path.exists(out_file) and os.path.getsize(out_file) > 1000:
            size_kb = os.path.getsize(out_file) / 1024
            print(f" -> Success: {t['name']}.png ({size_kb:.1f} KB)")
        else:
            print(f" -> Warning: file not created or empty. Ret code: {res.returncode}. Stderr: {res.stderr[:200]}")
    except Exception as e:
        print(f" -> Error capturing {t['name']}: {e}")


