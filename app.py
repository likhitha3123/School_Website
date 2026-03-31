from flask import Flask, render_template
from config import config
from models.db import db
import models
import os
from flask_migrate import Migrate
from flask_mail import Mail
from routes.seed import create_admin

# route imports
from routes.admin_routes import admin_bp
from routes.auth_routes import auth_bp
from routes.teacher_routes import teacher_bp
from routes.student_routes import student_bp
from routes.common_routes import common_bp

mail = Mail()

def create_app():
    app = Flask(__name__)
    app.config.from_object(config)

    db.init_app(app)
    mail.init_app(app)               
    Migrate(app, db)

    # register blueprints
    app.register_blueprint(admin_bp, url_prefix='/admin')
    app.register_blueprint(auth_bp)
    app.register_blueprint(teacher_bp, url_prefix='/teacher')
    app.register_blueprint(student_bp, url_prefix='/student')
    app.register_blueprint(common_bp)
    
    with app.app_context():
        db.create_all()   
        create_admin()
    print('hey iam here')
    # app.config['UPLOAD_FOLDER'] = 'static/uploads'
    # app.config['ALLOWED_EXTENSIONS'] = {'png', 'jpg', 'jpeg', 'gif'}
    return app
    

app = create_app()

if __name__ == '__main__':
    app.run(debug=True)