from flask import Blueprint, render_template, request, redirect, url_for, session, jsonify
from models.user import User
from werkzeug.security import check_password_hash, generate_password_hash
from functools import wraps
from models.db import db
import traceback
from werkzeug.security import generate_password_hash
import os, random, string
from utils.email import send_credentials_email

auth_bp = Blueprint('auth', __name__)

def random_password(length=10):
    chars = string.ascii_letters + string.digits
    return ''.join(random.choices(chars, k=length))

# ------------------ DECORATORS ------------------

def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('auth.login'))
        return f(*args, **kwargs)
    return wrapper


def role_required(role):
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            if session.get('role') != role:
                return "Unauthorized", 403
            return f(*args, **kwargs)
        return wrapper
    return decorator

# ---------------error decorator---------------
def handle_errors(f):
    """Decorator — wraps a route function in try/except"""
    @wraps(f)
    def wrapper(*args, **kwargs):
        try:
            return f(*args, **kwargs)
        except Exception as e:
            traceback.print_exc()          # prints full stack to server console
            return jsonify({
                'status':  'error',
                'message': str(e)
            }), 500
    return wrapper

# ------------------ LOGIN ------------------

@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        data     = request.get_json()
        email    = data.get('email')
        password = data.get('password')
        print(email)
        user = User.query.filter_by(email=email).first()
        print(user)
         # -----------check----------
        print("Entered Password:", repr(password))
        print("Stored Password Check:", check_password_hash(user.password, password))
        # ------------check end--------------
        
        if user and check_password_hash(user.password, password):
            session['user_id'] = user.id
            session['role']    = user.role

            if user.role != 'admin' and user.is_first_login:
                return jsonify({"redirect": "/change-password"})

            if user.role == 'admin':
                return jsonify({"redirect": "/admin/dashboard"})
            elif user.role == 'teacher':
                return jsonify({"redirect": "/teacher/dashboard"})
            else:
                return jsonify({"redirect": "/student/dashboard"})

        return jsonify({"message": "Invalid email or password"}), 401

    return render_template('common/login.html')

# ------------------ LOGOUT ------------------

@auth_bp.route('/logout')
def logout():
    session.clear()
    return redirect('/login')

# ------------------ CHANGE PASSWORD ------------------

@auth_bp.route('/change-password', methods=['GET', 'POST'])
@login_required
@handle_errors
def change_password():
    if request.method == 'POST':
        data         = request.get_json()
        new_password = data.get('password')
        user = User.query.get(session['user_id'])
        user.password       = generate_password_hash(new_password)
        user.is_first_login = False
        db.session.commit()
        if user.role == 'teacher':
            return jsonify({"redirect": "/teacher/dashboard"})
        else:
            return jsonify({"redirect": "/student/dashboard"})

    return render_template('auth/change_password.html')

# ------------- forgot password-------------------
@auth_bp.route('/forgot-password', methods=['GET', 'POST'])
@handle_errors
def forgot_password():

    if request.method == 'POST':
        data = request.get_json()
        email = data.get('email', '').strip()

        user = User.query.filter_by(email=email).first()
        if not user:
            return jsonify({'status': 'error', 'message': 'Email does not exist'}), 400

        auto_pwd = random_password().strip()
        user.password = generate_password_hash(auto_pwd)
        user.is_first_login = True
        email_sent = True
        try:
            send_credentials_email(user.email, user.name, auto_pwd)
        except Exception as e:
            print(f'Email error: {e}')
            email_sent = False
        db.session.commit()
        return jsonify({
            'status': 'success',
            'message': 'Password sent to email',
            'email_sent': email_sent,
            'redirect': '/login'
        }), 200

    return render_template('auth/forgot.html')