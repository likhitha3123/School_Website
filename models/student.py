from models.db import db   

class Student(db.Model):
    __tablename__ = 'students'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    class_id = db.Column(db.Integer, db.ForeignKey('classes.id'))
    age = db.Column(db.Integer)
    gender = db.Column(db.String(10))
    parent_name = db.Column(db.String(100))
    parent_phone = db.Column(db.String(20))
    address = db.Column(db.Text)

    marks = db.relationship('Marks', backref='student')

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "name": self.user.name if self.user else "",
            "class_id": self.class_id,
            "class_name": self.classes.class_name if self.class_id else "",
            "email": self.user.email if self.user else "",
            "age": self.age,
            "gender": self.gender,
            "parent_name": self.parent_name,
            "parent_phone": self.parent_phone,
            "address": self.address
        }