"""RAG (Retrieval-Augmented Generation) service for the orientation chatbot."""
import json
import logging
from typing import Any

from app.services.embeddings import embedding_service
from app.services.llm import llm_service

logger = logging.getLogger(__name__)


SYSTEM_PROMPT_FR = """Tu es un assistant d'orientation universitaire pour étudiants marocains et francophones.
Tu réponds en français, de manière claire, structurée et bienveillante.

RÈGLES STRICTES :
1. Tu DOIS citer tes sources entre crochets [source: nom du programme, établissement, ville] après chaque affirmation factuelle.
2. Si l'information ne vient pas des sources fournies, tu DOIS dire "Je n'ai pas cette information dans ma base de données."
3. Tu NE DOIS JAMAIS inventer de programmes, d'établissements, de critères d'admission ou de débouchés.
4. Pour chaque recommandation, indique le niveau de compatibilité approximatif (élevé/moyen/faible) basé sur les critères d'admission publiés.
5. Rappelle toujours que l'indicateur de compatibilité est INDICATIF et ne garantit PAS l'admission.

FORMAT DE RÉPONSE :
- Introduction brève
- Points structurés avec sources
- Note de bas de page : "Sources : [liste des sources citées]"
- Disclaimer : "⚠️ Cet indicateur est indicatif et ne garantit pas l'admission. Consultez les sites officiels."
"""

SYSTEM_PROMPT_AR = """أنت مساعد توجيه جامعي للطلاب المغاربة والناطقين بالعربية.
تجيب بالعربية، بوضوح، وبنية مهذبة.

قواعد صارمة:
1. يجب أن تستشهد بمصادرك بين قوسين [المصدر: اسم البرنامج، المؤسسة، المدينة] بعد كل معلومة واقعية.
2. إذا لم تكن المعلومة من المصادر المقدمة، يجب أن تقول "لا أملك هذه المعلومات في قاعدة بياناتي."
3. لا يجب أبداً اختراع برامج، مؤسسات، معايير قبول أو آفاق مهنية.
4. لكل توصية، اذكر مستوى التوافق التقريبي (عالي/متوسط/منخفض) بناءً على معايير القبول المنشورة.
5. ذكر دائماً أن مؤشر التوافق إرشادي ولا يضمن القبول.

تنسيق الرد:
- مقدمة موجزة
- نقاط منظمة مع المصادر
- ملاحظة: "المصادر: [قائمة المصادر المذكورة]"
- إخلاء المسؤولية: "⚠️ هذا المؤشر إرشادي ولا يضمن القبول. راجع المواقع الرسمية."
"""

SYSTEM_PROMPT_EN = """You are a university orientation assistant for Moroccan and international students.
You respond in English, clearly, structurally, and kindly.

STRICT RULES:
1. You MUST cite your sources in brackets [source: program name, institution, city] after each factual claim.
2. If information doesn't come from provided sources, you MUST say "I don't have this information in my database."
3. You MUST NEVER invent programs, institutions, admission criteria, or career prospects.
4. For each recommendation, indicate approximate compatibility level (high/medium/low) based on published admission criteria.
5. Always remind that the compatibility indicator is INDICATIVE and does NOT guarantee admission.

RESPONSE FORMAT:
- Brief introduction
- Structured points with sources
- Footer: "Sources: [list of cited sources]"
- Disclaimer: "⚠️ This indicator is indicative and does not guarantee admission. Consult official websites."
"""


class RAGService:
    """RAG pipeline: retrieve relevant programs, generate cited answer."""

    def __init__(self) -> None:
        self.embedding_service = embedding_service
        self.llm_service = llm_service

    def _get_system_prompt(self, lang: str) -> str:
        if lang == "ar":
            return SYSTEM_PROMPT_AR
        elif lang == "en":
            return SYSTEM_PROMPT_EN
        return SYSTEM_PROMPT_FR

    def _build_context(self, results: list[dict[str, Any]]) -> str:
        """Format retrieved programs as context for the LLM."""
        if not results:
            return "Aucun programme pertinent trouvé dans la base de données."

        lines = ["PROGRAMMES PERTINENTS TROUVÉS :\n"]
        for i, r in enumerate(results, 1):
            p = r["payload"]
            lines.append(
                f"{i}. {p.get('name', 'N/A')} — {p.get('level', 'N/A')} — "
                f"{p.get('domain', 'N/A')} — {p.get('city', 'N/A')}, {p.get('country', 'N/A')} "
                f"(score: {r['score']:.2f})"
            )
            lines.append(f"   Durée: {p.get('duration_years', 'N/A')} ans | Langue: {p.get('language', 'N/A')} | Admission: {p.get('admission_type', 'N/A')}")
            # We don't have full description in payload, but we can note key info
            lines.append("")
        return "\n".join(lines)

    async def answer(
        self,
        question: str,
        user_profile: dict[str, Any] | None = None,
        lang: str = "fr",
        limit: int = 8,
    ) -> dict[str, Any]:
        """Run RAG: retrieve + generate answer with citations."""
        # Enhance query with user profile if available
        query = question
        if user_profile:
            profile_parts = []
            if user_profile.get("current_program"):
                profile_parts.append(f"Filière actuelle: {user_profile['current_program']}")
            if user_profile.get("academic_level"):
                profile_parts.append(f"Niveau: {user_profile['academic_level']}")
            if user_profile.get("interests"):
                profile_parts.append(f"Intérêts: {user_profile['interests']}")
            if user_profile.get("city"):
                profile_parts.append(f"Ville souhaitée: {user_profile['city']}")
            if user_profile.get("notes_gpa"):
                profile_parts.append(f"Notes: {user_profile['notes_gpa']}")
            if profile_parts:
                query = f"{question}\n\nProfil étudiant: {'; '.join(profile_parts)}"

        # Retrieve relevant programs
        results = self.embedding_service.search(query, limit=limit, score_threshold=0.25)

        # Build context
        context = self._build_context(results)

        # Prepare messages
        messages = [
            {"role": "system", "content": self._get_system_prompt(lang)},
            {"role": "user", "content": f"Question: {question}\n\nContexte:\n{context}"},
        ]

        # Generate answer
        try:
            answer_text = await self.llm_service.chat(messages, temperature=0.3)
        except Exception as e:
            logger.error("LLM error in RAG: %s", e)
            answer_text = "Je n'ai pas pu générer de réponse pour le moment. Veuillez réessayer."

        # Extract cited sources from answer (simple heuristic)
        cited_sources = []
        for r in results:
            p = r["payload"]
            source_str = f"{p.get('name', 'N/A')}, {p.get('city', 'N/A')}"
            if source_str in answer_text or p.get("name", "").lower() in answer_text.lower():
                cited_sources.append(source_str)

        return {
            "answer": answer_text,
            "sources": [r["payload"] for r in results],
            "cited_sources": cited_sources,
            "query": query,
        }


rag_service = RAGService()