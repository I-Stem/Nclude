from playwright.async_api import async_playwright
from playwright_stealth import stealth_async
import base64
import json
import os
import httpx
import asyncio

env = os.environ.get("ENV", "DEV")

# Single user agent to avoid detection
USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.6913.75 Safari/537.36"


async def is_proxy_up(proxy_url, test_url="http://www.google.com", timeout=10):
    try:
        async with asyncio.timeout(timeout):
            async with httpx.AsyncClient(
                proxy=proxy_url,
                timeout=httpx.Timeout(
                    connect=timeout, read=timeout, write=timeout, pool=timeout
                ),
            ) as client:
                response = await client.get(test_url)
                return response.status_code == 200
    except asyncio.TimeoutError:
        print(f"Proxy check timed out after {timeout} seconds")
        return False
    except Exception as e:
        print(f"Proxy check failed: {e}")
        return False


class Browser:
    def __init__(
        self, headless=False, width=1280, height=720, redis_client=None, userid=None
    ):
        self.browser = None
        self.page = None
        self.headless = headless
        self.width = width
        self.height = height
        self.context = None
        self.redis_client = redis_client
        self.userid = userid

    async def handle_browser_action(self, input):
        if input["action"] == "launch":
            open_browser_output, open_browser_status = await self.open_browser(
                input["url"]
            )
            if open_browser_status is False:
                return None, open_browser_output

            open_url_output, open_url_status = await self.go_to_url(input["url"])
            if open_url_status is False:
                return None, open_url_output

            return await self.take_screenshot(), None
        elif input["action"] == "go_to_url":
            go_to_url_output, go_to_url_status = await self.go_to_url(input["url"])
            if go_to_url_status is False:
                return None, go_to_url_output
            return await self.take_screenshot(), None
        elif input["action"] == "click":
            x, y = map(int, input["coordinate"].split(","))
            click_output, click_status = await self.click_at_coordinate(x, y)
            if click_status is False:
                return None, click_output
            return await self.take_screenshot(), None
        elif input["action"] == "type":
            type_output, type_status = await self.enter_text(input["text"])
            if type_status is False:
                return None, type_output
            return await self.take_screenshot(), None
        elif input["action"] == "scroll_down":
            scroll_down_output, scroll_down_status = await self.scroll_page("down")
            if scroll_down_status is False:
                return None, scroll_down_output
            return await self.take_screenshot(), None
        elif input["action"] == "scroll_up":
            scroll_up_output, scroll_up_status = await self.scroll_page("up")
            if scroll_up_status is False:
                return None, scroll_up_output
            return await self.take_screenshot(), None
        elif input["action"] == "close":
            await self.close_browser()
            return None, "Browser Closed"
        elif input["action"] == "screenshot":
            return (await self.take_screenshot(), None)

    async def open_browser(self, url=None):
        try:
            use_proxy = False
            if env == "PROD":
                proxy_url = os.environ.get("PROXY_URL")
                use_proxy = await is_proxy_up(proxy_url)
                if not use_proxy:
                    print("Proxy is not available. Proceeding without proxy.")
                else:
                    print("Proxy is available. Proceeding with proxy.")

            # Use standard playwright approach
            playwright = await async_playwright().start()
            self.browser = await playwright.chromium.launch(
                headless=self.headless,
                **(
                    {}
                    if env == "DEV"
                    else {
                        "args": ["--disable-gpu", "--single-process"],
                        "proxy": (
                            {
                                "server": os.environ.get("PROXY_SERVER"),
                                "username": os.environ.get("PROXY_USERNAME"),
                                "password": os.environ.get("PROXY_PASSWORD"),
                            }
                            if use_proxy
                            else None
                        ),
                    }
                ),
            )
            self.context = await self.browser.new_context(
                user_agent=USER_AGENT,
                viewport={"width": self.width, "height": self.height},
                # Additional context options to avoid detection
                java_script_enabled=True,
                permissions=["notifications"],
                geolocation={
                    "latitude": 28.6139,
                    "longitude": 77.2090,
                },  # New Delhi, India
                locale="en-IN",
                timezone_id="Asia/Kolkata",
            )
            self.page = await self.context.new_page()

            # Apply stealth_async after page creation
            await stealth_async(self.page)

            print(f"Using User-Agent: {USER_AGENT}")
            print("Playwright-stealth (stealth_async) applied")
            return f"Opened the browser", True
        except Exception as e:
            print(e)
            return f"Error opening browser: {str(e)}", False

    async def go_to_url(self, url):
        try:
            await self.page.goto(url)
            return f"Opened the URL {url}", True
        except Exception as e:
            return f"Error opening URL: {str(e)}", False

    async def click_at_coordinate(self, x, y):
        try:
            # Store the current number of pages before clicking
            pages_before = len(self.context.pages)

            await self.page.mouse.click(x, y)

            # Wait briefly to allow new tab to open if click triggers one
            await asyncio.sleep(0.5)

            # Check if a new tab was opened
            pages_after = self.context.pages
            if len(pages_after) > pages_before:
                # A new tab was opened, switch to it
                new_page = pages_after[-1]  # Get the newest page
                self.page = new_page
                return (
                    f"Clicked at coordinates ({x}, {y}). New tab opened and switched to it.",
                    True,
                )

            return f"Clicked at coordinates ({x}, {y})", True
        except Exception as e:
            return f"Error clicking at coordinates ({x}, {y}): {str(e)}", False

    async def enter_text(self, text):
        try:
            await self.page.keyboard.type(text)
            return f"Entered the text: {text}", True
        except Exception as e:
            return f"Error entering text: {str(e)}", False

    async def scroll_page(self, direction):
        try:
            if direction == "down":
                await self.page.evaluate("window.scrollBy(0, window.innerHeight)")
            elif direction == "up":
                await self.page.evaluate("window.scrollBy(0, -window.innerHeight)")
            return f"Scrolled one page {direction}", True
        except Exception as e:
            return f"Error scrolling: {str(e)}", False

    async def take_screenshot(self):
        try:
            await asyncio.sleep(2)
            screenshot_bytes = await self.page.screenshot()
            screenshot_base64 = base64.b64encode(screenshot_bytes).decode("utf-8")
            return screenshot_base64
        except Exception as e:
            return f"Error taking screenshot: {str(e)}"

    async def close_browser(self):
        if self.browser:
            await self.browser.close()
        else:
            raise Exception("Browser not opened or already closed.")
