from models.db import db   

class Teacher(db.Model):
    __tablename__ = 'teachers'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    phone = db.Column(db.String(20))
    qualification = db.Column(db.String(100))
    experience = db.Column(db.Integer)
    photo = db.Column(db.String(200), nullable=True)
    address = db.Column(db.Text)

    assignments = db.relationship('TeacherAssignment', backref='teacher')

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "name": self.user.name if self.user else "",
            "email": self.user.email if self.user else "",
            "phone": self.phone,
            "qualification": self.qualification,
            "experience": self.experience,
            "address": self.address,
            "photo":self.photo
        }