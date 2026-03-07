# resource_manager.py
"""
📁 RESOURCE MANAGER - Fetches content from your website for AI question generation
"""

import httpx
import os
from dotenv import load_dotenv
from typing import Dict, List, Any

load_dotenv()

class ResourceManager:
    def __init__(self):
        self.website_url = os.getenv("LIVE_WEBSITE_URL", "")
        self.api_key = os.getenv("WEBSITE_API_KEY", "")

        if self.website_url:
            print(f"🔌 Resource Manager ready - fetching from: {self.website_url}")
        else:
            print("🔌 Resource Manager ready - no LIVE_WEBSITE_URL set, will use sample data")

    async def get_resources_for_topic(self, topic: str) -> Dict[str, List]:
        """
        Get all resources about a topic from your website.
        Falls back to sample data immediately if no website URL is configured.
        """

        # FIX: skip network calls entirely if no real URL is configured
        if not self.website_url:
            print(f"📚 Using sample resources for: '{topic}'")
            return self._get_sample_resources(topic)

        print(f"\n📡 Searching for resources about: '{topic}'")

        endpoints_to_try = [
            f"{self.website_url}/api/resources?topic={topic}",
            f"{self.website_url}/api/content?subject={topic}",
            f"{self.website_url}/api/search?q={topic}",
        ]

        # FIX: short timeout so slow/offline sites don't block question generation
        async with httpx.AsyncClient(timeout=5.0) as client:
            for endpoint in endpoints_to_try:
                try:
                    response = await client.get(
                        endpoint,
                        headers={"Authorization": f"Bearer {self.api_key}"}
                    )
                    if response.status_code == 200:
                        data = response.json()
                        print(f"✅ Found resources at: {endpoint}")
                        return self._format_resources(data)
                except Exception as e:
                    print(f"⚠️  {endpoint}: {str(e)[:60]}")
                    continue

        print("⚠️  Using sample resources (website unavailable)")
        return self._get_sample_resources(topic)

    def _format_resources(self, data: Any) -> Dict[str, List]:
        formatted = {"videos": [], "notes": [], "pdfs": [], "all_text": []}

        if isinstance(data, dict):
            videos = data.get("videos", []) or data.get("lectures", [])
            for video in videos:
                info = {
                    "title": video.get("title", "Untitled Video"),
                    "description": video.get("description", ""),
                    "content": video.get("transcript", video.get("description", ""))
                }
                formatted["videos"].append(info)
                formatted["all_text"].append(f"Video: {info['title']} - {info['description']}")

            notes = data.get("notes", []) or data.get("documents", [])
            for note in notes:
                info = {"title": note.get("title", "Untitled Note"), "content": note.get("content", "")}
                formatted["notes"].append(info)
                formatted["all_text"].append(f"Note: {info['title']} - {info['content']}")

            pdfs = data.get("pdfs", []) or data.get("files", [])
            for pdf in pdfs:
                info = {"title": pdf.get("title", "Untitled PDF"), "description": pdf.get("description", "")}
                formatted["pdfs"].append(info)
                formatted["all_text"].append(f"PDF: {info['title']} - {info['description']}")

        return formatted

    def _get_sample_resources(self, topic: str) -> Dict[str, List]:
        return {
            "videos": [
                {"title": f"Introduction to {topic}", "description": f"Core concepts of {topic}", "content": f"{topic} fundamentals and key principles"},
                {"title": f"Advanced {topic}", "description": f"Deep dive into {topic}", "content": f"Advanced {topic} concepts and applications"}
            ],
            "notes": [
                {"title": f"{topic} Summary", "content": f"Key points: {topic} involves understanding core concepts, practical application, and regular practice."},
                {"title": f"{topic} Examples", "content": f"Real-world examples and case studies for {topic}"}
            ],
            "pdfs": [
                {"title": f"{topic} Handbook", "description": f"Complete reference guide for {topic}"}
            ],
            "all_text": [
                f"{topic} covers fundamental concepts including theory, practical applications, and problem-solving techniques.",
                f"Key aspects of {topic}: understanding principles, applying knowledge, analyzing problems, and evaluating solutions.",
                f"Learning {topic} requires structured study, hands-on practice, and understanding of underlying concepts."
            ]
        }