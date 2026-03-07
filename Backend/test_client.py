# test_client.py
"""
🧪 TEST CLIENT - Tests your agent locally

Run this to make sure everything is working before connecting to your website
"""
import os
from dotenv import load_dotenv
import httpx
import asyncio
import json

load_dotenv()

# Your agent's address
AGENT_URL = "http://localhost:8000"
SECRET_KEY = os.getenv("AGENT_SECRET_KEY", "my-upskillize-secret-agent-2026")  # Must match .env

async def test_agent():
    """Test all endpoints of your agent"""
    
    print("="*60)
    print("🧪 Testing Your AI Agent")
    print("="*60)
    
    async with httpx.AsyncClient() as client:
        
        # Test 1: Health check
        print("\n🔍 Test 1: Health Check")
        response = await client.get(f"{AGENT_URL}/api/health")
        print(f"   Status: {response.status_code}")
        print(f"   Response: {response.json()}")
        
        # Test 2: Generate MCQs
        print("\n🔍 Test 2: Generate MCQs")
        response = await client.post(
            f"{AGENT_URL}/api/generate-mcq",
            headers={"Authorization": f"Bearer {SECRET_KEY}"},
            json={
                "topic": "python programming",
                "count": 3,
                "difficulty": "easy",
                "student_id": "test_student"
            }
        )
        
        if response.status_code == 200:
            data = response.json()
            print(f"   ✅ Generated {data['count']} questions")
            print(f"   📋 Test ID: {data['test_id']}")
            
            # Show first question
            if data['questions']:
                q = data['questions'][0]
                print(f"\n   Sample Question:")
                print(f"   Q: {q['question']}")
                print(f"   Options: {', '.join(q['options'])}")
            
            # Save test ID for next test
            test_id = data['test_id']
            questions = data['questions']
            
            # Test 3: Submit answers
            print("\n🔍 Test 3: Submit Answers")
            
            # Simulate student answers (all correct)
            answers = []
            for q in questions:
                answers.append({
                    "selected_option": q['correct_answer'],
                    "time_spent": 30
                })
            
            response = await client.post(
                f"{AGENT_URL}/api/submit-answers",
                headers={"Authorization": f"Bearer {SECRET_KEY}"},
                json={
                    "test_id": test_id,
                    "student_id": "test_student",
                    "answers": answers,
                    "time_taken": len(answers) * 30
                }
            )
            
            if response.status_code == 200:
                result = response.json()
                print(f"   ✅ Score: {result['score']}%")
                print(f"   ✅ Correct: {result['correct_count']}/{result['total_questions']}")
                print(f"\n   Feedback: {result['feedback'][:200]}...")
            else:
                print(f"   ❌ Failed: {response.status_code}")
        else:
            print(f"   ❌ Failed: {response.status_code}")
            print(f"   Error: {response.text}")

if __name__ == "__main__":
    asyncio.run(test_agent())