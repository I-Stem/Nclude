from api import make_api_call


class Nclude:
    def __init__(self, url):
        self.url = url
        self.token = None
        self.scope = None
        self.user_id = None
        self.has_user_info = False
        return

    async def handle_nclude_action(self, input):
        if input["action"] == "login":
            return self.login(input["email"], input["password"])
        elif input["action"] == "get_news_articles":
            return self.get_news_articles(
                input.get("news_source"),
                input.get("news_category"),
                input.get("news_page"),
                input.get("news_limit"),
                input.get("news_language"),
            )
        elif input["action"] == "get_all_jobs":
            return self.get_all_jobs(
                input.get("jobs_category"),
                input.get("jobs_page"),
                input.get("jobs_limit"),
            )
        elif input["action"] == "get_recommended_jobs":
            return self.get_recommended_jobs()

    def _get_auth_headers(self):
        """Constructs authorization headers if a token is available."""
        headers = {"accept": "application/json"}
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers

    def login(self, email, password):
        """
        Authenticates the user with the provided email and password.

        Args:
            email (str): User's email address.
            password (str): User's password.

        Returns:
            dict: A dictionary containing the login status and additional information.
        """
        url = f"{self.url}/v1/api/auth/login"
        body = {"email": email, "password": password}
        headers = {"Content-Type": "application/json"}

        response = make_api_call(url=url, method="POST", headers=headers, body=body)

        if response is not None and response.status_code == 200:
            try:
                data = response.json()
                self.token = data.get("token")
                self.scope = data.get("scope")
                self.user_id = data.get("userId")
                self.has_user_info = data.get("hasUserInfo", False)

                return response.json()
            except ValueError:
                return {
                    "success": False,
                    "message": "Invalid response format from server",
                    "data": None,
                }
        else:
            return response.json()

    def get_news_articles(
        self, source=None, category=None, page=None, limit=None, lang=None
    ):
        """
        Fetches the latest news articles.

        Args:
            source (str, optional): News source (e.g., 'bbc'). If not provided, it won't be sent in the request.
            category (str, optional): News category (e.g., 'sports'). If not provided, it won't be sent in the request.
            page (int, optional): Page number for pagination. If not provided, it won't be sent in the request.
            limit (int, optional): Number of articles to fetch. If not provided, it won't be sent in the request.
            lang (str, optional): Language of the news (e.g., 'hin' for Hindi). If not provided, it won't be sent in the request.

        Returns:
            requests.Response or None: The response object or None if an error occurs.
        """
        url = f"{self.url}/v1/api/news/get-latest-news"

        # Build the parameters dictionary dynamically
        params = {}
        if source is not None:
            params["source"] = source
        if category is not None:
            params["category"] = category
        if page is not None:
            params["page"] = page
        else:
            params["page"] = 1
        if limit is not None:
            params["limit"] = limit
        else:
            params["limit"] = 10
        if lang is not None:
            params["lang"] = lang

        headers = self._get_auth_headers()
        response = make_api_call(url=url, method="GET", headers=headers, params=params)
        return response.json()

    def get_all_jobs(
        self,
        category=None,
        page=None,
        limit=None,
    ):
        url = f"{self.url}/v1/api/jobs/allJobs"

        # Build the parameters dictionary dynamically
        params = {}
        if category is not None:
            params["category"] = category
        if page is not None:
            params["page"] = page
        else:
            params["page"] = 1
        if limit is not None:
            params["limit"] = limit
        else:
            params["limit"] = 10

        headers = self._get_auth_headers()
        response = make_api_call(url=url, method="GET", headers=headers, params=params)
        return response.json()

    def get_recommended_jobs(
        self,
    ):
        url = f"{self.url}/v1/api/jobs/allJobs/recommended"

        headers = self._get_auth_headers()
        response = make_api_call(
            url=url,
            method="GET",
            headers=headers,
        )
        return response.json()


# if __name__ == "__main__":
#     nclude = Nclude(url="https://your-nclude-url")
#     response = nclude.login(email="your@email.com", password="your-password")
#     print(response.json())
