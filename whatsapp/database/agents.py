"""
Database operations for agents table.
"""

import json
import uuid
from typing import Dict, Any, Optional
from database.database import get_db_manager
from logger.logging import get_logger
from datetime import datetime

logger = get_logger()


async def get_agent_config(agent_id: str) -> Optional[Dict[str, Any]]:
    """
    Fetch agent configuration from database.

    Args:
        agent_id (str): The UUID of the agent to fetch configuration for

    Returns:
        Optional[Dict[str, Any]]: Agent configuration containing instructions, config, and tools,
                                 or None if agent not found
    """
    try:
        # Convert agent_id to string if it's a UUID object
        agent_id_str = str(agent_id)

        # Validate agent_id is a valid UUID
        try:
            uuid.UUID(agent_id_str)
        except ValueError:
            logger.error(f"Invalid agent_id format: {agent_id_str}")
            return None

        db_manager = await get_db_manager()
        query = """
            SELECT 
                id,
                name,
                instructions,
                config,
                tools,
                tools_meta,
                metadata
            FROM whatsapp.agents
            WHERE id = $1
            AND deleted_at IS NULL
        """

        result = await db_manager.fetchrow(query, agent_id_str)

        if result:
            # Parse JSON fields if they are strings
            config = result["config"]
            if isinstance(config, str):
                try:
                    config = json.loads(config)
                except json.JSONDecodeError:
                    logger.error(f"Invalid JSON in config field: {config}")
                    config = {}

            tools = result["tools"]
            if isinstance(tools, str):
                try:
                    tools = json.loads(tools)
                except json.JSONDecodeError:
                    logger.error(f"Invalid JSON in tools field: {tools}")
                    tools = []

            tools_meta = result["tools_meta"]
            if isinstance(tools_meta, str):
                try:
                    tools_meta = json.loads(tools_meta)
                except json.JSONDecodeError:
                    logger.error(f"Invalid JSON in tools_meta field: {tools_meta}")
                    tools_meta = []

            metadata = result["metadata"]
            if isinstance(metadata, str):
                try:
                    metadata = json.loads(metadata)
                except json.JSONDecodeError:
                    logger.error(f"Invalid JSON in metadata field: {metadata}")
                    metadata = {}

            # set current date for the agent to understand
            today = datetime.now().strftime("%d-%m-%Y")
            instructions = result["instructions"].replace("{CURRENT_DATE}",today)

            return {
                "id": str(result["id"]),
                "name": result["name"],
                "instructions": instructions,
                "config": config,
                "tools": tools,
                "tools_meta": tools_meta,
                "metadata": metadata,
            }
        else:
            logger.warning(f"Agent not found with id: {agent_id}")
            return None

    except Exception as e:
        raise Exception(f"Error fetching agent configuration for {agent_id}: {e}")
