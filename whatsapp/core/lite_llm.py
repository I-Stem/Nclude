import litellm
from typing import List, Dict, Any, Optional
from config.settings import get_settings

settings = get_settings()


def completion(
    model: str,
    messages: List[Dict[str, str]],
    tools: Optional[List[Dict[str, Any]]] = None,
    temperature: float = 0.5,
    **kwargs,
) -> Any:
    """
    Perform completion using LiteLLM.

    Args:
        model (str): The model to use for completion (e.g., "gpt-3.5-turbo-1106")
        messages (List[Dict[str, str]]): List of message dictionaries with role and content
        tools (Optional[List[Dict[str, Any]]]): List of tool definitions for function calling
        **kwargs: Additional arguments to pass to litellm.completion

    Returns:
        The completion response from LiteLLM
    """
    try:
        completion_params = {
            "model": model,
            "temperature": temperature,
            "messages": messages,
            "api_key": settings.OPENAI_API_KEY,
            **kwargs,
        }

        # Add tools if provided
        if tools:
            completion_params["tools"] = tools
            completion_params["tool_choice"] = "auto"
            completion_params["parallel_tool_calls"] = False

        response = litellm.completion(**completion_params)
        return response

    except Exception as e:
        print(f"Error in completion: {e}")
        raise
