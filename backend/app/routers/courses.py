from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import select
from ..database import get_db
from ..models import User, Course, CourseEnrollment
from ..schemas import CourseIn
from ..deps import current_user, require_teacher, require_student

router = APIRouter(prefix="/api/courses", tags=["courses"])


def course_dict(c: Course, enrolled_ids: set[int] | None = None):
    return {
        "id": c.id,
        "code": c.code,
        "title": c.title,
        "description": c.description,
        "semester": c.semester,
        "teacher_id": c.teacher_id,
        "teacher_name": c.teacher_name,
        "enrollment_count": len(c.enrollments),
        "enrolled": (c.id in enrolled_ids) if enrolled_ids is not None else False,
        "created_at": c.created_at.isoformat(),
    }


@router.get("")
def list_courses(u: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Course).order_by(Course.created_at.desc())).all()
    enrolled_ids = None
    if u.role == "student":
        enrolls = db.scalars(select(CourseEnrollment).where(CourseEnrollment.student_id == u.id)).all()
        enrolled_ids = {e.course_id for e in enrolls}
    return [course_dict(c, enrolled_ids) for c in rows]


@router.post("")
def create_course(data: CourseIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    c = Course(
        code=data.code.strip().upper(),
        title=data.title.strip(),
        description=data.description.strip(),
        semester=data.semester.strip(),
        teacher_id=u.id,
        teacher_name=u.name,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return course_dict(c)


@router.delete("/{cid}")
def delete_course(cid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_teacher(u)
    c = db.get(Course, cid)
    if not c:
        raise HTTPException(404, "Course not found")
    if u.role != "admin" and c.teacher_id != u.id:
        raise HTTPException(403, "You can only delete your own courses")
    db.delete(c)
    db.commit()
    return {"message": "Course deleted"}


@router.post("/{cid}/enroll")
def enroll_course(cid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_student(u)
    c = db.get(Course, cid)
    if not c:
        raise HTTPException(404, "Course not found")
    existing = db.scalar(
        select(CourseEnrollment).where(CourseEnrollment.course_id == cid, CourseEnrollment.student_id == u.id)
    )
    if existing:
        raise HTTPException(409, "Already enrolled in this course")
    e = CourseEnrollment(course_id=cid, student_id=u.id)
    db.add(e)
    db.commit()
    return {"message": "Enrolled successfully", "course_id": cid}


@router.delete("/{cid}/enroll")
def unenroll_course(cid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    require_student(u)
    e = db.scalar(
        select(CourseEnrollment).where(CourseEnrollment.course_id == cid, CourseEnrollment.student_id == u.id)
    )
    if not e:
        raise HTTPException(404, "Enrollment not found")
    db.delete(e)
    db.commit()
    return {"message": "Unenrolled successfully", "course_id": cid}
