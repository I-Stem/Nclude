from redis import Redis
from redis.exceptions import ConnectionError, TimeoutError


class RedisCache:
    def __init__(self, host: str, port: int = 6379, password: str = None):
        """
        Initializes the Redis client with timeout support.

        :param host: Redis server hostname or IP address.
        :param port: Redis server port, default is 6379.
        :param password: Redis password, if authentication is enabled.
        """
        self.host = host
        self.port = port
        self.password = password
        self.client = None
        self.connect()

    def connect(self):
        """Establishes a connection to the Redis server with timeout handling."""
        try:
            self.client = Redis(
                host=self.host,
                port=self.port,
                password=self.password,
                decode_responses=True,
            )
            if self.client.ping():
                print("Connected to Redis successfully.")
        except (ConnectionError, TimeoutError) as e:
            print(f"Failed to connect to Redis: {repr(e)}")
        except Exception as e:
            print(f"Unexpected error: {repr(e)}")

    def set_value(self, key: str, value: str, expiry: int = None) -> bool:
        """Sets a value in Redis with an optional expiry time."""
        try:
            if expiry:
                self.client.setex(key, expiry, value)
            else:
                self.client.set(key, value)
            return True
        except Exception as e:
            print(f"Error setting value for key '{key}': {repr(e)}")
            return False

    def get_value(self, key: str) -> str:
        """Gets a value from Redis."""
        try:
            return self.client.get(key)
        except Exception as e:
            print(f"Error getting value for key '{key}': {repr(e)}")
            return None

    def delete_value(self, key: str) -> bool:
        """Deletes a key-value pair from Redis."""
        try:
            return self.client.delete(key) > 0
        except Exception as e:
            print(f"Error deleting key '{key}': {repr(e)}")
            return False

    def publish_message(self, channel: str, message: str) -> bool:
        """Publishes a message to a Redis Pub/Sub channel."""
        try:
            self.client.publish(channel, message)
            if not "data:image/png;base64," in message:
                print(f"Published message to channel '{channel}': {message}")
            else:
                print(f"Image published to channel '{channel}'")
            return True
        except Exception as e:
            print(f"Error publishing to channel '{channel}': {repr(e)}")
            return False

    def get_message(self, channel):
        pubsub = self.client.pubsub()
        pubsub.subscribe(channel)

        # Wait for message
        while True:
            message = pubsub.get_message(timeout=1.0)
            if message and message["type"] == "message":
                pubsub.unsubscribe()
                data = message["data"]
                if isinstance(data, bytes):
                    return data.decode("utf-8")
                return data

    def get_message_non_blocking(self, pubsub):
        """
        Checks for a message on a subscribed pubsub object without blocking.

        :param pubsub: A subscribed Redis pubsub object.
        :return: The message data or None if no message is available.
        """
        message = pubsub.get_message()
        if message and message["type"] == "message":
            data = message["data"]
            if isinstance(data, bytes):
                return data.decode("utf-8")
            return data
        return None