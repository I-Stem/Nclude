"""Storage utilities for S3."""

import boto3
from botocore.exceptions import ClientError
from config.settings import get_settings
from logger.logging import get_logger

logger = get_logger()


class S3Utils:
    """Client for interacting with AWS S3 storage."""

    def __init__(self, bucket_name: str = None):
        """Initialize the S3 client with configuration from settings."""
        settings = get_settings()
        try:
            self.s3_client = boto3.client(
                "s3",
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=settings.AWS_REGION,
            )
            self.bucket_name = bucket_name if bucket_name else settings.AWS_BUCKET_NAME
            self.region = settings.AWS_REGION
        except Exception as e:
            logger.error(f"Failed to initialize S3 client: {str(e)}")
            raise Exception(f"S3 client initialization failed: {str(e)}")

    def get_file_from_s3(self, file_path: str) -> str:
        """
        Get a file from S3.

        Args:
            file_path: Path of the file in S3

        Returns:
            Content of the file
        """
        try:
            response = self.s3_client.get_object(Bucket=self.bucket_name, Key=file_path)
            return response["Body"].read().decode("utf-8")
        except ClientError as e:
            if e.response["Error"]["Code"] == "AccessDenied":
                logger.error(
                    f"Access denied to bucket '{self.bucket_name}' or file '{file_path}'. Check AWS credentials and permissions."
                )
            elif e.response["Error"]["Code"] == "NoSuchKey":
                logger.error(
                    f"File '{file_path}' not found in bucket '{self.bucket_name}'"
                )
            else:
                logger.error(f"S3 client error getting file: {str(e)}")
            raise Exception(f"S3 client error getting file: {str(e)}")
        except Exception as e:
            logger.error(f"Error getting file: {str(e)}")
            raise Exception(f"Error getting file: {str(e)}")
