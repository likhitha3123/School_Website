from models.db import db   

class Marks(db.Model):
    __tablename__ = 'marks'

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'))
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'))
    teacher_assignment_id = db.Column(db.Integer, db.ForeignKey('teacher_assignments.id'))
    marks = db.Column(db.Integer)

    def to_dict(self):
        return {
            "id": self.id,
            "student_id": self.student_id,
            "student_name": self.student.user.name if self.student else "",
            "subject_id": self.subject_id,
            "subject_name": self.subject.subject_name if self.subject else "",
            "marks": self.marks,
            "assignment_id": self.teacher_assignment_id,
            "class_name": self.assignment.classes.class_name if self.assignment else "",
            "teacher_name": self.assignment.teacher.user.name if self.assignment else ""
        }