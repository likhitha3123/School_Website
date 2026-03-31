from flask import Blueprint, request, jsonify, render_template
from models.db import db
from models.user import User
from models.teacher import Teacher
from models.student import Student
from models.class_model import Classes
from models.subject import Subject
from models.assignment import TeacherAssignment
from routes.auth_routes import login_required, role_required, handle_errors
from sqlalchemy import text
from werkzeug.security import generate_password_hash
from werkzeug.utils import secure_filename
from flask import current_app
import os, random, string

admin_bp = Blueprint('admin', __name__)

def allowed_file(f):
    return '.' in f and f.rsplit('.', 1)[1].lower() in current_app.config['ALLOWED_EXTENSIONS']

def random_password(length=10):
    chars = string.ascii_letters + string.digits
    return ''.join(random.choices(chars, k=length))


# ─────────────────────────────────────────────
#  DASHBOARD
# ─────────────────────────────────────────────
@admin_bp.route('/dashboard')
@login_required
@role_required('admin')
@handle_errors
def dashboard():
    total_Students = db.session.execute(text('SELECT COUNT(*) FROM students')).scalar()
    total_Teacher  = db.session.execute(text('SELECT COUNT(*) FROM teachers')).scalar()
    total_Classes  = db.session.execute(text('SELECT COUNT(*) FROM classes')).scalar()
    total_Subject  = db.session.execute(text('SELECT COUNT(*) FROM subjects')).scalar()
    return render_template('admin/dashboard.html',
        total_Students=total_Students, total_Teacher=total_Teacher,
        total_Classes=total_Classes,  total_Subject=total_Subject,active_page='dashboard')


# ══════════════════════════════════════════════
#  TEACHERS
# ══════════════════════════════════════════════

@admin_bp.route('/manage-teachers', methods=['GET', 'POST'])
@login_required
@role_required('admin')
@handle_errors
def manage_teachers():
    if request.method == 'POST':
        tid   = request.form.get('id')
        name  = request.form.get('fname')
        email = request.form.get('mail')
        # pwd   = request.form.get('password')
        phone = request.form.get('phone')
        qual  = request.form.get('qualification')
        exp   = request.form.get('experience')
        addr  = request.form.get('address')

        filename = ''
        photo = request.files.get('photo')
        if photo and photo.filename and allowed_file(photo.filename):
            filename = secure_filename(photo.filename)
            path = os.path.join(current_app.root_path, current_app.config['UPLOAD_FOLDER'])
            os.makedirs(path, exist_ok=True)
            photo.save(os.path.join(path, filename))

        if tid:
            t = Teacher.query.get(tid)
            t.user.name = name;  t.user.email = email
            t.phone = phone;  t.qualification = qual
            t.experience = exp;  t.address = addr
            if filename: t.photo = filename
            db.session.commit()
            return jsonify({'status': 'success'})
        else:
            if User.query.filter_by(email=email).first():
                return jsonify({'status': 'error', 'message': 'Email already exists'})
            auto_pwd = random_password().strip()
            u = User(name=name, email=email, password=generate_password_hash(auto_pwd), role='teacher')
            db.session.add(u);  db.session.flush()
            db.session.add(Teacher(user_id=u.id, phone=phone, qualification=qual,
                                   experience=exp, address=addr, photo=filename))
            db.session.commit()
            print("Generated Password:", repr(auto_pwd))
            email_sent = True
            try:
                from utils.email import send_credentials_email
                send_credentials_email(email, name, auto_pwd)
            except Exception as e:
                print(f'Email error: {e}');  email_sent = False
            return jsonify({'status': 'success', 'password': auto_pwd, 'email_sent': email_sent})

    return render_template('admin/manage_teachers.html',active_page='manage_teachers')


# ── GET teachers  (?q=sree  →  ilike search on user.name) ──
@admin_bp.route('/get-teachers')
@login_required
@role_required('admin')
@handle_errors
def get_teachers():
    # if request.args.get('all') == '1':
    #     return jsonify([t.to_dict() for t in Teacher.query.all()])
    
    # page  = int(request.args.get('page',  1))
    # limit = current_app.config.get('LIMIT_PER_PAGE', 5)
    # base = Teacher.query.join(User, Teacher.user_id == User.id)

    # p = db.paginate(base, page=page, per_page=limit, error_out=False)
    # return jsonify({'data': [t.to_dict() for t in p.items], 'total': p.total,'limit': limit})
    if request.args.get('all') == '1':
        limit = current_app.config.get('LIMIT_PER_PAGE', 5)

        data = Teacher.query.join(User, Teacher.user_id == User.id).all()

        return jsonify({
            'data': [t.to_dict() for t in data],
            'total': len(data),
            'limit': limit
        })

@admin_bp.route('/teacher-action/<int:tid>', methods=['GET', 'DELETE'])
@login_required
@role_required('admin')
@handle_errors
def teacher_action(tid):
    t = Teacher.query.get_or_404(tid)
    if request.method == 'DELETE':
        u = t.user
        db.session.delete(t)
        if u: db.session.delete(u)
        db.session.commit()
        return jsonify({'status': 'success'})
    return jsonify(t.to_dict())


# ══════════════════════════════════════════════
#  STUDENTS
# ══════════════════════════════════════════════

@admin_bp.route('/manage-students', methods=['GET', 'POST'])
@login_required
@role_required('admin')
@handle_errors
def manage_students():
    if request.method == 'POST':
        data  = request.get_json()
        sid   = data.get('id')
        name  = data.get('fname');   email = data.get('mail')
        pwd   = data.get('password')
        cid   = data.get('class_id');  age = data.get('age');  gender = data.get('gender')
        pn    = data.get('parent_name');  pp = data.get('parent_phone');  addr = data.get('address')

        if sid:
            s = Student.query.get(sid)
            s.user.name = name;  s.user.email = email
            if pwd: s.user.password = generate_password_hash(pwd)
            s.class_id = cid or None;  s.age = age or None;  s.gender = gender
            s.parent_name = pn;  s.parent_phone = pp;  s.address = addr
            db.session.commit()
            return jsonify({'status': 'success'})
        else:
            if User.query.filter_by(email=email).first():
                return jsonify({'status': 'error', 'message': 'Email already exists'})
            auto_pwd = random_password()
            u = User(name=name, email=email, password=generate_password_hash(auto_pwd), role='student')
            db.session.add(u);  db.session.flush()
            db.session.add(Student(user_id=u.id, class_id=cid or None, age=age or None,
                                   gender=gender, parent_name=pn, parent_phone=pp, address=addr))
            db.session.commit()
            email_sent = True
            try:
                from utils.email import send_credentials_email
                send_credentials_email(email, name, auto_pwd, role='Student')
            except Exception as e:
                print(f'Email error: {e}');  email_sent = False
            return jsonify({'status': 'success', 'password': auto_pwd, 'email_sent': email_sent})

    return render_template('admin/manage_students.html',active_page='manage_students')


# ── GET students  (?q=sree  →  ilike search on user.name) ──
@admin_bp.route('/get-students')
@login_required
@role_required('admin')
@handle_errors
def get_students():
    if request.args.get('all') == '1':
        return jsonify([s.to_dict() for s in Student.query.all()])

    page  = int(request.args.get('page',  1))
    limit = current_app.config.get('LIMIT_PER_PAGE', 5)
    base = Student.query.join(User, Student.user_id == User.id)

    p = db.paginate(base, page=page, per_page=limit, error_out=False)
    return jsonify({'data': [s.to_dict() for s in p.items], 'total': p.total,'limit': limit})


@admin_bp.route('/student-action/<int:sid>', methods=['GET', 'DELETE'])
@login_required
@role_required('admin')
@handle_errors
def student_action(sid):
    s = Student.query.get_or_404(sid)
    if request.method == 'DELETE':
        u = s.user
        db.session.delete(s)
        if u: db.session.delete(u)
        db.session.commit()
        return jsonify({'status': 'success'})
    return jsonify(s.to_dict())


# ══════════════════════════════════════════════
#  CLASSES
# ══════════════════════════════════════════════

@admin_bp.route('/manage-classes', methods=['GET', 'POST'])
@login_required
@role_required('admin')
@handle_errors
def manage_classes():
    c_name = db.session.execute(text('SELECT class_name FROM Classes')).scalars().all()
    # print(c_name)
    if request.method == 'POST':
        data = request.get_json()
        cid  = data.get('id')
        name = data.get('class_name', '').strip()
        if not name:
            return jsonify({'status': 'error', 'message': 'Class name required'})
        if any(name.lower() == s.lower() for s in c_name):
            return jsonify({'status': 'error', 'message': 'Class name already exist'})
        if cid:
            c = Classes.query.get(cid)
            if not c: return jsonify({'status': 'error', 'message': 'Not found'})
            c.class_name = name
        else:
            db.session.add(Classes(class_name=name))
        db.session.commit()
        return jsonify({'status': 'success'})
    return render_template('admin/manage_classes.html',active_page='manage_classes')


@admin_bp.route('/get-classes')
@login_required
@role_required('admin')
@handle_errors
def get_classes():
    if request.args.get('all') == '1':
        return jsonify([c.to_dict() for c in Classes.query.all()])
    page  = int(request.args.get('page',  1))
    limit = current_app.config.get('LIMIT_PER_PAGE', 5)
    p = db.paginate(Classes.query, page=page, per_page=limit, error_out=False)
    return jsonify({'data': [c.to_dict() for c in p.items], 'total': p.total,'limit': limit})


# @admin_bp.route('/class-action/<int:cid>', methods=['GET', 'DELETE'])
# @login_required
# @role_required('admin')
# @handle_errors
# def class_action(cid):
#     c = Classes.query.get_or_404(cid)
#     if request.method == 'DELETE':
#         db.session.delete(c);  db.session.commit()
#         return jsonify({'status': 'success'})
#     return jsonify(c.to_dict())


# ══════════════════════════════════════════════
#  SUBJECTS
# ══════════════════════════════════════════════

@admin_bp.route('/manage-subjects', methods=['GET', 'POST'])
@login_required
@role_required('admin')
@handle_errors
def manage_subjects():
    s_name = db.session.execute(text('SELECT subject_name FROM subjects')).scalars().all()
    if request.method == 'POST':
        data = request.get_json()
        sid  = data.get('id')
        name = data.get('subject_name', '').strip()
        if not name:
            return jsonify({'status': 'error', 'message': 'Subject name required'})
        if any(name.lower() == s.lower() for s in s_name):
            return jsonify({'status': 'error', 'message': 'Subject name already exist'})
        if sid:
            s = Subject.query.get(sid)
            if not s: return jsonify({'status': 'error', 'message': 'Not found'})
            s.subject_name = name
        else:
            db.session.add(Subject(subject_name=name))
        db.session.commit()
        return jsonify({'status': 'success'})
    return render_template('admin/manage_subjects.html',active_page='manage_subjects')


@admin_bp.route('/get-subjects')
@login_required
@role_required('admin')
@handle_errors
def get_subjects():
    if request.args.get('all') == '1':
        return jsonify([s.to_dict() for s in Subject.query.all()])
    page  = int(request.args.get('page',  1))
    limit = current_app.config.get('LIMIT_PER_PAGE', 5)
    p = db.paginate(Subject.query, page=page, per_page=limit, error_out=False)
    return jsonify({'data': [s.to_dict() for s in p.items], 'total': p.total,'limit': limit})


# @admin_bp.route('/subject-action/<int:sid>', methods=['GET', 'DELETE'])
# @login_required
# @role_required('admin')
# @handle_errors
# def subject_action(sid):
#     s = Subject.query.get_or_404(sid)
#     if request.method == 'DELETE':
#         db.session.delete(s);  db.session.commit()
#         return jsonify({'status': 'success'})
#     return jsonify(s.to_dict())


# ══════════════════════════════════════════════
#  ASSIGNMENTS
# ══════════════════════════════════════════════

@admin_bp.route('/teacher-assignments', methods=['GET', 'POST'])
@login_required
@role_required('admin')
@handle_errors
def teacher_assignments():
    if request.method == 'POST':
        data = request.get_json()
        aid  = data.get('id')
        tid  = data.get('teacher_id')
        cid  = data.get('class_id')
        sid  = data.get('subject_id')
        if aid:
            a = TeacherAssignment.query.get(aid)
            if not a: return jsonify({'status': 'error', 'message': 'Not found'})
            a.teacher_id = tid;  a.class_id = cid;  a.subject_id = sid
        else:
            if TeacherAssignment.query.filter_by(teacher_id=tid, class_id=cid, subject_id=sid).first():
                return jsonify({'status': 'error', 'message': 'Already assigned'})
            db.session.add(TeacherAssignment(teacher_id=tid, class_id=cid, subject_id=sid))
        db.session.commit()
        return jsonify({'status': 'success'})
    return render_template('admin/assign_teachers.html',active_page='assign_teacher')


# ── GET assignments  (?q=sree  →  ilike search on teacher name) ──
@admin_bp.route('/get-assignments')
@login_required
@role_required('admin')
@handle_errors
def get_assignments():
    if request.args.get('all') == '1':
        return jsonify([a.to_dict() for a in TeacherAssignment.query.all()])

    page  = int(request.args.get('page',  1))
    limit = current_app.config.get('LIMIT_PER_PAGE', 5)
    
    # double-join: assignment → teacher → user
    base = (
        TeacherAssignment.query
        .join(Teacher, TeacherAssignment.teacher_id == Teacher.id)
        .join(User,    Teacher.user_id == User.id)
    )

    p = db.paginate(base, page=page, per_page=limit, error_out=False)
    return jsonify({'data': [a.to_dict() for a in p.items], 'total': p.total,'limit': limit})


@admin_bp.route('/assignment-action/<int:aid>', methods=['GET', 'DELETE'])
@login_required
@role_required('admin')
@handle_errors
def assignment_action(aid):
    a = TeacherAssignment.query.get_or_404(aid)
    if request.method == 'DELETE':
        db.session.delete(a);  db.session.commit()
        return jsonify({'status': 'success'})
    return jsonify(a.to_dict())
