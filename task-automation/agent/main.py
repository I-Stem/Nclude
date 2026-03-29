import uuid
import json
import time
from loop import ChatBotInteraction
from cache import RedisCache
import os
import asyncio
from dotenv import load_dotenv
import logging
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
# import uvicorn

load_dotenv()

# region Logging
logger = logging.getLogger("agent")
logger.setLevel(logging.INFO)

# Add handler only if it doesn't have one already to prevent duplicate logs
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter(
        "%(asctime)s - %(levelname)s - %(name)s - %(message)s"
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)
# endregion

# region Environment and Constants
env = os.environ.get("ENV", "DEV")
REDIS_HOST = os.environ.get("REDIS_HOST")
REDIS_PORT = int(os.environ.get("REDIS_PORT"))
REDIS_PASSWORD = os.environ.get("REDIS_PASSWORD")
CLAUDE_KEY = os.environ.get("CLAUDE_KEY")
MODEL = "claude-sonnet-4-20250514"
# endregion

# --- Chatbot and Threading Logic ---

async def run_chatbot_interaction(user, message):
    """Initializes and runs the chatbot interaction for a given user and message."""
    try:
        logger.info(f"Starting chatbot interaction for user {user}")
        redis_cache_instance = RedisCache(host=REDIS_HOST, port=REDIS_PORT, password=REDIS_PASSWORD)
        logger.info(f"Type of redis_cache_instance: {type(redis_cache_instance)}")
        logger.info(f"Is redis_cache_instance None? {redis_cache_instance is None}")
        redis_cache_instance.connect()

        chatbot = ChatBotInteraction(
            api_key=CLAUDE_KEY,
            model_name=MODEL,
            redis_client=redis_cache_instance,
            browser_headless=True,
            userid=user,
        )
        await chatbot.start_interaction(text=message, username=user)
        logger.info(f"Chatbot interaction finished for user {user}")
    except Exception as e:
        logger.exception(f"Error during chatbot interaction for user {user}: {e}")

def _run_in_thread(user, message):
    """Wrapper to run the async chatbot interaction in a new event loop within a thread."""
    try:
        asyncio.run(run_chatbot_interaction(user, message))
    except Exception as e:
        logger.exception(f"Thread execution failed for user {user}: {e}")

# --- Redis Subscriber ---

def redis_subscriber():
    """
    Listens to a Redis channel for automation tasks and starts interactions in separate threads.
    Ensures only one subscriber is active across multiple workers using a Redis lock.
    """
    logger.info(f"Redis subscriber thread starting in PID: {os.getpid()}, TID: {threading.get_ident()}")
    redis = RedisCache(host=REDIS_HOST, port=REDIS_PORT, password=REDIS_PASSWORD)
    
    lock_key = "agent_subscriber_lock"
    subscriber_id = str(uuid.uuid4())
    logger.info(f"Generated subscriber ID: {subscriber_id} in PID: {os.getpid()}")
    
    # Try to acquire lock. If not acquired, another subscriber is running.
    if not redis.client.set(lock_key, subscriber_id, nx=True, ex=15):
        logger.info(f"Subscriber in PID: {os.getpid()} did not acquire lock. Exiting.")
        return

    logger.info(f"Lock acquired with ID {subscriber_id}. This instance is the active subscriber. PID: {os.getpid()}")
    
    trigger_channel = "agent-trigger"
    pubsub = redis.client.pubsub()
    pubsub.subscribe(trigger_channel)

    try:
        while True:
            # We must ensure we still hold the lock.
            current_lock_id = redis.client.get(lock_key)
            if current_lock_id is None or current_lock_id != subscriber_id:
                logger.warning(f"Lock lost or expired. Shutting down this subscriber instance in PID: {os.getpid()}.")
                break

            # Refresh the lock before waiting for a message.
            redis.client.set(lock_key, subscriber_id, ex=15)
            
            message = pubsub.get_message(ignore_subscribe_messages=True, timeout=5)
            if message is None:
                continue # No message, loop to refresh lock.

            if message['type'] == 'message':
                try:
                    data = json.loads(message['data'])
                    logger.info(f"Received task on '{trigger_channel}': {data} in PID: {os.getpid()}")

                    wa_id = data.get("wa_id")
                    automation_command = data.get("automation_command")
                    request_id = data.get("request_id")

                    if not wa_id or not automation_command or not request_id:
                        logger.error("Missing 'wa_id', 'automation_command', or 'request_id' in received data")
                        continue
                    
                    # Acknowledge the task immediately
                    try:
                        ack_key = f"task_ack:{request_id}"
                        redis.client.set(ack_key, "1", ex=300) # Set with 5 min expiry as a safety measure
                        logger.info(f"Acknowledged task {request_id} by setting key {ack_key}")
                    except Exception as e:
                        logger.error(f"Failed to set acknowledgment key for task {request_id}: {e}")

                    logger.info(f"Starting a new thread for user {wa_id} in PID: {os.getpid()}")
                    thread = threading.Thread(target=_run_in_thread, args=(wa_id, automation_command), daemon=True)
                    thread.start()

                except json.JSONDecodeError:
                    logger.error(f"Could not decode JSON from message: {message['data']}")
                except Exception as e:
                    logger.exception(f"Error processing message from '{trigger_channel}': {e}")
    finally:
        logger.info(f"Subscriber shutting down in PID: {os.getpid()}.")
        # Check if we still hold the lock before deleting
        current_lock_id = redis.client.get(lock_key)
        if current_lock_id is not None and current_lock_id == subscriber_id:
            redis.client.delete(lock_key)
            logger.info(f"Lock released in PID: {os.getpid()}.")
        
        if pubsub and pubsub.connection:
            pubsub.close()

# --- FastAPI Application ---

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Handles startup and shutdown events for the FastAPI application.
    """
    logger.info("FastAPI app starting up...")
    
    # Clean up any stale lock from a previous run to ensure a clean start
    try:
        redis_cache = RedisCache(host=REDIS_HOST, port=REDIS_PORT, password=REDIS_PASSWORD)
        redis_cache.client.delete("agent_subscriber_lock")
        logger.info("Cleaned up stale agent subscriber lock.")
    except Exception as e:
        logger.error(f"Failed to clean up stale lock: {e}")

    # Start the Redis subscriber in a background thread
    subscriber_thread_id = uuid.uuid4() # Generate a unique ID
    subscriber_thread = threading.Thread(target=redis_subscriber, daemon=True, name=f"redis-subscriber-{subscriber_thread_id}")
    subscriber_thread.start()
    logger.info(f"Redis subscriber thread started with ID: {subscriber_thread_id}")
    yield
    logger.info("FastAPI app shutting down...")

app = FastAPI(lifespan=lifespan)

async def main_sns(event):
    """
    Original main logic for handling SNS-like events.
    This is preserved for the /invoke endpoint.
    """
    try:
        logger.info("Execution Started for SNS event")
        snsMessage = event["Records"][0]["Sns"]["Message"]
        snsMessageLoaded = json.loads(snsMessage)

        user = snsMessageLoaded["user"]
        message = snsMessageLoaded["message"]

        logger.info(f"{user} sent {message}")
        
        await run_chatbot_interaction(user, message)
        
        return {"status": "success"}
    except Exception as e:
        logger.exception("Error in main_sns: %s", e)
        return {"status": "error", "message": str(e)}

def _run_main_sns_in_thread(payload):
    """Wrapper to run the async SNS handler in a new event loop."""
    try:
        asyncio.run(main_sns(payload))
    except Exception as e:
        logger.exception("Background task for SNS failed: %s", e)

@app.post("/invoke")
async def invoke(request: Request):
    """
    Preserved endpoint for triggering the agent via an HTTP POST request.
    """
    try:
        payload = await request.json()
        # Start the work in a parallel thread and return immediately
        thread = threading.Thread(target=_run_main_sns_in_thread, args=(payload,), daemon=True)
        thread.start()
        return {"status": "started"}
    except Exception as e:
        logger.exception("Error in invoke: %s", e)
        return {"status": "error", "message": str(e)}

@app.get("/ping")
async def ping():
    return {"status": "ok", "message": "pong"}

# if __name__ == "__main__":
#     uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)