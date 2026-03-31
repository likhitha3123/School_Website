from models.db import db   

class Classes(db.Model):
    __tablename__ = 'classes'

    id = db.Column(db.Integer, primary_key=True)
    class_name = db.Column(db.String(50))

    students = db.relationship('Student', backref='classes')
    assignments = db.relationship('TeacherAssignment', backref='classes')

    def to_dict(self):
        return {
            "id": self.id,
            "class_name": self.class_name
        }