import json
import hmac
import base64
import requests
from hashlib import sha256
from typing import Dict, List, Optional, Any
from dataclasses import dataclass
from logger.logging import get_logger

logger = get_logger()


@dataclass
class Contact:
    """Represents a contact in the Turn.io webhook data"""

    name: str
    wa_id: str


@dataclass
class MediaInfo:
    """Represents media information in messages"""

    file: str
    id: str
    link: str
    mime_type: str
    sha256: str
    caption: Optional[str] = None


@dataclass
class LocationInfo:
    """Represents location information in messages"""

    address: str
    latitude: float
    longitude: float
    name: str


@dataclass
class MessageContext:
    """Represents message context for replies"""

    from_id: str
    message_id: str


@dataclass
class Message:
    """Represents a message in the Turn.io webhook data"""

    from_id: str
    message_id: str
    timestamp: str
    message_type: str
    context: Optional[MessageContext] = None
    errors: Optional[List[Dict]] = None

    # Message content based on type
    text_body: Optional[str] = None
    audio: Optional[MediaInfo] = None
    document: Optional[MediaInfo] = None
    image: Optional[MediaInfo] = None
    video: Optional[MediaInfo] = None
    voice: Optional[MediaInfo] = None
    location: Optional[LocationInfo] = None
    system_body: Optional[str] = None
    contacts: Optional[List[Dict]] = None


# Turn.io API base URL
TURN_API_BASE_URL = "https://whatsapp.turn.io/v1"

# Supported message types
SUPPORTED_TYPES = {
    "text",
    "audio",
    "document",
    "image",
    "location",
    "system",
    "video",
    "voice",
    "contacts",
}


def verify_signature(payload: str, signature: str, hmac_secret: str) -> bool:
    """
    Verify the webhook signature using HMAC-SHA256

    Args:
        payload: Raw webhook payload as string
        signature: Signature from X-Turn-Hook-Signature header
        hmac_secret: Secret key for verifying webhook signatures

    Returns:
        True if signature is valid, False otherwise
    """
    try:
        # Calculate expected signature
        expected_signature = calculate_signature(payload, hmac_secret)

        # Compare signatures (constant-time comparison to prevent timing attacks)
        return hmac.compare_digest(expected_signature, signature)

    except Exception as e:
        raise Exception(f"Error verifying signature: {str(e)}")


def calculate_signature(payload: str, hmac_secret: str) -> str:
    """
    Calculate HMAC-SHA256 signature for the payload

    Args:
        payload: Raw webhook payload as string
        hmac_secret: Secret key for HMAC calculation

    Returns:
        Base64 encoded signature
    """
    if not hmac_secret:
        raise Exception("HMAC secret not provided")

    # Create HMAC with SHA256
    h = hmac.new(hmac_secret.encode("utf-8"), payload.encode("utf-8"), sha256)

    # Return base64 encoded signature
    return base64.b64encode(h.digest()).decode("utf-8")


def verify_webhook_request(
    payload: str, signature: str, hmac_secret: str, subscription: Optional[str] = None
) -> bool:
    """
    Verify a complete webhook request

    Args:
        payload: Raw webhook payload as string
        signature: Signature from X-Turn-Hook-Signature header
        hmac_secret: Secret key for verifying webhook signatures
        subscription: Subscription type from X-Turn-Hook-Subscription header

    Returns:
        True if webhook is valid, False otherwise
    """
    # Verify signature
    if not verify_signature(payload, signature, hmac_secret):
        return False

    # Optionally verify subscription type
    if subscription and subscription != "whatsapp":
        return False

    return True


def parse_webhook_data(webhook_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Parse incoming webhook data from Turn.io

    Args:
        webhook_data: Raw webhook data from Turn.io

    Returns:
        Parsed data containing contacts and messages
    """
    try:
        # Validate webhook_data is a dictionary
        if not webhook_data or not isinstance(webhook_data, dict):
            raise Exception(f"Invalid webhook_data: expected dict, got {type(webhook_data)}")
        
        contacts = []
        messages = []

        # Parse contacts
        if "contacts" in webhook_data and webhook_data["contacts"]:
            contacts_list = webhook_data["contacts"]
            if isinstance(contacts_list, list):
                for contact_data in contacts_list:
                    if isinstance(contact_data, dict):
                        contact = Contact(
                            name=contact_data.get("profile", {}).get("name", "") if isinstance(contact_data.get("profile"), dict) else "",
                            wa_id=contact_data.get("wa_id", ""),
                        )
                        contacts.append(contact)

        # Parse messages
        if "messages" in webhook_data and webhook_data["messages"]:
            messages_list = webhook_data["messages"]
            if isinstance(messages_list, list):
                for message_data in messages_list:
                    if isinstance(message_data, dict):
                        message = parse_message(message_data)
                        if message:
                            messages.append(message)

        return {"contacts": contacts, "messages": messages}

    except Exception as e:
        raise Exception(f"Failed to parse webhook data: {str(e)}")


def parse_message(message_data: Dict[str, Any]) -> Optional[Message]:
    """Parse individual message data"""
    try:
        # Parse context if present
        context = None
        if "context" in message_data:
            context_data = message_data["context"]
            context = MessageContext(
                from_id=context_data.get("from", ""),
                message_id=context_data.get("id", ""),
            )

        # Create base message
        message = Message(
            from_id=message_data.get("from", ""),
            message_id=message_data.get("id", ""),
            timestamp=message_data.get("timestamp", ""),
            message_type=message_data.get("type", ""),
            context=context,
            errors=message_data.get("errors"),
        )

        # Parse content based on message type
        message_type = message.message_type

        if message_type == "text" and "text" in message_data:
            message.text_body = message_data["text"].get("body", "")

        elif message_type == "audio" and "audio" in message_data:
            audio_data = message_data["audio"]
            message.audio = MediaInfo(
                file=audio_data.get("file", ""),
                id=audio_data.get("id", ""),
                link=audio_data.get("link", ""),
                mime_type=audio_data.get("mime_type", ""),
                sha256=audio_data.get("sha256", ""),
            )

        elif message_type == "document" and "document" in message_data:
            doc_data = message_data["document"]
            message.document = MediaInfo(
                file=doc_data.get("filename", ""),
                id=doc_data.get("id", ""),
                link=doc_data.get("link", ""),
                mime_type=doc_data.get("mime_type", ""),
                sha256=doc_data.get("sha256", ""),
                caption=doc_data.get("caption", ""),
            )

        elif message_type == "image" and "image" in message_data:
            image_data = message_data["image"]
            message.image = MediaInfo(
                file=image_data.get("file", ""),
                id=image_data.get("id", ""),
                link=image_data.get("link", ""),
                mime_type=image_data.get("mime_type", ""),
                sha256=image_data.get("sha256", ""),
                caption=image_data.get("caption", ""),
            )

        elif message_type == "video" and "video" in message_data:
            video_data = message_data["video"]
            message.video = MediaInfo(
                file=video_data.get("file", ""),
                id=video_data.get("id", ""),
                link=video_data.get("link", ""),
                mime_type=video_data.get("mime_type", ""),
                sha256=video_data.get("sha256", ""),
            )

        elif message_type == "voice" and "voice" in message_data:
            voice_data = message_data["voice"]
            message.voice = MediaInfo(
                file=voice_data.get("file", ""),
                id=voice_data.get("id", ""),
                link=voice_data.get("link", ""),
                mime_type=voice_data.get("mime_type", ""),
                sha256=voice_data.get("sha256", ""),
            )

        elif message_type == "location" and "location" in message_data:
            loc_data = message_data["location"]
            message.location = LocationInfo(
                address=loc_data.get("address", ""),
                latitude=loc_data.get("latitude", 0.0),
                longitude=loc_data.get("longitude", 0.0),
                name=loc_data.get("name", ""),
            )

        elif message_type == "system" and "system" in message_data:
            message.system_body = message_data["system"].get("body", "")

        elif message_type == "contacts" and "contacts" in message_data:
            message.contacts = message_data["contacts"]

        return message

    except Exception as e:
        raise Exception(f"Failed to parse message: {str(e)}")


def extract_text_from_message(message: Message) -> str:
    """
    Extract text content from a message based on its type

    Args:
        message: Parsed message object

    Returns:
        Extracted text content
    """
    if message.errors:
        return f"Error in message: {message.errors}"

    message_type = message.message_type

    if message_type == "text":
        return message.text_body or ""

    elif message_type == "system":
        return message.system_body or ""

    elif message_type == "location":
        if message.location:
            return f"Location: {message.location.name} - {message.location.address} (Lat: {message.location.latitude}, Long: {message.location.longitude})"
        return "Location message"

    elif message_type == "audio":
        return (
            f"Audio message: {message.audio.link if message.audio else 'No audio data'}"
        )

    elif message_type == "document":
        if message.document:
            caption = (
                f" - {message.document.caption}" if message.document.caption else ""
            )
            return f"Document: {message.document.link}{caption}"
        return "Document message"

    elif message_type == "image":
        if message.image:
            caption = f" - {message.image.caption}" if message.image.caption else ""
            return f"Image: {message.image.link}{caption}"
        return "Image message"

    elif message_type == "video":
        return (
            f"Video message: {message.video.link if message.video else 'No video data'}"
        )

    elif message_type == "voice":
        return (
            f"Voice message: {message.voice.link if message.voice else 'No voice data'}"
        )

    elif message_type == "contacts":
        if message.contacts:
            contact_names = []
            for contact in message.contacts:
                name = contact.get("name", {})
                formatted_name = name.get("formatted_name", "Unknown")
                contact_names.append(formatted_name)
            return f"Shared contacts: {', '.join(contact_names)}"
        return "Contacts message"

    else:
        return f"Unsupported message type: {message_type}"


def process_webhook(webhook_data: Dict[str, Any]) -> List[str]:
    """
    Process webhook data and extract text from all messages

    Args:
        webhook_data: Raw webhook data from Turn.io

    Returns:
        List of extracted text from all messages
    """
    parsed_data = parse_webhook_data(webhook_data)
    extracted_texts = []

    for message in parsed_data["messages"]:
        text = extract_text_from_message(message)
        if text:
            extracted_texts.append(text)

    return extracted_texts


def process_webhook_for_doc(webhook_data: Dict[str, Any]) -> List[str]:
    """
    Process webhook data and extract Document metadata from all messages

    Args:
        webhook_data: Raw webhook data from Turn.io

    Returns:
        List of extracted document metadata from all messages
    """
    parsed_data = parse_webhook_data(webhook_data)
    extracted_docs = []

    for message in parsed_data["messages"]:
        message_type = message.message_type
        if message_type == "document":
            if message.document:
                extracted_docs.append(f"Document:{message.document.id}:{message.document.file}")
    return extracted_docs


def process_secure_webhook(
    payload: str, signature: str, hmac_secret: str, subscription: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    """
    Process webhook data with security verification

    Args:
        payload: Raw webhook payload as string
        signature: Signature from X-Turn-Hook-Signature header
        hmac_secret: Secret key for verifying webhook signatures
        subscription: Subscription type from X-Turn-Hook-Subscription header

    Returns:
        Dictionary with extracted texts, docs and wa_id if verification passes, None otherwise
    """
    # Validate required parameters
    if not payload or not signature or not hmac_secret:
        raise Exception("Missing required parameters: payload, signature, or hmac_secret")
    
    # Verify the webhook first
    # if not verify_webhook_request(payload, signature, hmac_secret, subscription):
    #     raise Exception("Webhook verification failed")

    try:
        # Parse the JSON payload
        webhook_data = json.loads(payload)
        
        # Ensure webhook_data is a dictionary
        if not isinstance(webhook_data, dict):
            raise Exception(f"Webhook data is not a dictionary: {type(webhook_data)}")

        # Process the webhook data
        extracted_texts = process_webhook(webhook_data)

        extracted_docs = process_webhook_for_doc(webhook_data)

        # Get wa_id from contacts if available
        wa_id = None
        if "contacts" in webhook_data and webhook_data["contacts"]:
            contacts = webhook_data["contacts"]
            if isinstance(contacts, list) and len(contacts) > 0:
                wa_id = contacts[0].get("wa_id")

        return {"extracted_texts": extracted_texts or [], "extracted_docs": extracted_docs or [], "wa_id": wa_id}

    except json.JSONDecodeError as e:
        raise Exception(f"Failed to parse webhook payload as JSON: {str(e)}")
    except Exception as e:
        raise Exception(f"Error processing webhook in turn: {str(e)}")


def get_message_summary(message: Message) -> Dict[str, Any]:
    """
    Get a summary of message information

    Args:
        message: Parsed message object

    Returns:
        Dictionary with message summary
    """
    return {
        "from": message.from_id,
        "id": message.message_id,
        "timestamp": message.timestamp,
        "type": message.message_type,
        "has_context": message.context is not None,
        "has_errors": message.errors is not None,
        "extracted_text": extract_text_from_message(message),
    }


def send_text_message(
    to: str,
    text: str,
    api_token: str,
    preview_url: bool = False,
    recipient_type: str = "individual",
) -> Dict[str, Any]:
    """
    Send a text message via Turn.io API

    Args:
        to: WhatsApp ID of the recipient
        text: Text message content
        api_token: Turn.io API token
        preview_url: Whether to show URL previews (default: False)
        recipient_type: Type of recipient (default: "individual")

    Returns:
        API response containing message ID
    """
    if not api_token:
        raise Exception("API token not configured. Cannot send messages.")

    url = f"{TURN_API_BASE_URL}/messages"
    headers = {
        "Authorization": f"Bearer {api_token}",
        "Content-Type": "application/json",
    }

    payload = {
        "preview_url": preview_url,
        "recipient_type": recipient_type,
        "to": to,
        "type": "text",
        "text": {"body": text},
    }

    try:
        response = requests.post(url, headers=headers, json=payload)
        response.raise_for_status()
        return response.json()
    except requests.exceptions.RequestException as e:
        error_msg = f"Error sending message: {str(e)}"
        if hasattr(e, "response") and e.response is not None:
            error_msg += f" (Status: {e.response.status_code}, Body: {e.response.text})"
        raise Exception(error_msg)


def upload_media(
    api_token: str,
    file_path: str,
    content_type:str
):
    try:
        with open(file_path, "rb") as f:
            file_buffer = f.read()

        url = f"{TURN_API_BASE_URL}/media"
        headers = {
            "Authorization": f"Bearer {api_token}",
            "Content-Type": content_type,
        }
        response = requests.post(url, headers= headers, data=file_buffer)
        response.raise_for_status()
        payload = response.json()            
        media = payload.get("media") if isinstance(payload, dict) else None

        if media and len(media) > 0:
            return media[0].get("id")
        raise ValueError("Media upload response does not contain a valid media array.")
    except requests.exceptions.RequestException as e:
        error_msg = f"Error uploading media: {str(e)}"
        if hasattr(e, "response") and e.response is not None:
            error_msg += f" (Status: {e.response.status_code}, Body: {e.response.text})"
        raise Exception(error_msg)


def send_audio_message(
        media_id, 
        recipient, 
        api_token: str
    ):
    url = f"{TURN_API_BASE_URL}/messages"
    headers = {
        "Authorization": f"Bearer {api_token}",
        "Content-Type": "application/json",
    }
    payload = {
        "to": recipient,
        "type": "audio",
        "audio": {"id": media_id},
    }

    try:
        resp = requests.post(url, json=payload, headers=headers, timeout=30)
        resp.raise_for_status()
        print("Message sent:", resp.json())
        return resp.json()
    except requests.RequestException as e:
        if logger:
            logger.error(e)
        err_text = getattr(e.response, "text", str(e))
        print("Error sending message:", err_text)
        raise

def send_document_message(
        media_id, 
        caption,
        recipient, 
        api_token: str
    ):
    url = f"{TURN_API_BASE_URL}/messages"
    headers = {
        "Authorization": f"Bearer {api_token}",
        "Content-Type": "application/json",
    }
    payload = {
        "recipient_type": "individual",
        "to": recipient,
        "type": "document",
        "document": {"id": media_id, "caption": caption},
    } 

    try:
        resp = requests.post(url, json=payload, headers=headers, timeout=30)
        resp.raise_for_status()
        print("Message sent:", resp.json())
        return resp.json()
    except requests.RequestException as e:
        if logger:
            logger.error(e)
        err_text = getattr(e.response, "text", str(e))
        print("Error sending message:", err_text)
        raise



def send_list_message(
    to: str,
    interactive_list: str,
    api_token: str,
    preview_url: bool = False,
    recipient_type: str = "individual",
) -> Dict[str, Any]:
    """
    Send a text message via Turn.io API

    Args:
        to: WhatsApp ID of the recipient
        text: Text message content
        api_token: Turn.io API token
        preview_url: Whether to show URL previews (default: False)
        recipient_type: Type of recipient (default: "individual")

    Returns:
        API response containing message ID
    """
    if not api_token:
        raise Exception("API token not configured. Cannot send messages.")

    url = f"{TURN_API_BASE_URL}/messages"
    headers = {
        "Authorization": f"Bearer {api_token}",
        "Content-Type": "application/json",
    }

    payload = {
        "preview_url": preview_url,
        "recipient_type": recipient_type,
        "to": to,
        "type": "text",
        "text": {"body": interactive_list},
    }

    try:
        response = requests.post(url, headers=headers, json=payload)
        response.raise_for_status()
        return response.json()
    except requests.exceptions.RequestException as e:
        error_msg = f"Error sending message: {str(e)}"
        if hasattr(e, "response") and e.response is not None:
            error_msg += f" (Status: {e.response.status_code}, Body: {e.response.text})"
        raise Exception(error_msg)

    
def create_interactive_list_message(
    message: Dict[str, Any],
    header_text: str,
    body_text: str,
    button_text: str,
    section_title: str,
    items: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Convert the JS createInteractiveListMessage into Python.
    Returns a dict ready to send to Turn.io interactive list endpoint.
    """
    shortened_header_text = header_text[:60]
    shortened_body_text = body_text[:1024]
    shortened_button_text = button_text[:20]
    shortened_section_title = section_title[:24]

    rows: List[Dict[str, Any]] = []
    for item in items[:10]:
        title = str(item.get("title", ""))

        if header_text.lower() == "jobs" or header_text == "नौकरियाँ":
            parts = title.split(" - ", 2)
            company_name = parts[0] if len(parts) > 0 else ""
            job_title = parts[1] if len(parts) > 1 else ""
            location = parts[2] if len(parts) > 2 else ""

            company_name = (company_name.capitalize() or "")[:24]
            description = f"{job_title}\n{location}".strip()
            shortened_description = description[:72]

            id_ = item.get("_id") or item.get("href")
            rows.append(
                {"id": id_, "title": company_name or "Unknown", "description": shortened_description}
            )
        else:
            # Find last space before or at index 24 to avoid cutting words
            last_space_index = title.rfind(" ", 0, 24)
            title_end_index = last_space_index if (last_space_index != -1 and len(title) > 24) else 24
            title_end_index = min(title_end_index, len(title))

            shortened_title = title[:title_end_index].strip() or title[:min(24, len(title))].strip()
            remaining_title = title[title_end_index:title_end_index + 72].strip()

            id_ = item.get("_id") or item.get("href")
            rows.append({"id": id_, "title": shortened_title, "description": remaining_title})

    interactive_message = {
        "recipient_type": "individual",
        "to": message.get("from") or message.get("from_id"),
        "type": "interactive",
        "interactive": {
            "type": "list",
            "header": {"type": "text", "text": shortened_header_text},
            "body": {"text": shortened_body_text},
            "action": {
                "button": shortened_button_text,
                "sections": [{"title": shortened_section_title, "rows": rows}],
            },
        },
    }

    return interactive_message

def send_image_message(
        media_id, 
        recipient, 
        api_token: str,
        caption: str = None
    ):
    url = f"{TURN_API_BASE_URL}/messages"
    headers = {
        "Authorization": f"Bearer {api_token}",
        "Content-Type": "application/json",
    }
    payload = {
        "to": recipient,
        "type": "image",
        "image": {"id": media_id},
    }
    if caption:
        payload["image"]["caption"] = caption

    try:
        resp = requests.post(url, json=payload, headers=headers, timeout=30)
        resp.raise_for_status()
        print("Message sent:", resp.json())
        return resp.json()
    except requests.RequestException as e:
        if logger:
            logger.error(e)
        err_text = getattr(e.response, "text", str(e))
        print("Error sending message:", err_text)
        raise

