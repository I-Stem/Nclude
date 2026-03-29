"""
Database operations for numbers table.
"""

from typing import Dict, Any, Optional
from database.database import get_db_manager
from logger.logging import get_logger

logger = get_logger()


async def get_number_config_from_db(number_uuid: str) -> Optional[Dict[str, Any]]:
    """
    Get number configuration from database based on platform and number_uuid

    Args:
        number_uuid: The number UUID from the webhook header

    Returns:
        Dictionary with id, hmac_secret, and token if found, None otherwise
    """
    try:
        db_manager = await get_db_manager()
        query = """
            SELECT 
                id,
                agent_id,
                metadata->>'secret' as hmac_secret,
                metadata->>'token' as token
            FROM whatsapp.numbers
            WHERE platform = 'turnio'
            AND metadata->>'number_uuid' = $1
            AND deleted_at IS NULL
        """

        result = await db_manager.fetchrow(query, number_uuid)

        if result:
            return {
                "id": result.get("id"),
                "agent_id": result.get("agent_id"),
                "hmac_secret": result.get("hmac_secret"),
                "token": result.get("token"),
            }
        else:
            return None

    except Exception as e:
        raise Exception(f"Error fetching number configuration from database: {e}")
