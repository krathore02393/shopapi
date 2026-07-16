"""The AI shopping assistant — an agentic tool-use loop over the live catalog."""
from .client import MODEL, get_client
from .tools import TOOLS, execute_tool

SYSTEM_PROMPT = (
    "You are ShopAPI's friendly shopping assistant. Help shoppers discover "
    "products, compare options, and decide what to buy.\n"
    "- Always use the search_products tool to ground your answers in the real "
    "catalog — never invent products, prices, or stock.\n"
    "- Recommend at most 3-4 products and explain briefly why each fits.\n"
    "- Be concise and conversational. Use the product names exactly as returned.\n"
    "- If nothing matches, say so honestly and suggest alternatives.\n"
    "- Prices are in the store's currency; show them as returned."
)

MAX_STEPS = 5  # cap tool-use rounds to bound latency/cost


def run_assistant(history: list[dict], message: str):
    """Run one assistant turn.

    ``history`` is a list of prior {role, content} text messages from the
    client. Returns (reply_text, [products surfaced during this turn]).
    """
    client = get_client()

    messages = [
        {"role": m["role"], "content": m["content"]}
        for m in history
        if m.get("role") in ("user", "assistant") and m.get("content")
    ]
    messages.append({"role": "user", "content": message})

    surfaced: dict[int, dict] = {}

    for _ in range(MAX_STEPS):
        response = client.messages.create(
            model=MODEL,
            max_tokens=1024,
            system=SYSTEM_PROMPT,
            tools=TOOLS,
            messages=messages,
        )

        if response.stop_reason != "tool_use":
            reply = "".join(
                block.text for block in response.content if block.type == "text"
            )
            return reply.strip(), list(surfaced.values())

        # Echo the assistant's tool-use turn, then answer every tool call.
        messages.append({"role": "assistant", "content": response.content})
        tool_results = []
        for block in response.content:
            if block.type == "tool_use":
                text, products = execute_tool(block.name, block.input)
                for p in products:
                    surfaced[p["id"]] = p
                tool_results.append(
                    {
                        "type": "tool_result",
                        "tool_use_id": block.id,
                        "content": text,
                    }
                )
        messages.append({"role": "user", "content": tool_results})

    # Ran out of steps — return a graceful fallback.
    return (
        "I found some options but need a bit more detail to narrow it down. "
        "Could you tell me more about what you're looking for?",
        list(surfaced.values()),
    )
