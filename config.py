class config:
    SQLALCHEMY_DATABASE_URI = 'postgresql://postgres:liki3123@localhost:5432/school_app'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SECRET_KEY = "mysecret123"

    # ----------photos part-----
    UPLOAD_FOLDER = 'static/uploads'
    ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'jfif'}
    # -----------limit per page for pagination-----------
    LIMIT_PER_PAGE = 1

    # ADD THESE EMAIL SETTINGS
    MAIL_SERVER = 'smtp.gmail.com'
    MAIL_PORT = 587
    MAIL_USE_TLS = True
    MAIL_USERNAME = 'likhitha03123@gmail.com'       # ← your Gmail here
    MAIL_PASSWORD = 'vgmq wvme mrsp qpzi'        # ← paste 16-digit code here (with spaces is fine)
    MAIL_DEFAULT_SENDER = 'likhitha03123@gmail.com' # ← same Gmail again