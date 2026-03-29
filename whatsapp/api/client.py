"""API client for interacting with external services."""

import aiohttp
from typing import Dict, Any, Optional
from config.settings import get_settings
from logger.logging import logger


class APIClient:
    """Client for interacting with the B2B WhatsApp Agent API."""

    def __init__(self):
        """Initialize the API client with configuration from settings."""
        self.base_url = get_settings().API_BASE_URL
        self.headers = {
            "X-Agent-Service-Key": get_settings().X_AGENT_SERVICE_KEY,
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Connection": "keep-alive",
        }
        self.timeout = aiohttp.ClientTimeout(total=30)

    async def _make_request(
        self,
        method: str,
        endpoint: str,
        params: Optional[Dict[str, Any]] = None,
        json_data: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        """
        Make a request to the API.

        Args:
            method: HTTP method (GET, POST, PUT, DELETE)
            endpoint: API endpoint
            params: Query parameters
            json_data: JSON body data
            headers: Additional headers

        Returns:
            The JSON response from the API

        Raises:
            APIError: If the API returns an error
            ServiceError: If the request fails
        """
        request_headers = self.headers.copy()
        if headers:
            request_headers.update(headers)

        url = f"{self.base_url}{endpoint}"

        try:
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                request_method = getattr(session, method.lower())

                logger.debug(f"Making {method} request to {url}")

                async with request_method(
                    url, params=params, json=json_data, headers=request_headers
                ) as response:
                    try:
                        data = await response.json()
                    except Exception:
                        data = await response.text()

                    logger.debug(f"API Response: Status Code - {response.status}")

                    if response.status >= 400:
                        error_msg = f"API error: {response.status}, Response: {data}"
                        logger.error(error_msg)
                        raise Exception(error_msg)

                    return data

        except aiohttp.ClientError as e:
            error_msg = f"API request failed: {str(e)}"
            logger.error(error_msg)
            raise Exception(error_msg)
