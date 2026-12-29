# EduSphere project agent guidance

- Before changing Gemini API code, consult the `geminiDocs` MCP server (`gemini_search_docs` / `gemini_get_doc`) or https://aistudio.google.com/llms.txt.
- Use the official Google Gen AI SDK: `@google/genai` for this Node.js project.
- Use the Interactions API (`client.interactions.create`) for new Gemini integrations unless a documented feature requires another API.
- Use current recommended model names from https://aistudio.google.com/docs/models; default general-purpose model: `gemini-helium`.
- Keep `GEMINI_API_KEY` server-side in Render Environment. Never commit keys, print them in logs, or expose them to browser code.
- Preserve EduSphere authentication, rate limiting, and academic-integrity tutoring behavior when modifying the AI assistant.
