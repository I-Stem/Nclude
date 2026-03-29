import logging
import requests
import traceback
from datetime import datetime
from config.settings import get_settings


class SlackHandler(logging.Handler):
    """Custom logging handler that sends log messages to Slack using incoming webhooks."""

    def __init__(
        self, channel, webhook_url=None, token=None, app_name=None, mention_users=None
    ):
        """
        Initialize the Slack logging handler.

        Args:
            channel: The Slack channel to post to (included in message, webhook determines actual destination)
            webhook_url: The Slack incoming webhook URL
            token: Legacy bot token (not used with webhooks)
            app_name: Name of the application for message context
            mention_users: List of user IDs to mention on errors
        """
        logging.Handler.__init__(self)
        self.channel = channel
        self.webhook_url = webhook_url
        self.app_name = app_name or "B2B WhatsApp Agent"
        self.mention_users = mention_users or []
        self.settings = get_settings()

    def emit(self, record):
        """
        Send the log message to Slack.

        Args:
            record: The log record to send
        """
        if not self.webhook_url:
            print("Slack webhook URL not configured")
            return

        try:
            # Only process ERROR level and above
            if record.levelno < logging.ERROR:
                return

            # Get the full stack trace if it's an exception
            if record.exc_info:
                exc_text = "".join(traceback.format_exception(*record.exc_info))
            else:
                exc_text = None

            # Format the message
            message = self.format(record)

            # Create mentions string if needed
            mentions = ""
            if self.mention_users:
                mentions = " ".join([f"<@{user_id}>" for user_id in self.mention_users])

            # Build blocks for better formatting
            blocks = [
                {
                    "type": "section",
                    "text": {
                        "type": "mrkdwn",
                        "text": f"*:rotating_light: ERROR ALERT :rotating_light:*\n{mentions}",
                    },
                },
                {"type": "divider"},
                {
                    "type": "section",
                    "fields": [
                        {"type": "mrkdwn", "text": f"*App:*\n{self.app_name}"},
                        {
                            "type": "mrkdwn",
                            "text": f"*Environment:*\n{self.settings.ENVIRONMENT}",
                        },
                        {"type": "mrkdwn", "text": f"*Level:*\n{record.levelname}"},
                        {
                            "type": "mrkdwn",
                            "text": f"*Time:*\n{self.format_time(record.created)}",
                        },
                    ],
                },
                {
                    "type": "section",
                    "text": {
                        "type": "mrkdwn",
                        "text": f"*Error Message:*\n```{message}```",
                    },
                },
            ]

            # Add exception info if available
            if exc_text:
                blocks.append(
                    {
                        "type": "section",
                        "text": {
                            "type": "mrkdwn",
                            "text": f"*Traceback:*\n```{exc_text[:1500]}```",  # Limit length
                        },
                    }
                )

            # Add source info
            blocks.append(
                {
                    "type": "context",
                    "elements": [
                        {
                            "type": "mrkdwn",
                            "text": f"*Source:* {record.pathname}:{record.lineno} in {record.funcName}()",
                        }
                    ],
                }
            )

            # Prepare payload for incoming webhook
            payload = {
                "channel": self.channel,  # This is optional and can be configured in the webhook settings
                "blocks": blocks,
                "text": f"Error in {self.app_name}: {message[:100]}...",  # Fallback text
            }

            # Send to Slack using incoming webhook
            response = requests.post(
                self.webhook_url,
                json=payload,
                headers={"Content-Type": "application/json"},
            )

            if response.status_code != 200:
                print(
                    f"Failed to send Slack alert via webhook: {response.status_code} - {response.text}"
                )

        except Exception as e:
            print(f"Unexpected error in SlackHandler: {str(e)}")

    def format_time(self, timestamp):
        """Format the timestamp for Slack display"""
        dt = datetime.fromtimestamp(timestamp)
        return dt.strftime("%Y-%m-%d %H:%M:%S")
