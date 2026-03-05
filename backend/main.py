from fastapi import FastAPI, HTTPException, Depends, Security
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from sqlalchemy import create_engine, Column, Integer, String
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from passlib.context import CryptContext
from jose import JWTError, jwt
from datetime import datetime, timedelta, date
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig

# =========================
# CONFIG
# =========================

DATABASE_URL = "sqlite:///./restaurant.db"
SECRET_KEY = "your_secret_key"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

conf = ConnectionConfig(
    MAIL_USERNAME="susmita.patil2802@gmail.com",
    MAIL_PASSWORD="wbylapdpthkxydyz",  # Put Gmail App Password
    MAIL_FROM="susmita.patil2802@gmail.com",
    MAIL_PORT=587,
    MAIL_SERVER="smtp.gmail.com",
    MAIL_STARTTLS=True,
    MAIL_SSL_TLS=False,
    USE_CREDENTIALS=True
)

# =========================
# DATABASE
# =========================

engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(bind=engine)

Base = declarative_base()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# =========================
# FASTAPI
# =========================

app = FastAPI()

security = HTTPBearer()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================
# DB DEPENDENCY
# =========================

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# =========================
# MODELS
# =========================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    name = Column(String)
    email = Column(String, unique=True)
    password = Column(String)
    role = Column(String, default="user")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True)
    user_email = Column(String)
    table_number = Column(Integer)
    booking_date = Column(String)
    booking_time = Column(String)
    advance_payment = Column(Integer, default=500)
    payment_status = Column(String, default="Pending")


class Table(Base):
    __tablename__ = "tables"

    id = Column(Integer, primary_key=True)
    table_number = Column(Integer, unique=True)

# =========================
# STARTUP
# =========================

@app.on_event("startup")
def startup():

    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    if db.query(Table).count() == 0:

        for i in range(1, 11):
            db.add(Table(table_number=i))

        db.commit()

    db.close()

# =========================
# SCHEMAS
# =========================

class RegisterUser(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginUser(BaseModel):
    email: EmailStr
    password: str


class BookingCreate(BaseModel):
    table_number: int
    booking_date: str
    booking_time: str

# =========================
# PASSWORD FUNCTIONS
# =========================

def get_password_hash(password):
    return pwd_context.hash(password)


def verify_password(plain, hashed):
    return pwd_context.verify(plain, hashed)

# =========================
# JWT TOKEN
# =========================

def create_access_token(data: dict):

    to_encode = data.copy()

    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode.update({"exp": expire})

    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(credentials: HTTPAuthorizationCredentials = Security(security)):

    token = credentials.credentials

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("sub")

    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# =========================
# AUTH ROUTES
# =========================

@app.post("/register")
def register(user: RegisterUser):

    db = SessionLocal()

    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    new_user = User(
        name=user.name,
        email=user.email,
        password=get_password_hash(user.password),
        role="user"
    )

    db.add(new_user)
    db.commit()
    db.close()

    return {"message": "User Registered Successfully"}


@app.post("/login")
def login(user: LoginUser):

    db = SessionLocal()

    db_user = db.query(User).filter(User.email == user.email).first()

    if not db_user or not verify_password(user.password, db_user.password):
        raise HTTPException(status_code=400, detail="Invalid credentials")

    token = create_access_token({"sub": db_user.email})

    db.close()

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": db_user.role
    }

# =========================
# AVAILABLE TABLES
# =========================

@app.get("/available-tables")
def available_tables(date: str, time: str):

    db = SessionLocal()

    bookings = db.query(Booking).filter(
        Booking.booking_date == date,
        Booking.booking_time == time
    ).all()

    booked_tables = [b.table_number for b in bookings]

    tables = db.query(Table).all()

    available = []

    for table in tables:
        if table.table_number not in booked_tables:
            available.append(table)

    db.close()

    return available

# =========================
# CREATE BOOKING
# =========================

@app.post("/create-booking")
async def create_booking(
    booking: BookingCreate,
    current_user: str = Depends(get_current_user)
):

    db = SessionLocal()

    existing = db.query(Booking).filter(
        Booking.table_number == booking.table_number,
        Booking.booking_date == booking.booking_date,
        Booking.booking_time == booking.booking_time
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Table already booked")

    new_booking = Booking(
        user_email=current_user,
        table_number=booking.table_number,
        booking_date=booking.booking_date,
        booking_time=booking.booking_time
    )

    db.add(new_booking)
    db.commit()
    db.refresh(new_booking)

    try:

        message = MessageSchema(
            subject="Restaurant Booking Confirmation 🍽️",
            recipients=[current_user],
            body=f"""
Your table booking is confirmed!

Table Number: {booking.table_number}
Date: {booking.booking_date}
Time: {booking.booking_time}

Advance Payment: ₹500
Status: {new_booking.payment_status}
""",
            subtype="plain"
        )

        fm = FastMail(conf)

        print("Sending email to:", current_user)

        await fm.send_message(message)

    except Exception as e:
        print("Email error:", e)

    db.close()

    return {
        "message": "Booking Successful",
        "booking_id": new_booking.id,
        "advance_payment_required": 500
    }

# =========================
# PAYMENT
# =========================

@app.put("/confirm-payment/{booking_id}")
def confirm_payment(booking_id: int):

    db = SessionLocal()

    booking = db.query(Booking).filter(Booking.id == booking_id).first()

    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    booking.payment_status = "Paid"

    db.commit()
    db.close()

    return {"message": "Payment successful"}

# =========================
# MY BOOKINGS
# =========================

@app.get("/my-bookings")
def my_bookings(current_user: str = Depends(get_current_user)):

    db = SessionLocal()

    bookings = db.query(Booking).filter(
        Booking.user_email == current_user
    ).all()

    db.close()

    return bookings

# =========================
# DASHBOARD
# =========================

@app.get("/dashboard-stats")
def dashboard_stats(selected_date: str = None):

    db = SessionLocal()

    if not selected_date:
        selected_date = str(date.today())

    total_users = db.query(User).count()
    total_bookings = db.query(Booking).count()
    total_tables = db.query(Table).count()

    bookings = db.query(Booking).filter(
        Booking.booking_date == selected_date
    ).all()

    booked_tables = set([b.table_number for b in bookings])

    available_tables = total_tables - len(booked_tables)

    db.close()

    return {
        "total_users": total_users,
        "total_bookings": total_bookings,
        "available_tables": available_tables
    }

# =========================
# TABLE STATUS
# =========================

@app.get("/table-status")
def table_status(db: Session = Depends(get_db)):

    tables = list(range(1, 11))

    booked = db.query(Booking.table_number).all()

    booked_tables = [b[0] for b in booked]

    result = []

    for table in tables:

        status = "booked" if table in booked_tables else "available"

        result.append({
            "table_number": table,
            "status": status
        })

    return result

# =========================
# CANCEL BOOKING
# =========================

@app.delete("/cancel-booking/{booking_id}")
def cancel_booking(booking_id: int):

    db = SessionLocal()

    booking = db.query(Booking).filter(Booking.id == booking_id).first()

    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    db.delete(booking)
    db.commit()
    db.close()

    return {"message": "Booking cancelled successfully"}

# =========================
# TEST EMAIL
# =========================

@app.get("/test-email")
async def test_email():

    message = MessageSchema(
        subject="Test Email",
        recipients=["susmita.patil2802@gmail.com"],
        body="Email working successfully 🎉",
        subtype="plain"
    )

    fm = FastMail(conf)

    await fm.send_message(message)

    return {"message": "Test email sent"}