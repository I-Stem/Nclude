import json
import hmac
import base64
import requests
from hashlib import sha256
from typing import Dict, List, Optional, Any
from dataclasses import dataclass
from logger.logging import get_logger
from enum import Enum
import os
import asyncio

logger = get_logger()

NCLUDE_API_URL = "https://nclude.istemai.com"

TEMP_DOWNLOAD_DIR = "/tmp/downloads/"

NCLUDE_ENDPOINT = {
    "news_bulletin": "/v1/api/news/get-news-bulletin/:lang/:date",
    "check_user_resume": "/v1/api/user/resume/check",
    "general_job_listings": "/v1/api/jobs/allJobs?limit=80&page=1&job_category=:category",
    "recommended_job_listings": "/v1/api/jobs/allJobs/recommended/:category",
}

def get_headers(token):
    return {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }

# get bulletin for date
def get_news_bulletin(token, lang, dateValue):
    endpoint = NCLUDE_ENDPOINT["news_bulletin"]
    url = f"{NCLUDE_API_URL}/{endpoint}/{lang}/{dateValue}"
   
    headers = get_headers(token)
    
    try:
        if not os.path.exists(TEMP_DOWNLOAD_DIR):
            os.makedirs(TEMP_DOWNLOAD_DIR)
    
        extension = 'mp3' if lang == 'english' else 'wav'
        local_file_path = os.path.join(TEMP_DOWNLOAD_DIR, f"bulletin_{lang}_{dateValue}.{extension}")

        stream_response = requests.get(url, headers=headers, stream=True)
        stream_response.raise_for_status()

        with open(local_file_path, "wb") as writer:
            for chunk in stream_response.iter_content(chunk_size=8192):
                if chunk:
                    writer.write(chunk)

        logger.info("Audio file downloaded successfully: %s", local_file_path)

        # logger.info("Uploading media...")
        # # assumes you have an upload_media(path) function that returns a media id
        # media_id = upload_media(local_file_path)
        # logger.info("Media uploaded successfully. Media ID: %s", media_id)

        # logger.info("Sending audio message...")
        # # replace `message_from` with the actual recipient id/source you want to use
        # message_from = None
        # send_audio_message(media_id, message_from)
        # logger.info("Audio message sent successfully!")

        # logger.info("Deleting local copy!")
        # try:
        #     os.remove(local_file_path)
        #     logger.info("Local audio copy deleted successfully!")
        # except OSError as rm_err:
        #     logger.warning("Failed to delete local file %s: %s", local_file_path, str(rm_err))

    except requests.exceptions.RequestException as e:
        error_msg = f"Error sending message: {str(e)}"
        if hasattr(e, "response") and e.response is not None:
            error_msg += f" (Status: {e.response.status_code}, Body: {e.response.text})"
        raise Exception(error_msg)

# check user resume

async def process_document_for_accessibility_conversion(user_id, filename, format, doc_type, session, bufferData, api_token):
    try:
        tag = "whatsApp"

        message = {

        }
        
        extra_params = {
            "from": user_id,
            "filename": filename,
            "message": message,
            "format": format,
            "isTurn": True,
            "isTranscript": False,
            "docType": doc_type,
            "language": session[user_id].language
        }

        url = f"{NCLUDE_API_URL}/v1/api/accessibility/convertDocument"
        headers = {
            'Authorization': f"Bearer {api_token}"
        }

        files = {
            'file': (filename, bufferData)
        }
        data = {
            'tag': tag,
            'isWhatsApp': "true",
            'output_format': format,
            'extraParams': json.dumps(extra_params)
        }

        def do_post():
            resp = requests.post(url, headers=headers, files=files, data=data)
            resp.raise_for_status()
            return resp.json()

        response_data = await asyncio.to_thread(do_post)

        if not response_data:
            raise Exception("no response from the api")
        elif response_data.get('status') == 'failure':
            raise Exception("OCR API unable to convert the document")
        
        return response_data

    except Exception as error:
        logger.error(error)
        raise Exception(f"error occurred while processing the document {str(error)}")
    
