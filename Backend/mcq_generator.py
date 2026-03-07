# mcq_generator.py
"""
🤖 MCQ GENERATOR - Uses Claude AI to create questions from content
"""

import os
import re
import json
from typing import List, Dict, Any
from anthropic import Anthropic
from dotenv import load_dotenv

load_dotenv()

class MCQGenerator:
    def __init__(self):
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if api_key:
            self.client = Anthropic(api_key=api_key)
            self.use_mock = False
            print("🤖 Claude AI ready to generate questions!")
        else:
            print("⚠️  No API key found - using mock questions")
            self.use_mock = True

    async def generate_mcqs(
        self,
        resources: Dict[str, List],
        topic: str,
        count: int = 5,
        difficulty: str = "medium"
    ) -> List[Dict[str, Any]]:
        print(f"\n🧠 Generating {count} {difficulty} questions about '{topic}'")
        content = self._prepare_content(resources)
        if self.use_mock:
            return self._get_sample_questions(topic, count, difficulty)
        return await self._generate_with_claude(content, topic, count, difficulty)

    def _prepare_content(self, resources: Dict[str, List]) -> str:
        all_parts = []
        for text in resources.get("all_text", []):
            all_parts.append(text)
        for video in resources.get("videos", []):
            all_parts.append(f"Video: {video.get('title')} - {video.get('description', '')}")
        for note in resources.get("notes", []):
            all_parts.append(f"Notes: {note.get('title')} - {note.get('content', '')}")
        combined = " ".join(all_parts)
        return combined[:4000] if len(combined) > 4000 else combined

    async def _generate_with_claude(
        self, content: str, topic: str, count: int, difficulty: str
    ) -> List[Dict]:
        difficulty_guide = {
            "easy":   "Test basic recall and simple understanding",
            "medium": "Test application and comprehension",
            "hard":   "Test analysis, evaluation, and problem-solving"
        }

        prompt = f"""You are an expert educator creating multiple choice questions.

Topic: {topic}
Difficulty: {difficulty} - {difficulty_guide.get(difficulty, 'medium difficulty')}
Number of questions: {count}

Learning material:
{content}

Create exactly {count} multiple choice questions. Rules:
1. Each question must have EXACTLY 4 options
2. Only ONE option is correct
3. Include a clear explanation of why the correct answer is right
4. Match the difficulty level

Return ONLY valid JSON, no markdown, no extra text:
{{
    "questions": [
        {{
            "question": "What is...?",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correct_answer": "Option A",
            "explanation": "This is correct because...",
            "topic": "{topic}",
            "difficulty": "{difficulty}"
        }}
    ]
}}"""

        try:
            # FIX 1: removed temperature= parameter (not supported in this context)
            message = self.client.messages.create(
                model="claude-haiku-4-5-20251001",
                max_tokens=2000,
                messages=[{"role": "user", "content": prompt}]
            )

            response_text = message.content[0].text

            # Strip markdown fences if Claude adds them
            response_text = re.sub(r"```json|```", "", response_text).strip()

            json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
            if json_match:
                result = json.loads(json_match.group())
                questions = result.get("questions", [])
                print(f"✅ Claude generated {len(questions)} questions")
                return questions
            else:
                print("❌ Couldn't parse Claude's response — using sample questions")
                return self._get_sample_questions(topic, count, difficulty)

        except Exception as e:
            print(f"❌ Error calling Claude: {e}")
            return self._get_sample_questions(topic, count, difficulty)

    def _get_sample_questions(self, topic: str, count: int, difficulty: str) -> List[Dict]:
        """Fallback questions when API unavailable"""
        templates = [
            {
                "question": f"What is the main concept of {topic}?",
                "options": [f"The core principle of {topic}", "An unrelated idea", "A minor detail", "A common misconception"],
                "correct_answer": f"The core principle of {topic}",
                "explanation": f"This captures the essence of {topic}."
            },
            {
                "question": f"Which statement about {topic} is TRUE?",
                "options": ["It requires daily practice", "It's only for experts", "It has no real-world applications", "It's impossible to master"],
                "correct_answer": "It requires daily practice",
                "explanation": f"Practice is essential for mastering {topic}."
            },
            {
                "question": f"What is the best way to learn {topic}?",
                "options": ["Practice with examples", "Just read about it", "Watch one video", "Skip the basics"],
                "correct_answer": "Practice with examples",
                "explanation": "Hands-on practice with examples is most effective."
            },
            {
                "question": f"Why is {topic} important?",
                "options": ["It builds foundational skills", "It's not really important", "Only experts need it", "It has limited uses"],
                "correct_answer": "It builds foundational skills",
                "explanation": f"{topic} builds skills needed for advanced topics."
            },
            {
                "question": f"Which approach works best for {topic}?",
                "options": ["Step-by-step structured learning", "Random trial and error", "Memorizing without understanding", "Skipping fundamentals"],
                "correct_answer": "Step-by-step structured learning",
                "explanation": "Structured learning ensures solid understanding."
            }
        ]
        questions = []
        for i in range(count):
            q = templates[i % len(templates)].copy()
            q["topic"] = topic
            q["difficulty"] = difficulty
            questions.append(q)
        return questions