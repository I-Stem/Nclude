import os
import time
from logger.logging import get_logger

logger = get_logger()


def remove_local_media_file(file_path):
    try:
        if os.path.isfile(file_path):
            time.sleep(5)
            os.remove(file_path)
            logger.info(f"Removed local media file: {file_path}")
    except Exception as e:
        logger.error(f"Failed to remove local media file {file_path}: {e}")
