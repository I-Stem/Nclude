import subprocess
import os

def convert_to_aac(input_file):
    """
    Convert an MP3 file (mp3_44100_32) into AAC (m4a) format
    with 44.1 kHz sample rate and 64 kbps bitrate.
    """
    if not os.path.exists(input_file):
        raise FileNotFoundError(f"Input file {input_file} not found.")

    output_file = input_file.replace(".wav", ".m4a")
    output_file = output_file.replace(".mp3", ".m4a")

    ffmpeg_command = [
        "ffmpeg",
        "-y",              # Overwrite output file if it exists
        "-i", input_file,  # Input file
        "-ar", "44100",    # Set sample rate to 44.1 kHz
        "-b:a", "64k",     # Set audio bitrate to 64 kbps
        "-c:a", "aac",     # Use AAC codec
        output_file        # Output file
    ]

    try:
        subprocess.run(ffmpeg_command, check=True)
        print(f"Conversion successful! Saved as {output_file}")
    except subprocess.CalledProcessError as e:
        print("Error during conversion:", e)

    return output_file
