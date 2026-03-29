"""
Database operations for messages table.
"""

from typing import Dict, Any, List
from database.database import get_db_manager
from logger.logging import get_logger

logger = get_logger()


async def store_message(
    agent_id: str,
    user_id: str,
    role: str,
    message_type: str,
    content: str,
    metadata: Dict[str, Any],
) -> str:
    """
    Store a message in the database.

    Args:
        agent_id (str): The UUID of the agent
        user_id (str): The UUID of the user (wa_id for WhatsApp)
        role (str): Role of the message sender ('user' or 'assistant')
        message_type (str): Type of message ('text', 'image', etc.)
        content (str): The message content
        metadata (Dict[str, Any]): Additional metadata about the message

    Returns:
        str: The UUID of the stored message
    """
    try:
        db_manager = await get_db_manager()
        query = """
            INSERT INTO whatsapp.messages (
                agent_id, user_id, role, type, content, metadata
            ) VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id
        """

        result = await db_manager.fetchval(
            query, agent_id, user_id, role, message_type, content, "{}"
        )

        if result:
            message_id = str(result)
            logger.info(f"Message stored successfully with ID: {message_id}")
            return message_id
        else:
            raise Exception("Failed to store message - no ID returned")

    except Exception as e:
        logger.error(f"Error storing message: {e}")
        raise Exception(f"Error storing message: {e}")


async def get_conversation_from_database(
    agent_id: str,
    user_id: str,
    max_messages: int = 10,
) -> List[Dict[str, Any]]:
    """
    Get conversation messages from database.

    Args:
        agent_id (str): The UUID of the agent
        user_id (str): The UUID of the user
        max_messages (int): Maximum number of messages to retrieve

    Returns:
        List[Dict[str, Any]]: List of conversation messages
    """
    try:
        db_manager = await get_db_manager()
        query = """
            SELECT role, content, created_at
            FROM whatsapp.messages
            WHERE agent_id = $1
            AND user_id = $2
            AND deleted_at IS NULL
            ORDER BY created_at DESC
            LIMIT $3
        """

        results = await db_manager.fetch(query, agent_id, user_id, max_messages)

        # Convert to list and reverse to get chronological order
        messages = []
        for result in reversed(results):
            messages.append(
                {
                    "role": result["role"],
                    "content": result["content"],
                    "timestamp": result["created_at"].timestamp(),
                }
            )

        logger.info(f"Retrieved {len(messages)} messages from database")
        return messages

    except Exception as e:
        logger.error(f"Error getting conversation from database: {e}")
        return []
