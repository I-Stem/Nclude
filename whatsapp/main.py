from fastapi import FastAPI, Request, HTTPException, Header
from typing import Optional, Dict, Any
import requests
import uvicorn
from datetime import datetime
import asyncio
from contextlib import asynccontextmanager
from pydantic import BaseModel # Added pydantic BaseModel import
from core.turnio import process_secure_webhook
from database.numbers import get_number_config_from_db
from agent import handle_turnio_message, whatsapp_response_subscriber_thread
from config.settings import get_settings
from logger.logging import get_logger
from database.database import initialize_database, close_database
from cache.redis import initialize_redis, close_redis, get_redis_manager
import uuid
import json
import threading


settings = get_settings()
logger = get_logger()

# Define Pydantic model for the automation initiation request
class AutomationInitiateRequest(BaseModel):
    metadata: Dict[str, Any]
    automation_command: str

class ServiceSwitchRequest(BaseModel):
    metadata: Dict[str, Any]
    original_message: str
    agent_id: str

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan event handler for database and Redis initialization and cleanup"""
    # Startup
    try:
        await initialize_database()
        await initialize_redis()

        # Clean up any stale whatsapp subscriber lock from a previous run
        redis_manager = await get_redis_manager()
        await redis_manager.delete("whatsapp_subscriber_lock")

        logger.info("Cleaned up stale WhatsApp subscriber lock.")
    except Exception as e:
        logger.error(f"Failed to initialize connections or clean up lock: {e}")
        raise
    
    # Start the WhatsApp response subscriber in a background thread
    subscriber_thread = threading.Thread(target=whatsapp_response_subscriber_thread, daemon=True)
    subscriber_thread.start()
    logger.info("WhatsApp response subscriber thread started.")

    yield

    # Shutdown
    try:
        await close_database()
        await close_redis()
    except Exception as e:
        logger.error(f"Failed to close connections: {e}")


# Create FastAPI app instance
app = FastAPI(
    title="B2B Agent WhatsApp API",
    description="Basic API for B2B Agent WhatsApp integration",
    version="1.0.0",
    lifespan=lifespan,
)


# Root endpoint
@app.get("/")
async def root():
    """Root endpoint with basic API information"""
    return {
        "message": "B2B Agent WhatsApp API",
        "version": "1.0.0",
        "status": "running",
    }


# Health check endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": "1.0.0",
    }


# Webhook endpoint for Turn.io
@app.post("/turnio/webhook")
async def webhook(
    request: Request,
    x_turn_hook_signature: Optional[str] = Header(None, alias="X-Turn-Hook-Signature"),
    x_turn_hook_subscription: Optional[str] = Header(
        None, alias="X-Turn-Hook-Subscription"
    ),
    x_turn_number_uuid: Optional[str] = Header(None, alias="X-Turn-Number-UUID"),
):
    """
    Webhook endpoint for receiving Turn.io WhatsApp messages

    This endpoint:
    1. Verifies the webhook signature for security
    2. Processes the incoming message data
    3. Extracts text content from messages
    4. Returns the processed results
    """
    try:
        # Get the raw request body
        payload = await request.body()
        payload_str = payload.decode("utf-8")

        # Check if signature is provided
        if not x_turn_hook_signature:
            raise Exception("Missing signature header")

        # Get number configuration from database
        number_config = await get_number_config_from_db(x_turn_number_uuid)

        if not number_config:
            raise Exception("Invalid number UUID or missing configuration")

        hmac_secret = number_config["hmac_secret"]
        if not hmac_secret:
            raise Exception("Missing HMAC secret in configuration")

        # Process the webhook with security verification
        webhook_result = process_secure_webhook(
            payload_str,
            x_turn_hook_signature,
            hmac_secret,
            x_turn_hook_subscription,
        )

        # check login and try to get the token
        ncludeApiToken = ""
        try:
            # Check if wa_id exists before trying to access it
            if not webhook_result.get("wa_id"):
                logger.info("No wa_id found in webhook result")
                # raise Exception("No wa_id found in webhook result")
                return {"message": "success"}
            
            ncludeBaseUrl = get_settings().NCLUDE_API_BASE_URL
            ncludePrivilegeKey = get_settings().NCLUDE_PRIVILEGE_KEY
            accountTokenUrl = f"{ncludeBaseUrl}/auth/ivrLogin"
            ten_digit_number = webhook_result["wa_id"][-10:]
            payload = {"phoneNumber": ten_digit_number, "key": ncludePrivilegeKey}
            response = requests.post(accountTokenUrl, json=payload)
            if response.status_code == 404:
                print('User not found, registering user')
                createAccountUrl = f"{ncludeBaseUrl}/auth/ivrRegister"
                payload =  { "phoneNumber": ten_digit_number, "userName": ten_digit_number, "key": ncludePrivilegeKey }
                response = requests.post(createAccountUrl, json=payload)
                if response.status_code == 200 or response.status_code == 201:
                    response_json = response.json()
                    if response_json and response_json.get("success"):
                        ncludeApiToken = response_json.get("token")                        
                    else:
                        logger.error(f"Whatsapp Account Creation Failed: {response_json}") 
                else:
                     logger.error(f"Whatsapp Account Creation Failed with status {response.status_code}: {response.text}")
            elif response.status_code == 200:
                response_value = response.json()
                if response_value.get("success",False):
                    ncludeApiToken = response_value.get("token","")                       
                else:
                    logger.error(f"Whatsapp Login Failed: {response_value}") 
                            
                        
        except requests.exceptions.RequestException as e:
            error_msg = f"Error getting nclude token: {str(e)}"
            if hasattr(e, "response") and e.response is not None:
                error_msg += f" (Status: {e.response.status_code}, Body: {e.response.text})"
            raise Exception(error_msg)
                    
        # Prepare metadata
        metadata = {
            "wa_id": webhook_result["wa_id"],
            "number_uuid": x_turn_number_uuid,
            "subscription": x_turn_hook_subscription,
            "number_id": number_config["id"],
            "agent_id": number_config["agent_id"], 
            "token": number_config["token"],
            "ncludeToken": ncludeApiToken
        }

        # Call handle_message asynchronously (don't wait for it)
        extracted_texts = webhook_result.get("extracted_texts") or []
        extracted_docs = webhook_result.get("extracted_docs") or []
        
        # Determine message type and extract content
        message_type = "text"
        text_content = None
        
        if extracted_docs and len(extracted_docs) > 0:
            message_type = "document"
            text_content = extracted_docs[0]
        elif extracted_texts and len(extracted_texts) > 0:
            message_type = "text"
            text_content = extracted_texts[0]
        else:
            logger.warning(f"No text or document content extracted from webhook")
            return {"message": "success"}  # Return early if no content
        
        # Fire and forget - don't await
        asyncio.create_task(
            handle_turnio_message(
                platform="turnio",
                metadata=metadata,
                text_message=text_content,
                agent_id=number_config["agent_id"],
                message_type=message_type
            )
        )

        # Return simple success response
        return {"message": "success"}

    except Exception as e:
        logger.error(f"Error processing webhook: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/receive_document")
async def receive_document(request: Request):
    """
    Receive a document callback (converted file URL) and forward it to the user via Turn.io WhatsApp.
    Expects JSON body with fields similar to the original JS payload:
      - message: { from, id, document: { filename } }
      - url
      - isTranscript (bool)
      - filename (if isTranscript)
      - format
      - language
    """
    try:
        payload = await request.json()
    except Exception as e:
        logger.error(f"Invalid JSON body: {e}")
        raise HTTPException(status_code=400, detail="Invalid JSON body")

    message = payload.get("message", {}) or {}
    url = payload.get("url")
    from_number = message.get("from") or payload.get("from")
    messageid = message.get("id") or payload.get("id") or payload.get("messageid")
    is_transcript = bool(payload.get("isTranscript", False))
    language = payload.get("language")

    if is_transcript:
        filename = payload.get("filename")
    else:
        filename = (message.get("document") or {}).get("filename")

    fmt = payload.get("format")

    if not (url and from_number and filename and messageid and fmt):
        logger.error("Parameter missing in /receive_document request")
        raise HTTPException(status_code=400, detail="Parameter missing")

    # Normalize filename and format
    if "." in filename:
        base_filename = filename.rsplit(".", 1)[0]
    else:
        base_filename = filename
    fmt_lower = fmt.lower()

    # Prepare caption based on transcript flag and language
    if not is_transcript:
        caption = "Here is your converted document in accessible format"
        if language == "hindi":
            caption = "यहाँ आपका परिवर्तित डॉक्यूमेंट सुगम्य फॉर्मेट में है"
    else:
        caption = "Here is the transcript of the audio/video that you uploaded"
        if language == "hindi":
            caption = "यह रहा आपके द्वारा अपलोड किए गए ऑडियो/वीडियो का ट्रांसक्रिप्ट"

    try:
        turnio_token = get_settings().TURNIO_TOKEN
        if not turnio_token:
            logger.error("TURNIO_TOKEN not set in settings")
            raise HTTPException(status_code=500, detail="Server misconfiguration")

        # Download the file bytes using requests in a thread to avoid blocking the event loop
        download_resp = await asyncio.to_thread(requests.get, url, timeout=60)
        download_resp.raise_for_status()
        file_bytes = download_resp.content

        # Upload the file to Turn.io media endpoint using requests in a thread
        if not isinstance(file_bytes, (bytes, bytearray)):
            raise ValueError(f"file_bytes is {type(file_bytes)}")

        if len(file_bytes) == 0:
            raise ValueError("file_bytes is empty")
        
        logger.info(f"Uploading file size: {len(file_bytes) / 1024 / 1024:.2f} MB")

        # 1. Upload media to Turn.io
        media_upload_url = "https://whatsapp.turn.io/v1/media"

        media_upload_headers = {
            "Authorization": f"Bearer {turnio_token}",
            "Content-Type": "text/plain" if fmt_lower == "html" else "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        }
        upload_resp = await asyncio.to_thread(
            requests.post,
            media_upload_url,
            headers=media_upload_headers,
            data=file_bytes,
            timeout=60,
        )
        upload_resp.raise_for_status()
        upload_json = upload_resp.json()
        media_list = upload_json.get("media", [])
        if not media_list or "id" not in media_list[0]:
            logger.error(f"Invalid media upload response: {upload_json}")
            raise HTTPException(status_code=500, detail="Media upload failed")
        media_id = media_list[0]["id"]

        # Send the document message to the user using requests in a thread
        send_payload = {
            "recipient_type": "individual",
            "to": from_number,
            "type": "document",
            "document": {
                "id": media_id,
                "caption": caption,
                "filename": f"{base_filename}.{fmt_lower}"
            }
        }
        logger.info(f"send_payload: {send_payload}")
        message_headers = {
            "Authorization": f"Bearer {turnio_token}",
            "Content-Type": "application/json",
        }
        send_resp = await asyncio.to_thread(
            requests.post,
            "https://whatsapp.turn.io/v1/messages",
            json=send_payload,
            headers=message_headers,
            timeout=60,
        )
        send_resp.raise_for_status()

        logger.info("Converted document sent successfully to user")
        return {"message": "document received successfully"}

    except Exception as error:
        logger.error(f"Error in /receive_document: {error}")


# endpoint for initiating automation tasks
@app.post("/automation/initiate")
async def initiate_automation(request_data: AutomationInitiateRequest):
    """
    Receives an automation initiation request from the WhatsApp agent,
    publishes it to a Redis channel, and sets a timeout for acknowledgment.
    """
    logger.info(f"Received automation initiation request:")
    logger.info(f"  Metadata: {request_data.metadata}")
    logger.info(f"  Command: {request_data.automation_command}")

    # Get Redis manager
    redis_manager = await get_redis_manager()

    # Extract wa_id from metadata for channel naming
    wa_id = request_data.metadata.get("wa_id")
    if not wa_id:
        logger.error("wa_id not found in metadata for automation request")
        raise HTTPException(status_code=400, detail="wa_id not found in metadata")

    request_id = str(uuid.uuid4())
    channel_name = "agent-trigger"

    # Prepare message for Redis
    message_payload = {
        "request_id": request_id,
        "metadata": request_data.metadata,
        "automation_command": request_data.automation_command,
        "wa_id": wa_id # Add wa_id to the payload for the agent to use
    }
    
    # Publish to Redis channel
    await redis_manager.publish(channel_name, json.dumps(message_payload))
    logger.info(f"Published automation request to Redis channel '{channel_name}'")

    # Set task session active flag in Redis
    task_session_key = f"task_session:{wa_id}"
    # Store a simple indicator that the session is active, and optionally the api_token
    # We'll set an expiry for the session, e.g., 1 hour (3600 seconds)
    await redis_manager.setex(task_session_key, 3600, json.dumps({"wa_id": wa_id, "api_token": request_data.metadata.get("token")}))
    logger.info(f"Set task session active for {wa_id} with expiry of 1 hour.")

    async def check_acknowledgment(req_id, wa_id_to_check):
        await asyncio.sleep(settings.TASK_ACK_TIMEOUT)
        
        ack_key = f"task_ack:{req_id}"
        if not await redis_manager.exists(ack_key):
            logger.warning(f"Task {req_id} for user {wa_id_to_check} timed out. Terminating session.")
            session_key = f"task_session:{wa_id_to_check}"
            await redis_manager.delete(session_key)
        else:
            # Clean up the acknowledgment key
            await redis_manager.delete(ack_key)

    asyncio.create_task(check_acknowledgment(request_id, wa_id))

    return {"message": "Automation initiation request received and timeout set."}


@app.post("/internal/handle-switch")
async def handle_switch(request_data: ServiceSwitchRequest):
    """
    Internal endpoint to re-trigger message handling after a service switch.
    """
    logger.info(f"Internal service switch request received for wa_id: {request_data.metadata.get('wa_id')}")
    
    # This is now running in the main event loop, so it's safe to create a task
    asyncio.create_task(
        handle_turnio_message(
            platform="turnio",
            metadata=request_data.metadata,
            text_message=request_data.original_message,
            agent_id=request_data.agent_id,
            message_type="text"
        )
    )
    
    return {"status": "success", "message": "Service switch task created."}


if __name__ == "__main__":
    # Configuration
    host = settings.HOST
    port = settings.PORT
    debug = settings.DEBUG

    # Run the server
    uvicorn.run("main:app", host=host, port=port, reload=debug, log_level="info")
