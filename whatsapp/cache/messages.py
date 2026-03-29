"""
Cache operations for conversation messages using Redis.
"""

import json
import time
from typing import Dict, Any, List, Optional
from cache.redis import get_redis_manager
from logger.logging import get_logger

logger = get_logger()

# Default conversation settings
DEFAULT_CONVERSATION_TTL = 3600  # 60 minutes in seconds
DEFAULT_MAX_MESSAGES = 10


def get_conversation_key(agent_id: str, user_id: str) -> str:
    """
    Generate Redis key for conversation between agent and user.

    Args:
        agent_id (str): The agent UUID
        user_id (str): The user UUID (wa_id)

    Returns:
        str: Redis key for the conversation
    """
    return f"conversation:{agent_id}:{user_id}"


async def add_message_to_conversation_cache(
    agent_id: str,
    user_id: str,
    role: str,
    content: str,
    max_messages: int = DEFAULT_MAX_MESSAGES,
    ttl: int = DEFAULT_CONVERSATION_TTL,
) -> None:
    """
    Add a message to the conversation cache in Redis.

    Args:
        agent_id (str): The UUID of the agent
        user_id (str): The UUID of the user
        role (str): Role of the message sender ('user' or 'assistant')
        content (str): The message content
        max_messages (int): Maximum number of messages to keep
        ttl (int): Time to live for conversation in seconds
    """
    try:
        redis_manager = await get_redis_manager()
        conversation_key = get_conversation_key(agent_id, user_id)

        # Create message object
        message = {
            "role": role,
            "content": content,
            "timestamp": time.time(),
        }

        # Get existing conversation
        existing_conversation = await redis_manager.get(conversation_key)
        messages = []

        if existing_conversation:
            try:
                messages = json.loads(existing_conversation)
            except json.JSONDecodeError:
                logger.warning(
                    f"Invalid JSON in conversation cache for key: {conversation_key}"
                )
                messages = []

        # Add new message
        messages.append(message)

        # Keep only the last max_messages
        if len(messages) > max_messages:
            messages = messages[-max_messages:]

        # Store updated conversation with TTL
        await redis_manager.set(conversation_key, json.dumps(messages), ex=ttl)

        logger.info(
            f"Message added to conversation cache. Total messages: {len(messages)}"
        )

    except Exception as e:
        logger.error(f"Error adding message to conversation cache: {e}")
        # Don't raise exception to avoid breaking the main flow


async def get_conversation_from_cache(
    agent_id: str,
    user_id: str,
) -> List[Dict[str, Any]]:
    """
    Get conversation messages from Redis cache.

    Args:
        agent_id (str): The UUID of the agent
        user_id (str): The UUID of the user

    Returns:
        List[Dict[str, Any]]: List of conversation messages from cache
    """
    try:
        redis_manager = await get_redis_manager()
        conversation_key = get_conversation_key(agent_id, user_id)

        cached_conversation = await redis_manager.get(conversation_key)

        if cached_conversation:
            try:
                messages = json.loads(cached_conversation)
                logger.info(f"Retrieved {len(messages)} messages from cache")
                return messages
            except json.JSONDecodeError:
                logger.warning(
                    f"Invalid JSON in conversation cache for key: {conversation_key}"
                )
                return []

        return []

    except Exception as e:
        logger.error(f"Error getting conversation from cache: {e}")
        return []


async def set_conversation_in_cache(
    agent_id: str,
    user_id: str,
    messages: List[Dict[str, Any]],
    ttl: int = DEFAULT_CONVERSATION_TTL,
) -> None:
    """
    Set conversation messages in Redis cache.

    Args:
        agent_id (str): The UUID of the agent
        user_id (str): The UUID of the user
        messages (List[Dict[str, Any]]): List of conversation messages
        ttl (int): Time to live for conversation in seconds
    """
    try:
        redis_manager = await get_redis_manager()
        conversation_key = get_conversation_key(agent_id, user_id)

        await redis_manager.set(conversation_key, json.dumps(messages), ex=ttl)
        logger.info(f"Cached {len(messages)} messages in Redis")

    except Exception as e:
        logger.error(f"Error setting conversation in cache: {e}")


async def clear_conversation_cache(agent_id: str, user_id: str) -> None:
    """
    Clear conversation cache for a specific agent-user pair.

    Args:
        agent_id (str): The UUID of the agent
        user_id (str): The UUID of the user
    """
    try:
        redis_manager = await get_redis_manager()
        conversation_key = get_conversation_key(agent_id, user_id)

        await redis_manager.delete(conversation_key)
        logger.info(f"Cleared conversation cache for key: {conversation_key}")

    except Exception as e:
        logger.error(f"Error clearing conversation cache: {e}")
