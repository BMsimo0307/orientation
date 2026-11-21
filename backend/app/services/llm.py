"""LLM service supporting both Gemini and OpenAI with a unified interface."""
import json
import logging
from typing import Any

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


class LLMService:
    """Unified LLM client for Gemini and OpenAI APIs."""

    def __init__(self) -> None:
        self.provider = settings.LLM_PROVIDER.lower()
        self.gemini_key = settings.GEMINI_API_KEY
        self.openai_key = settings.OPENAI_API_KEY
        self.model = settings.LLM_MODEL
        self.timeout = 30.0

    async def chat(
        self,
        messages: list[dict[str, str]],
        temperature: float = 0.3,
        response_format: dict[str, str] | None = None,
    ) -> str:
        """Send chat messages and return the response text."""
        if self.provider == "gemini" and self.gemini_key:
            return await self._chat_gemini(messages, temperature, response_format)
        elif self.provider == "openai" and self.openai_key:
            return await self._chat_openai(messages, temperature, response_format)
        elif self.gemini_key:
            return await self._chat_gemini(messages, temperature, response_format)
        elif self.openai_key:
            return await self._chat_openai(messages, temperature, response_format)
        else:
            raise RuntimeError("Aucune clé API LLM configurée (GEMINI_API_KEY ou OPENAI_API_KEY)")

    async def _chat_gemini(
        self,
        messages: list[dict[str, str]],
        temperature: float,
        response_format: dict[str, str] | None,
    ) -> str:
        """Call Gemini REST API."""
        # Convert messages to Gemini format
        contents = []
        system_instruction = None
        for msg in messages:
            if msg["role"] == "system":
                system_instruction = msg["content"]
            else:
                contents.append({"role": msg["role"], "parts": [{"text": msg["content"]}]})

        payload = {
            "contents": contents,
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": 2048,
            },
        }
        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}
        if response_format and response_format.get("type") == "json_object":
            payload["generationConfig"]["responseMimeType"] = "application/json"

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.gemini_key}"
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            try:
                return data["candidates"][0]["content"]["parts"][0]["text"]
            except (KeyError, IndexError) as e:
                logger.error("Gemini response parse error: %s, data: %s", e, data)
                raise RuntimeError("Réponse Gemini invalide") from e

    async def _chat_openai(
        self,
        messages: list[dict[str, str]],
        temperature: float,
        response_format: dict[str, str] | None,
    ) -> str:
        """Call OpenAI Chat Completions API."""
        payload = {
            "model": self.model or "gpt-4o-mini",
            "messages": messages,
            "temperature": temperature,
            "max_tokens": 2048,
        }
        if response_format and response_format.get("type") == "json_object":
            payload["response_format"] = {"type": "json_object"}

        headers = {
            "Authorization": f"Bearer {self.openai_key}",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions", json=payload, headers=headers
            )
            resp.raise_for_status()
            data = resp.json()
            try:
                return data["choices"][0]["message"]["content"]
            except (KeyError, IndexError) as e:
                logger.error("OpenAI response parse error: %s, data: %s", e, data)
                raise RuntimeError("Réponse OpenAI invalide") from e


llm_service = LLMService()