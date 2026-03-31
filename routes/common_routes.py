from flask import Blueprint, render_template
from models.teacher import Teacher
from models.db import db
from sqlalchemy import text

common_bp = Blueprint('common', __name__)

@common_bp.route('/')
def home():
    total_Students = db.session.execute(text('SELECT COUNT(*) FROM students')).scalar()
    total_Teacher  = db.session.execute(text('SELECT COUNT(*) FROM teachers')).scalar()
    total_Classes  = db.session.execute(text('SELECT COUNT(*) FROM classes')).scalar()
    total_Subject  = db.session.execute(text('SELECT COUNT(*) FROM subjects')).scalar()
    return render_template('common/index.html',
        total_Students=total_Students, total_Teacher=total_Teacher,
        total_Classes=total_Classes,  total_Subject=total_Subject)

@common_bp.route('/about')
def about():
    total_Students = db.session.execute(text('SELECT COUNT(*) FROM students')).scalar()
    total_Teacher  = db.session.execute(text('SELECT COUNT(*) FROM teachers')).scalar()
    total_Classes  = db.session.execute(text('SELECT COUNT(*) FROM classes')).scalar()
    total_Subject  = db.session.execute(text('SELECT COUNT(*) FROM subjects')).scalar()
    return render_template('common/about.html',
        total_Students=total_Students, total_Teacher=total_Teacher,
        total_Classes=total_Classes,  total_Subject=total_Subject)

@common_bp.route('/faculty')
def faculty():
    teachers = Teacher.query.all()
    return render_template('common/trainers.html', teachers=teachers)

@common_bp.route('/contact')
def contact():
    return render_template('common/contact.html')

@common_bp.route('/forgot')
def forgot():
    return render_template('common/forgot.html')