import google.generativeai as genai
import os

KEY = "AIzaSyCzsc-RiF4ak_MorB2bCPQgMiclQXaxhss"
genai.configure(api_key=KEY)

try:
    model = genai.GenerativeModel('gemini-flash-latest')
    response = model.generate_content("Explain diabetes in one sentence.")
    print("SUCCESS: API Key works!")
    print("Response:", response.text)
except Exception as e:
    print("FAILURE:", e)
