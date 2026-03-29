"""
iTutor Redis cache operations.
"""

import json
import time
from typing import Dict, List, Optional, Any

from cache.redis import get_redis_manager
from logger.logging import get_logger

logger = get_logger()

# Default cache settings
DEFAULT_LESSON_TTL = 3600  # 60 minutes in seconds
DEFAULT_LESSON_LIST_TTL = 3600  # 60 minutes in seconds


def get_lesson_cache_key(user_id: str) -> str:
    """
    Generate Redis key for lesson cache.

    Args:
        user_id (str): The user ID

    Returns:
        str: Redis key for the lesson cache
    """
    return f"itutor:lesson:{user_id}"


def get_cursor_cache_key(user_id: str) -> str:
    """
    Generate Redis key for cursor cache.

    Args:
        user_id (str): The user ID

    Returns:
        str: Redis key for the cursor cache
    """
    return f"itutor:cursor:{user_id}"


def get_metadata_cache_key(user_id: str) -> str:
    """
    Generate Redis key for metadata cache.

    Args:
        user_id (str): The user ID

    Returns:
        str: Redis key for the metadata cache
    """
    return f"itutor:metadata:{user_id}"


def get_lesson_list_cache_key(book_name: str) -> str:
    """
    Generate Redis key for lesson list cache.

    Args:
        book_name (str): The book name

    Returns:
        str: Redis key for the lesson list cache
    """
    return f"itutor:lesson_list:{book_name.lower().replace(' ', '_')}"


async def cache_lesson_data(
    user_id: str,
    lesson_data: Dict[str, Any],
    book_name: str,
    chapter_name: str,
    ttl: int = DEFAULT_LESSON_TTL,
) -> bool:
    """
    Cache lesson data in Redis.

    Args:
        user_id (str): The user ID
        lesson_data (Dict[str, Any]): The lesson data
        book_name (str): Name of the book
        chapter_name (str): Name of the chapter
        ttl (int): Time to live in seconds

    Returns:
        bool: True if successful, False otherwise
    """
    try:
        redis_manager = await get_redis_manager()

        # Cache lesson sections
        lesson_key = get_lesson_cache_key(user_id)
        await redis_manager.set(lesson_key, json.dumps(lesson_data), ex=ttl)

        # Cache cursor (start at 0)
        cursor_key = get_cursor_cache_key(user_id)
        await redis_manager.set(cursor_key, "0", ex=ttl)

        # Cache metadata
        metadata_key = get_metadata_cache_key(user_id)
        metadata = {
            "book_name": book_name,
            "chapter_name": chapter_name,
            "title": lesson_data.get("title", ""),
            "total_sections": len(lesson_data.get("sections", [])),
            "loaded_at": time.time(),
        }
        await redis_manager.set(metadata_key, json.dumps(metadata), ex=ttl)

        logger.info(f"Lesson cached for user {user_id}: {lesson_data.get('title', '')}")
        return True

    except Exception as e:
        logger.error(f"Error caching lesson data: {e}")
        return False


async def get_cached_lesson_data(user_id: str) -> Optional[Dict[str, Any]]:
    """
    Get cached lesson data from Redis.

    Args:
        user_id (str): The user ID

    Returns:
        Optional[Dict[str, Any]]: Cached lesson data or None
    """
    try:
        redis_manager = await get_redis_manager()
        lesson_key = get_lesson_cache_key(user_id)

        cached_data = await redis_manager.get(lesson_key)
        if cached_data:
            return json.loads(cached_data)
        return None

    except Exception as e:
        logger.error(f"Error getting cached lesson data: {e}")
        return None


async def get_cached_cursor(user_id: str) -> int:
    """
    Get cached cursor position from Redis.

    Args:
        user_id (str): The user ID

    Returns:
        int: Current cursor position (0 if not found)
    """
    try:
        redis_manager = await get_redis_manager()
        cursor_key = get_cursor_cache_key(user_id)

        cached_cursor = await redis_manager.get(cursor_key)
        if cached_cursor:
            return int(cached_cursor)
        return 0

    except Exception as e:
        logger.error(f"Error getting cached cursor: {e}")
        return 0


async def set_cached_cursor(
    user_id: str, cursor: int, ttl: int = DEFAULT_LESSON_TTL
) -> bool:
    """
    Set cached cursor position in Redis.

    Args:
        user_id (str): The user ID
        cursor (int): The cursor position
        ttl (int): Time to live in seconds

    Returns:
        bool: True if successful, False otherwise
    """
    try:
        redis_manager = await get_redis_manager()
        cursor_key = get_cursor_cache_key(user_id)

        await redis_manager.set(cursor_key, str(cursor), ex=ttl)
        return True

    except Exception as e:
        logger.error(f"Error setting cached cursor: {e}")
        return False


async def get_cached_metadata(user_id: str) -> Optional[Dict[str, Any]]:
    """
    Get cached metadata from Redis.

    Args:
        user_id (str): The user ID

    Returns:
        Optional[Dict[str, Any]]: Cached metadata or None
    """
    try:
        redis_manager = await get_redis_manager()
        metadata_key = get_metadata_cache_key(user_id)

        cached_metadata = await redis_manager.get(metadata_key)
        if cached_metadata:
            return json.loads(cached_metadata)
        return None

    except Exception as e:
        logger.error(f"Error getting cached metadata: {e}")
        return None


async def extend_cache_ttl(user_id: str, ttl: int = DEFAULT_LESSON_TTL) -> bool:
    """
    Extend TTL for all cached lesson data.

    Args:
        user_id (str): The user ID
        ttl (int): New time to live in seconds

    Returns:
        bool: True if successful, False otherwise
    """
    try:
        redis_manager = await get_redis_manager()

        # Extend TTL for all lesson-related keys
        keys = [
            get_lesson_cache_key(user_id),
            get_cursor_cache_key(user_id),
            get_metadata_cache_key(user_id),
        ]

        for key in keys:
            await redis_manager.expire(key, ttl)

        return True

    except Exception as e:
        logger.error(f"Error extending cache TTL: {e}")
        return False


async def clear_lesson_cache(user_id: str) -> bool:
    """
    Clear all cached lesson data for a conversation.

    Args:
        user_id (str): The user ID

    Returns:
        bool: True if successful, False otherwise
    """
    try:
        redis_manager = await get_redis_manager()

        # Delete all lesson-related keys
        keys = [
            get_lesson_cache_key(user_id),
            get_cursor_cache_key(user_id),
            get_metadata_cache_key(user_id),
        ]

        for key in keys:
            await redis_manager.delete(key)

        logger.info(f"Cleared lesson cache for user {user_id}")
        return True

    except Exception as e:
        logger.error(f"Error clearing lesson cache: {e}")
        return False


async def get_cached_lesson_list(book_name: str) -> Optional[List[str]]:
    """
    Get cached lesson list from Redis.

    Args:
        book_name (str): The book name

    Returns:
        Optional[List[str]]: Cached lesson list or None
    """
    try:
        redis_manager = await get_redis_manager()
        cache_key = get_lesson_list_cache_key(book_name)

        cached_data = await redis_manager.get(cache_key)
        if cached_data:
            return json.loads(cached_data)
        return None

    except Exception as e:
        logger.error(f"Error getting cached lesson list: {e}")
        return None


async def cache_lesson_list(
    book_name: str, chapters: List[str], ttl: int = DEFAULT_LESSON_LIST_TTL
) -> bool:
    """
    Cache lesson list in Redis.

    Args:
        book_name (str): The book name
        chapters (List[str]): List of chapter names
        ttl (int): Time to live in seconds

    Returns:
        bool: True if successful, False otherwise
    """
    try:
        redis_manager = await get_redis_manager()
        cache_key = get_lesson_list_cache_key(book_name)

        await redis_manager.set(cache_key, json.dumps(chapters), ex=ttl)
        logger.info(
            f"Lesson list cached for book {book_name}: {len(chapters)} chapters"
        )
        return True

    except Exception as e:
        logger.error(f"Error caching lesson list: {e}")
        return False
