from models.db import db   

class Subject(db.Model):
    __tablename__ = 'subjects'

    id = db.Column(db.Integer, primary_key=True)
    subject_name = db.Column(db.String(100))

    assignments = db.relationship('TeacherAssignment', backref='subject')
    marks = db.relationship('Marks', backref='subject')

    def to_dict(self):
        return {
            "id": self.id,
            "subject_name": self.subject_name
        }