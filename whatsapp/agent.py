import aiohttp
import json
import time
from typing import Dict, Any, Optional, List
import uuid
import redis.asyncio as redis # Import redis.asyncio
from cache.redis import get_redis_manager # Import get_redis_manager
import asyncio
import base64
import threading

# Global storage for active Redis PubSub clients and their tasks
active_subscribers: Dict[str, Dict[str, Any]] = {}

from logger.logging import get_logger
from database.agents import get_agent_config
from database.database import DatabaseManager
from database.messages import store_message, get_conversation_from_database
from cache.messages import (
    add_message_to_conversation_cache,
    get_conversation_from_cache,
    set_conversation_in_cache,
)
from core.lite_llm import completion
from core.turnio import send_text_message, upload_media, send_audio_message, send_document_message, send_image_message
from core.nclude import process_document_for_accessibility_conversion
import re
import os
from urllib.parse import urlparse
from config.settings import get_settings
from utils.ffmpeg import convert_to_aac
from utils.file_handler import remove_local_media_file
from utils.formatter import markdown_to_whatsapp_formatter

settings = get_settings()

logger = get_logger()

async def _whatsapp_response_subscriber():
    """
    Coroutine that listens to Redis channels for agent responses and sends them to WhatsApp.
    Ensures only one subscriber is active across multiple workers using a Redis lock.
    """
    logger.info("WhatsApp response subscriber coroutine started. Attempting to acquire lock...")

    # Create a dedicated Redis async client for this loop/thread
    redis_client = redis.Redis(
        host=settings.REDIS_HOST,
        port=settings.REDIS_PORT,
        username=getattr(settings, "REDIS_USERNAME", None) or None,
        password=settings.REDIS_PASSWORD or None,
        db=settings.REDIS_DB,
        decode_responses=True,
    )

    lock_key = "whatsapp_subscriber_lock"
    subscriber_id = str(uuid.uuid4())

    # Try to acquire lock. If not acquired, another subscriber is running.
    if not await redis_client.set(lock_key, subscriber_id, nx=True, ex=15):
        logger.info("Another WhatsApp subscriber is active. This instance will exit.")
        await redis_client.close()
        await redis_client.connection_pool.disconnect()
        return

    logger.info(f"Lock acquired with ID {subscriber_id}. This is the active WhatsApp subscriber.")

    pubsub = redis_client.pubsub()
    await pubsub.psubscribe("*-agent-out")

    try:
        while True:
            # We must ensure we still hold the lock.
            current_lock_id = await redis_client.get(lock_key)
            if current_lock_id is None or current_lock_id != subscriber_id:
                logger.warning("Lock lost or expired. Shutting down this WhatsApp subscriber instance.")
                break

            # Refresh the lock before waiting for a message.
            await redis_client.set(lock_key, subscriber_id, ex=15)

            message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=5.0)
            if message is None:
                continue # No message, loop to refresh lock.

            if message.get("type") == "pmessage":  # Pattern subscription messages
                try:
                    channel = message.get("channel")
                    data = message.get("data")
                    
                    # Prevent logging full base64 strings
                    log_message = data
                    base64_prefix = "data:image/png;base64,"
                    if isinstance(data, str) and data.startswith(base64_prefix):
                        log_message = f"Received image data on channel '{channel}' (truncated)."
                    logger.info(f"Received agent response on channel '{channel}': {log_message}")

                    # Extract wa_id from channel name (e.g., "234567890-agent-out")
                    wa_id = channel.split("-")[0] if channel else None
                    if not wa_id:
                        logger.error(f"Could not extract wa_id from channel name: {channel}")
                        continue

                    # Control signals from the task agent
                    control_signals = ["END_TURN", "TOOL_USE"]
                    if data in control_signals:
                        logger.info(f"Received control signal '{data}' for {wa_id}. Not forwarding to WhatsApp.")
                        continue  # Do not send control signals to WhatsApp
                    
                    if data.startswith("DONE"):
                        await redis_client.delete(f"task_session:{wa_id}")
                        
                        parts = data.split('|')
                        if len(parts) == 3 and parts[0] == "DONE":
                            _, service_name, original_message = parts
                            logger.info(f"Service switch initiated for {wa_id} to service '{service_name}' with message: '{original_message}'")

                            metadata_str = await redis_client.get(f"session_metadata:{wa_id}")
                            if not metadata_str:
                                logger.error(f"Could not retrieve session metadata for {wa_id} to perform service switch.")
                                continue

                            metadata = json.loads(metadata_str)
                            
                            # Get the original agent_id from the stored metadata
                            original_agent_id = metadata.get("agent_id")

                            if not original_agent_id:
                                logger.error(f"Could not find original agent_id in stored metadata for {wa_id}.")
                                continue
                            
                            # Clean up the session metadata key
                            await redis_client.delete(f"session_metadata:{wa_id}")

                            # Instead of calling handle_turnio_message directly,
                            # make an internal HTTP request to the main app to avoid event loop conflicts.
                            try:
                                switch_payload = {
                                    "metadata": metadata,
                                    "original_message": original_message,
                                    "agent_id": original_agent_id
                                }
                                url = f"http://localhost:{settings.PORT}/internal/handle-switch"
                                async with aiohttp.ClientSession() as session:
                                    async with session.post(url, json=switch_payload) as response:
                                        if response.status == 200:
                                            logger.info(f"Successfully posted service switch request for {wa_id} to internal API.")
                                        else:
                                            logger.error(f"Failed to post service switch request for {wa_id}. Status: {response.status}, Body: {await response.text()}")
                            except Exception as e:
                                logger.error(f"Error making internal HTTP request for service switch: {e}")
                            continue

                        else: # Handles the simple "DONE" case
                            logger.info(f"Received 'DONE' signal for {wa_id}. Clearing task session.")
                            send_text_message(to=wa_id, text="Your current task has been stopped. How can I help you next?", api_token=settings.TURNIO_TOKEN)
                            
                            continue

                    message_to_send = data
                    message_type = "text"
                    
                    # Check if it's a base64 image
                    if isinstance(data, str) and data.startswith(base64_prefix):
                        message_type = "image"
                    else:
                        # Try to parse as JSON, if it's not a control signal or image
                        if isinstance(data, str):
                            try:
                                json_payload = json.loads(data)
                                if isinstance(json_payload, dict):
                                    message_to_send = json_payload.get("content", data)
                            except json.JSONDecodeError:
                                # Not a JSON, treat as plain text
                                pass  # message_to_send is already 'data' and message_type is 'text'

                    api_token = settings.TURNIO_TOKEN  # Fallback to global token for now

                    if not api_token:
                        logger.error(f"API token not available to send message to {wa_id}")
                        continue

                    if message_type == "text":
                        send_text_message(to=wa_id, text=message_to_send, api_token=api_token)
                    elif message_type == "image":
                        screenshot_preference = await redis_client.get(f"task_session_screenshots:{wa_id}")
                        if screenshot_preference == "yes":
                            try:
                                # Decode the base64 image
                                image_data = base64.b64decode(data.split(",")[1])
                                
                                # Save the image to a temporary file
                                temp_image_path = f"temp_image_{wa_id}.png"
                                with open(temp_image_path, "wb") as f:
                                    f.write(image_data)
                                
                                # Upload the image to Turn.io
                                media_id = upload_media(api_token=api_token, file_path=temp_image_path, content_type="image/png")
                                
                                # Send the image to the user
                                send_image_message(media_id=media_id, recipient=wa_id, api_token=api_token)
                                
                                # Clean up the temporary file
                                os.remove(temp_image_path)
                                
                                logger.info(f"Screenshot sent to {wa_id}")
                            except Exception as e:
                                logger.error(f"Error sending screenshot to {wa_id}: {e}")
                        else:
                            logger.info(f"User {wa_id} has opted out of receiving screenshots.")
                    else:
                        logger.warning(f"Message sending for type '{message_type}' is not yet implemented in the subscriber.")

                except Exception as e:
                    logger.exception(f"Error processing agent response from Redis: {e}")
    finally:
        logger.info("WhatsApp subscriber shutting down.")
        # Atomically release the lock if we still hold it
        current_lock_id = await redis_client.get(lock_key)
        if current_lock_id is not None and current_lock_id == subscriber_id:
            await redis_client.delete(lock_key)
            logger.info("Lock released.")

        if pubsub and pubsub.connection:
            await pubsub.close()
        
        await redis_client.close()
        await redis_client.connection_pool.disconnect()
        logger.info("WhatsApp response subscriber coroutine stopped and Redis client closed.")


def whatsapp_response_subscriber_thread():
    """
    Thread target that runs the WhatsApp response subscriber coroutine
    in its own event loop.
    """
    logger.info("WhatsApp response subscriber thread started. Initializing event loop...")
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        loop.run_until_complete(_whatsapp_response_subscriber())
    finally:
        loop.close()
        logger.info("WhatsApp response subscriber thread event loop closed.")



async def execute_tool_calls(
    tool_calls: List[Any],
    tools_meta: List[Dict[str, Any]],
    messages: List[Dict[str, str]],
    metadata: Dict[str, Any],
    user_id: str = None
) -> List[Dict[str, str]]:
    """
    Execute tool calls using direct function calls for iTutor tools or external API calls for other tools.

    Args:
        tool_calls: List of tool calls from the LLM response
        tools_meta: List of tool metadata from the database
        messages: Current conversation messages
        user_id: User ID for iTutor tools

    Returns:
        Updated messages list with tool responses
    """
    import aiohttp
    from tools.itutor import list_available_lessons, teach_chapter
    
    # Create a mapping of function names to their metadata
    tools_meta_map = {tool["name"]: tool for tool in (tools_meta or [])}
    # Define task_session_key here
    task_session_key = f"task_session:{user_id}"

    # Add the assistant's response to messages
    if not messages:
        logger.error("Messages list is empty or None")
        return messages
    
    messages.append(
        {
            "role": "assistant",
            "content": messages[-1].get("content", "") if messages else "",
            "tool_calls": tool_calls,
        }
    )

    file_name = "tempfile_"
    for tool_call in (tool_calls or []):
        function_name = tool_call.function.name
        function_args = json.loads(tool_call.function.arguments)

        logger.info(f"Executing tool call: {function_name} with args: {function_args}")

        # Get tool metadata
        tool_meta = tools_meta_map.get(function_name)
        
        if not tool_meta and function_name not in [
            "list_available_lessons",
            "teach_chapter",
        ]:
            logger.error(f"Tool metadata not found for function: {function_name}")
            continue

        try:
            # Check if this is an iTutor tool that needs direct function call
            if function_name in ["list_available_lessons", "teach_chapter"]:
                logger.info(f"Executing iTutor tool directly: {function_name}")

                if function_name == "list_available_lessons":
                    book_name = function_args.get("book_name")
                    if not book_name:
                        raise Exception(
                            "book_name parameter is required for list_available_lessons"
                        )

                    result = await list_available_lessons(book_name)

                elif function_name == "teach_chapter":
                    book_name = function_args.get("book_name")
                    chapter_name = function_args.get("chapter_name")
                    action = function_args.get("action", "next")

                    if not book_name or not chapter_name:
                        raise Exception(
                            "book_name and chapter_name parameters are required for teach_chapter"
                        )

                    if not user_id:
                        raise Exception("user_id is required for teach_chapter")

                    result = await teach_chapter(
                        book_name, chapter_name, user_id, action
                    )

                # Convert result to string if it's a list
                if isinstance(result, list):
                    result = "\n".join(result)

                logger.info(f"iTutor tool result for {function_name}: {result}")

                # Add tool response to messages
                messages.append(
                    {
                        "tool_call_id": tool_call.id,
                        "role": "tool",
                        "name": function_name,
                        "content": str(result),
                    }
                )  
            
            else:
                # Use external API call for other tools
                logger.info(f"Executing external API call for tool: {function_name}")

                is_stream = tool_meta.get("is_stream", '0') == '1'
                is_file_upload = tool_meta.get("is_file_upload", '0') == '1'
                api_url = tool_meta["api_url"]

                # Prepend base URL for local API calls
                if api_url.startswith("/"):
                    api_url = f"http://localhost:{settings.PORT}{api_url}"

                # For task_automation, ask for screenshot preference and then pause the conversation
                if function_name == "task_automation":
                    logger.info(f"Asking for screenshot preference for wa_id: {user_id}")
                    
                    # Get Redis manager
                    redis_manager = await get_redis_manager()
                    
                    # Set a flag indicating that we are waiting for the user's preference
                    await redis_manager.client.set(f"task_automation_screenshot_preference_pending:{user_id}", "1", ex=300)
                    
                    # Store the automation command to be executed later
                    await redis_manager.client.set(f"task_automation_command:{user_id}", json.dumps(function_args), ex=300)
                    
                    # Ask the user for their preference
                    send_text_message(
                        to=user_id,
                        text="Do you want to receive screenshots of the process? (yes/no)",
                        api_token=metadata.get("token")
                    )
                    
                    # Return None to signal that the conversation should be paused
                    return None
					
                # Prepare request body based on tool metadata
                request_body = {}

                for param_name, param_value in function_args.items():
                    if param_name in tool_meta.get("body", {}):
                        request_body[param_name] = param_value

                # For RAG endpoints, inject additional required parameters
                if function_name in ["information_access", "career_discovery"]:
                    # Extract chat history from messages array
                    chat_history = []
                    for msg in messages:
                        if msg.get("role") in ["user", "assistant"] and msg.get("content"):
                            chat_history.append({
                                "role": msg["role"],
                                "content": msg["content"]
                            })

                    request_body["chat_history"] = chat_history
                    request_body["stream"] = False
                    logger.info(f"Injected RAG parameters: chat_history ({len(chat_history)} messages), stream=False")

                # Prepare request path parameters based on tool metadata      
                for param_name, param_value in function_args.items():
                    if param_name in tool_meta.get("path_params", {}):
                        api_url = api_url.replace(f":{param_name}", str(param_value))

                files = None
                if is_stream:
                    extension = tool_meta.get("extension","")
                    combined = "_".join(str(v) for v in function_args.values())
                    # sanitize combined string to safe filename chars and limit length
                    combined = re.sub(r'[^A-Za-z0-9_.-]+', '_', combined)
                    combined = re.sub(r'\.[^.]*$', '', combined)  # Remove extension (anything after last dot)
                    combined = combined[:50]

                    file_name = f"tempfile_{combined}.{extension}" if combined else f"tempfile_.{extension}"

                request_data = None
                file_obj = None
                if function_name == "process_document_accessibility":
                    file_name = function_args['file']
                    form_data = aiohttp.FormData()
                    content_type = 'application/pdf'
                    file_path = os.path.join("tmp", file_name)
                    
                    with open(file_path, 'rb') as f:
                        file_bytes = f.read()
                    form_data.add_field('file', file_bytes, filename=file_name, content_type=content_type)

                    form_data.add_field('redirectUrl', settings.RECEIVE_DOCUMENT_URL)

                    if "extraParams" in request_body:
                        extra_params  = json.loads(request_body["extraParams"])
                        extra_params["from"] = metadata["wa_id"]
                        if "message" in extra_params and isinstance(extra_params["message"], dict):
                            extra_params["message"]["from"] = metadata["wa_id"]
                        request_body["extraParams"] = json.dumps(extra_params)
                        # request_body["extraParams"] = json.dumps(request_body["extraParams"])
                        
                    for key, value in request_body.items():
                        form_data.add_field(key, json.dumps(value) if isinstance(value, dict) else str(value))
                    # request_body["extraParams"]["from"]=user_id         
                    # request_body["extraParams"]["message"]["from"]=user_id
                    request_data = form_data


                # Make external API call
                timeout = aiohttp.ClientTimeout(total=180)
                async with aiohttp.ClientSession(timeout=timeout) as session:
                    headers = {} if (is_stream or is_file_upload) else {"Content-Type": "application/json"}
                    nclude_api_token = metadata.get("ncludeToken","")
                    turnio_token = metadata.get("token","")
                    if function_name in ['list_jobs_in_category', 'process_document_accessibility']:
                        headers["Authorization"] = f"Bearer {nclude_api_token}"
                    elif function_name in ['download_wa_document']:
                        headers["Authorization"] = f"Bearer {turnio_token}"


                    data = None
                    if is_file_upload:
                        headers.pop("Content-Type", None)  # let aiohttp set multipart boundary
                        try:
                            async with session.request(
                                method=tool_meta["api_method"],
                                url=api_url,
                                data=request_data,
                                headers = headers,
                            ) as response:
                                try:
                                    if response.status == 200:
                                        if is_stream:
                                            if not os.path.exists("tmp"):
                                                os.makedirs("tmp")
                                            with open(os.path.join("tmp",file_name), "wb") as f:
                                                async for chunk in response.content.iter_chunked(1024):
                                                    f.write(chunk)
                                            data = {"file_name": file_name}
                                        else:
                                            data = await response.json()
                                    
                                except Exception:
                                    data = await response.text()

                                if response.status >= 400:
                                    raise Exception(
                                        f"API error: {response.status}, Response: {data}"
                                    )

                                logger.info(f"Tool call result for {function_name}: {data}")

                                # Add tool response to messages
                                new_message =   {
                                    "tool_call_id": tool_call.id,
                                    "role": "tool",
                                    "name": function_name,
                                    "content": json.dumps(data)
                                }
                                if is_stream:
                                    new_message["media_url"] = file_name

                                if function_name in ['news_bulletin']:
                                    new_message["content_type"] = "audio/mp4"

                                messages.append(new_message)

                        except Exception as e:
                            logger.error(f"Error uploading file: {e}")
                            raise
                    else:
                        async with session.request(
                            method=tool_meta["api_method"],
                            url=api_url,
                            json=request_body if (tool_meta["api_method"] != "GET") else None,
                            headers = headers,
                        ) as response:
                            try:
                                if response.status == 200:
                                    if is_stream:
                                        if not os.path.exists("tmp"):
                                            os.makedirs("tmp")
                                        with open(os.path.join("tmp",file_name), "wb") as f:
                                            async for chunk in response.content.iter_chunked(1024):
                                                f.write(chunk)
                                        data = {"file_name": file_name}
                                    else:
                                        data = await response.json()
                                
                            except Exception:
                                data = await response.text()

                            if response.status >= 400:
                                raise Exception(
                                    f"API error: {response.status}, Response: {data}"
                                )

                            logger.info(f"Tool call result for {function_name}: {data}")

                            # Add tool response to messages
                            new_message =   {
                                "tool_call_id": tool_call.id,
                                "role": "tool",
                                "name": function_name,
                                "content": json.dumps(data)
                            }
                            if is_stream:
                                new_message["media_url"] = file_name

                            if function_name in ['news_bulletin']:
                                new_message["content_type"] = "audio/mp4"

                            messages.append(new_message)

        except Exception as e:
            logger.error(f"Error executing tool call {function_name}: {e}")
            # Add error response to messages
            messages.append(
                {
                    "tool_call_id": tool_call.id,
                    "role": "tool",
                    "name": function_name,
                    "content": f"Error executing function: {str(e)}",
                }
            )

    return messages


async def get_conversation_for_completion(
    agent_id: str,
    user_id: str,
    system_instruction: str,
    current_message: str,
    max_messages: int = 10,
) -> List[Dict[str, str]]:
    """
    Get conversation messages formatted for LLM completion.

    Args:
        agent_id (str): The UUID of the agent
        user_id (str): The UUID of the user
        system_instruction (str): System instruction for the agent
        current_message (str): Current user message
        max_messages (int): Maximum number of historical messages to include

    Returns:
        List[Dict[str, str]]: Messages formatted for LLM completion
    """
    try:
        # Try Redis cache first
        conversation_messages = await get_conversation_from_cache(agent_id, user_id)

        # If no cache, get from database and cache it
        if not conversation_messages:
            conversation_messages = await get_conversation_from_database(
                agent_id=agent_id,
                user_id=user_id,
                max_messages=max_messages,
            )

            # Cache the database results
            if conversation_messages:
                await set_conversation_in_cache(
                    agent_id, user_id, conversation_messages
                )

        # Build messages array for LLM
        messages = [{"role": "system", "content": system_instruction}]

        # Add conversation history (excluding the current message)
        for msg in conversation_messages:
            if msg["role"] in ["user", "assistant"]:
                messages.append({"role": msg["role"], "content": msg["content"]})

        logger.info(f"Prepared {len(messages)} messages for LLM completion")
        return messages

    except Exception as e:
        logger.error(f"Error preparing conversation for completion: {e}")
        # Fallback to basic messages
        return [
            {"role": "system", "content": system_instruction},
            {"role": "user", "content": current_message},
        ]


async def handle_turnio_message(
    platform: str,
    metadata: Dict[str, Any],
    text_message: str,
    agent_id: str,
    message_type: str,
) -> Optional[str]:
    """
    Handle incoming messages from different platforms.

    Args:
        platform (str): The platform the message came from (e.g., "whatsapp", "telegram", etc.)
        metadata (Dict[str, Any]): Platform-specific metadata about the message
        text_message (str): The text content of the message if the message type is text and document id if the message type is document
        agent_id (str): The UUID of the agent to handle the message
        message_type (str): The type of the whatsapp message

    Returns:
        Optional[str]: Response message to send back, or None if no response needed
    """
    # Validate required parameters
    if not metadata:
        logger.error("Metadata is None or empty")
        raise Exception("Metadata is required for message handling")
    
    if not isinstance(metadata, dict):
        logger.error(f"Metadata is not a dictionary: {type(metadata)}")
        raise Exception("Metadata must be a dictionary")

    if platform == "turnio":
        logger.info(
            f"Handling message from {platform} for {metadata.get('wa_id', 'unknown')} with metadata: {metadata} and text message: {text_message} and agent id: {agent_id}"
        )

    wa_id = metadata.get("wa_id")
    api_token = metadata.get("token")

    # Get Redis manager
    redis_manager = await get_redis_manager()

    # Check if we are waiting for a screenshot preference
    screenshot_preference_pending_key = f"task_automation_screenshot_preference_pending:{wa_id}"
    if await redis_manager.client.get(screenshot_preference_pending_key):
        logger.info(f"Handling screenshot preference for {wa_id}. User response: {text_message}")
        
        # Delete the pending flag
        await redis_manager.client.delete(screenshot_preference_pending_key)
        
        # Store the user's preference
        preference = "yes" if "yes" in text_message.lower() else "no"
        await redis_manager.client.set(f"task_session_screenshots:{wa_id}", preference, ex=3600)
        logger.info(f"Screenshot preference for {wa_id} set to '{preference}'.")
        
        # Retrieve the original automation command
        automation_command_str = await redis_manager.client.get(f"task_automation_command:{wa_id}")
        if automation_command_str:
            automation_command = json.loads(automation_command_str).get("automation_command")
            
            request_id = str(uuid.uuid4())
            # Publish to agent-trigger channel
            trigger_payload = {
                "request_id": request_id,
                "wa_id": wa_id,
                "automation_command": automation_command
            }
            await redis_manager.client.publish("agent-trigger", json.dumps(trigger_payload))
            logger.info(f"Published task to 'agent-trigger' channel: {trigger_payload}")
            
            # Set task session active flag in Redis
            task_session_key = f"task_session:{wa_id}"
            await redis_manager.client.set(task_session_key, "active", ex=3600)
            logger.info(f"Set task session for {wa_id} as active.")

            # Store metadata for potential service switching
            metadata_to_store = metadata.copy()
            if 'number_id' in metadata_to_store and isinstance(metadata_to_store['number_id'], uuid.UUID):
                metadata_to_store['number_id'] = str(metadata_to_store['number_id'])
            if 'agent_id' in metadata_to_store and isinstance(metadata_to_store['agent_id'], uuid.UUID):
                metadata_to_store['agent_id'] = str(metadata_to_store['agent_id'])
            
            await redis_manager.client.set(f"session_metadata:{wa_id}", json.dumps(metadata_to_store), ex=3600)
            logger.info(f"Stored session metadata for {wa_id}.")

            # Start the acknowledgment timeout checker
            async def check_acknowledgment(req_id, wa_id_to_check):
                await asyncio.sleep(settings.TASK_ACK_TIMEOUT)
                
                ack_key = f"task_ack:{req_id}"
                if not await redis_manager.client.exists(ack_key):
                    logger.warning(f"Task {req_id} for user {wa_id_to_check} timed out. Terminating session.")
                    await redis_manager.client.delete(f"task_session:{wa_id_to_check}")
                    await redis_manager.client.delete(f"session_metadata:{wa_id_to_check}")
                else:
                    await redis_manager.client.delete(ack_key)

            asyncio.create_task(check_acknowledgment(request_id, wa_id))
            
            # Clean up the stored command
            await redis_manager.client.delete(f"task_automation_command:{wa_id}")
            
            return {"message": "Screenshot preference received. Starting automation."}
        else:
            logger.error(f"Could not retrieve automation command for {wa_id}.")
            return {"message": "Error starting automation."}

    # Check if a task automation session is active for this wa_id
    task_session_key = f"task_session:{wa_id}"
    is_task_session_active = await redis_manager.client.get(task_session_key)

    if is_task_session_active:
        logger.info(f"Task session active for {wa_id}. Publishing message directly to agent-in channel.")
        # Publish the user's message directly to the agent's input channel
        await redis_manager.client.publish(f"{wa_id}-agent-in", text_message)
        return {"message": "Message forwarded to active task agent session."}

    

    # Store the user message in database and cache
    try:
        # Store in database first
        user_message_id = await store_message(
            agent_id=agent_id,
            user_id=metadata.get("wa_id", "unknown"),
            role="user",
            message_type=message_type,
            content=text_message,
            metadata=metadata,
        )

        # Add to Redis cache
        await add_message_to_conversation_cache(
            agent_id=agent_id,
            user_id=metadata.get("wa_id", "unknown"),
            role="user",
            content=text_message,
            max_messages=10,
        )

        logger.info(f"User message stored with ID: {user_message_id}")
    except Exception as e:
        logger.error(f"Failed to store user message: {e}")
        raise Exception(f"Failed to store user message: {e}")

    # Fetch agent configuration
    agent_config = await get_agent_config(agent_id)
    if not agent_config or not isinstance(agent_config, dict):
        logger.error(f"Failed to fetch agent configuration for agent_id: {agent_id}")
        raise Exception(f"Failed to fetch agent configuration for agent_id: {agent_id}")

    # Get model and conversation settings from agent config
    model = agent_config.get("config", {}).get("model", "gpt-4o")
    temperature = agent_config.get("config", {}).get("temperature", 0.5)
    max_messages = agent_config.get("config", {}).get("max_conversation_messages", 10)

    # Get conversation history and prepare messages for LLM
    messages = await get_conversation_for_completion(
        agent_id=agent_id,
        user_id=metadata.get("wa_id", "unknown"),
        system_instruction=agent_config.get("instructions", ""),
        current_message=text_message,
        max_messages=max_messages,
    )

    logger.info(f"Messages: {messages}")

    try:
        # Start timing the completion
        start_time = time.time()

        # Get tools and tools_meta from agent config
        tools = agent_config.get("tools", [])
        tools_meta = agent_config.get("tools_meta", [])

        # First completion call
        response = completion(
            model=model, messages=messages, tools=tools, temperature=temperature
        )

        # Calculate completion time
        completion_time = time.time() - start_time

        # Extract the response content and check for tool calls
        if response and hasattr(response, "choices") and response.choices and len(response.choices) > 0:
            assistant_message = response.choices[0].message.content
            tool_calls = getattr(response.choices[0].message, "tool_calls", None)

            logger.info(f"Generated response: {assistant_message}")
            if tool_calls:
                logger.info(f"Tool calls detected: {len(tool_calls)} calls")

            # Handle case where assistant_message is None but tool_calls exist
            if not assistant_message and tool_calls:
                logger.info(
                    "No assistant message content, but tool calls detected. Starting tool execution directly."
                )
                # Skip storing and sending message, go directly to tool execution
            elif not assistant_message and not tool_calls:
                logger.error(
                    "No assistant message content and no tool calls - this is an error condition"
                )
                raise Exception(
                    "LLM returned no response content and no tool calls - this indicates an error in the model response"
                )

            # Get API token and wa_id from metadata (needed for both initial message and tool call iterations)
            api_token = metadata.get("token")
            if not api_token:
                logger.error("No API token found in metadata")
                raise Exception("No API token found in metadata")

            wa_id = metadata.get("wa_id")
            if not wa_id:
                logger.error("No wa_id found in metadata")
                raise Exception("No wa_id found in metadata")

            # Only store and send if there's actual assistant message content
            if assistant_message:
                try:
                    # Store in database first
                    assistant_message_id = await store_message(
                        agent_id=agent_id,
                        user_id=metadata.get("wa_id", "unknown"),
                        role="assistant",
                        message_type="text",
                        content=assistant_message,
                        metadata={
                            "completion_time": completion_time,
                            "has_tool_calls": bool(tool_calls),
                            "message_type": "normal",
                        },
                    )

                    # Add to Redis cache
                    await add_message_to_conversation_cache(
                        agent_id=agent_id,
                        user_id=metadata.get("wa_id", "unknown"),
                        role="assistant",
                        content=assistant_message,
                        max_messages=max_messages,
                    )

                    logger.info(
                        f"Assistant message stored with ID: {assistant_message_id}"
                    )
                except Exception as e:
                    logger.error(f"Failed to store assistant message: {e}")

                # Send the initial response message via Turn.io
                try:
                    # Convert Markdown to WhatsApp format before sending
                    formatted_message = markdown_to_whatsapp_formatter(assistant_message)
                    send_result = send_text_message(
                        to=wa_id, text=formatted_message, api_token=api_token
                    )
                    logger.info(f"Initial message sent successfully: {send_result}")

                except Exception as e:
                    logger.error(f"Error sending message via Turn.io: {e}")
                    raise Exception(f"Error sending message via Turn.io: {e}")

            # If there are tool calls, execute them in a loop until no more tool calls
            if tool_calls:
                logger.info("Starting tool call execution loop...")

                current_messages = messages.copy()
                max_tool_iterations = 5  # Prevent infinite loops
                iteration = 0

                while tool_calls and iteration < max_tool_iterations:
                    iteration += 1
                    logger.info(f"Tool call iteration {iteration}")

                    # Execute tool calls and get updated messages
                    current_messages = await execute_tool_calls(
                        tool_calls,
                        tools_meta,
                        current_messages,
                        metadata=metadata,
                        user_id=metadata.get("wa_id", "unknown")
                    )

                    # If execute_tool_calls returns None, it means we should pause and wait for user input
                    if current_messages is None:
                        return
                    
                    # Make completion with tool results
                    next_response = completion(
                        model=model,
                        messages=current_messages,
                        tools=tools,
                        temperature=temperature,
                    )

                    if (
                        next_response
                        and hasattr(next_response, "choices")
                        and next_response.choices
                        and len(next_response.choices) > 0
                    ):
                        next_message = next_response.choices[0].message.content
                        tool_calls = getattr(
                            next_response.choices[0].message, "tool_calls", None
                        )

                        # Handle case where next_message is None but tool_calls exist
                        if not next_message and tool_calls:
                            logger.info(
                                f"Iteration {iteration}: No message content, but tool calls detected. Continuing tool execution."
                            )
                            next_message = (
                                "I'm gathering more information..."  # Default message
                            )
                        elif not next_message and not tool_calls:
                            logger.error(
                                f"Iteration {iteration}: No message content and no tool calls - this is an error condition"
                            )
                            raise Exception(
                                f"Iteration {iteration}: LLM returned no response content and no tool calls - this indicates an error in the model response"
                            )

                        logger.info(
                            f"Response after iteration {iteration}: {next_message}"
                        )

                        # Store and send this iteration's response to user
                        try:
                            iteration_message_id = await store_message(
                                agent_id=agent_id,
                                user_id=metadata.get("wa_id", "unknown"),
                                role="assistant",
                                message_type="text",
                                content=next_message,
                                metadata={
                                    "completion_time": time.time() - start_time,
                                    "tool_iteration": iteration,
                                    "has_more_tool_calls": bool(tool_calls),
                                    "message_type": (
                                        "tool_only"
                                        if not next_response.choices[0].message.content
                                        else "normal"
                                    ),
                                },
                            )

                            # Add to Redis cache
                            await add_message_to_conversation_cache(
                                agent_id=agent_id,
                                user_id=metadata.get("wa_id", "unknown"),
                                role="assistant",
                                content=next_message,
                                max_messages=max_messages,
                            )

                            logger.info(
                                f"Iteration {iteration} message stored with ID: {iteration_message_id}"
                            )
                        except Exception as e:
                            logger.error(
                                f"Failed to store iteration {iteration} message: {e}"
                            )

                        # Send this iteration's response to user (only if there's content or if we have tool calls)
                        if next_message or tool_calls:
                            try:
                                # Convert Markdown to WhatsApp format before sending
                                formatted_iteration_message = markdown_to_whatsapp_formatter(next_message)
                                iteration_send_result = send_text_message(
                                    to=wa_id, text=formatted_iteration_message, api_token=api_token
                                )
                                logger.info(
                                    f"Iteration {iteration} message sent successfully: {iteration_send_result}"
                                )

                                # check last entry in current_messages for media_url
                                last_msg = None
                                if current_messages and isinstance(current_messages, list) and len(current_messages) > 0:
                                    last_msg = current_messages[-1]
                                media_url = last_msg.get("media_url") if isinstance(last_msg, dict) else None
                                content_type = last_msg.get("content_type") if isinstance(last_msg, dict) else None

                                if media_url:
                                    path = urlparse(media_url).path
                                    if path and (path.lower().endswith(".wav") or path.lower().endswith(".mp3")):
                                        # convert wav or mp3 to whatsapp compatible audio message m4a
                                        file_path = os.path.join("tmp", media_url)
                                        base, ext = os.path.splitext(file_path)
                                        new_file_path = base + ".m4a"

                                        if os.path.isfile(file_path) and not os.path.isfile(new_file_path):
                                            logger.info(f"Converting media file {file_path} to AAC format for WhatsApp")
                                            file_path = convert_to_aac(file_path)
                                            handle_turnio_media(api_token, wa_id, file_path, content_type)
                                        elif os.path.isfile(new_file_path):
                                            logger.info(f"Converted file already exists: {new_file_path}")
                                            file_path = new_file_path
                                            handle_turnio_media(api_token, wa_id, file_path, content_type)
                                        else:
                                            logger.error(f"Original media file does not exist: {file_path}")
                                    else:
                                        logger.info(f"Skipping media handling for non-wav file: {media_url}")
                            except Exception as e:
                                logger.error(
                                    f"Failed to send iteration {iteration} message: {e}"
                                )

                        if tool_calls:
                            logger.info(
                                f"More tool calls detected: {len(tool_calls)} calls"
                            )
                        else:
                            logger.info("No more tool calls, finalizing response")
                    else:
                        logger.error(
                            f"No response generated from LLM call in iteration {iteration}"
                        )
                        break

                # Return the last message from the loop
                final_message = (
                    next_message if "next_message" in locals() else assistant_message
                )
                logger.info(
                    f"Tool call loop completed. Final response: {final_message}"
                )
                return final_message
            else:
                # No tool calls, return the initial response
                return assistant_message
        else:
            logger.error("No response generated from LLM")
            raise Exception("No response generated from LLM")

    except Exception as e:
        logger.error(f"Error calling LLM completion: {e}")
        raise Exception(f"Error calling LLM completion: {e}")

def handle_turnio_media(api_token, wa_id, file_path, content_type):
    try:
        # if media_url is a local file path, upload then send
        if os.path.isfile(file_path):
            logger.info(f"Uploading media file: {file_path}")

            if content_type is None:
                file_extension = file_path.lower().split('.')[-1]
                if file_extension == 'html':
                    content_type = 'text/plain' 
                else :
                    content_type = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

            media_id = upload_media(file_path=file_path, api_token=api_token, content_type=content_type)
            logger.info(f"Media uploaded, media_id: {media_id}")

            if content_type == 'audio/mp4':
                # convert the audio into whatsapp compatible audio message                
                send_result = send_audio_message(recipient=wa_id, media_id=media_id, api_token=api_token)
                logger.info(f"Audio message sent successfully: {send_result}")
            # else :
            #    send_result = send_document_message(recipient=wa_id, caption=media_url, media_id=media_id, api_token=api_token)
            #    logger.info(f"Document message sent successfully: {send_result}")

           
        else:
            logger.error(f"Media file does not exist: {file_path}")
    except Exception as e:
        logger.error(f"Failed to upload/send media: {e}")
