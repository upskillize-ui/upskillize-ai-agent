# agent.py
"""
🚀 MAIN AGENT - The web server that connects everything

This is the file you run to start your agent.
It creates a web server that your website can talk to.
"""

from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uvicorn
import os
from dotenv import load_dotenv
import time
import secrets

# Import our components
from resource_manager import ResourceManager
from mcq_generator import MCQGenerator
from evaluator import EvaluatorAgent

# Load environment variables
load_dotenv()

# ============================================
# STEP 1: Define what data we expect
# ============================================

class MCQRequest(BaseModel):
    """
    When someone asks for MCQs, they must send:
    - topic: What subject (e.g., "calculus")
    - count: How many questions (default 5)
    - difficulty: easy/medium/hard (default medium)
    - student_id: Who is asking (optional)
    """
    topic: str
    count: int = 5
    difficulty: str = "medium"
    student_id: Optional[str] = None

class AnswerSubmission(BaseModel):
    """
    When student submits answers, they send:
    - test_id: Which test they're answering
    - student_id: Who they are
    - answers: List of their choices
    - time_taken: How long they took
    """
    test_id: str
    student_id: str
    answers: List[Dict[str, Any]]
    time_taken: int

# ============================================
# STEP 2: Create the FastAPI app
# ============================================

app = FastAPI(
    title="Your Learning Platform AI Agent",
    description="Generates MCQs from your website content",
    version="1.0.0"
)

# Allow your website to talk to this agent
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  # Your React dev server
        "https://yourplatform.com",  # Your live website
        "http://yourplatform.com"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================
# STEP 3: Initialize our components
# ============================================

print("\n" + "="*50)
print("🚀 Starting Your AI Agent")
print("="*50)

resource_manager = ResourceManager()
mcq_generator = MCQGenerator()
evaluator = EvaluatorAgent()

# Store tests temporarily (in production, use a database)
test_storage = {}

# Get secret key from .env
SECRET_KEY = os.getenv("AGENT_SECRET_KEY", "dev-key-change-this")

print("✅ All components loaded successfully!")
print("="*50 + "\n")

# ============================================
# STEP 4: Create API Endpoints
# ============================================

@app.get("/")
async def root():
    """Homepage - shows what the agent can do"""
    return {
        "message": "🤖 Your AI Learning Agent is running!",
        "version": "1.0.0",
        "features": [
            "Generate MCQs from your website content",
            "Evaluate student answers",
            "Track student progress"
        ],
        "endpoints": {
            "POST /api/generate-mcq": "Create new questions",
            "POST /api/submit-answers": "Check answers and get feedback",
            "GET /api/health": "Check if agent is working"
        }
    }

@app.get("/api/health")
async def health_check():
    """Check if agent is alive"""
    return {
        "status": "healthy",
        "timestamp": time.time(),
        "components": {
            "resource_manager": "ready",
            "mcq_generator": "ready" if not mcq_generator.use_mock else "mock mode",
            "evaluator": "ready"
        }
    }
@app.post("/api/generate-mcq")
async def generate_mcq(
    request: MCQRequest,
    authorization: Optional[str] = Header(None)
):
    """
    🎯 MAIN ENDPOINT: Generate MCQs from your content
    """
    
    # Simple auth check - properly indented
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
        
    # Check if it's Bearer token or just the key
    if authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "")
    else:
        token = authorization  # Just the key without Bearer

    if token != SECRET_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")
    



    
    try:
        print(f"\n📝 Generating MCQs for topic: {request.topic}")
        
        # Step 1: Get resources from your website
        resources = await resource_manager.get_resources_for_topic(request.topic)
        
        # Step 2: Generate questions using Claude
        questions = await mcq_generator.generate_mcqs(
            resources=resources,
            topic=request.topic,
            count=request.count,
            difficulty=request.difficulty
        )
        
        # Step 3: Create a test ID and store it
        test_id = f"test_{int(time.time())}_{secrets.token_hex(4)}"
        test_storage[test_id] = {
            "questions": questions,
            "topic": request.topic,
            "created_at": time.time()
        }
        
        print(f"✅ Generated {len(questions)} questions")
        print(f"📋 Test ID: {test_id}")
        
        return {
            "success": True,
            "test_id": test_id,
            "questions": questions,
            "count": len(questions),
            "topic": request.topic
        }
        
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/submit-answers")
async def submit_answers(
    submission: AnswerSubmission,
    authorization: Optional[str] = Header(None)
):
    """
    ✅ MAIN ENDPOINT: Submit and evaluate answers
    """
    
    # Same flexible auth check
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
        
    if authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "")
    else:
        token = authorization

    if token != SECRET_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    
    try:
        # Check if test exists
        if submission.test_id not in test_storage:
            raise HTTPException(status_code=404, detail="Test not found")
        
        test = test_storage[submission.test_id]
        
        # Evaluate answers
        evaluation = evaluator.evaluate_answers(
            questions=test["questions"],
            student_answers=submission.answers,
            student_id=submission.student_id,
            time_taken=submission.time_taken
        )
        
        print(f"✅ Evaluated {submission.student_id}'s answers - Score: {evaluation['score']}%")
        
        return {
            "success": True,
            **evaluation
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ============================================
# STEP 5: Run the server
# ============================================

if __name__ == "__main__":
    print("\n" + "="*50)
    print("🌐 Starting web server...")
    print("="*50)
    print("\nYour agent will be available at:")
    print("📍 http://localhost:8000")
    print("📚 API Documentation: http://localhost:8000/docs")
    print("\nPress Ctrl+C to stop\n")
    
    uvicorn.run(app, host="0.0.0.0", port=8000)