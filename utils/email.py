from flask_mail import Mail, Message
from flask import current_app

def send_credentials_email(to_email, name, password, role='Teacher'):
    from app import mail                    # ← import INSIDE function, not at top
    msg = Message(
        subject="Your School Login Credentials",
        recipients=[to_email]
    )
    msg.body = f"""Hello {name},

Your {role} account has been created.

Email: {to_email}
Password: {password}

Please login and change your password after first login.

Regards,
School Admin
"""
    mail.send(msg)