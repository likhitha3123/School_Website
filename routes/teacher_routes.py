from flask import Blueprint, render_template, request, jsonify, session, current_app
from routes.auth_routes import login_required, role_required,handle_errors
from models.db import db
from models.teacher import Teacher
from models.student import Student
from models.class_model import Classes
from models.subject import Subject
from models.assignment import TeacherAssignment
from models.marks import Marks
from models.user import User

teacher_bp = Blueprint('teacher', __name__)


@teacher_bp.route('/dashboard')
@login_required
@role_required('teacher')
@handle_errors
def dashboard():
    teacher = Teacher.query.filter_by(user_id=session['user_id']).first()
    assignments = TeacherAssignment.query.filter_by(teacher_id=teacher.id).all()
    class_ids   = list({a.class_id   for a in assignments})
    subject_ids = list({a.subject_id for a in assignments})
    total_students = Student.query.filter(Student.class_id.in_(class_ids)).count()
    total_classes  = len(class_ids)
    total_subjects = len(subject_ids)
    return render_template('teacher/dashboard.html',
        total_Students=total_students,
        total_Classes=total_classes,
        total_Subjects=total_subjects
    )


# ── helper: build rows for this teacher ──
def get_teacher_rows(teacher, filter_class='all', filter_subject='all', search_name=''):
    assignments = TeacherAssignment.query.filter_by(teacher_id=teacher.id).all()

    class_ids   = list({a.class_id   for a in assignments})
    subject_ids = list({a.subject_id for a in assignments})
    classes     = Classes.query.filter(Classes.id.in_(class_ids)).all()
    subjects    = Subject.query.filter(Subject.id.in_(subject_ids)).all()

    rows = []
    for assignment in assignments:
        if filter_class   != 'all' and str(assignment.class_id)   != filter_class:   continue
        if filter_subject != 'all' and str(assignment.subject_id) != filter_subject: continue

        # Build student query with optional ilike search
        student_q = Student.query.join(User, Student.user_id == User.id).filter(
            Student.class_id == assignment.class_id
        )
        if search_name:
            student_q = student_q.filter(User.name.ilike(f'%{search_name}%'))

        students = student_q.all()

        for student in students:
            existing = Marks.query.filter_by(
                student_id=student.id,
                teacher_assignment_id=assignment.id
            ).first()
            rows.append({
                'student_id':    student.id,
                'student_name':  student.user.name if student.user else '—',
                'class_id':      assignment.class_id,
                'class_name':    assignment.classes.class_name  if assignment.classes  else '—',
                'subject_id':    assignment.subject_id,
                'subject_name':  assignment.subject.subject_name if assignment.subject else '—',
                'assignment_id': assignment.id,
                'marks_id':      existing.id    if existing else None,
                'marks_val':     existing.marks if existing else None,
            })

    return rows, classes, subjects


# ══════════════════════════════════════════════
#  MANAGING STUDENTS
# ══════════════════════════════════════════════

@teacher_bp.route('/managing-students', methods=['GET', 'POST'])
@login_required
@role_required('teacher')
@handle_errors
def managing_students():
    teacher = Teacher.query.filter_by(user_id=session['user_id']).first()
    if not teacher:
        return "Teacher record not found", 404

    if request.method == 'POST':
        data          = request.get_json()
        marks_val     = data.get('marks')
        student_id    = data.get('student_id')
        assignment_id = data.get('assignment_id')
        marks_id      = data.get('marks_id')

        if marks_id:
            m = Marks.query.get(marks_id)
            if not m:
                return jsonify({'status': 'error', 'message': 'Marks record not found'})
            m.marks = marks_val
        else:
            assignment = TeacherAssignment.query.get(assignment_id)
            m = Marks(
                student_id=student_id,
                subject_id=assignment.subject_id,
                teacher_assignment_id=assignment_id,
                marks=marks_val
            )
            db.session.add(m)

        db.session.commit()
        return jsonify({'status': 'success'})

    filter_class   = request.args.get('class_id',   'all')
    filter_subject = request.args.get('subject_id', 'all')

    rows, classes, subjects = get_teacher_rows(teacher, filter_class, filter_subject)

    return render_template('teacher/studen_teacher.html',
                           rows=rows,
                           classes=classes,
                           subjects=subjects,
                           filter_class=filter_class,
                           filter_subject=filter_subject)


# ══════════════════════════════════════════════
#  JSON endpoint  –  supports ?q=sree search
# ══════════════════════════════════════════════

@teacher_bp.route('/get-students-data')
@login_required
@role_required('teacher')
@handle_errors
def get_students_data():
    teacher = Teacher.query.filter_by(user_id=session['user_id']).first()
    if not teacher:
        return jsonify({'error': 'Teacher not found'}), 404

    # optional search term – passed from the search bar via JS
    q = request.args.get('q', '').strip()

    rows, classes, subjects = get_teacher_rows(teacher, search_name=q)

    limit = current_app.config.get('LIMIT_PER_PAGE', 5)
    return jsonify({
        'rows':     rows,
        'classes':  [{'id': c.id, 'class_name': c.class_name}     for c in classes],
        'subjects': [{'id': s.id, 'subject_name': s.subject_name} for s in subjects],
        'limit':    limit,
    })