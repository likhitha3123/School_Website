from models.db import db   

class TeacherAssignment(db.Model):
    __tablename__ = 'teacher_assignments'

    id = db.Column(db.Integer, primary_key=True)
    teacher_id = db.Column(db.Integer, db.ForeignKey('teachers.id'))
    class_id = db.Column(db.Integer, db.ForeignKey('classes.id'))
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'))

    marks = db.relationship('Marks', backref='assignment')

    def to_dict(self):
        return {
            "id": self.id,
            "teacher_id": self.teacher_id,
            "teacher_name": self.teacher.user.name if self.teacher else "",
            "class_id": self.class_id,
            "class_name": self.classes.class_name if self.class_id else "",
            "subject_id": self.subject_id,
            "subject_name": self.subject.subject_name if self.subject else ""
        }