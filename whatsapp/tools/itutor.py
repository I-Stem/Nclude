"""
iTutor - "Lesson Player" tool.
"""

from __future__ import annotations
import json
from typing import Dict, List, Optional, Any

from config.settings import get_settings
from logger.logging import get_logger
from utils.s3 import S3Utils
from cache.itutor import (
    cache_lesson_data,
    get_cached_lesson_data,
    get_cached_cursor,
    set_cached_cursor,
    get_cached_metadata,
    extend_cache_ttl,
    clear_lesson_cache,
    get_cached_lesson_list,
    cache_lesson_list,
    DEFAULT_LESSON_TTL,
    DEFAULT_LESSON_LIST_TTL,
)
from botocore.exceptions import ClientError

# Initialize settings and utilities
settings = get_settings()
s3_utils = S3Utils(bucket_name=settings.ITUTOR_AWS_BUCKET_NAME)
logger = get_logger()


async def _load_lesson_from_s3(
    book_name: str, chapter_name: str
) -> Optional[Dict[str, Any]]:
    """
    Load lesson from S3.

    Args:
        book_name (str): Name of the book
        chapter_name (str): Name of the chapter

    Returns:
        Optional[Dict[str, Any]]: Lesson data or None if not found
    """
    try:
        # Fetch from S3
        book_name = book_name.lower().replace(" ", "_")
        json_file = s3_utils.get_file_from_s3(book_name)
        book = json.loads(json_file)

        for item in book:
            if item["title"] == chapter_name:
                raw_json = item
                break
        else:
            logger.error(f"Chapter not found: {chapter_name}")
            return None

        # Validate structure
        if not all(k in raw_json for k in ["title", "sections"]):
            logger.error(f"Invalid lesson structure: {raw_json}")
            return None

        return raw_json

    except ClientError as e:
        if e.response["Error"]["Code"] == "NoSuchKey":
            logger.warning(f"Lesson not found in S3: {book_name}")
        else:
            logger.error(f"S3 error loading lesson: {str(e)}")
        return None
    except (json.JSONDecodeError, ValueError) as e:
        logger.error(f"Invalid lesson JSON from S3: {str(e)}")
        return None
    except Exception as e:
        logger.error(f"Error loading lesson from S3: {str(e)}")
        return None


async def list_available_lessons(book_name: str) -> List[str]:
    """
    List available chapters for a given book with Redis caching.

    Parameters
    ---
    book_name : str
        Name of the book (e.g., "class_10_science.json", "class_7_maths.json", "class_6_english.json")

    Returns
    ---
    List[str]
        List of available chapters, or error message
    """
    logger.info(f"Listing available lessons for book: {book_name}")

    # Try to get from cache first
    cached_chapters = await get_cached_lesson_list(book_name)
    if cached_chapters:
        logger.info(
            f"Retrieved {len(cached_chapters)} chapters from cache for book: {book_name}"
        )
        return cached_chapters

    # If not in cache, fetch from S3
    try:
        book_name_normalized = book_name.lower().replace(" ", "_")
        json_file = s3_utils.get_file_from_s3(book_name_normalized)
        book = json.loads(json_file)

        chapters = [item["title"] for item in book]

        # Cache the result for 60 minutes
        await cache_lesson_list(book_name, chapters)

        logger.info(
            f"Fetched and cached {len(chapters)} chapters for book: {book_name}"
        )
        return chapters

    except ClientError as e:
        if e.response["Error"]["Code"] == "NoSuchKey":
            return [f"No lessons found for book '{book_name}'."]
        else:
            logger.error(f"S3 error fetching index: {str(e)}")
            return ["Error fetching lesson index. Please try again."]
    except json.JSONDecodeError as e:
        logger.error(f"Invalid index JSON: {str(e)}")
        return ["Received invalid lesson format from S3."]
    except Exception as e:
        logger.error(f"Error in list_available_lessons: {str(e)}")
        return [f"An unexpected error occurred: {str(e)}"]


async def teach_chapter(
    book_name: str,
    chapter_name: str,
    user_id: str,
    action: str = "next",
) -> str:
    """
    Deliver an interactive lesson chapter to the student by returning the text content for the agent to speak.
    Uses Redis caching with conversation ID to remember position.
    Supports navigating the content using the `action` parameter without losing place.

    Parameters
    ---
    book_name : str
        Name of the book (e.g., "class_10_science.json", "class_7_maths.json", "class_6_english.json")
    chapter_name : str
        Name of the chapter
    action : str
        Navigation option. One of:
        - "next" (default): advance and return the next section
        - "previous"/"prev": return the section before the last served (does not move the cursor)
        - "repeat"/"current": return the last served section again (does not move the cursor)
    user_id : str
        Unique identifier for the user (used for caching)

    Returns
    ---
    str
        The content to be spoken by the agent, or an informational message on errors/completion
    """
    logger.info(
        f"iTutor tool called with book_name: {book_name}, chapter_name: {chapter_name}, action: {action}, user_id: {user_id}"
    )

    # Check if we need to resume existing lesson or load a new one
    metadata = await get_cached_metadata(user_id)
    if metadata and (
        metadata["book_name"].lower() != book_name.lower()
        or metadata["chapter_name"].lower() != chapter_name.lower()
    ):
        # A different lesson is now requested – clear previous progress
        await clear_lesson_cache(user_id)
        metadata = None

    # Load / cache lesson package if not already loaded for this conversation
    if metadata is None:
        lesson_data = await get_cached_lesson_data(user_id)
        if not lesson_data:
            # Load from S3 and cache
            raw_json = await _load_lesson_from_s3(book_name, chapter_name)
            if not raw_json:
                return (
                    f"Failed to load lesson for '{book_name} - {chapter_name}'. "
                    "It may not exist or there was an error. Use list_available_lessons to check availability."
                )

            # Cache the lesson data
            if not await cache_lesson_data(user_id, raw_json, book_name, chapter_name):
                return "Failed to cache lesson data. Please try again."

    # Extend TTL for all cached data (reset timer on activity)
    await extend_cache_ttl(user_id)

    # Normalize action
    nav = (action or "next").strip().lower()

    if nav in ("prev", "previous"):
        # Non-destructive: return the section before the last served
        cursor = await get_cached_cursor(user_id)
        if cursor <= 0:
            return "We haven't started the chapter yet. Say 'next' to begin."

        lesson_data = await get_cached_lesson_data(user_id)
        if not lesson_data or cursor - 1 >= len(lesson_data.get("sections", [])):
            return "No previous section available."

        prev_section = lesson_data["sections"][cursor - 1]
        speech_text = prev_section.get("spoken_content") or str(prev_section)
        logger.debug(f"Returning previous section: {speech_text[:100]}...")
        return speech_text

    if nav in ("repeat", "current"):
        # Non-destructive: repeat the most recently served section
        cursor = await get_cached_cursor(user_id)
        if cursor <= 0:
            return "We haven't started the chapter yet. Say 'next' to begin."

        lesson_data = await get_cached_lesson_data(user_id)
        if not lesson_data or cursor - 1 >= len(lesson_data.get("sections", [])):
            return "No current section available."

        current_section = lesson_data["sections"][cursor - 1]
        speech_text = current_section.get("spoken_content") or str(current_section)
        logger.debug(f"Returning current section: {speech_text[:100]}...")
        return speech_text

    # Default behavior: advance to next section and return it
    lesson_data = await get_cached_lesson_data(user_id)
    if not lesson_data:
        return "Lesson data not found. Please try loading the lesson again."

    cursor = await get_cached_cursor(user_id)
    sections = lesson_data.get("sections", [])

    if cursor >= len(sections):
        # Already finished, provide closing message and clear state
        closing = "Great work! We've finished the chapter. Do you have any questions?"
        await clear_lesson_cache(user_id)
        logger.debug("Lesson finished; returning closing message and clearing state.")
        return closing

    # Get next section and advance cursor
    next_section = sections[cursor]
    await set_cached_cursor(user_id, cursor + 1)

    speech_text = next_section.get("spoken_content") or str(next_section)
    logger.info(f"Returning next section: {speech_text[:100]}...")
    return speech_text
