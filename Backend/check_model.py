# check_model.py
from anthropic import Anthropic
from dotenv import load_dotenv
import os

load_dotenv()

api_key = os.getenv("ANTHROPIC_API_KEY")
if not api_key:
    print("❌ No API key found in .env file")
    exit(1)

print(f"🔑 API Key: {api_key[:15]}...")
print("\n📋 Testing correct model IDs...\n")

client = Anthropic(api_key=api_key)

# ✅ Correct model IDs with full date suffix
models_to_try = [
    "claude-haiku-4-5-20251001",      # cheapest — best for testing
    "claude-sonnet-4-5-20250929",     # mid tier
    "claude-opus-4-5-20251101",       # most powerful
    "claude-3-5-haiku-20241022",      # older but still valid
    "claude-3-5-sonnet-20241022",     # older sonnet
]

for model in models_to_try:
    try:
        print(f"Testing: {model} ...")
        response = client.messages.create(
            model=model,
            max_tokens=20,
            messages=[{"role": "user", "content": "Reply with just the word: working"}]
        )
        print(f"✅ SUCCESS: {model}")
        print(f"   Response: {response.content[0].text}")
        print(f"\n👉 Use this model in ai_router.py: \"{model}\"")
        break
    except Exception as e:
        err = str(e)[:80]
        print(f"❌ {model}: {err}")

print("\n✅ Done!")