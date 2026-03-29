import logging
import sys
import logging_loki
from config.settings import get_settings
from logger.slack_logger import SlackHandler

# Global logger instance
logger = None


def get_logger():
    """Get the application logger, initializing it if necessary."""
    global logger
    if logger is None:
        logger = setup_logger()
    return logger


def setup_logger():
    """Set up and configure the application logger."""
    # Create logger if it doesn't exist
    logger = logging.getLogger("app")
    logger.setLevel(logging.INFO)

    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(
        logging.Formatter("%(asctime)s - %(name)s - %(levelname)s - %(message)s")
    )
    logger.addHandler(console_handler)

    # Initialize settings with default values in case of error
    settings = None
    try:
        settings = get_settings()
        logger.info("Setting up logger")
    except Exception as e:
        logger.warning(f"Error loading settings: {str(e)}")
        logger.warning("Continuing with basic console logging only")
        return logger

    # Add Grafana Cloud Loki logging handler if configured
    if settings.LOKI_ENABLED:
        # Ensure URL properly points to the Loki push API endpoint
        loki_push_url = f"{settings.LOKI_URL}/loki/api/v1/push"

        # Configure Loki handler for Grafana Cloud
        loki_handler = logging_loki.LokiHandler(
            url=loki_push_url,
            tags={"app": "b2b-agent-whatsapp", "env": settings.ENVIRONMENT},
            auth=(settings.LOKI_USERNAME, settings.LOKI_PASSWORD),
            version="1",
        )
        # Set the same formatter for Loki handler
        loki_handler.setFormatter(
            logging.Formatter("%(asctime)s - %(name)s - %(levelname)s - %(message)s")
        )
        logger.addHandler(loki_handler)
        logger.info("Loki handler configured successfully")

    # Add Slack handler for error alerts
    if settings.SLACK_ALERTS_ENABLED and settings.SLACK_WEBHOOK_URL:
        slack_handler = SlackHandler(
            channel=settings.SLACK_CHANNEL,
            webhook_url=settings.SLACK_WEBHOOK_URL,
            app_name="B2B WhatsApp Agent",
            mention_users=settings.SLACK_MENTION_USERS,
        )
        # Only send ERROR and CRITICAL logs to Slack
        slack_handler.setLevel(logging.ERROR)
        slack_handler.setFormatter(logging.Formatter("%(levelname)s: %(message)s"))
        logger.addHandler(slack_handler)
        logger.info("Slack error alerts configured successfully")

    return logger


# Initialize logger for backwards compatibility
logger = get_logger()
