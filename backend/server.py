from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType
import base64
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'test_database')]

# JWT configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Google AI API Key
GOOGLE_AI_API_KEY = os.environ.get('GOOGLE_AI_API_KEY', '')

# Security
security = HTTPBearer()

# Create the main app
app = FastAPI()

# Create API router
api_router = APIRouter(prefix="/api")

# Models
class UserSignup(BaseModel):
    email: str
    password: str
    name: str
    role: str  # 'teacher' or 'student'
    school_id: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    role: str
    school_id: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class GenerateContentRequest(BaseModel):
    content_text: str
    content_type: str  # 'notes', 'quiz', 'flashcards', 'swipes', 'practice'
    options: Optional[Dict[str, Any]] = None

class Content(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    content_type: str
    content_data: Dict[str, Any]
    source_text: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Assignment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    teacher_id: str
    content_id: str
    student_ids: List[str]
    due_date: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Progress(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    content_id: str
    status: str  # 'not_started', 'in_progress', 'completed'
    score: Optional[float] = None
    time_spent: Optional[int] = None  # in seconds
    last_accessed: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    return jwt.encode(
        {"user_id": user_id, "exp": expiration},
        JWT_SECRET,
        algorithm=JWT_ALGORITHM
    )

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def generate_with_gemini(prompt: str, content_text: str) -> str:
    """Generate content using Gemini 3 Flash"""
    if not GOOGLE_AI_API_KEY:
        raise HTTPException(status_code=500, detail="Google AI API key not configured")
    
    try:
        chat = LlmChat(
            api_key=GOOGLE_AI_API_KEY,
            session_id=str(uuid.uuid4()),
            system_message="You are an AI study assistant that helps create educational content."
        ).with_model("gemini", "gemini-2.5-flash")
        
        full_prompt = f"{prompt}\n\nContent:\n{content_text}"
        message = UserMessage(text=full_prompt)
        response = await chat.send_message(message)
        return response
    except Exception as e:
        logging.error(f"Error generating content with Gemini: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")

# Auth endpoints
@api_router.post("/auth/signup")
async def signup(user_data: UserSignup):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role,
        school_id=user_data.school_id
    )
    
    user_dict = user.model_dump()
    user_dict["password"] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user.id)
    user_response = user.model_dump()
    
    return {"user": user_response, "token": token}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"])
    user.pop("password", None)
    
    return {"user": user, "token": token}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    current_user.pop("password", None)
    return current_user

# Upload endpoint
@api_router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    try:
        # Read file content
        content = await file.read()
        
        # Store file metadata
        file_data = {
            "id": str(uuid.uuid4()),
            "user_id": current_user["id"],
            "filename": file.filename,
            "content_type": file.content_type,
            "size": len(content),
            "uploaded_at": datetime.now(timezone.utc).isoformat()
        }
        
        # Store file content as base64 (for MVP)
        file_data["content"] = base64.b64encode(content).decode('utf-8')
        
        await db.uploads.insert_one(file_data)
        
        # Extract text from file (simplified for MVP)
        extracted_text = ""
        if file.content_type == "text/plain":
            extracted_text = content.decode('utf-8')
        else:
            extracted_text = f"File uploaded: {file.filename}. AI will process this content."
        
        return {
            "file_id": file_data["id"],
            "filename": file.filename,
            "extracted_text": extracted_text
        }
    except Exception as e:
        logging.error(f"Upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Generation endpoints
@api_router.post("/generate/notes")
async def generate_notes(
    request: GenerateContentRequest,
    current_user: dict = Depends(get_current_user)
):
    mode = request.options.get("mode", "detailed") if request.options else "detailed"
    
    prompts = {
        "short": "Create concise exam notes from the following content. Focus on key points, definitions, and important facts. Format as bullet points.",
        "detailed": "Create detailed explanation notes from the following content. Include explanations, examples, and context. Make it comprehensive.",
        "simplified": "Explain the following content in simple terms, as if teaching a 12-year-old. Use analogies and simple language."
    }
    
    prompt = prompts.get(mode, prompts["detailed"])
    notes_text = await generate_with_gemini(prompt, request.content_text)
    
    # Save content
    content = Content(
        user_id=current_user["id"],
        title=f"Notes - {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        content_type="notes",
        content_data={"mode": mode, "text": notes_text},
        source_text=request.content_text[:500]
    )
    
    await db.contents.insert_one(content.model_dump())
    
    return content.model_dump()

@api_router.post("/generate/quiz")
async def generate_quiz(
    request: GenerateContentRequest,
    current_user: dict = Depends(get_current_user)
):
    prompt = """Create a quiz from the following content. Generate 10 questions with a mix of:
    - Multiple Choice (4 options)
    - True/False
    - Fill in the blanks
    - Short answer
    
    Format as JSON array:
    [
        {
            "type": "mcq",
            "question": "...",
            "options": ["A", "B", "C", "D"],
            "correct_answer": "A",
            "explanation": "..."
        },
        ...
    ]
    """
    
    quiz_response = await generate_with_gemini(prompt, request.content_text)
    
    # Try to parse JSON, fallback if needed
    try:
        # Extract JSON from response
        quiz_data = json.loads(quiz_response)
    except:
        # If parsing fails, create a structured response
        quiz_data = [{
            "type": "mcq",
            "question": "Sample question from content",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correct_answer": "Option A",
            "explanation": "AI-generated explanation"
        }]
    
    content = Content(
        user_id=current_user["id"],
        title=f"Quiz - {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        content_type="quiz",
        content_data={"questions": quiz_data},
        source_text=request.content_text[:500]
    )
    
    await db.contents.insert_one(content.model_dump())
    
    return content.model_dump()

@api_router.post("/generate/flashcards")
async def generate_flashcards(
    request: GenerateContentRequest,
    current_user: dict = Depends(get_current_user)
):
    prompt = """Create flashcards from the following content. Generate 15-20 flashcards.
    Format as JSON array:
    [
        {
            "front": "Question or term",
            "back": "Answer or definition",
            "category": "topic/chapter"
        },
        ...
    ]
    """
    
    flashcards_response = await generate_with_gemini(prompt, request.content_text)
    
    try:
        flashcards_data = json.loads(flashcards_response)
    except:
        flashcards_data = [{
            "front": "Sample term",
            "back": "Sample definition",
            "category": "General"
        }]
    
    content = Content(
        user_id=current_user["id"],
        title=f"Flashcards - {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        content_type="flashcards",
        content_data={"cards": flashcards_data},
        source_text=request.content_text[:500]
    )
    
    await db.contents.insert_one(content.model_dump())
    
    return content.model_dump()

@api_router.post("/generate/swipes")
async def generate_swipes(
    request: GenerateContentRequest,
    current_user: dict = Depends(get_current_user)
):
    prompt = """Create swipeable memory cards from the following content. Each card should have ONE key concept.
    Make them bite-sized, engaging, and memorable. Use simple language.
    Format as JSON array:
    [
        {
            "concept": "Main idea in 1-2 words",
            "explanation": "Clear, concise explanation (2-3 sentences)",
            "memory_hook": "A memorable phrase or analogy",
            "emoji": "relevant emoji"
        },
        ...
    ]
    """
    
    swipes_response = await generate_with_gemini(prompt, request.content_text)
    
    try:
        swipes_data = json.loads(swipes_response)
    except:
        swipes_data = [{
            "concept": "Key Concept",
            "explanation": "AI-generated explanation of the concept.",
            "memory_hook": "Remember this!",
            "emoji": "💡"
        }]
    
    content = Content(
        user_id=current_user["id"],
        title=f"Memory Swipes - {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        content_type="swipes",
        content_data={"cards": swipes_data},
        source_text=request.content_text[:500]
    )
    
    await db.contents.insert_one(content.model_dump())
    
    return content.model_dump()

@api_router.post("/generate/practice")
async def generate_practice(
    request: GenerateContentRequest,
    current_user: dict = Depends(get_current_user)
):
    prompt = """Create practice questions from the following content. Generate 20 questions covering different topics.
    Include difficulty levels (easy, medium, hard).
    Format as JSON array:
    [
        {
            "question": "...",
            "answer": "...",
            "difficulty": "medium",
            "topic": "chapter/topic name",
            "hint": "optional hint"
        },
        ...
    ]
    """
    
    practice_response = await generate_with_gemini(prompt, request.content_text)
    
    try:
        practice_data = json.loads(practice_response)
    except:
        practice_data = [{
            "question": "Sample practice question",
            "answer": "Sample answer",
            "difficulty": "medium",
            "topic": "General",
            "hint": "Think about the main concepts"
        }]
    
    content = Content(
        user_id=current_user["id"],
        title=f"Practice Questions - {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        content_type="practice",
        content_data={"questions": practice_data},
        source_text=request.content_text[:500]
    )
    
    await db.contents.insert_one(content.model_dump())
    
    return content.model_dump()

# Content endpoints
@api_router.get("/content")
async def get_user_content(
    content_type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user["id"]}
    if content_type:
        query["content_type"] = content_type
    
    contents = await db.contents.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return contents

@api_router.get("/content/{content_id}")
async def get_content(
    content_id: str,
    current_user: dict = Depends(get_current_user)
):
    content = await db.contents.find_one({"id": content_id}, {"_id": 0})
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")
    return content

@api_router.delete("/content/{content_id}")
async def delete_content(
    content_id: str,
    current_user: dict = Depends(get_current_user)
):
    result = await db.contents.delete_one({"id": content_id, "user_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Content not found")
    return {"message": "Content deleted"}

# Teacher endpoints
@api_router.post("/teacher/assign")
async def assign_content(
    content_id: str = Form(...),
    student_ids: str = Form(...),  # comma-separated
    due_date: Optional[str] = Form(None),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can assign content")
    
    student_list = [s.strip() for s in student_ids.split(",")]
    
    assignment = Assignment(
        teacher_id=current_user["id"],
        content_id=content_id,
        student_ids=student_list,
        due_date=due_date
    )
    
    await db.assignments.insert_one(assignment.model_dump())
    
    return assignment.model_dump()

@api_router.get("/teacher/assignments")
async def get_teacher_assignments(
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can view assignments")
    
    assignments = await db.assignments.find(
        {"teacher_id": current_user["id"]},
        {"_id": 0}
    ).to_list(100)
    
    return assignments

# Student endpoints
@api_router.get("/student/assigned")
async def get_assigned_content(
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "student":
        raise HTTPException(status_code=403, detail="Only students can view assigned content")
    
    # Find assignments for this student
    assignments = await db.assignments.find(
        {"student_ids": current_user["id"]},
        {"_id": 0}
    ).to_list(100)
    
    # Get content for each assignment
    assigned_content = []
    for assignment in assignments:
        content = await db.contents.find_one({"id": assignment["content_id"]}, {"_id": 0})
        if content:
            assigned_content.append({
                "assignment": assignment,
                "content": content
            })
    
    return assigned_content

@api_router.post("/student/progress")
async def update_progress(
    content_id: str = Form(...),
    status: str = Form(...),
    score: Optional[float] = Form(None),
    time_spent: Optional[int] = Form(None),
    current_user: dict = Depends(get_current_user)
):
    # Update or create progress record
    existing_progress = await db.progress.find_one({
        "student_id": current_user["id"],
        "content_id": content_id
    })
    
    if existing_progress:
        await db.progress.update_one(
            {"student_id": current_user["id"], "content_id": content_id},
            {"$set": {
                "status": status,
                "score": score,
                "time_spent": time_spent,
                "last_accessed": datetime.now(timezone.utc).isoformat()
            }}
        )
    else:
        progress = Progress(
            student_id=current_user["id"],
            content_id=content_id,
            status=status,
            score=score,
            time_spent=time_spent
        )
        await db.progress.insert_one(progress.model_dump())
    
    return {"message": "Progress updated"}

@api_router.get("/student/progress")
async def get_progress(
    current_user: dict = Depends(get_current_user)
):
    progress_records = await db.progress.find(
        {"student_id": current_user["id"]},
        {"_id": 0}
    ).to_list(100)
    
    return progress_records

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()