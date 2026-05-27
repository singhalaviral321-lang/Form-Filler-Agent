from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from models.schema import get_db, Application
router = APIRouter()

@router.get("")
async def get_applications(db: Session = Depends(get_db)):
    return db.query(Application).all()

@router.post("")
async def create_application(data: dict, db: Session = Depends(get_db)):
    app = Application(**{k: v for k, v in data.items() 
                        if hasattr(Application, k)})
    db.add(app)
    db.commit()
    db.refresh(app)
    return app

@router.patch("/{app_id}")
async def update_application(app_id: int, data: dict, db: Session = Depends(get_db)):
    app = db.query(Application).filter(Application.id == app_id).first()
    if not app: raise HTTPException(404, "Not found")
    for k, v in data.items():
        if hasattr(app, k): setattr(app, k, v)
    db.commit()
    return app
