# evaluator.py
"""
✅ EVALUATOR AGENT - Checks answers and gives personalized feedback

This implements the feedback loop from your diagram:
1. Score answers
2. Identify weak areas
3. Generate helpful feedback
"""

from typing import List, Dict, Any
import time

class EvaluatorAgent:
    """
    This class evaluates student answers and tracks their progress
    
    Like a personal tutor who:
    - Marks your test
    - Tells you what you got wrong
    - Shows you how to improve
    - Tracks your progress over time
    """
    
    def __init__(self):
        # Store student history (in production, use a database)
        self.student_history = {}
        print("📊 Evaluator ready - will track student progress")
    
    def evaluate_answers(
        self,
        questions: List[Dict],
        student_answers: List[Dict],
        student_id: str,
        time_taken: int
    ) -> Dict[str, Any]:
        """
        🎯 MAIN FUNCTION: Evaluate all answers and generate feedback
        
        Args:
            questions: The original questions with correct answers
            student_answers: What the student selected
            student_id: Who took the test
            time_taken: How long they took (seconds)
            
        Returns:
            Complete evaluation with score, weak areas, feedback
        """
        print(f"\n📝 Evaluating {len(questions)} answers for student {student_id}")
        
        results = []
        correct_count = 0
        
        # Step 1: Check each answer
        for i, (question, answer) in enumerate(zip(questions, student_answers)):
            # Get student's choice
            student_choice = answer.get("selected_option", "")
            
            # Check if correct
            is_correct = (student_choice == question["correct_answer"])
            
            if is_correct:
                correct_count += 1
            
            # Record result
            results.append({
                "question_number": i + 1,
                "question": question["question"],
                "student_answer": student_choice,
                "correct_answer": question["correct_answer"],
                "is_correct": is_correct,
                "explanation": question["explanation"]
            })
        
        # Step 2: Calculate score
        total = len(questions)
        score = (correct_count / total) * 100 if total > 0 else 0
        
        # Step 3: Identify weak areas (topics with wrong answers)
        weak_areas = self._find_weak_areas(results, questions)
        
        # Step 4: Update student history
        self._update_history(student_id, score, weak_areas, time_taken)
        
        # Step 5: Generate personalized feedback
        feedback = self._generate_feedback(score, weak_areas, results)
        
        # Step 6: Get progress trend
        trend = self._get_trend(student_id)
        
        return {
            "score": round(score, 1),
            "correct_count": correct_count,
            "total_questions": total,
            "results": results,
            "weak_areas": weak_areas,
            "feedback": feedback,
            "trend": trend
        }
    
    def _find_weak_areas(self, results: List[Dict], questions: List[Dict]) -> List[Dict]:
        """
        🔍 Find topics where student struggled
        This implements the "Knowledge Tracing" from your diagram
        """
        # Group questions by topic
        topic_stats = {}
        
        for result, question in zip(results, questions):
            topic = question.get("topic", "general")
            
            if topic not in topic_stats:
                topic_stats[topic] = {"correct": 0, "total": 0}
            
            topic_stats[topic]["total"] += 1
            if result["is_correct"]:
                topic_stats[topic]["correct"] += 1
        
        # Find weak areas (below 70%)
        weak_areas = []
        for topic, stats in topic_stats.items():
            score = (stats["correct"] / stats["total"]) * 100
            if score < 70:
                weak_areas.append({
                    "topic": topic,
                    "score": round(score, 1),
                    "mastery": "beginner" if score < 50 else "developing"
                })
        
        return weak_areas
    
    def _generate_feedback(
        self,
        score: float,
        weak_areas: List[Dict],
        results: List[Dict]
    ) -> str:
        """
        💬 Create personalized feedback message
        """
        feedback = []
        
        # Opening based on score
        if score >= 80:
            feedback.append(f"🎉 Excellent work! You scored {score}%!")
        elif score >= 60:
            feedback.append(f"👍 Good job! You scored {score}%. You're on the right track!")
        else:
            feedback.append(f"📚 You scored {score}%. Don't worry - this shows us exactly what to practice!")
        
        # Weak areas
        if weak_areas:
            feedback.append("\n📌 **Areas to focus on:**")
            for area in weak_areas:
                feedback.append(f"   • {area['topic']} - {area['score']}% correct")
        else:
            feedback.append("\n✨ **Perfect!** No weak areas detected!")
        
        # Review wrong answers
        wrong = [r for r in results if not r["is_correct"]]
        if wrong:
            feedback.append("\n💡 **Quick review:**")
            for w in wrong[:3]:  # Show first 3 wrong
                feedback.append(f"   • {w['question']}")
                feedback.append(f"     → {w['explanation']}")
        
        return "\n".join(feedback)
    
    def _update_history(self, student_id: str, score: float, weak_areas: List, time_taken: int):
        """Track student's progress over time"""
        if student_id not in self.student_history:
            self.student_history[student_id] = []
        
        self.student_history[student_id].append({
            "timestamp": time.time(),
            "score": score,
            "weak_areas": weak_areas,
            "time_taken": time_taken
        })
        
        # Keep only last 10 attempts
        if len(self.student_history[student_id]) > 10:
            self.student_history[student_id].pop(0)
    
    def _get_trend(self, student_id: str) -> Dict:
        """Calculate if student is improving"""
        if student_id not in self.student_history or len(self.student_history[student_id]) < 2:
            return {"trend": "need more data", "improvement": 0}
        
        history = self.student_history[student_id]
        first = history[0]["score"]
        last = history[-1]["score"]
        improvement = last - first
        
        if improvement > 5:
            trend = "improving 📈"
        elif improvement < -5:
            trend = "needs attention 📉"
        else:
            trend = "stable ➡️"
        
        return {
            "trend": trend,
            "improvement": round(improvement, 1),
            "previous_score": first,
            "current_score": last
        }