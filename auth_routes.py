import os, hashlib, hmac, base64, json, time
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Header
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from database import get_db, User

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
SECRET = os.getenv("PAPER_MILL_SECRET", "CHANGE_THIS_SECRET_BEFORE_DEPLOYMENT")
TOKEN_SECONDS = 60 * 60 * 8

def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode().rstrip("=")
def _hash(password: str, salt: bytes = None):
    salt = salt or os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310000)
    return _b64(salt) + "$" + _b64(digest)
def _verify(password, encoded):
    try:
        salt_s, digest_s = encoded.split("$", 1)
        salt = base64.urlsafe_b64decode(salt_s + "=" * (-len(salt_s) % 4))
        return hmac.compare_digest(_hash(password, salt).split("$",1)[1], digest_s)
    except Exception:
        return False
def _token(user):
    payload = {"sub": str(user.id), "role": user.role, "exp": int(time.time()) + TOKEN_SECONDS}
    body = _b64(json.dumps(payload, separators=(",", ":")).encode())
    sig = _b64(hmac.new(SECRET.encode(), body.encode(), hashlib.sha256).digest())
    return body + "." + sig

def current_user(authorization: str = Header(default=""), db: Session = Depends(get_db)):
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Please log in")
    try:
        body, signature = authorization[7:].split(".", 1)
        expected = _b64(hmac.new(SECRET.encode(), body.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(signature, expected): raise ValueError()
        payload = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
        if int(payload["exp"]) < int(time.time()): raise ValueError()
        user = db.query(User).filter(User.id == int(payload["sub"]), User.is_active == True).first()
        if not user: raise ValueError()
        return user
    except Exception:
        raise HTTPException(status_code=401, detail="Session is invalid or expired")

def admin_user(user: User = Depends(current_user)):
    if user.role != "admin": raise HTTPException(status_code=403, detail="Administrator access required")
    return user

class SignupInput(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
class LoginInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

def _public(user):
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role}

@router.post("/signup")
def signup(payload: SignupInput, db: Session = Depends(get_db)):
    email = str(payload.email).lower().strip()
    if db.query(User).filter(User.email == email).first(): raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = User(name=payload.name.strip(), email=email, password_hash=_hash(payload.password), role="user")
    db.add(user); db.commit(); db.refresh(user)
    return {"access_token": _token(user), "token_type": "bearer", "user": _public(user)}

@router.post("/login")
def login(payload: LoginInput, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == str(payload.email).lower().strip()).first()
    if not user or not _verify(payload.password, user.password_hash) or not user.is_active:
        raise HTTPException(status_code=401, detail="Email or password is incorrect")
    return {"access_token": _token(user), "token_type": "bearer", "user": _public(user)}

@router.get("/me")
def me(user: User = Depends(current_user)):
    return _public(user)

@router.get("/users")
def users(db: Session = Depends(get_db), admin: User = Depends(admin_user)):
    return [{"id":u.id,"name":u.name,"email":u.email,"role":u.role,"is_active":u.is_active,"created_at":u.created_at.isoformat() if u.created_at else None} for u in db.query(User).order_by(User.id.desc()).all()]
