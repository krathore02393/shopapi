"""AI services: review summarization and product-description generation."""
import json
import re

from .client import MODEL, get_client


def _extract_json(text: str) -> dict:
    """Pull the first JSON object out of a model response, tolerating fences."""
    text = text.strip()
    text = re.sub(r"^```(?:json)?|```$", "", text, flags=re.MULTILINE).strip()
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("No JSON object in response")
    return json.loads(text[start : end + 1])


def summarize_reviews(product_name: str, reviews: list[dict]) -> dict:
    """Summarize reviews into an overview plus pros/cons. Returns a dict."""
    client = get_client()
    review_lines = "\n".join(
        f"- {r['rating']}/5: {r['comment']}" for r in reviews if r.get("comment")
    )
    prompt = (
        f"Summarize these customer reviews for the product \"{product_name}\".\n\n"
        f"{review_lines}\n\n"
        "Respond with ONLY a JSON object of this exact shape, nothing else:\n"
        '{"overview": "one or two sentence summary", '
        '"pros": ["short pro", ...], "cons": ["short con", ...]}\n'
        "Use at most 4 pros and 4 cons. If there are no real cons, use an empty list."
    )
    response = client.messages.create(
        model=MODEL,
        max_tokens=600,
        messages=[{"role": "user", "content": prompt}],
    )
    text = "".join(b.text for b in response.content if b.type == "text")
    data = _extract_json(text)
    return {
        "overview": str(data.get("overview", "")),
        "pros": [str(p) for p in data.get("pros", [])][:4],
        "cons": [str(c) for c in data.get("cons", [])][:4],
    }


def generate_description(name: str, category: str = "", keywords: str = "") -> str:
    """Write a polished product description from a name + optional details."""
    client = get_client()
    details = []
    if category:
        details.append(f"Category: {category}")
    if keywords:
        details.append(f"Key features/keywords: {keywords}")
    detail_block = ("\n" + "\n".join(details)) if details else ""

    prompt = (
        "Write a compelling e-commerce product description for the following "
        f"product.\n\nProduct name: {name}{detail_block}\n\n"
        "Requirements: 2-3 short sentences, persuasive but honest, highlight "
        "benefits, no bullet points, no headings, no quotes around the text. "
        "Return only the description text."
    )
    response = client.messages.create(
        model=MODEL,
        max_tokens=400,
        messages=[{"role": "user", "content": prompt}],
    )
    text = "".join(b.text for b in response.content if b.type == "text")
    return text.strip().strip('"')
