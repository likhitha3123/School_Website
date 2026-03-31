from flask import Blueprint, render_template, jsonify, session
from routes.auth_routes import login_required, role_required
from models.marks import Marks
from models.student import Student


student_bp = Blueprint('student', __name__)

@student_bp.route('/dashboard')
@login_required
@role_required('student')
def dashboard():
    user_id = session.get('user_id')
    student = Student.query.filter_by(user_id=user_id).first()
    # return jsonify(student.to_dict())
    return render_template('student/dashboard.html',student=student.to_dict())


@student_bp.route('/get-marks')
@login_required
@role_required('student')
def get_marks():
    user_id = session.get('user_id')
    student = Student.query.filter_by(user_id=user_id).first()
    marks = Marks.query.filter_by(student_id=student.id).all()
    return jsonify([m.to_dict() for m in marks])


@student_bp.route('/get-details')
@login_required
@role_required('student')
def get_student_details():
    user_id = session.get('user_id')
    student = Student.query.filter_by(user_id=user_id).first()
    return jsonify(student.to_dict())