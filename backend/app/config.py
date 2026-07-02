import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent

DATA_DIR = Path(os.environ.get("DATA_DIR", str(PROJECT_ROOT / "data")))
UPLOAD_DIR = DATA_DIR / "uploads"
DB_FILE = DATA_DIR / "postcollect.db"

# 生产环境务必通过环境变量覆盖（见 DOC.md 第一阶段）
SESSION_SECRET = os.environ.get("SESSION_SECRET", "postcollect-dev-secret-do-not-use-in-production")
SESSION_TTL = 7 * 24 * 3600  # 7 天
COOKIE_NAME = "pc_session"
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "0") == "1"

ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@demo.com")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin123")
ADMIN_NICKNAME = os.environ.get("ADMIN_NICKNAME", "管理员")

MAX_UPLOAD_SIZE = 25 * 1024 * 1024  # 25MB
