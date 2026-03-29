import os
import asyncio
from typing import Optional, Dict, Any, Union
from contextlib import asynccontextmanager
import redis.asyncio as redis
from config.settings import get_settings
from logger.logging import get_logger
import uuid
import json

settings = get_settings()
logger = get_logger()


class RedisManager:
    """Manages Redis connections with connection pooling"""

    def __init__(self):
        self._pool: Optional[redis.ConnectionPool] = None
        self._client: Optional[redis.Redis] = None
        self._connection_params: Dict[str, Any] = {}

    async def initialize(self, connection_params: Optional[Dict[str, Any]] = None):
        """
        Initialize the Redis connection pool

        Args:
            connection_params: Redis connection parameters. If None, uses settings.
        """
        if connection_params:
            self._connection_params = connection_params
        else:
            # Use settings for connection
            self._connection_params = {
                "host": settings.REDIS_HOST,
                "port": settings.REDIS_PORT,
                "username": (
                    settings.REDIS_USERNAME if settings.REDIS_USERNAME else None
                ),
                "password": (
                    settings.REDIS_PASSWORD if settings.REDIS_PASSWORD else None
                ),
                "db": settings.REDIS_DB,
                "decode_responses": True,
                "max_connections": 20,
                "retry_on_timeout": True,
                "socket_keepalive": True,
            }

        try:
            self._pool = redis.ConnectionPool(**self._connection_params)
            self._client = redis.Redis(connection_pool=self._pool)

            # Test the connection
            await self._client.ping()

            logger.info("Redis connection pool initialized successfully")
        except Exception as e:
            raise Exception(f"Failed to initialize Redis connection pool: {e}")

    async def close(self):
        """Close the Redis connection pool"""
        if self._client:
            await self._client.close()
        if self._pool:
            await self._pool.disconnect()
        logger.info("Redis connection pool closed")

    @property
    def client(self) -> Optional[redis.Redis]:
        """Get the Redis client"""
        return self._client

    @asynccontextmanager
    async def get_connection(self):
        """
        Get a Redis connection from the pool

        Usage:
            async with redis_manager.get_connection() as conn:
                result = await conn.get("key")
        """
        if not self._client:
            raise Exception("Redis client not initialized. Call initialize() first.")

        yield self._client

    # Key-value operations
    async def set(
        self, key: str, value: Union[str, int, float, bytes], ex: Optional[int] = None
    ) -> bool:
        """Set a key-value pair with optional expiration"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.set(key, value, ex=ex)

    async def get(self, key: str) -> Optional[str]:
        """Get a value by key"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.get(key)

    async def delete(self, key: str) -> int:
        """Delete a key"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.delete(key)

    async def exists(self, key: str) -> bool:
        """Check if a key exists"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return bool(await self._client.exists(key))

    async def expire(self, key: str, seconds: int) -> bool:
        """Set expiration time for a key"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.expire(key, seconds)

    # Hash operations
    async def hset(self, name: str, mapping: Dict[str, Any]) -> int:
        """Set hash fields"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.hset(name, mapping=mapping)

    async def hget(self, name: str, key: str) -> Optional[str]:
        """Get hash field value"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.hget(name, key)

    async def hgetall(self, name: str) -> Dict[str, str]:
        """Get all hash fields"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.hgetall(name)

    # List operations
    async def lpush(self, name: str, *values) -> int:
        """Push values to the left of a list"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.lpush(name, *values)

    async def rpush(self, name: str, *values) -> int:
        """Push values to the right of a list"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.rpush(name, *values)

    async def lpop(self, name: str) -> Optional[str]:
        """Pop value from the left of a list"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.lpop(name)

    async def rpop(self, name: str) -> Optional[str]:
        """Pop value from the right of a list"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.rpop(name)

    async def lrange(self, name: str, start: int, end: int) -> list:
        """Get list range"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.lrange(name, start, end)

    # Set operations
    async def sadd(self, name: str, *values) -> int:
        """Add values to a set"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.sadd(name, *values)

    async def srem(self, name: str, *values) -> int:
        """Remove values from a set"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.srem(name, *values)

    async def smembers(self, name: str) -> set:
        """Get all members of a set"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.smembers(name)

    # Utility operations
    async def ping(self) -> bool:
        """Ping Redis server"""
        if not self._client:
            raise Exception("Redis client not initialized")
        try:
            await self._client.ping()
            return True
        except Exception:
            return False

    async def flushdb(self) -> bool:
        """Flush the current database"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.flushdb()

    async def acquire_lock(self, lock_key: str, expiry: int = 15) -> Optional[str]:
        lock_id = str(uuid.uuid4())
        if await self._client.set(lock_key, lock_id, nx=True, ex=expiry):
            logger.info(f"Lock acquired with ID {lock_id}")
            return lock_id
        logger.info("Lock already held by another subscriber.")
        return None

    async def release_lock(self, lock_key: str, lock_id: str):
        current_lock_id = await self._client.get(lock_key)
        if current_lock_id == lock_id:
            await self._client.delete(lock_key)
            logger.info("Lock released.")

    async def publish(self, channel: str, message: str):
        await self._client.publish(channel, message)
        logger.info(f"Published message to {channel}: {message}")

    async def subscribe(self, pattern: str):
        pubsub = self._client.pubsub()
        await pubsub.psubscribe(pattern)
        return pubsub

    async def setex(self, key: str, seconds: int, value: Union[str, int, float, bytes]) -> bool:
        """Set a key-value pair with expiration"""
        if not self._client:
            raise Exception("Redis client not initialized")
        return await self._client.setex(key, seconds, value)

# Global Redis manager instance
redis_manager = RedisManager()


async def get_redis_manager() -> RedisManager:
    """Get the global Redis manager instance"""
    return redis_manager


async def initialize_redis():
    """Initialize the global Redis connection pool"""
    await redis_manager.initialize()


async def close_redis():
    """Close the global Redis connection pool"""
    await redis_manager.close()
    logger.info("Redis connection pool closed successfully")
