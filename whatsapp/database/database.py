from typing import Optional, Dict, Any
from contextlib import asynccontextmanager
import asyncpg
from config.settings import get_settings
from logger.logging import get_logger

settings = get_settings()
logger = get_logger()


class DatabaseManager:
    """Manages PostgreSQL database connections with connection pooling"""

    def __init__(self):
        self._pool: Optional[asyncpg.Pool] = None
        self._connection_params: Dict[str, Any] = {}

    async def initialize(self, connection_params: Optional[Dict[str, Any]] = None):
        """
        Initialize the database connection pool

        Args:
            connection_params: Database connection parameters. If None, uses environment variables.
        """
        if connection_params:
            self._connection_params = connection_params
        else:
            # Use environment variables for connection
            settings = get_settings()

            self._connection_params = {
                "host": settings.DB_HOST,
                "port": settings.DB_PORT,
                "user": settings.DB_USER,
                "password": settings.DB_PASSWORD,
                "database": settings.DB_NAME,
                "min_size": settings.DB_MIN_SIZE,
                "max_size": settings.DB_MAX_SIZE,
            }

        try:
            self._pool = await asyncpg.create_pool(**self._connection_params)
            logger.info(
                f"Database connection pool initialized successfully with pool size {self._connection_params.get('min_size')}-{self._connection_params.get('max_size')}"
            )
        except Exception as e:
            raise Exception(f"Failed to initialize database connection pool: {e}")

    async def close(self):
        """Close the database connection pool"""
        if self._pool:
            await self._pool.close()
            logger.info("Database connection pool closed")

    @property
    def pool(self) -> Optional[asyncpg.Pool]:
        """Get the connection pool"""
        return self._pool

    @asynccontextmanager
    async def get_connection(self):
        """
        Get a database connection from the pool

        Usage:
            async with db_manager.get_connection() as conn:
                result = await conn.fetch("SELECT * FROM table")
        """
        if not self._pool:
            raise Exception("Database pool not initialized. Call initialize() first.")

        async with self._pool.acquire() as connection:
            yield connection

    async def execute(self, query: str, *args, **kwargs) -> str:
        """
        Execute a query that doesn't return data (INSERT, UPDATE, DELETE)

        Args:
            query: SQL query to execute
            *args: Query parameters

        Returns:
            Status message
        """
        async with self.get_connection() as conn:
            return await conn.execute(query, *args)

    async def fetch(self, query: str, *args, **kwargs) -> list:
        """
        Fetch multiple rows from the database

        Args:
            query: SQL query to execute
            *args: Query parameters

        Returns:
            List of rows as dictionaries
        """
        async with self.get_connection() as conn:
            rows = await conn.fetch(query, *args)
            return [dict(row) for row in rows]

    async def fetchrow(self, query: str, *args, **kwargs) -> Optional[Dict[str, Any]]:
        """
        Fetch a single row from the database

        Args:
            query: SQL query to execute
            *args: Query parameters

        Returns:
            Single row as dictionary or None if not found
        """
        async with self.get_connection() as conn:
            row = await conn.fetchrow(query, *args)
            return dict(row) if row else None

    async def fetchval(self, query: str, *args, **kwargs) -> Any:
        """
        Fetch a single value from the database

        Args:
            query: SQL query to execute
            *args: Query parameters

        Returns:
            Single value or None if not found
        """
        async with self.get_connection() as conn:
            return await conn.fetchval(query, *args)


# Global database manager instance
db_manager = DatabaseManager()


async def get_db_manager() -> DatabaseManager:
    """Get the global database manager instance"""
    return db_manager


async def initialize_database():
    """Initialize the global database connection pool"""
    await db_manager.initialize()


async def close_database():
    """Close the global database connection pool"""
    await db_manager.close()
    logger.info("Database connection pool closed successfully")
