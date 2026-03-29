import asyncio
import os
import sys
from dotenv import load_dotenv
from cache.redis import get_redis_manager
from logger.logging import get_logger

# Load environment variables
load_dotenv()

logger = get_logger()

from cache.redis import get_redis_manager, initialize_redis, close_redis # Import initialize_redis and close_redis

async def terminate_session(wa_id: str):
    """
    Manually terminates an active task session by deleting its Redis key.
    """
    if not wa_id:
        logger.error("WhatsApp ID (wa_id) is required to terminate a session.")
        print("Usage: python terminate_session.py <wa_id>")
        sys.exit(1)

    logger.info(f"Attempting to terminate task session for wa_id: {wa_id}")

    try:
        await initialize_redis() # Initialize Redis connection
        redis_manager = await get_redis_manager()
        task_session_key = f"task_session:{wa_id}"

        # Check if the key exists before attempting to delete
        if await redis_manager.client.exists(task_session_key):
            await redis_manager.client.delete(task_session_key)
            logger.info(f"Task session for {wa_id} terminated successfully.")
            print(f"Task session for {wa_id} terminated successfully.")
        else:
            logger.warning(f"No active task session found for wa_id: {wa_id}.")
            print(f"No active task session found for wa_id: {wa_id}.")

    except Exception as e:
        logger.error(f"Error terminating session for {wa_id}: {e}")
        print(f"Error terminating session for {wa_id}: {e}")
    finally:
        await close_redis() # Close Redis connection

if __name__ == "__main__":
    if len(sys.argv) < 2:
        logger.error("WhatsApp ID (wa_id) is required as a command-line argument.")
        print("Usage: python terminate_session.py <wa_id>")
        sys.exit(1)

    wa_id_to_terminate = sys.argv[1]
    asyncio.run(terminate_session(wa_id_to_terminate))