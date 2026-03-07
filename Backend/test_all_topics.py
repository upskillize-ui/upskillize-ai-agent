"""
📚 Complete Topic Testing Suite for Upskillize AI Agent
Tests multiple topics from Banking, Finance, Product Management, and more
"""

import httpx
import asyncio
from dotenv import load_dotenv
import os
import json
from datetime import datetime
import time

load_dotenv()

SECRET_KEY = os.getenv("AGENT_SECRET_KEY")
AGENT_URL = "http://localhost:8000"

# Color codes for nice output
class Colors:
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    MAGENTA = '\033[95m'
    CYAN = '\033[96m'
    RED = '\033[91m'
    END = '\033[0m'
    BOLD = '\033[1m'

# Topics from Upskillize website
TOPIC_CATEGORIES = {
    "🏦 Banking & Finance": [
        "banking fundamentals",
        "retail banking", 
        "corporate banking",
        "credit analysis",
        "risk management",
        "trade finance",
        "financial instruments",
        "portfolio management",
        "investment banking",
        "financial markets"
    ],
    
    "📊 Financial Management": [
        "financial modeling",
        "valuation methods",
        "budgeting",
        "forecasting",
        "investment analysis",
        "financial planning",
        "capital budgeting",
        "working capital management",
        "financial ratios",
        "cash flow analysis"
    ],
    
    "🚀 Product Leadership": [
        "product strategy",
        "product roadmap",
        "go-to-market strategy",
        "agile methodology",
        "scrum framework",
        "stakeholder management",
        "product lifecycle",
        "market research",
        "product metrics",
        "user experience"
    ],
    
    "💻 Technical Topics": [
        "python programming",
        "data science",
        "machine learning",
        "artificial intelligence",
        "cloud computing",
        "database management",
        "web development",
        "cybersecurity",
        "blockchain",
        "devops"
    ],
    
    "📈 Business & Management": [
        "business strategy",
        "leadership skills",
        "project management",
        "operations management",
        "supply chain",
        "marketing strategy",
        "sales management",
        "human resources",
        "organizational behavior",
        "business analytics"
    ]
}

async def test_topic_generation(topic: str, difficulty: str = "medium", count: int = 2):
    """
    Test question generation for a single topic
    """
    async with httpx.AsyncClient(timeout=30.0) as client:
        start_time = time.time()
        
        try:
            response = await client.post(
                f"{AGENT_URL}/api/generate-mcq",
                headers={"Authorization": f"Bearer {SECRET_KEY}"},
                json={
                    "topic": topic,
                    "count": count,
                    "difficulty": difficulty,
                    "student_id": "test_user"
                }
            )
            
            elapsed = time.time() - start_time
            
            if response.status_code == 200:
                data = response.json()
                return {
                    "success": True,
                    "topic": topic,
                    "questions": data.get("questions", []),
                    "test_id": data.get("test_id"),
                    "time": round(elapsed, 2)
                }
            else:
                return {
                    "success": False,
                    "topic": topic,
                    "error": f"HTTP {response.status_code}: {response.text}",
                    "time": round(elapsed, 2)
                }
                
        except Exception as e:
            return {
                "success": False,
                "topic": topic,
                "error": str(e),
                "time": round(time.time() - start_time, 2)
            }

def print_question_preview(questions, max_preview=1):
    """
    Print a preview of generated questions
    """
    if not questions:
        return
    
    for i, q in enumerate(questions[:max_preview], 1):
        print(f"{Colors.CYAN}      Q{i}: {q.get('question', 'N/A')}{Colors.END}")
        print(f"      Options: {', '.join(q.get('options', ['N/A'])[:2])}...")
        print(f"      Correct: {q.get('correct_answer', 'N/A')}")
        if i < max_preview:
            print()

async def test_category(category_name: str, topics: list, difficulty: str = "medium"):
    """
    Test all topics in a category
    """
    print(f"\n{Colors.BOLD}{Colors.BLUE}{'='*60}{Colors.END}")
    print(f"{Colors.BOLD}{Colors.BLUE}📚 Testing Category: {category_name}{Colors.END}")
    print(f"{Colors.BOLD}{Colors.BLUE}{'='*60}{Colors.END}")
    
    results = {
        "success": 0,
        "failed": 0,
        "total_questions": 0,
        "details": []
    }
    
    for topic in topics:
        print(f"\n{Colors.YELLOW}▶ Testing: '{topic}'{Colors.END}")
        
        result = await test_topic_generation(topic, difficulty)
        
        if result["success"]:
            results["success"] += 1
            questions = result.get("questions", [])
            results["total_questions"] += len(questions)
            
            print(f"{Colors.GREEN}   ✅ SUCCESS in {result['time']}s{Colors.END}")
            print(f"   📋 Test ID: {result.get('test_id', 'N/A')}")
            print(f"   📊 Generated {len(questions)} questions")
            
            if questions:
                print_question_preview(questions)
            
            results["details"].append({
                "topic": topic,
                "status": "success",
                "questions_count": len(questions),
                "test_id": result.get("test_id"),
                "time": result["time"]
            })
        else:
            results["failed"] += 1
            print(f"{Colors.RED}   ❌ FAILED in {result['time']}s{Colors.END}")
            print(f"   Error: {result.get('error', 'Unknown error')}")
            
            results["details"].append({
                "topic": topic,
                "status": "failed",
                "error": result.get("error"),
                "time": result["time"]
            })
    
    return results

async def test_difficulty_levels():
    """
    Test different difficulty levels with a sample topic
    """
    print(f"\n{Colors.BOLD}{Colors.MAGENTA}{'='*60}{Colors.END}")
    print(f"{Colors.BOLD}{Colors.MAGENTA}🎯 Testing Difficulty Levels{Colors.END}")
    print(f"{Colors.BOLD}{Colors.MAGENTA}{'='*60}{Colors.END}")
    
    test_topic = "banking fundamentals"
    difficulties = ["easy", "medium", "hard"]
    
    for difficulty in difficulties:
        print(f"\n{Colors.CYAN}📊 Difficulty: {difficulty.upper()}{Colors.END}")
        result = await test_topic_generation(test_topic, difficulty, count=2)
        
        if result["success"]:
            questions = result.get("questions", [])
            print(f"{Colors.GREEN}   ✅ Generated {len(questions)} questions{Colors.END}")
            for q in questions:
                print(f"   Q: {q.get('question', 'N/A')[:100]}...")
        else:
            print(f"{Colors.RED}   ❌ Failed: {result.get('error')}{Colors.END}")

def print_summary(all_results):
    """
    Print a beautiful summary of all test results
    """
    print(f"\n{Colors.BOLD}{Colors.GREEN}{'='*60}{Colors.END}")
    print(f"{Colors.BOLD}{Colors.GREEN}📊 COMPLETE TEST SUMMARY{Colors.END}")
    print(f"{Colors.BOLD}{Colors.GREEN}{'='*60}{Colors.END}")
    
    total_success = 0
    total_failed = 0
    total_questions = 0
    total_time = 0
    
    for category, results in all_results.items():
        print(f"\n{Colors.BOLD}{category}{Colors.END}")
        print(f"   ✅ Success: {results['success']} | ❌ Failed: {results['failed']}")
        print(f"   📊 Total Questions Generated: {results['total_questions']}")
        
        total_success += results['success']
        total_failed += results['failed']
        total_questions += results['total_questions']
        
        # Show top performing topics
        if results['details']:
            successful = [d for d in results['details'] if d['status'] == 'success']
            if successful:
                fastest = min(successful, key=lambda x: x['time'])
                print(f"   ⚡ Fastest: '{fastest['topic']}' ({fastest['time']}s)")
    
    print(f"\n{Colors.BOLD}{'='*60}{Colors.END}")
    print(f"{Colors.BOLD}🏁 GRAND TOTAL{Colors.END}")
    print(f"   ✅ Total Successful: {total_success}")
    print(f"   ❌ Total Failed: {total_failed}")
    print(f"   📊 Total Questions Generated: {total_questions}")
    print(f"   📈 Success Rate: {(total_success/(total_success+total_failed)*100):.1f}%")
    print(f"{Colors.BOLD}{'='*60}{Colors.END}")

async def main():
    """
    Main function to run all tests
    """
    print(f"\n{Colors.BOLD}{Colors.GREEN}{'🌟'*60}{Colors.END}")
    print(f"{Colors.BOLD}{Colors.GREEN}   UPSKILLIZE AI AGENT - COMPREHENSIVE TESTING SUITE{Colors.END}")
    print(f"{Colors.BOLD}{Colors.GREEN}{'🌟'*60}{Colors.END}")
    print(f"\n📅 Test Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"🔗 Agent URL: {AGENT_URL}")
    
    # First, verify agent is healthy
    async with httpx.AsyncClient() as client:
        try:
            health = await client.get(f"{AGENT_URL}/api/health")
            if health.status_code == 200:
                print(f"{Colors.GREEN}✅ Agent health check PASSED{Colors.END}")
            else:
                print(f"{Colors.RED}❌ Agent health check FAILED{Colors.END}")
                return
        except Exception as e:
            print(f"{Colors.RED}❌ Cannot connect to agent: {e}{Colors.END}")
            print("   Make sure your agent is running with 'python agent.py'")
            return
    
    # Test difficulty levels
    await test_difficulty_levels()
    
    # Test all categories
    all_results = {}
    
    for category, topics in TOPIC_CATEGORIES.items():
        results = await test_category(category, topics, difficulty="medium")
        all_results[category] = results
    
    # Print summary
    print_summary(all_results)
    
    print(f"\n{Colors.GREEN}✅ All tests completed!{Colors.END}")
    print(f"📝 Check the output above for detailed results.")

if __name__ == "__main__":
    asyncio.run(main())