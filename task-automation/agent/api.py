import requests


def make_api_call(url, method="GET", headers=None, params=None, body=None, timeout=30):
    """
    Makes a generic API call.

    Args:
        url (str): The endpoint URL.
        method (str): HTTP method (e.g., 'GET', 'POST', 'PUT', 'DELETE'). Default is 'GET'.
        headers (dict): HTTP headers. Default is None.
        params (dict): Query parameters for the request. Default is None.
        body (dict or str): Request body (JSON or raw data). Default is None.
        timeout (int): Timeout for the request in seconds. Default is 30.

    Returns:
        requests.Response: The response object.

    Raises:
        requests.RequestException: If an error occurs during the request.
    """
    try:
        response = requests.request(
            method=method,
            url=url,
            headers=headers,
            params=params,
            json=body if isinstance(body, dict) else None,
            data=body if isinstance(body, str) else None,
            timeout=timeout,
        )
        return response
    except requests.RequestException as e:
        print(f"Error making {method} request to {url}: {e}")
        raise
